import random
import re
from datetime import datetime, timezone
from typing import Optional, Tuple
from sqlalchemy.orm import Session

from app.models.models import (
    ActivityLog,
    Alert,
    Booking,
    Delivery,
    GPSTracking,
    TemperatureReading,
    Truck,
)

# Realistic hub coordinates for simulated Indian cold-chain corridors
CITY_COORDS = {
    "chennai": (13.0827, 80.2707),
    "ennore": (13.2146, 80.3203),
    "kanchipuram": (12.8342, 79.7036),
    "sriperumbudur": (12.9675, 79.9419),
    "bengaluru": (12.9716, 77.5946),
    "bangalore": (12.9716, 77.5946),
    "krishnagiri": (12.5186, 78.2137),
    "hyderabad": (17.3850, 78.4867),
    "pune": (18.5204, 73.8567),
    "mumbai": (19.0760, 72.8777),
    "nhava sheva": (18.9499, 72.9512),
    "ahmedabad": (23.0225, 72.5714),
    "surat": (21.1702, 72.8311),
    "delhi": (28.6139, 77.2090),
    "kolkata": (22.5726, 88.3639),
}


def resolve_coords(location_name: str, default: Tuple[float, float] = (13.0827, 80.2707)) -> Tuple[float, float]:
    """Resolve a hub name to approximate lat/lng coordinates for simulation."""
    lower = (location_name or "").lower()
    for city, coords in CITY_COORDS.items():
        if city in lower:
            return coords
    # Deterministic slight offset for unknown hubs so routes remain distinct
    h = abs(hash(lower)) % 100
    return (round(default[0] + (h - 50) * 0.02, 4), round(default[1] + (h - 50) * 0.02, 4))


def parse_temp_range(temp_str: Optional[str], fallback_min: float, fallback_max: float) -> Tuple[float, float]:
    """Extract min and max numeric thresholds from strings like '2°C to 6°C'."""
    if temp_str:
        nums = re.findall(r"-?\d+(?:\.\d+)?", temp_str)
        if len(nums) >= 2:
            a, b = float(nums[0]), float(nums[1])
            return (min(a, b), max(a, b))
    return (fallback_min, fallback_max)


def next_alert_code(db: Session) -> str:
    last = db.query(Alert).order_by(Alert.id.desc()).first()
    next_num = (last.id + 301) if last else 301
    return f"ALT-{next_num}"


def create_alert_if_needed(
    db: Session,
    *,
    alert_type: str,
    message: str,
    severity: str,
    delivery_id: Optional[int] = None,
    booking_id: Optional[int] = None,
    truck_id: Optional[int] = None,
    user_id: Optional[int] = None,
    dedupe_ongoing_delivery: bool = False,
) -> Optional[Alert]:
    """Create an alert in DB; optionally deduplicate ongoing unresolved alerts for the same delivery."""
    if dedupe_ongoing_delivery and delivery_id is not None:
        existing = (
            db.query(Alert)
            .filter(
                Alert.delivery_id == delivery_id,
                Alert.alert_type == alert_type,
                Alert.is_resolved == False,  # noqa: E712
            )
            .first()
        )
        if existing:
            return None

    alert = Alert(
        alert_code=next_alert_code(db),
        delivery_id=delivery_id,
        booking_id=booking_id,
        truck_id=truck_id,
        user_id=user_id,
        alert_type=alert_type,
        message=message,
        severity=severity,
        is_read=False,
        is_resolved=False,
    )
    db.add(alert)
    db.flush()
    return alert


def log_activity(
    db: Session,
    *,
    user_id: Optional[int],
    action: str,
    entity_type: str,
    entity_id: Optional[int] = None,
    details: Optional[str] = None,
) -> None:
    """Persist an audit log entry in activity_logs."""
    db.add(
        ActivityLog(
            user_id=user_id,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            details=details,
        )
    )


def classify_temp_status(temp: float, min_req: float, max_req: float) -> Tuple[str, bool]:
    """Return (NORMAL | WARNING | CRITICAL, is_violation) for a temperature reading."""
    if temp < min_req or temp > max_req:
        return ("CRITICAL", True)
    margin = 0.8
    if temp <= min_req + margin or temp >= max_req - margin:
        return ("WARNING", False)
    return ("NORMAL", False)


def compute_cold_chain_health_score(db: Session, delivery: Delivery) -> Tuple[int, str]:
    """
    Documented Cold-Chain Health Score formula (0-100):
    - Temperature Compliance (50%): 50 * (non-violation readings / total readings)
    - GPS Tracking Continuity (25%): 25 if GPS points recorded >= 1 (15 if 0 while scheduled)
    - Delivery Timeliness (25%): 25 if Delivered or In Transit without critical unresolved alerts, else 15
    """
    readings = (
        db.query(TemperatureReading)
        .filter(TemperatureReading.delivery_id == delivery.id)
        .all()
    )
    if readings:
        compliant = sum(1 for r in readings if not r.is_violation)
        temp_score = 50.0 * (compliant / len(readings))
    else:
        temp_score = 50.0

    gps_count = db.query(GPSTracking).filter(GPSTracking.delivery_id == delivery.id).count()
    gps_score = 25.0 if gps_count > 0 else 15.0

    unresolved_critical = (
        db.query(Alert)
        .filter(
            Alert.delivery_id == delivery.id,
            Alert.severity == "Critical",
            Alert.is_resolved == False,  # noqa: E712
        )
        .count()
    )
    timeliness_score = 25.0 if unresolved_critical == 0 else 15.0

    total = max(0, min(100, int(round(temp_score + gps_score + timeliness_score))))
    status = "NORMAL" if total >= 80 else ("WARNING" if total >= 60 else "CRITICAL")
    return total, status


def step_simulation(db: Session) -> int:
    """
    Advance simulated GPS and temperature telemetry for all active ('In Transit') deliveries.
    Returns the number of active deliveries updated.
    """
    active_deliveries = (
        db.query(Delivery)
        .filter(Delivery.delivery_status == "In Transit")
        .all()
    )
    if not active_deliveries:
        return 0

    updated_count = 0
    for delivery in active_deliveries:
        booking: Booking = delivery.booking
        truck: Truck = booking.truck if booking else None
        if not booking or not truck:
            continue

        # 1. GPS Simulation: smooth linear interpolation from origin to destination
        step_inc = random.choice([1, 2])
        new_progress = min(99, delivery.progress_percent + step_inc)
        fraction = new_progress / 100.0

        # Add tiny realistic highway jitter (0.0005 deg ~ 50m) without jumping randomly
        lat = round(
            delivery.origin_latitude
            + (delivery.dest_latitude - delivery.origin_latitude) * fraction
            + random.uniform(-0.0004, 0.0004),
            4,
        )
        lng = round(
            delivery.origin_longitude
            + (delivery.dest_longitude - delivery.origin_longitude) * fraction
            + random.uniform(-0.0004, 0.0004),
            4,
        )

        delivery.progress_percent = new_progress
        delivery.current_latitude = lat
        delivery.current_longitude = lng

        remaining_km = max(1.0, booking.distance_km * (1.0 - fraction))
        eta_hours = remaining_km / 55.0  # ~55 km/h avg highway speed
        hrs = int(eta_hours)
        mins = int((eta_hours - hrs) * 60)
        delivery.estimated_arrival = f"{hrs}h {mins}m" if hrs > 0 else f"{max(5, mins)}m"

        truck.current_latitude = lat
        truck.current_longitude = lng
        truck.route_progress = new_progress

        db.add(
            GPSTracking(
                delivery_id=delivery.id,
                latitude=lat,
                longitude=lng,
                progress_percent=new_progress,
                source="DEMO / SIMULATED GPS",
            )
        )

        # 2. Temperature Simulation
        min_req, max_req = parse_temp_range(
            booking.required_temperature,
            truck.minimum_temperature,
            truck.maximum_temperature,
        )
        if booking.required_min_temp is not None:
            min_req = booking.required_min_temp
        if booking.required_max_temp is not None:
            max_req = booking.required_max_temp

        target_mid = (min_req + max_req) / 2.0
        # Gentle drift toward target + small sensor noise
        drift = (target_mid - truck.current_temperature) * 0.15
        noise = random.uniform(-0.45, 0.45)
        next_temp = round(truck.current_temperature + drift + noise, 1)
        next_humidity = round(max(40.0, min(90.0, truck.humidity + random.uniform(-1.0, 1.0))), 1)

        is_high = next_temp > max_req
        is_low = next_temp < min_req
        temp_status, is_violation = classify_temp_status(next_temp, min_req, max_req)

        truck.current_temperature = next_temp
        truck.humidity = next_humidity
        truck.availability_status = "Alert" if is_violation else "In Transit"

        db.add(
            TemperatureReading(
                delivery_id=delivery.id,
                temperature=next_temp,
                humidity=next_humidity,
                reading_source="DEMO / SIMULATED Sensor",
                status=temp_status,
                is_violation=is_violation,
            )
        )

        if is_high:
            create_alert_if_needed(
                db,
                alert_type="HIGH_TEMPERATURE",
                message=f"Simulated chamber temperature rose to {next_temp:+.1f}°C (Max allowed: {max_req:+.1f}°C)",
                severity="Critical",
                delivery_id=delivery.id,
                booking_id=booking.id,
                truck_id=truck.id,
                user_id=booking.customer_id,
                dedupe_ongoing_delivery=True,
            )
        elif is_low:
            create_alert_if_needed(
                db,
                alert_type="LOW_TEMPERATURE",
                message=f"Simulated chamber temperature dropped to {next_temp:+.1f}°C (Min allowed: {min_req:+.1f}°C)",
                severity="Critical",
                delivery_id=delivery.id,
                booking_id=booking.id,
                truck_id=truck.id,
                user_id=booking.customer_id,
                dedupe_ongoing_delivery=True,
            )

        updated_count += 1

    db.commit()
    return updated_count
