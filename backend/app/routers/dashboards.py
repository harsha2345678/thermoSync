from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.deps import require_roles
from app.models.models import Alert, Booking, Truck, User
from app.schemas.schemas import CustomerDashboardStats, OwnerDashboardStats

router = APIRouter(prefix="/api", tags=["Dashboards"])


@router.get("/customer/dashboard", response_model=CustomerDashboardStats)
def customer_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("customer", "admin")),
):
    bookings = db.query(Booking).filter(Booking.customer_id == current_user.id).all()
    active_deliveries = sum(1 for b in bookings if b.booking_status in ("In Transit", "Accepted"))
    completed_deliveries = sum(1 for b in bookings if b.booking_status == "Delivered")
    verified_trucks = db.query(Truck).filter(Truck.verification_status == "Verified").count()
    active_alerts = (
        db.query(Alert)
        .filter(Alert.user_id == current_user.id, Alert.is_resolved == False)  # noqa: E712
        .count()
    )
    trucks = db.query(Truck).filter(Truck.verification_status == "Verified").all()
    avg_temp = round(sum(t.current_temperature for t in trucks) / len(trucks), 1) if trucks else 0.0

    return CustomerDashboardStats(
        total_bookings=len(bookings),
        active_deliveries=active_deliveries,
        completed_deliveries=completed_deliveries,
        verified_trucks=verified_trucks,
        active_alerts=active_alerts,
        avg_chamber_temp=avg_temp,
    )


@router.get("/owner/dashboard", response_model=OwnerDashboardStats)
def owner_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("owner", "admin")),
):
    trucks = db.query(Truck).filter(Truck.owner_id == current_user.id).all()
    truck_ids = [t.id for t in trucks]
    available_trucks = sum(1 for t in trucks if t.availability_status == "Available")

    bookings = db.query(Booking).filter(Booking.truck_id.in_(truck_ids)).all() if truck_ids else []
    pending_requests = sum(1 for b in bookings if b.booking_status == "Pending")
    active_bookings = sum(1 for b in bookings if b.booking_status in ("Accepted", "In Transit"))
    completed_deliveries = sum(1 for b in bookings if b.booking_status == "Delivered")
    projected_revenue = sum(
        b.total_cost for b in bookings if b.booking_status not in ("Rejected", "Cancelled")
    )

    return OwnerDashboardStats(
        total_trucks=len(trucks),
        available_trucks=available_trucks,
        pending_requests=pending_requests,
        active_bookings=active_bookings,
        completed_deliveries=completed_deliveries,
        projected_revenue=round(projected_revenue, 2),
    )
