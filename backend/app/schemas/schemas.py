from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, EmailStr, Field, ConfigDict


# ---------------- AUTH & USERS ----------------
class UserRegister(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    phone: Optional[str] = Field(default=None, max_length=30)
    company: Optional[str] = Field(default=None, max_length=150)
    role: str = Field(default="customer", pattern="^(customer|owner)$")
    fleet_size: Optional[str] = None
    cargo_focus: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: str
    phone: Optional[str] = None
    company: Optional[str] = None
    role: str
    account_status: str
    fleet_size: Optional[str] = None
    cargo_focus: Optional[str] = None
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class UserStatusUpdate(BaseModel):
    account_status: str = Field(..., pattern="^(Active|Suspended|Pending Review)$")


# ---------------- TRUCKS ----------------
class TruckBase(BaseModel):
    truck_name: str = Field(..., min_length=2, max_length=120)
    registration_number: str = Field(..., min_length=3, max_length=50)
    truck_type: str = Field(default="Multi-Temp Semi Reefer", max_length=100)
    reefer_unit: str = Field(default="Thermo King SLXi-400", max_length=100)
    capacity: float = Field(..., gt=0, le=100)
    minimum_temperature: float = Field(..., ge=-50, le=30)
    maximum_temperature: float = Field(..., ge=-40, le=40)
    current_temperature: Optional[float] = None
    target_temperature: Optional[float] = None
    rate_per_km: float = Field(default=45.0, gt=0)
    location: str = Field(default="Chennai Hub, TN", max_length=180)
    destination: str = Field(default="Bengaluru Cold Park, KA", max_length=180)


class TruckCreate(TruckBase):
    pass


class TruckUpdate(BaseModel):
    truck_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    registration_number: Optional[str] = Field(default=None, min_length=3, max_length=50)
    truck_type: Optional[str] = Field(default=None, max_length=100)
    reefer_unit: Optional[str] = Field(default=None, max_length=100)
    capacity: Optional[float] = Field(default=None, gt=0, le=100)
    minimum_temperature: Optional[float] = Field(default=None, ge=-50, le=30)
    maximum_temperature: Optional[float] = Field(default=None, ge=-40, le=40)
    current_temperature: Optional[float] = None
    target_temperature: Optional[float] = None
    rate_per_km: Optional[float] = Field(default=None, gt=0)
    location: Optional[str] = Field(default=None, max_length=180)
    destination: Optional[str] = Field(default=None, max_length=180)


class TruckAvailabilityUpdate(BaseModel):
    availability_status: str = Field(..., pattern="^(Available|In Transit|Maintenance|Unavailable|Alert)$")


class TruckVerificationUpdate(BaseModel):
    verification_status: str = Field(..., pattern="^(Verified|Rejected|Suspended|Pending)$")
    rejection_reason: Optional[str] = Field(default=None, max_length=255)


class TruckOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    truck_code: str
    owner_id: int
    owner_name: Optional[str] = None
    truck_name: str
    registration_number: str
    truck_type: str
    reefer_unit: str
    capacity: float
    minimum_temperature: float
    maximum_temperature: float
    current_temperature: float
    target_temperature: float
    humidity: float
    rate_per_km: float
    location: str
    destination: str
    current_latitude: float
    current_longitude: float
    route_progress: int
    rating: float
    trips_completed: int
    availability_status: str
    verification_status: str
    rejection_reason: Optional[str] = None
    created_at: datetime


# ---------------- BOOKINGS ----------------
class BookingCreate(BaseModel):
    truck_id: int
    pickup_location: str = Field(..., min_length=2, max_length=200)
    destination: str = Field(..., min_length=2, max_length=200)
    cargo_type: str = Field(..., min_length=2, max_length=150)
    cargo_weight: float = Field(..., gt=0)
    required_temperature: Optional[str] = Field(default=None, max_length=60)
    required_min_temp: Optional[float] = None
    required_max_temp: Optional[float] = None
    distance_km: float = Field(default=100.0, gt=0)
    pickup_date: str = Field(..., min_length=4, max_length=30)


class BookingStatusUpdate(BaseModel):
    booking_status: str = Field(..., pattern="^(Accepted|In Transit|Delivered|Rejected|Cancelled)$")


class BookingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    booking_code: str
    customer_id: int
    customer_name: Optional[str] = None
    truck_id: int
    truck_code: Optional[str] = None
    truck_name: Optional[str] = None
    owner_id: Optional[int] = None
    owner_name: Optional[str] = None
    pickup_location: str
    destination: str
    cargo_type: str
    cargo_weight: float
    required_temperature: str
    required_min_temp: Optional[float] = None
    required_max_temp: Optional[float] = None
    distance_km: float
    total_cost: float
    pickup_date: str
    booking_status: str
    current_temperature: Optional[float] = None
    progress_percent: int = 0
    eta: str = "Scheduled"
    delivery_id: Optional[int] = None
    created_at: datetime


# ---------------- DELIVERIES & TELEMETRY ----------------
class LocationHistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    delivery_id: int
    latitude: float
    longitude: float
    progress_percent: int
    source: str
    recorded_at: datetime


class TemperatureReadingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    delivery_id: int
    temperature: float
    humidity: Optional[float] = None
    reading_source: str
    status: str = "NORMAL"
    is_violation: bool
    recorded_at: datetime


class DeliveryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    booking_id: int
    booking_code: Optional[str] = None
    truck_id: Optional[int] = None
    truck_code: Optional[str] = None
    truck_name: Optional[str] = None
    cargo_type: Optional[str] = None
    pickup_location: Optional[str] = None
    destination: Optional[str] = None
    required_temperature: Optional[str] = None
    current_temperature: Optional[float] = None
    current_latitude: float
    current_longitude: float
    origin_latitude: float
    origin_longitude: float
    dest_latitude: float
    dest_longitude: float
    progress_percent: int
    delivery_status: str
    estimated_arrival: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    health_score: int = 100
    health_status: str = "NORMAL"
    telemetry_label: str = "DEMO / SIMULATED GPS & Sensor Telemetry"


class DeliveryLocationResponse(BaseModel):
    delivery_id: int
    current_latitude: float
    current_longitude: float
    progress_percent: int
    delivery_status: str
    estimated_arrival: Optional[str] = None
    health_score: int = 100
    health_status: str = "NORMAL"
    telemetry_source: str = "DEMO / SIMULATED GPS"
    history: List[LocationHistoryOut] = []


class DeliveryTemperatureResponse(BaseModel):
    delivery_id: int
    current_temperature: float
    required_temperature: str
    reading_source: str = "DEMO / SIMULATED Sensor"
    status: str = "NORMAL"
    is_violation: bool
    health_score: int = 100
    health_status: str = "NORMAL"
    readings: List[TemperatureReadingOut] = []


class ActivityLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: Optional[int] = None
    action: str
    entity_type: str
    entity_id: Optional[int] = None
    details: Optional[str] = None
    created_at: datetime


# ---------------- ALERTS ----------------
class AlertOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    alert_code: str
    delivery_id: Optional[int] = None
    booking_id: Optional[int] = None
    booking_code: Optional[str] = None
    truck_id: Optional[int] = None
    truck_code: Optional[str] = None
    truck_name: Optional[str] = None
    user_id: Optional[int] = None
    alert_type: str
    message: str
    severity: str
    is_read: bool
    is_resolved: bool
    created_at: datetime


# ---------------- DASHBOARDS ----------------
class CustomerDashboardStats(BaseModel):
    total_bookings: int
    active_deliveries: int
    completed_deliveries: int
    verified_trucks: int
    active_alerts: int
    avg_chamber_temp: float


class OwnerDashboardStats(BaseModel):
    total_trucks: int
    available_trucks: int
    pending_requests: int
    active_bookings: int
    completed_deliveries: int
    projected_revenue: float


class AdminDashboardStats(BaseModel):
    total_users: int
    total_trucks: int
    total_bookings: int
    active_deliveries: int
    pending_verifications: int
    temperature_alerts: int
    unresolved_alerts: int
