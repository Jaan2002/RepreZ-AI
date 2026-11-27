
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class AvailabilityRequest(BaseModel):
    service_name: str = Field(
        min_length=1,
        max_length=100,
    )
    appointment_date: date


class BookingCreateRequest(BaseModel):
    customer_name: str = Field(
        min_length=2,
        max_length=100,
    )
    customer_phone: str = Field(
        min_length=10,
        max_length=20,
    )
    service_name: str = Field(
        min_length=1,
        max_length=100,
    )
    starts_at: datetime
    customer_confirmed: bool


class AppointmentResponse(BaseModel):
    id: int
    agent_id: int
    session_id: int | None
    customer_name: str
    customer_phone: str
    service_name: str
    starts_at: datetime
    ends_at: datetime
    price: Decimal
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PendingBookingRequest(BaseModel):
    customer_name: str = Field(
        min_length=2,
        max_length=100,
    )
    customer_phone: str = Field(
        min_length=10,
        max_length=20,
    )
    service_name: str = Field(
        min_length=1,
        max_length=100,
    )
    appointment_date: date
    starts_at: datetime



class AppointmentStatusUpdateRequest(BaseModel):
    status: str = Field(
        pattern="^(confirmed|completed|cancelled)$",
    )
