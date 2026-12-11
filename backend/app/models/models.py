from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from app.core.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(180), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    phone = Column(String(30), nullable=True)
    company = Column(String(150), nullable=True)
    role = Column(String(30), nullable=False, default="customer", index=True)  # customer | owner | admin
    account_status = Column(String(30), nullable=False, default="Active", index=True)  # Active | Suspended | Pending Review
    fleet_size = Column(String(40), nullable=True)
    cargo_focus = Column(String(100), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    trucks = relationship("Truck", back_populates="owner", cascade="all, delete-orphan")
    bookings = relationship("Booking", back_populates="customer", cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="user")


class Truck(Base):
    __tablename__ = "trucks"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    truck_code = Column(String(20), unique=True, nullable=False, index=True)
    owner_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    truck_name = Column(String(120), nullable=False)
    registration_number = Column(String(50), unique=True, nullable=False, index=True)
    truck_type = Column(String(100), nullable=False, default="Multi-Temp Semi Reefer")
    reefer_unit = Column(String(100), nullable=False, default="Thermo King SLXi-400")
    capacity = Column(Float, nullable=False)  # in tons
    minimum_temperature = Column(Float, nullable=False)
    maximum_temperature = Column(Float, nullable=False)
    current_temperature = Column(Float, nullable=False, default=4.0)
    target_temperature = Column(Float, nullable=False, default=4.0)
    humidity = Column(Float, nullable=False, default=65.0)
    rate_per_km = Column(Float, nullable=False, default=40.0)
    location = Column(String(180), nullable=False, default="Chennai Hub, TN")
    destination = Column(String(180), nullable=False, default="Bengaluru Cold Park, KA")
    current_latitude = Column(Float, nullable=False, default=13.0827)
    current_longitude = Column(Float, nullable=False, default=80.2707)
    route_progress = Column(Integer, nullable=False, default=0)
    rating = Column(Float, nullable=False, default=5.0)
    trips_completed = Column(Integer, nullable=False, default=0)
    availability_status = Column(String(40), nullable=False, default="Available", index=True)
    verification_status = Column(String(40), nullable=False, default="Pending", index=True)  # Pending | Verified | Rejected | Suspended
    rejection_reason = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    owner = relationship("User", back_populates="trucks")
    bookings = relationship("Booking", back_populates="truck", cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="truck")


class Booking(Base):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    booking_code = Column(String(20), unique=True, nullable=False, index=True)
    customer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    truck_id = Column(Integer, ForeignKey("trucks.id", ondelete="CASCADE"), nullable=False, index=True)
    pickup_location = Column(String(200), nullable=False)
    destination = Column(String(200), nullable=False)
    cargo_type = Column(String(150), nullable=False)
    cargo_weight = Column(Float, nullable=False)
    required_temperature = Column(String(60), nullable=False)
    required_min_temp = Column(Float, nullable=True)
    required_max_temp = Column(Float, nullable=True)
    distance_km = Column(Float, nullable=False, default=100.0)
    total_cost = Column(Float, nullable=False, default=0.0)
    pickup_date = Column(String(30), nullable=False)
    booking_status = Column(String(40), nullable=False, default="Pending", index=True)  # Pending | Accepted | In Transit | Delivered | Rejected | Cancelled
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    customer = relationship("User", back_populates="bookings")
    truck = relationship("Truck", back_populates="bookings")
    delivery = relationship("Delivery", back_populates="booking", uselist=False, cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="booking")


class Delivery(Base):
    __tablename__ = "deliveries"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    booking_id = Column(Integer, ForeignKey("bookings.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    current_latitude = Column(Float, nullable=False, default=13.0827)
    current_longitude = Column(Float, nullable=False, default=80.2707)
    origin_latitude = Column(Float, nullable=False, default=13.0827)
    origin_longitude = Column(Float, nullable=False, default=80.2707)
    dest_latitude = Column(Float, nullable=False, default=12.9716)
    dest_longitude = Column(Float, nullable=False, default=77.5946)
    progress_percent = Column(Integer, nullable=False, default=0)
    delivery_status = Column(String(40), nullable=False, default="In Transit", index=True)  # Scheduled | In Transit | Delivered | Cancelled
    estimated_arrival = Column(String(80), nullable=True, default="Calculating...")
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    booking = relationship("Booking", back_populates="delivery")
    gps_tracking = relationship("GPSTracking", back_populates="delivery", cascade="all, delete-orphan")
    temperature_readings = relationship("TemperatureReading", back_populates="delivery", cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="delivery")


class GPSTracking(Base):
    __tablename__ = "gps_tracking"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    delivery_id = Column(Integer, ForeignKey("deliveries.id", ondelete="CASCADE"), nullable=False, index=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    progress_percent = Column(Integer, nullable=False, default=0)
    source = Column(String(50), nullable=False, default="DEMO / SIMULATED GPS")
    recorded_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    delivery = relationship("Delivery", back_populates="gps_tracking")

    __table_args__ = (
        Index("ix_gps_tracking_delivery_time", "delivery_id", "recorded_at"),
    )


LocationHistory = GPSTracking


class TemperatureReading(Base):
    __tablename__ = "temperature_readings"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    delivery_id = Column(Integer, ForeignKey("deliveries.id", ondelete="CASCADE"), nullable=False, index=True)
    temperature = Column(Float, nullable=False)
    humidity = Column(Float, nullable=True, default=65.0)
    reading_source = Column(String(60), nullable=False, default="DEMO / SIMULATED Sensor")
    status = Column(String(20), nullable=False, default="NORMAL")  # NORMAL | WARNING | CRITICAL
    is_violation = Column(Boolean, nullable=False, default=False)
    recorded_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    delivery = relationship("Delivery", back_populates="temperature_readings")

    __table_args__ = (
        Index("ix_temp_readings_delivery_time", "delivery_id", "recorded_at"),
    )


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    alert_code = Column(String(20), unique=True, nullable=False, index=True)
    delivery_id = Column(Integer, ForeignKey("deliveries.id", ondelete="SET NULL"), nullable=True, index=True)
    booking_id = Column(Integer, ForeignKey("bookings.id", ondelete="SET NULL"), nullable=True, index=True)
    truck_id = Column(Integer, ForeignKey("trucks.id", ondelete="SET NULL"), nullable=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    alert_type = Column(String(60), nullable=False, index=True)
    message = Column(Text, nullable=False)
    severity = Column(String(20), nullable=False, default="Info", index=True)  # Critical | Warning | Info
    is_read = Column(Boolean, nullable=False, default=False, index=True)
    is_resolved = Column(Boolean, nullable=False, default=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    delivery = relationship("Delivery", back_populates="alerts")
    booking = relationship("Booking", back_populates="alerts")
    truck = relationship("Truck", back_populates="alerts")
    user = relationship("User", back_populates="alerts")


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    action = Column(String(100), nullable=False, index=True)
    entity_type = Column(String(60), nullable=False)
    entity_id = Column(Integer, nullable=True)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
