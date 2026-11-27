import hashlib
import hmac
import re
from datetime import date, datetime, time, timedelta
from decimal import Decimal
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.agent import get_owned_agent
from app.core.auth import get_current_user_id
from app.database.database import get_db
from app.models.agent import Agent
from app.models.appointment import Appointment
from app.models.customer_session import CustomerSession
from app.models.knowledge_entry import KnowledgeEntry

from app.schemas.appointment import (
    AvailabilityRequest,
    AppointmentResponse,
    BookingCreateRequest,
    AppointmentStatusUpdateRequest,
)
router = APIRouter(prefix="/appointments", tags=["Appointments"])

# Used as the fallback timezone for businesses that do not have a timezone
# configured. Keep this name because booking_agent.py imports it.
BUSINESS_TIMEZONE = ZoneInfo("Asia/Kolkata")

DEFAULT_SERVICE_DURATION_MINUTES = 45
SLOT_INTERVAL_MINUTES = 30


def get_customer_session(
    agent_id: int,
    session_token: str | None,
    db: Session,
) -> CustomerSession:
    if not session_token:
        raise HTTPException(
            status_code=401,
            detail="Customer session token is required.",
        )

    token_hash = hashlib.sha256(
        session_token.encode("utf-8")
    ).hexdigest()

    customer_session = db.scalar(
        select(CustomerSession).where(
            CustomerSession.agent_id == agent_id,
            CustomerSession.access_token_hash == token_hash,
        )
    )

    if not customer_session:
        raise HTTPException(
            status_code=401,
            detail="Invalid customer session.",
        )

    return customer_session


def get_published_agent(agent_id: int, db: Session) -> Agent:
    agent = db.scalar(
        select(Agent).where(
            Agent.id == agent_id,
            Agent.status == "published",
            Agent.archived_at.is_(None),
        )
    )

    if not agent:
        raise HTTPException(
            status_code=404,
            detail="Published business not found.",
        )

    return agent


# Backward-compatible alias: booking_agent.py still imports this name.
# Both names now resolve any published business, not only Maya Salon.
def get_maya_salon_agent(agent_id: int, db: Session) -> Agent:
    return get_published_agent(agent_id, db)


def _parse_business_time(value: str) -> time | None:
    """Parse a time such as '10 AM', '7:30 PM' or '18:00'."""
    value = value.strip().upper()

    match_12h = re.fullmatch(
        r"(\d{1,2})(?::(\d{2}))?\s*(AM|PM)",
        value,
    )
    if match_12h:
        hour = int(match_12h.group(1))
        minute = int(match_12h.group(2) or 0)
        meridiem = match_12h.group(3)

        if not 1 <= hour <= 12 or not 0 <= minute <= 59:
            return None

        if meridiem == "AM":
            hour = 0 if hour == 12 else hour
        else:
            hour = 12 if hour == 12 else hour + 12

        return time(hour, minute)

    match_24h = re.fullmatch(r"(\d{1,2}):(\d{2})", value)
    if match_24h:
        hour = int(match_24h.group(1))
        minute = int(match_24h.group(2))
        if 0 <= hour <= 23 and 0 <= minute <= 59:
            return time(hour, minute)

    return None


def get_business_hours(agent_id: int, db: Session) -> tuple[time, time]:
    """
    Read daily opening hours from this business's saved knowledge.

    Supported examples:
      - Open daily from 10 AM to 8 PM
      - 10:00 AM - 8:00 PM
      - 09:00 to 17:00

    For this MVP, one daily opening/closing range is supported. Different
    hours for different weekdays can be added later.
    """
    entries = db.scalars(
        select(KnowledgeEntry).where(
            KnowledgeEntry.agent_id == agent_id,
            KnowledgeEntry.category == "opening_hours",
        )
    ).all()

    for entry in entries:
        content = entry.content or ""

        match = re.search(
            r"(\d{1,2}(?::\d{2})?\s*(?:AM|PM)?)\s*"
            r"(?:TO|[-–—])\s*"
            r"(\d{1,2}(?::\d{2})?\s*(?:AM|PM)?)",
            content,
            flags=re.IGNORECASE,
        )

        if not match:
            continue

        opening = _parse_business_time(match.group(1))
        closing = _parse_business_time(match.group(2))

        if opening and closing and opening < closing:
            return opening, closing

    raise HTTPException(
        status_code=400,
        detail=(
            "This business's daily opening hours are missing or could not "
            "be understood. Please update its opening-hours information."
        ),
    )


def get_service_details(
    agent_id: int,
    service_name: str,
    db: Session,
) -> dict:
    """
    Retrieve a service, its configured/default duration, and starting price
    from this business's saved knowledge entries.
    """
    requested_name = service_name.strip().casefold()

    services = db.scalars(
        select(KnowledgeEntry).where(
            KnowledgeEntry.agent_id == agent_id,
            KnowledgeEntry.category == "service",
        )
    ).all()

    matching_service = next(
        (
            entry
            for entry in services
            if entry.title
            and entry.title.strip().casefold() == requested_name
        ),
        None,
    )

    if not matching_service:
        raise HTTPException(
            status_code=400,
            detail="This service is not configured for online booking.",
        )

    metadata = matching_service.extra_data or {}
    duration_value = metadata.get(
        "duration_minutes",
        DEFAULT_SERVICE_DURATION_MINUTES,
    )

    try:
        duration = int(duration_value)
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=400,
            detail="Invalid service duration configuration.",
        )

    if duration <= 0 or duration > 480:
        raise HTTPException(
            status_code=400,
            detail="Service duration must be between 1 and 480 minutes.",
        )

    pricing_entries = db.scalars(
        select(KnowledgeEntry).where(
            KnowledgeEntry.agent_id == agent_id,
            KnowledgeEntry.category == "pricing",
        )
    ).all()

    price = None
    pattern = (
        re.escape(matching_service.title)
        + r"\s*[–—-]\s*₹\s*([\d,]+(?:\.\d{1,2})?)"
    )

    for entry in pricing_entries:
        match = re.search(
            pattern,
            entry.content or "",
            flags=re.IGNORECASE,
        )
        if match:
            price = Decimal(match.group(1).replace(",", ""))
            break

    if price is None:
        raise HTTPException(
            status_code=400,
            detail="Starting price is not configured for this service.",
        )

    return {
        "service_name": matching_service.title,
        "price": price,
        "duration_minutes": duration,
    }


@router.get("/agents/{agent_id}/services")
def get_business_services(
    agent_id: int,
    session_token: str | None = Header(
        default=None,
        alias="X-Session-Token",
    ),
    db: Session = Depends(get_db),
):
    get_published_agent(agent_id, db)
    get_customer_session(agent_id, session_token, db)

    services = db.scalars(
        select(KnowledgeEntry).where(
            KnowledgeEntry.agent_id == agent_id,
            KnowledgeEntry.category == "service",
        )
    ).all()

    result = []

    for entry in services:
        if not entry.title:
            continue

        details = get_service_details(
            agent_id,
            entry.title,
            db,
        )

        result.append({
            "service_name": details["service_name"],
            "price": str(details["price"]),
            "duration_minutes": details["duration_minutes"],
        })

    return {"services": result}


def validate_service(
    agent_id: int,
    service_name: str,
    db: Session,
) -> dict:
    return get_service_details(agent_id, service_name, db)


def get_available_slots(
    agent_id: int,
    appointment_date: date,
    duration_minutes: int,
    db: Session,
) -> list[datetime]:
    now = datetime.now(BUSINESS_TIMEZONE)

    if appointment_date < now.date():
        raise HTTPException(
            status_code=400,
            detail="You cannot book an appointment in the past.",
        )

    opening_time, closing_time = get_business_hours(agent_id, db)

    opening = datetime.combine(
        appointment_date,
        opening_time,
        tzinfo=BUSINESS_TIMEZONE,
    )
    closing = datetime.combine(
        appointment_date,
        closing_time,
        tzinfo=BUSINESS_TIMEZONE,
    )

    existing_appointments = db.scalars(
        select(Appointment).where(
            Appointment.agent_id == agent_id,
            Appointment.status == "confirmed",
            Appointment.starts_at < closing,
            Appointment.ends_at > opening,
        )
    ).all()

    available_slots = []
    slot = opening

    # The last possible start time is determined by the service duration.
    while slot + timedelta(minutes=duration_minutes) <= closing:
        slot_end = slot + timedelta(minutes=duration_minutes)

        if slot > now:
            overlaps = any(
                slot < appointment.ends_at
                and slot_end > appointment.starts_at
                for appointment in existing_appointments
            )

            if not overlaps:
                available_slots.append(slot)

        slot += timedelta(minutes=SLOT_INTERVAL_MINUTES)

    return available_slots


@router.post("/agents/{agent_id}/availability")
def check_availability(
    agent_id: int,
    request: AvailabilityRequest,
    session_token: str | None = Header(
        default=None,
        alias="X-Session-Token",
    ),
    db: Session = Depends(get_db),
):
    get_published_agent(agent_id, db)
    get_customer_session(agent_id, session_token, db)

    service = validate_service(
        agent_id,
        request.service_name,
        db,
    )

    slots = get_available_slots(
        agent_id=agent_id,
        appointment_date=request.appointment_date,
        duration_minutes=service["duration_minutes"],
        db=db,
    )

    return {
        "service_name": service["service_name"],
        "price": service["price"],
        "duration_minutes": service["duration_minutes"],
        "appointment_date": request.appointment_date,
        "available_slots": slots,
    }


@router.post(
    "/agents/{agent_id}/book",
    response_model=AppointmentResponse,
)
def book_appointment(
    agent_id: int,
    request: BookingCreateRequest,
    session_token: str | None = Header(
        default=None,
        alias="X-Session-Token",
    ),
    db: Session = Depends(get_db),
):
    if not request.customer_confirmed:
        raise HTTPException(
            status_code=400,
            detail="Customer confirmation is required before booking.",
        )

    agent = db.scalar(
        select(Agent)
        .where(
            Agent.id == agent_id,
            Agent.status == "published",
            Agent.archived_at.is_(None),
        )
        .with_for_update()
    )

    if not agent:
        raise HTTPException(
            status_code=404,
            detail="Published business not found.",
        )

    customer_session = get_customer_session(
        agent_id,
        session_token,
        db,
    )

    service = validate_service(
        agent_id,
        request.service_name,
        db,
    )

    starts_at = request.starts_at

    if starts_at.tzinfo is None:
        raise HTTPException(
            status_code=400,
            detail="Appointment time must include a timezone.",
        )

    starts_at = starts_at.astimezone(BUSINESS_TIMEZONE)

    valid_slots = get_available_slots(
        agent_id=agent_id,
        appointment_date=starts_at.date(),
        duration_minutes=service["duration_minutes"],
        db=db,
    )

    if starts_at not in valid_slots:
        raise HTTPException(
            status_code=409,
            detail=(
                "This appointment slot is unavailable. "
                "Please check availability again."
            ),
        )

    ends_at = starts_at + timedelta(
        minutes=service["duration_minutes"]
    )

    appointment = Appointment(
        agent_id=agent_id,
        session_id=customer_session.id,
        customer_name=request.customer_name.strip(),
        customer_phone=request.customer_phone.strip(),
        service_name=service["service_name"],
        starts_at=starts_at,
        ends_at=ends_at,
        price=service["price"],
        status=(
        "pending"
         if agent.booking_requires_approval
         else "confirmed"
        ),
    )

    db.add(appointment)
    db.commit()
    db.refresh(appointment)

    return appointment


def confirm_pending_booking(
    agent_id: int,
    session_id: int,
    session_token: str,
    confirmation_message: str,
    db: Session,
):
    """Confirm a pending booking only after explicit customer approval."""
    confirmation = confirmation_message.strip().casefold()

    allowed_confirmations = {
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

    if confirmation not in allowed_confirmations:
        return {
            "success": False,
            "message": "Explicit booking confirmation is required.",
        }

    # Lock the business row to reduce the risk of concurrent double bookings.
    agent = db.scalar(
        select(Agent)
        .where(
            Agent.id == agent_id,
            Agent.status == "published",
            Agent.archived_at.is_(None),
        )
        .with_for_update()
    )

    if not agent:
        raise HTTPException(
            status_code=404,
            detail="Published business not found.",
        )

    customer_session = get_customer_session(
        agent_id,
        session_token,
        db,
    )

    if customer_session.id != session_id:
        raise HTTPException(
            status_code=401,
            detail="Invalid customer session.",
        )

    pending = customer_session.pending_booking

    if not pending:
        return {
            "success": False,
            "message": "There is no pending booking to confirm.",
        }

    service = validate_service(
        agent_id,
        pending["service_name"],
        db,
    )

    starts_at = datetime.fromisoformat(pending["starts_at"])

    if starts_at.tzinfo is None:
        raise HTTPException(
            status_code=400,
            detail="Pending appointment has an invalid timezone.",
        )

    starts_at = starts_at.astimezone(BUSINESS_TIMEZONE)

    valid_slots = get_available_slots(
        agent_id=agent_id,
        appointment_date=starts_at.date(),
        duration_minutes=service["duration_minutes"],
        db=db,
    )

    if starts_at not in valid_slots:
        return {
            "success": False,
            "message": (
                "This appointment slot is no longer available. "
                "Please check availability again."
            ),
        }

    ends_at = starts_at + timedelta(
        minutes=service["duration_minutes"]
    )

    appointment = Appointment(
        agent_id=agent_id,
        session_id=customer_session.id,
        customer_name=pending["customer_name"],
        customer_phone=pending["customer_phone"],
        service_name=service["service_name"],
        starts_at=starts_at,
        ends_at=ends_at,
        price=service["price"],
        status=(
        "pending"
        if agent.booking_requires_approval
        else "confirmed"
    ),
    )

    db.add(appointment)
    customer_session.pending_booking = None

    db.commit()
    db.refresh(appointment)

    return {
        "success": True,
        "appointment_id": appointment.id,
        "service_name": appointment.service_name,
        "starts_at": appointment.starts_at.isoformat(),
        "price": str(appointment.price),
        "status": appointment.status,
        "message": (
        "Your booking request has been received and is awaiting "
        "business approval."
        if appointment.status == "pending"
        else "Your appointment is confirmed."
),
    }


@router.get(
    "/agents/{agent_id}",
    response_model=list[AppointmentResponse],
)
def get_business_appointments(
    agent_id: int,
    user_id=Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    get_owned_agent(agent_id, user_id, db)

    appointments = db.scalars(
        select(Appointment)
        .where(Appointment.agent_id == agent_id)
        .order_by(Appointment.starts_at.asc())
    ).all()

    return appointments


@router.patch(
    "/agents/{agent_id}/{appointment_id}/status",
    response_model=AppointmentResponse,
)
def update_appointment_status(
    agent_id: int,
    appointment_id: int,
    request: AppointmentStatusUpdateRequest,
    user_id=Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    get_owned_agent(agent_id, user_id, db)

    appointment = db.scalar(
        select(Appointment)
        .where(
            Appointment.id == appointment_id,
            Appointment.agent_id == agent_id,
        )
        .with_for_update()
    )

    if not appointment:
        raise HTTPException(
            status_code=404,
            detail="Appointment not found.",
        )

    allowed_transitions = {
        "pending": {"confirmed", "cancelled"},
        "confirmed": {"completed", "cancelled"},
    }

    allowed_statuses = allowed_transitions.get(
        appointment.status,
        set(),
    )

    if request.status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Cannot change appointment status "
                f"from '{appointment.status}' to '{request.status}'."
            ),
        )

    appointment.status = request.status

    db.commit()
    db.refresh(appointment)

    return appointment



@router.get(
    "/agents/{agent_id}/my",
    response_model=list[AppointmentResponse],
)
def get_customer_appointments(
    agent_id: int,
    session_token: str | None = Header(
        default=None,
        alias="X-Session-Token",
    ),
    db: Session = Depends(get_db),
):
    get_published_agent(agent_id, db)

    customer_session = get_customer_session(
        agent_id,
        session_token,
        db,
    )

    appointments = db.scalars(
        select(Appointment)
        .where(
            Appointment.agent_id == agent_id,
            Appointment.session_id == customer_session.id,
        )
        .order_by(Appointment.starts_at.desc())
    ).all()

    return appointments
