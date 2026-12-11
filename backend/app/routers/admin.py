from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.deps import require_roles
from app.models.models import Alert, Booking, Delivery, Truck, User
from app.routers.alerts import serialize_alert
from app.routers.bookings import serialize_booking
from app.routers.trucks import serialize_truck
from app.schemas.schemas import (
    AdminDashboardStats,
    AlertOut,
    BookingOut,
    TruckOut,
    TruckVerificationUpdate,
    UserOut,
    UserStatusUpdate,
)

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get("/dashboard", response_model=AdminDashboardStats)
def admin_dashboard(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    return AdminDashboardStats(
        total_users=db.query(User).count(),
        total_trucks=db.query(Truck).count(),
        total_bookings=db.query(Booking).count(),
        active_deliveries=db.query(Delivery).filter(Delivery.delivery_status == "In Transit").count(),
        pending_verifications=db.query(Truck).filter(Truck.verification_status == "Pending").count(),
        temperature_alerts=db.query(Alert).filter(Alert.alert_type.in_(["HIGH_TEMPERATURE", "LOW_TEMPERATURE"])).count(),
        unresolved_alerts=db.query(Alert).filter(Alert.is_resolved == False).count(),  # noqa: E712
    )


@router.get("/users", response_model=List[UserOut])
def admin_list_users(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    return db.query(User).order_by(User.id.desc()).all()


@router.patch("/users/{user_id}/status", response_model=UserOut)
def admin_update_user_status(
    user_id: int,
    payload: UserStatusUpdate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_roles("admin")),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if user.id == current_admin.id and payload.account_status == "Suspended":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot suspend your own admin account.",
        )

    user.account_status = payload.account_status
    db.commit()
    db.refresh(user)
    return user


@router.get("/trucks", response_model=List[TruckOut])
def admin_list_trucks(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    trucks = db.query(Truck).order_by(Truck.id.desc()).all()
    return [serialize_truck(t) for t in trucks]


@router.patch("/trucks/{truck_id}/verification", response_model=TruckOut)
def admin_verify_truck(
    truck_id: int,
    payload: TruckVerificationUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    truck = db.query(Truck).filter(Truck.id == truck_id).first()
    if not truck:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Truck not found")

    if payload.verification_status == "Rejected" and not payload.rejection_reason:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Rejection reason is required when rejecting a truck registration.",
        )

    truck.verification_status = payload.verification_status
    truck.rejection_reason = payload.rejection_reason
    if payload.verification_status == "Verified":
        truck.availability_status = "Available"
    elif payload.verification_status in ("Suspended", "Rejected"):
        truck.availability_status = payload.verification_status

    db.commit()
    db.refresh(truck)
    return serialize_truck(truck)


@router.get("/bookings", response_model=List[BookingOut])
def admin_list_bookings(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    bookings = db.query(Booking).order_by(Booking.id.desc()).all()
    return [serialize_booking(b) for b in bookings]


@router.get("/alerts", response_model=List[AlertOut])
def admin_list_alerts(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    alerts = db.query(Alert).order_by(Alert.id.desc()).all()
    return [serialize_alert(a) for a in alerts]
