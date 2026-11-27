import hashlib
import secrets
import hmac
from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.orm import Session
from sqlalchemy import select

from app.database.database import get_db
from app.models.agent import Agent
from app.models.business_profile import BusinessProfile
from app.models.knowledge_entry import KnowledgeEntry
from app.models.customer_message import CustomerMessage
from app.models.customer_session import CustomerSession
from app.schemas.customer_session import CustomerSessionResponse

from app.ai.client import customer_chat
from app.ai.booking_agent import process_booking_message

from uuid import UUID

from app.core.auth import get_current_user_id
from app.api.agent import get_owned_agent
from app.api.appointment import confirm_pending_booking

router = APIRouter(
    prefix="/customer",
    tags=["Customer"]
)


@router.post("/{agent_id}/chat")
def customer_chat_endpoint(
    agent_id: int,
    message: str,
    session_id: int,
    session_token: str = Header(..., alias="X-Session-Token"),
    db: Session = Depends(get_db)
):
    # --------------------------------------------------
    # Find agent
    # --------------------------------------------------

    agent = db.get(Agent, agent_id)

    if agent is None:
        raise HTTPException(
            status_code=404,
            detail="Agent not found"
        )

    if agent.status != "published" or agent.archived_at is not None:
      raise HTTPException(
        status_code=404,
        detail="Agent not found"
    )

    # --------------------------------------------------
    # Find customer session
    # --------------------------------------------------

    session = db.get(CustomerSession, session_id)

    if session is None:
        raise HTTPException(
            status_code=404,
            detail="Session not found"
        )

    # Make sure session belongs to this agent
    if session.agent_id != agent_id:
        raise HTTPException(
            status_code=400,
            detail="Session does not belong to this agent"
        )

        # Verify customer session token
    if not session.access_token_hash:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired session token",
        )

    provided_token_hash = hashlib.sha256(
        session_token.encode("utf-8")
    ).hexdigest()

    if not hmac.compare_digest(
        provided_token_hash,
        session.access_token_hash,
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired session token",
        )

    # --------------------------------------------------
    # Get current business profile
    # --------------------------------------------------

    profile = db.scalars(
        select(BusinessProfile).where(
            BusinessProfile.agent_id == agent_id
        )
    ).first()

    if profile is None:
        raise HTTPException(
            status_code=404,
            detail="Business profile not found"
        )

    # --------------------------------------------------
    # Get CURRENT knowledge
    #
    # KnowledgeEntry is now the single source of truth.
    # --------------------------------------------------

    knowledge_entries = db.scalars(
        select(KnowledgeEntry)
        .where(
            KnowledgeEntry.agent_id == agent_id
        )
        .order_by(
            KnowledgeEntry.category,
            KnowledgeEntry.created_at
        )
    ).all()

    # --------------------------------------------------
    # Get previous customer conversation
    # --------------------------------------------------

    previous_messages = db.scalars(
        select(CustomerMessage)
        .where(
            CustomerMessage.session_id == session_id
        )
        .order_by(CustomerMessage.created_at)
    ).all()

    print("========== CUSTOMER CHAT DEBUG ==========")
    print("Agent ID:", agent_id)
    print("Session ID:", session_id)
    print("Knowledge entries:", len(knowledge_entries))
    print("Previous messages:", len(previous_messages))

    print("\nCURRENT KNOWLEDGE:")

    for entry in knowledge_entries:
        print(
            f"[{entry.id}] "
            f"{entry.category} | "
            f"{entry.title} | "
            f"{entry.content}"
        )

    print("=========================================")

    # --------------------------------------------------
    # Build conversation history
    # --------------------------------------------------

    history = [
        {
            "role": msg.role,
            "content": msg.content
        }
        for msg in previous_messages
    ]

    # --------------------------------------------------
    # Build current business knowledge
    # --------------------------------------------------

    knowledge_context = {
        "business_name": agent.business_name,
        "business_type": profile.business_type,
        "location": profile.location,
        "description": profile.description,
        "knowledge": [
            {
                "category": entry.category,
                "title": entry.title,
                "content": entry.content,
                "metadata": entry.extra_data,
            }
            for entry in knowledge_entries
        ],
    }

    # --------------------------------------------------
    # Get AI response
    # --------------------------------------------------

    try:
        reply = customer_chat(
            knowledge=knowledge_context,
            message=message,
            history=history
        )

    except Exception as exc:
        print("========== CUSTOMER AI ERROR ==========")
        print(type(exc).__name__)
        print(str(exc))
        print("=======================================")

        raise HTTPException(
            status_code=502,
            detail="Customer AI service is temporarily unavailable."
        )

    # --------------------------------------------------
    # Save customer message
    # --------------------------------------------------

    user_message = CustomerMessage(
        agent_id=agent_id,
        session_id=session_id,
        role="user",
        content=message
    )

    # --------------------------------------------------
    # Save AI response
    # --------------------------------------------------

    assistant_message = CustomerMessage(
        agent_id=agent_id,
        session_id=session_id,
        role="assistant",
        content=reply
    )

    db.add(user_message)
    db.add(assistant_message)

    db.commit()

    return {
        "reply": reply
    }


@router.post("/{agent_id}/booking-chat")
def customer_booking_chat_endpoint(
    agent_id: int,
    message: str,
    session_id: int,
    session_token: str = Header(..., alias="X-Session-Token"),
    db: Session = Depends(get_db)
):
    # Verify that the business is published
    agent = db.get(Agent, agent_id)

    if agent is None or agent.status != "published" or agent.archived_at is not None:
        raise HTTPException(
            status_code=404,
            detail="Agent not found"
        )

    # Verify customer session
    session = db.get(CustomerSession, session_id)

    if session is None or session.agent_id != agent_id:
        raise HTTPException(
            status_code=404,
            detail="Customer session not found"
        )

    if not session.access_token_hash:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired session token"
        )

    provided_token_hash = hashlib.sha256(
        session_token.encode("utf-8")
    ).hexdigest()

    if not hmac.compare_digest(
        provided_token_hash,
        session.access_token_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired session token"
        )

    # Load business profile
    profile = db.scalars(
        select(BusinessProfile).where(
            BusinessProfile.agent_id == agent_id
        )
    ).first()

    if profile is None:
        raise HTTPException(
            status_code=404,
            detail="Business profile not found"
        )

    # Load current business knowledge
    knowledge_entries = db.scalars(
        select(KnowledgeEntry)
        .where(KnowledgeEntry.agent_id == agent_id)
        .order_by(
            KnowledgeEntry.category,
            KnowledgeEntry.created_at
        )
    ).all()

    # Load previous conversation
    previous_messages = db.scalars(
        select(CustomerMessage)
        .where(CustomerMessage.session_id == session_id)
        .order_by(CustomerMessage.created_at)
    ).all()

    history = [
        {
            "role": msg.role,
            "content": msg.content
        }
        for msg in previous_messages
    ]

    knowledge_context = {
        "business_name": agent.business_name,
        "business_type": profile.business_type,
        "location": profile.location,
        "description": profile.description,
        "knowledge": [
            {
                "category": entry.category,
                "title": entry.title,
                "content": entry.content,
                "metadata": entry.extra_data,
            }
            for entry in knowledge_entries
        ],
    }

    
    # Handle explicit booking confirmation before calling Gemini.
    confirmation_phrases = {
        "yes",
        "yes, confirm",
        "yes confirm",
        "i confirm",
        "i confirm the booking",
        "confirm",
        "confirm booking",
        "please confirm",
        "please book it",
        "book it",
        "yes, book it",
        "yes book it",
    }

    normalized_message = message.strip().casefold()

    if (
        session.pending_booking
        and normalized_message in confirmation_phrases
    ):
        try:
            result = confirm_pending_booking(
                agent_id=agent_id,
                session_id=session_id,
                session_token=session_token,
                confirmation_message=message,
                db=db,
            )

            if result["success"]:
                reply = (
                    "Your appointment is confirmed!\n\n"
                    f"Service: {result['service_name']}\n"
                    f"Date and time: {result['starts_at']}\n"
                    f"Price: ₹{result['price']}\n"
                    f"Booking ID: {result['appointment_id']}"
                )
            else:
                reply = result["message"]

        except Exception as exc:
            db.rollback()
            print(
                "BOOKING CONFIRMATION ERROR:",
                type(exc).__name__,
                str(exc),
            )
            raise HTTPException(
                status_code=500,
                detail="We could not complete your booking. Please try again.",
            )

        db.add(CustomerMessage(
            agent_id=agent_id,
            session_id=session_id,
            role="user",
            content=message,
        ))

        db.add(CustomerMessage(
            agent_id=agent_id,
            session_id=session_id,
            role="assistant",
            content=reply,
        ))

        db.commit()

        return {"reply": reply}

    # Get Gemini response
    try:
        reply = process_booking_message(
    message=message,
    history=history,
    knowledge_context=knowledge_context,
    agent_id=agent_id,
    session_id=session_id,
    session_token=session_token,
    db=db,
)

    except Exception as exc:
        print("GEMINI BOOKING ERROR:", type(exc).__name__, str(exc))

        raise HTTPException(
            status_code=502,
            detail="Booking assistant is temporarily unavailable."
        )

    # Save both messages
    db.add(CustomerMessage(
        agent_id=agent_id,
        session_id=session_id,
        role="user",
        content=message
    ))

    db.add(CustomerMessage(
        agent_id=agent_id,
        session_id=session_id,
        role="assistant",
        content=reply
    ))

    db.commit()

    return {
        "reply": reply
    }

# ======================================================
# CREATE CUSTOMER SESSION
# ======================================================

@router.post(
    "/agents/{agent_id}/session",
    response_model=CustomerSessionResponse
)
def create_customer_session(
    agent_id: int,
    db: Session = Depends(get_db)
):
    agent = db.get(Agent, agent_id)

    if agent is None:
        raise HTTPException(
            status_code=404,
            detail="Agent not found"
        )
    if agent.status != "published" or agent.archived_at is not None:
      raise HTTPException(
        status_code=404,
        detail="Agent not found"
    )
    
    access_token = secrets.token_urlsafe(32)

    access_token_hash = hashlib.sha256(
        access_token.encode("utf-8")
    ).hexdigest()

    session = CustomerSession(
        agent_id=agent_id,
        access_token_hash=access_token_hash,
    )

    db.add(session)
    db.commit()
    db.refresh(session)

    return {
        "id": session.id,
        "agent_id": session.agent_id,
        "access_token": access_token,
        "created_at": session.created_at,
        "updated_at": session.updated_at,
    }

# ======================================================
# GET CUSTOMER SESSION MESSAGES
# ======================================================

@router.get(
    "/agents/{agent_id}/session/{session_id}/messages"
)
def get_session_messages(
    agent_id: int,
    session_id: int,
    user_id: UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    agent = get_owned_agent(
    agent_id=agent_id,
    user_id=user_id,
    db=db,
)

    # Find session
    session = db.get(CustomerSession, session_id)

    if session is None:
        raise HTTPException(
            status_code=404,
            detail="Session not found"
        )

    # Make sure session belongs to this agent
    if session.agent_id != agent_id:
        raise HTTPException(
            status_code=400,
            detail="Session does not belong to this agent"
        )

    messages = db.scalars(
        select(CustomerMessage)
        .where(
            CustomerMessage.session_id == session_id
        )
        .order_by(CustomerMessage.created_at)
    ).all()

    return {
        "session_id": session_id,
        "messages": [
            {
                "id": msg.id,
                "role": msg.role,
                "content": msg.content,
                "created_at": msg.created_at
            }
            for msg in messages
        ]
    }


# ======================================================
# GET CUSTOMER SESSIONS
# ======================================================

@router.get(
    "/agents/{agent_id}/sessions"
)
def get_customer_sessions(
    agent_id: int,
     user_id: UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    
    agent = get_owned_agent(
    agent_id=agent_id,
    user_id=user_id,
    db=db,
)

    sessions = db.scalars(
        select(CustomerSession)
        .where(
            CustomerSession.agent_id == agent_id
        )
        .order_by(
            CustomerSession.updated_at.desc()
        )
    ).all()

    result = []

    for session in sessions:

        messages = db.scalars(
            select(CustomerMessage)
            .where(
                CustomerMessage.session_id == session.id
            )
            .order_by(
                CustomerMessage.created_at.desc()
            )
        ).all()

        last_message = (
            messages[0]
            if messages
            else None
        )

        result.append({
            "id": session.id,
            "agent_id": session.agent_id,
            "created_at": session.created_at,
            "updated_at": session.updated_at,
            "message_count": len(messages),
            "last_message": (
                last_message.content
                if last_message
                else None
            ),
            "last_message_at": (
                last_message.created_at
                if last_message
                else None
            )
        })

    return {
        "agent_id": agent_id,
        "sessions": result
    }