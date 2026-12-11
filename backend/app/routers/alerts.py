from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.models import Alert, Truck, User
from app.schemas.schemas import AlertOut

router = APIRouter(prefix="/api/alerts", tags=["Alerts"])


def serialize_alert(a: Alert) -> AlertOut:
    return AlertOut(
        id=a.id,
        alert_code=a.alert_code,
        delivery_id=a.delivery_id,
        booking_id=a.booking_id,
        booking_code=a.booking.booking_code if a.booking else None,
        truck_id=a.truck_id,
        truck_code=a.truck.truck_code if a.truck else None,
        truck_name=a.truck.truck_name if a.truck else None,
        user_id=a.user_id,
        alert_type=a.alert_type,
        message=a.message,
        severity=a.severity,
        is_read=a.is_read,
        is_resolved=a.is_resolved,
        created_at=a.created_at,
    )


@router.get("", response_model=List[AlertOut])
def list_alerts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Alert)
    if current_user.role == "customer":
        query = query.filter(Alert.user_id == current_user.id)
    elif current_user.role == "owner":
        owner_truck_ids = [t.id for t in db.query(Truck.id).filter(Truck.owner_id == current_user.id).all()]
        query = query.filter(
            or_(Alert.truck_id.in_(owner_truck_ids), Alert.user_id == current_user.id)
        )

    alerts = query.order_by(Alert.id.desc()).all()
    return [serialize_alert(a) for a in alerts]


@router.patch("/{alert_id}/read", response_model=AlertOut)
def mark_alert_read(
    alert_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")
    if current_user.role == "customer" and alert.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    if current_user.role == "owner":
        if alert.truck and alert.truck.owner_id != current_user.id and alert.user_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    alert.is_read = True
    db.commit()
    db.refresh(alert)
    return serialize_alert(alert)


@router.patch("/{alert_id}/resolve", response_model=AlertOut)
def resolve_alert(
    alert_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")
    if current_user.role == "customer" and alert.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    if current_user.role == "owner":
        if alert.truck and alert.truck.owner_id != current_user.id and alert.user_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    alert.is_read = True
    alert.is_resolved = True
    db.commit()
    db.refresh(alert)
    return serialize_alert(alert)
