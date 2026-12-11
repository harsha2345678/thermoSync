from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.deps import get_current_user, require_roles
from app.models.models import Booking, Delivery, GPSTracking, TemperatureReading, Truck, User
from app.schemas.schemas import BookingCreate, BookingOut, BookingStatusUpdate
from app.services.simulation import create_alert_if_needed, log_activity, parse_temp_range, resolve_coords

router = APIRouter(prefix="/api/bookings", tags=["Bookings"])

VALID_TRANSITIONS = {
    "Pending": {"Accepted", "In Transit", "Rejected", "Cancelled"},
    "Accepted": {"In Transit", "Cancelled"},
    "In Transit": {"Delivered"},
    "Delivered": set(),
    "Rejected": set(),
    "Cancelled": set(),
}


def serialize_booking(b: Booking) -> BookingOut:
    truck = b.truck
    customer = b.customer
    delivery = b.delivery
    eta = "Scheduled"
    progress = 0
    if delivery:
        progress = delivery.progress_percent
        eta = delivery.estimated_arrival or "In Transit"
    elif b.booking_status == "Delivered":
        progress = 100
        eta = "Completed"
    elif b.booking_status in ("Rejected", "Cancelled"):
        eta = "Cancelled"

    return BookingOut(
        id=b.id,
        booking_code=b.booking_code,
        customer_id=b.customer_id,
        customer_name=(customer.company or customer.full_name) if customer else "Shipper",
        truck_id=b.truck_id,
        truck_code=truck.truck_code if truck else None,
        truck_name=truck.truck_name if truck else "Reefer",
        owner_id=truck.owner_id if truck else None,
        owner_name=(truck.owner.company or truck.owner.full_name) if truck and truck.owner else "Fleet",
        pickup_location=b.pickup_location,
        destination=b.destination,
        cargo_type=b.cargo_type,
        cargo_weight=b.cargo_weight,
        required_temperature=b.required_temperature,
        required_min_temp=b.required_min_temp,
        required_max_temp=b.required_max_temp,
        distance_km=b.distance_km,
        total_cost=b.total_cost,
        pickup_date=b.pickup_date,
        booking_status=b.booking_status,
        current_temperature=truck.current_temperature if truck else None,
        progress_percent=progress,
        eta=eta,
        delivery_id=delivery.id if delivery else None,
        created_at=b.created_at,
    )


@router.get("", response_model=List[BookingOut])
def list_bookings(
    status_filter: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Booking)
    if current_user.role == "customer":
        query = query.filter(Booking.customer_id == current_user.id)
    elif current_user.role == "owner":
        query = query.join(Truck).filter(Truck.owner_id == current_user.id)

    if status_filter and status_filter != "All":
        query = query.filter(Booking.booking_status == status_filter)

    bookings = query.order_by(Booking.id.desc()).all()
    return [serialize_booking(b) for b in bookings]


@router.get("/my", response_model=List[BookingOut])
def list_my_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    bookings = (
        db.query(Booking)
        .filter(Booking.customer_id == current_user.id)
        .order_by(Booking.id.desc())
        .all()
    )
    return [serialize_booking(b) for b in bookings]


@router.post("", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def create_booking(
    payload: BookingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("customer", "admin")),
):
    # Lock truck row inside transaction to prevent double-booking races
    truck = db.query(Truck).filter(Truck.id == payload.truck_id).with_for_update().first()
    if not truck:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selected truck not found.")
    if truck.verification_status != "Verified":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Selected truck is not verified yet.",
        )
    if truck.availability_status != "Available":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Truck is currently '{truck.availability_status}' and unavailable for new bookings.",
        )
    if payload.cargo_weight > truck.capacity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cargo weight ({payload.cargo_weight}T) exceeds truck capacity ({truck.capacity}T).",
        )

    conflict = (
        db.query(Booking)
        .filter(
            Booking.truck_id == truck.id,
            Booking.pickup_date == payload.pickup_date,
            Booking.booking_status.in_(["Accepted", "In Transit"]),
        )
        .first()
    )
    if conflict:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Truck already has an active booking on {payload.pickup_date}.",
        )

    req_temp_str = payload.required_temperature or f"{truck.minimum_temperature}°C to {truck.maximum_temperature}°C"
    min_t, max_t = parse_temp_range(req_temp_str, truck.minimum_temperature, truck.maximum_temperature)
    if payload.required_min_temp is not None:
        min_t = payload.required_min_temp
    if payload.required_max_temp is not None:
        max_t = payload.required_max_temp

    if min_t < truck.minimum_temperature or max_t > truck.maximum_temperature:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Requested temperature ({min_t}°C to {max_t}°C) is outside truck capability ({truck.minimum_temperature}°C to {truck.maximum_temperature}°C).",
        )

    last_booking = db.query(Booking).order_by(Booking.id.desc()).first()
    next_code_num = (last_booking.id + 9044) if last_booking else 9044
    total_cost = round(payload.distance_km * truck.rate_per_km, 2)

    booking = Booking(
        booking_code=f"BK-{next_code_num}",
        customer_id=current_user.id,
        truck_id=truck.id,
        pickup_location=payload.pickup_location.strip(),
        destination=payload.destination.strip(),
        cargo_type=payload.cargo_type.strip(),
        cargo_weight=payload.cargo_weight,
        required_temperature=req_temp_str,
        required_min_temp=min_t,
        required_max_temp=max_t,
        distance_km=payload.distance_km,
        total_cost=total_cost,
        pickup_date=payload.pickup_date,
        booking_status="Pending",
    )
    db.add(booking)
    db.flush()

    create_alert_if_needed(
        db,
        alert_type="NEW_BOOKING_REQUEST",
        message=f"New booking request {booking.booking_code} for {truck.truck_name} ({booking.cargo_type}).",
        severity="Info",
        booking_id=booking.id,
        truck_id=truck.id,
        user_id=truck.owner_id,
    )
    log_activity(
        db,
        user_id=current_user.id,
        action="BOOKING_CREATED",
        entity_type="Booking",
        entity_id=booking.id,
        details=f"Created {booking.booking_code} for {truck.truck_code}",
    )

    db.commit()
    db.refresh(booking)
    return serialize_booking(booking)


@router.get("/{booking_id}", response_model=BookingOut)
def get_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
    if current_user.role == "customer" and booking.customer_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    if current_user.role == "owner" and booking.truck.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    return serialize_booking(booking)


@router.patch("/{booking_id}/status", response_model=BookingOut)
def update_booking_status(
    booking_id: int,
    payload: BookingStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("owner", "admin")),
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")

    truck = booking.truck
    if current_user.role == "owner" and truck.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only manage bookings for your own trucks.")

    new_status = payload.booking_status
    allowed_next = VALID_TRANSITIONS.get(booking.booking_status, set())
    if new_status not in allowed_next:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid status transition from '{booking.booking_status}' to '{new_status}'.",
        )

    now = datetime.now(timezone.utc)
    booking.booking_status = new_status

    if new_status in ("Accepted", "In Transit"):
        truck.availability_status = "In Transit"
        truck.location = booking.pickup_location
        truck.destination = booking.destination

        delivery = booking.delivery
        if not delivery:
            orig_lat, orig_lng = resolve_coords(booking.pickup_location)
            dest_lat, dest_lng = resolve_coords(booking.destination, default=(12.9716, 77.5946))
            delivery = Delivery(
                booking_id=booking.id,
                current_latitude=orig_lat,
                current_longitude=orig_lng,
                origin_latitude=orig_lat,
                origin_longitude=orig_lng,
                dest_latitude=dest_lat,
                dest_longitude=dest_lng,
                progress_percent=15 if new_status == "In Transit" else 0,
                delivery_status=new_status,
                estimated_arrival=f"{max(1, int(booking.distance_km / 55))}h 15m",
                started_at=now if new_status == "In Transit" else None,
            )
            db.add(delivery)
            db.flush()

            db.add(
                GPSTracking(
                    delivery_id=delivery.id,
                    latitude=orig_lat,
                    longitude=orig_lng,
                    progress_percent=delivery.progress_percent,
                    source="DEMO / SIMULATED GPS",
                )
            )
            db.add(
                TemperatureReading(
                    delivery_id=delivery.id,
                    temperature=truck.current_temperature,
                    humidity=truck.humidity,
                    reading_source="DEMO / SIMULATED Sensor",
                    status="NORMAL",
                    is_violation=False,
                )
            )
        else:
            delivery.delivery_status = new_status
            if new_status == "In Transit" and not delivery.started_at:
                delivery.started_at = now
                delivery.progress_percent = max(delivery.progress_percent, 15)

        create_alert_if_needed(
            db,
            alert_type="BOOKING_ACCEPTED",
            message=f"Booking {booking.booking_code} accepted by {truck.truck_name}.",
            severity="Info",
            delivery_id=delivery.id,
            booking_id=booking.id,
            truck_id=truck.id,
            user_id=booking.customer_id,
        )
        if new_status == "In Transit":
            create_alert_if_needed(
                db,
                alert_type="DELIVERY_STARTED",
                message=f"Delivery started for {booking.booking_code} ({booking.pickup_location} → {booking.destination}).",
                severity="Info",
                delivery_id=delivery.id,
                booking_id=booking.id,
                truck_id=truck.id,
                user_id=booking.customer_id,
            )

    elif new_status == "Delivered":
        truck.availability_status = "Available"
        truck.route_progress = 100
        truck.trips_completed = (truck.trips_completed or 0) + 1
        if booking.delivery:
            booking.delivery.delivery_status = "Delivered"
            booking.delivery.progress_percent = 100
            booking.delivery.estimated_arrival = "Completed"
            booking.delivery.completed_at = now
        create_alert_if_needed(
            db,
            alert_type="DELIVERY_COMPLETED",
            message=f"Delivery completed for {booking.booking_code} at {booking.destination}.",
            severity="Info",
            delivery_id=booking.delivery.id if booking.delivery else None,
            booking_id=booking.id,
            truck_id=truck.id,
            user_id=booking.customer_id,
        )

    elif new_status == "Rejected":
        if truck.availability_status == "In Transit":
            truck.availability_status = "Available"
        create_alert_if_needed(
            db,
            alert_type="BOOKING_REJECTED",
            message=f"Booking {booking.booking_code} was declined by {truck.truck_name} operator.",
            severity="Warning",
            booking_id=booking.id,
            truck_id=truck.id,
            user_id=booking.customer_id,
        )

    db.commit()
    db.refresh(booking)
    return serialize_booking(booking)


@router.patch("/{booking_id}/cancel", response_model=BookingOut)
def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("customer", "admin")),
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
    if current_user.role == "customer" and booking.customer_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only cancel your own bookings.")
    if booking.booking_status not in ("Pending", "Accepted"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot cancel a booking that is already '{booking.booking_status}'.",
        )

    booking.booking_status = "Cancelled"
    if booking.delivery:
        booking.delivery.delivery_status = "Cancelled"
    if booking.truck and booking.truck.availability_status == "In Transit":
        booking.truck.availability_status = "Available"

    db.commit()
    db.refresh(booking)
    return serialize_booking(booking)
