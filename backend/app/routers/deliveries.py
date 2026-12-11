from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.models import Alert, Booking, Delivery, GPSTracking, TemperatureReading, Truck, User
from app.routers.alerts import serialize_alert
from app.schemas.schemas import (
    AlertOut,
    DeliveryLocationResponse,
    DeliveryOut,
    DeliveryTemperatureResponse,
)
from app.services.simulation import compute_cold_chain_health_score, create_alert_if_needed

router = APIRouter(prefix="/api/deliveries", tags=["Deliveries & Telemetry"])


def _check_delivery_access(delivery: Delivery, current_user: User) -> None:
    if current_user.role == "admin":
        return
    booking = delivery.booking
    if current_user.role == "customer" and booking.customer_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    if current_user.role == "owner" and booking.truck.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")


def serialize_delivery(d: Delivery, db: Session) -> DeliveryOut:
    b = d.booking
    t = b.truck if b else None
    score, h_status = compute_cold_chain_health_score(db, d)
    return DeliveryOut(
        id=d.id,
        booking_id=d.booking_id,
        booking_code=b.booking_code if b else None,
        truck_id=t.id if t else None,
        truck_code=t.truck_code if t else None,
        truck_name=t.truck_name if t else None,
        cargo_type=b.cargo_type if b else None,
        pickup_location=b.pickup_location if b else None,
        destination=b.destination if b else None,
        required_temperature=b.required_temperature if b else None,
        current_temperature=t.current_temperature if t else None,
        current_latitude=d.current_latitude,
        current_longitude=d.current_longitude,
        origin_latitude=d.origin_latitude,
        origin_longitude=d.origin_longitude,
        dest_latitude=d.dest_latitude,
        dest_longitude=d.dest_longitude,
        progress_percent=d.progress_percent,
        delivery_status=d.delivery_status,
        estimated_arrival=d.estimated_arrival,
        started_at=d.started_at,
        completed_at=d.completed_at,
        health_score=score,
        health_status=h_status,
    )


@router.get("", response_model=List[DeliveryOut])
def list_deliveries(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Delivery).join(Booking)
    if current_user.role == "customer":
        query = query.filter(Booking.customer_id == current_user.id)
    elif current_user.role == "owner":
        query = query.join(Truck).filter(Truck.owner_id == current_user.id)

    deliveries = query.order_by(Delivery.id.desc()).all()
    return [serialize_delivery(d, db) for d in deliveries]


@router.get("/{delivery_id}", response_model=DeliveryOut)
def get_delivery(
    delivery_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    delivery = db.query(Delivery).filter(Delivery.id == delivery_id).first()
    if not delivery:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Delivery not found")
    _check_delivery_access(delivery, current_user)
    return serialize_delivery(delivery, db)


@router.get("/{delivery_id}/tracking", response_model=DeliveryLocationResponse)
@router.get("/{delivery_id}/location", response_model=DeliveryLocationResponse)
def get_delivery_location(
    delivery_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    delivery = db.query(Delivery).filter(Delivery.id == delivery_id).first()
    if not delivery:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Delivery not found")
    _check_delivery_access(delivery, current_user)

    history = (
        db.query(GPSTracking)
        .filter(GPSTracking.delivery_id == delivery.id)
        .order_by(GPSTracking.recorded_at.desc())
        .limit(30)
        .all()
    )
    score, h_status = compute_cold_chain_health_score(db, delivery)
    return DeliveryLocationResponse(
        delivery_id=delivery.id,
        current_latitude=delivery.current_latitude,
        current_longitude=delivery.current_longitude,
        progress_percent=delivery.progress_percent,
        delivery_status=delivery.delivery_status,
        estimated_arrival=delivery.estimated_arrival,
        health_score=score,
        health_status=h_status,
        history=list(reversed(history)),
    )


@router.get("/{delivery_id}/temperature", response_model=DeliveryTemperatureResponse)
def get_delivery_temperature(
    delivery_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    delivery = db.query(Delivery).filter(Delivery.id == delivery_id).first()
    if not delivery:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Delivery not found")
    _check_delivery_access(delivery, current_user)

    readings = (
        db.query(TemperatureReading)
        .filter(TemperatureReading.delivery_id == delivery.id)
        .order_by(TemperatureReading.recorded_at.desc())
        .limit(40)
        .all()
    )
    latest_temp = (
        readings[0].temperature
        if readings
        else (delivery.booking.truck.current_temperature if delivery.booking and delivery.booking.truck else 0.0)
    )
    t_status = readings[0].status if readings else "NORMAL"
    is_violation = readings[0].is_violation if readings else False
    score, h_status = compute_cold_chain_health_score(db, delivery)
    return DeliveryTemperatureResponse(
        delivery_id=delivery.id,
        current_temperature=latest_temp,
        required_temperature=delivery.booking.required_temperature if delivery.booking else "N/A",
        status=t_status,
        is_violation=is_violation,
        health_score=score,
        health_status=h_status,
        readings=list(reversed(readings)),
    )


@router.get("/{delivery_id}/alerts", response_model=List[AlertOut])
def get_delivery_alerts(
    delivery_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    delivery = db.query(Delivery).filter(Delivery.id == delivery_id).first()
    if not delivery:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Delivery not found")
    _check_delivery_access(delivery, current_user)
    alerts = (
        db.query(Alert)
        .filter(Alert.delivery_id == delivery.id)
        .order_by(Alert.id.desc())
        .all()
    )
    return [serialize_alert(a) for a in alerts]


@router.post("/{delivery_id}/simulate-excursion", response_model=DeliveryTemperatureResponse)
def trigger_controlled_excursion(
    delivery_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Controlled demo scenario: simulate a thermal excursion to test alert generation."""
    delivery = db.query(Delivery).filter(Delivery.id == delivery_id).first()
    if not delivery:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Delivery not found")
    _check_delivery_access(delivery, current_user)
    booking = delivery.booking
    truck = booking.truck if booking else None
    if not booking or not truck:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Delivery has no active truck")

    excursion_temp = round((booking.required_max_temp or truck.maximum_temperature) + 3.5, 1)
    truck.current_temperature = excursion_temp
    truck.availability_status = "Alert"

    db.add(
        TemperatureReading(
            delivery_id=delivery.id,
            temperature=excursion_temp,
            humidity=truck.humidity,
            reading_source="DEMO / SIMULATED Sensor",
            status="CRITICAL",
            is_violation=True,
        )
    )
    create_alert_if_needed(
        db,
        alert_type="HIGH_TEMPERATURE",
        message=f"Simulated excursion: chamber temperature rose to {excursion_temp:+.1f}°C (DEMO / SIMULATED)",
        severity="Critical",
        delivery_id=delivery.id,
        booking_id=booking.id,
        truck_id=truck.id,
        user_id=booking.customer_id,
        dedupe_ongoing_delivery=True,
    )
    db.commit()
    return get_delivery_temperature(delivery_id, db, current_user)
