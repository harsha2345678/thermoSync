from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.deps import get_current_user, require_roles
from app.models.models import Booking, Truck, User
from app.schemas.schemas import (
    TruckAvailabilityUpdate,
    TruckCreate,
    TruckOut,
    TruckUpdate,
)
from app.services.simulation import log_activity, resolve_coords

router = APIRouter(prefix="/api/trucks", tags=["Trucks"])


def serialize_truck(t: Truck) -> TruckOut:
    return TruckOut(
        id=t.id,
        truck_code=t.truck_code,
        owner_id=t.owner_id,
        owner_name=t.owner.company or t.owner.full_name if t.owner else "Partner Fleet",
        truck_name=t.truck_name,
        registration_number=t.registration_number,
        truck_type=t.truck_type,
        reefer_unit=t.reefer_unit,
        capacity=t.capacity,
        minimum_temperature=t.minimum_temperature,
        maximum_temperature=t.maximum_temperature,
        current_temperature=t.current_temperature,
        target_temperature=t.target_temperature,
        humidity=t.humidity,
        rate_per_km=t.rate_per_km,
        location=t.location,
        destination=t.destination,
        current_latitude=t.current_latitude,
        current_longitude=t.current_longitude,
        route_progress=t.route_progress,
        rating=t.rating,
        trips_completed=t.trips_completed,
        availability_status=t.availability_status,
        verification_status=t.verification_status,
        rejection_reason=t.rejection_reason,
        created_at=t.created_at,
    )


@router.get("", response_model=List[TruckOut])
def list_trucks(
    search: Optional[str] = Query(default=None),
    min_capacity: Optional[float] = Query(default=None),
    min_temp: Optional[float] = Query(default=None),
    max_temp: Optional[float] = Query(default=None),
    temp_band: Optional[str] = Query(default=None),
    available_only: bool = Query(default=False),
    mine_only: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Truck)

    if current_user.role == "owner" and mine_only:
        query = query.filter(Truck.owner_id == current_user.id)
    elif current_user.role == "customer":
        query = query.filter(Truck.verification_status == "Verified")

    if available_only:
        query = query.filter(Truck.availability_status == "Available")

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Truck.truck_name.ilike(term),
                Truck.location.ilike(term),
                Truck.truck_type.ilike(term),
                Truck.registration_number.ilike(term),
            )
        )

    if min_capacity is not None:
        query = query.filter(Truck.capacity >= min_capacity)
    if min_temp is not None:
        query = query.filter(Truck.minimum_temperature <= min_temp)
    if max_temp is not None:
        query = query.filter(Truck.maximum_temperature >= max_temp)

    if temp_band == "deep-freeze":
        query = query.filter(Truck.minimum_temperature <= -20)
    elif temp_band == "chiller":
        query = query.filter(Truck.maximum_temperature >= 2, Truck.minimum_temperature >= -5)

    trucks = query.order_by(Truck.id.desc()).all()
    return [serialize_truck(t) for t in trucks]


@router.get("/search", response_model=List[TruckOut])
def search_eligible_trucks(
    pickup_location: Optional[str] = Query(default=None),
    destination: Optional[str] = Query(default=None),
    min_capacity: Optional[float] = Query(default=None),
    req_min_temp: Optional[float] = Query(default=None),
    req_max_temp: Optional[float] = Query(default=None),
    pickup_date: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Intelligent truck matching: verified, available, capacity, thermal range, and no booking conflicts."""
    query = db.query(Truck).filter(
        Truck.verification_status == "Verified",
        Truck.availability_status == "Available",
    )
    if min_capacity is not None:
        query = query.filter(Truck.capacity >= min_capacity)
    if req_min_temp is not None:
        query = query.filter(Truck.minimum_temperature <= req_min_temp)
    if req_max_temp is not None:
        query = query.filter(Truck.maximum_temperature >= req_max_temp)
    if pickup_location:
        term = f"%{pickup_location.strip()}%"
        query = query.filter(or_(Truck.location.ilike(term), Truck.truck_name.ilike(term)))

    candidates = query.order_by(Truck.rating.desc()).all()
    eligible = []
    for t in candidates:
        conflict_q = db.query(Booking).filter(
            Booking.truck_id == t.id,
            Booking.booking_status.in_(["Accepted", "In Transit"]),
        )
        if pickup_date:
            conflict_q = conflict_q.filter(Booking.pickup_date == pickup_date)
        if conflict_q.first() is None:
            eligible.append(serialize_truck(t))
    return eligible


@router.get("/{truck_id}", response_model=TruckOut)
def get_truck(
    truck_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    truck = db.query(Truck).filter(Truck.id == truck_id).first()
    if not truck:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Truck not found")
    return serialize_truck(truck)


@router.post("", response_model=TruckOut, status_code=status.HTTP_201_CREATED)
def create_truck(
    payload: TruckCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("owner", "admin")),
):
    if payload.minimum_temperature >= payload.maximum_temperature:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="minimum_temperature must be lower than maximum_temperature.",
        )

    existing_plate = (
        db.query(Truck)
        .filter(Truck.registration_number == payload.registration_number.strip().upper())
        .first()
    )
    if existing_plate:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A truck with this registration number already exists.",
        )

    last_truck = db.query(Truck).order_by(Truck.id.desc()).first()
    next_code_num = (last_truck.id + 101) if last_truck else 101
    lat, lng = resolve_coords(payload.location)

    mid_temp = round((payload.minimum_temperature + payload.maximum_temperature) / 2.0, 1)
    truck = Truck(
        truck_code=f"TRK-{next_code_num}",
        owner_id=current_user.id,
        truck_name=payload.truck_name.strip(),
        registration_number=payload.registration_number.strip().upper(),
        truck_type=payload.truck_type,
        reefer_unit=payload.reefer_unit,
        capacity=payload.capacity,
        minimum_temperature=payload.minimum_temperature,
        maximum_temperature=payload.maximum_temperature,
        current_temperature=payload.current_temperature if payload.current_temperature is not None else mid_temp,
        target_temperature=payload.target_temperature if payload.target_temperature is not None else mid_temp,
        rate_per_km=payload.rate_per_km,
        location=payload.location,
        destination=payload.destination,
        current_latitude=lat,
        current_longitude=lng,
        availability_status="Pending Verification" if current_user.role == "owner" else "Available",
        verification_status="Pending" if current_user.role == "owner" else "Verified",
    )
    db.add(truck)
    db.flush()
    log_activity(
        db,
        user_id=current_user.id,
        action="TRUCK_REGISTERED",
        entity_type="Truck",
        entity_id=truck.id,
        details=f"Registered {truck.truck_code} ({truck.registration_number})",
    )
    db.commit()
    db.refresh(truck)
    return serialize_truck(truck)


@router.put("/{truck_id}", response_model=TruckOut)
def update_truck(
    truck_id: int,
    payload: TruckUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("owner", "admin")),
):
    truck = db.query(Truck).filter(Truck.id == truck_id).first()
    if not truck:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Truck not found")
    if current_user.role == "owner" and truck.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only edit your own trucks.")

    update_data = payload.model_dump(exclude_unset=True)
    new_min = update_data.get("minimum_temperature", truck.minimum_temperature)
    new_max = update_data.get("maximum_temperature", truck.maximum_temperature)
    if new_min >= new_max:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="minimum_temperature must be lower than maximum_temperature.",
        )

    for k, v in update_data.items():
        setattr(truck, k, v)

    db.commit()
    db.refresh(truck)
    return serialize_truck(truck)


@router.patch("/{truck_id}/availability", response_model=TruckOut)
def update_truck_availability(
    truck_id: int,
    payload: TruckAvailabilityUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("owner", "admin")),
):
    truck = db.query(Truck).filter(Truck.id == truck_id).first()
    if not truck:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Truck not found")
    if current_user.role == "owner" and truck.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only update your own trucks.")
    if truck.verification_status != "Verified" and payload.availability_status == "Available":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only verified trucks can be marked Available.",
        )

    truck.availability_status = payload.availability_status
    db.commit()
    db.refresh(truck)
    return serialize_truck(truck)
