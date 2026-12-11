from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from app.core.security import hash_password
from app.models.models import (
    Alert,
    Booking,
    Delivery,
    LocationHistory,
    TemperatureReading,
    Truck,
    User,
)


def seed_initial_data(db: Session) -> None:
    """Seed realistic initial ThermoSync data if the database is empty."""
    if db.query(User).count() > 0:
        return

    demo_pw = hash_password("Demo@1234")
    admin_pw = hash_password("Admin@1234")

    cust1 = User(
        full_name="Ananya Sharma",
        email="customer@thermosync.demo",
        password_hash=demo_pw,
        phone="+91-98400-11223",
        company="FreshHarvest Exports",
        role="customer",
        account_status="Active",
        cargo_focus="Pharmaceuticals",
    )
    owner1 = User(
        full_name="Vikramaditya Rao",
        email="owner@thermosync.demo",
        password_hash=demo_pw,
        phone="+91-98401-44556",
        company="ArcticLine Logistics",
        role="owner",
        account_status="Active",
        fleet_size="6-20",
    )
    owner2 = User(
        full_name="Meera Nair",
        email="meera@glacierfreight.in",
        password_hash=demo_pw,
        phone="+91-98200-77889",
        company="GlacierFreight India",
        role="owner",
        account_status="Active",
        fleet_size="20+",
    )
    owner3 = User(
        full_name="Rohan Desai",
        email="rohan@blueice.in",
        password_hash=demo_pw,
        phone="+91-98980-33445",
        company="BlueIce Carriers",
        role="owner",
        account_status="Pending Review",
        fleet_size="1-5",
    )
    admin1 = User(
        full_name="Karthik Subramanian",
        email="admin@thermosync.demo",
        password_hash=admin_pw,
        phone="+91-98400-99000",
        company="ThermoSync Ops HQ",
        role="admin",
        account_status="Active",
    )

    db.add_all([cust1, owner1, owner2, owner3, admin1])
    db.flush()

    trk1 = Truck(
        truck_code="TRK-101",
        owner_id=owner1.id,
        truck_name="CryoHaul X-900",
        registration_number="TN-01-AB-4821",
        truck_type="Multi-Temp Semi Reefer",
        reefer_unit="Thermo King SLXi-400",
        capacity=20.0,
        minimum_temperature=-25.0,
        maximum_temperature=8.0,
        current_temperature=-18.4,
        target_temperature=-18.0,
        humidity=62.0,
        rate_per_km=48.0,
        location="Chennai Hub, TN",
        destination="Bengaluru Cold Park, KA",
        current_latitude=13.0827,
        current_longitude=80.2707,
        route_progress=0,
        rating=4.9,
        trips_completed=142,
        availability_status="Available",
        verification_status="Verified",
    )
    trk2 = Truck(
        truck_code="TRK-102",
        owner_id=owner1.id,
        truck_name="FrostRunner 450",
        registration_number="KA-05-MC-9104",
        truck_type="Chiller Box Truck",
        reefer_unit="Carrier Supra 1150",
        capacity=8.0,
        minimum_temperature=-5.0,
        maximum_temperature=15.0,
        current_temperature=3.2,
        target_temperature=4.0,
        humidity=71.0,
        rate_per_km=32.0,
        location="Krishnagiri Corridor, TN",
        destination="Hyderabad Pharma Zone, TS",
        current_latitude=12.5186,
        current_longitude=78.2137,
        route_progress=64,
        rating=4.8,
        trips_completed=98,
        availability_status="In Transit",
        verification_status="Verified",
    )
    trk3 = Truck(
        truck_code="TRK-103",
        owner_id=owner2.id,
        truck_name="PolarExpress 720",
        registration_number="MH-12-PQ-3319",
        truck_type="Deep-Freeze Container",
        reefer_unit="Thermo King Advancer A-500",
        capacity=24.0,
        minimum_temperature=-30.0,
        maximum_temperature=0.0,
        current_temperature=-22.1,
        target_temperature=-22.0,
        humidity=58.0,
        rate_per_km=54.0,
        location="Pune Agro Terminal, MH",
        destination="Mumbai Nhava Sheva Port, MH",
        current_latitude=18.5204,
        current_longitude=73.8567,
        route_progress=0,
        rating=4.95,
        trips_completed=215,
        availability_status="Available",
        verification_status="Verified",
    )
    trk4 = Truck(
        truck_code="TRK-104",
        owner_id=owner2.id,
        truck_name="ChillVan Sprinter 220",
        registration_number="TN-09-DE-7740",
        truck_type="Last-Mile Refrigerated Van",
        reefer_unit="Carrier Xarios 350",
        capacity=3.5,
        minimum_temperature=0.0,
        maximum_temperature=12.0,
        current_temperature=7.8,
        target_temperature=4.0,
        humidity=79.0,
        rate_per_km=22.0,
        location="Sriperumbudur Industrial Belt, TN",
        destination="Chennai Airport Cargo, TN",
        current_latitude=12.9675,
        current_longitude=79.9419,
        route_progress=82,
        rating=4.6,
        trips_completed=64,
        availability_status="Alert",
        verification_status="Verified",
    )
    trk5 = Truck(
        truck_code="TRK-105",
        owner_id=owner3.id,
        truck_name="NordicStar Heavy 880",
        registration_number="GJ-01-XY-5590",
        truck_type="Pharma-Grade Reefer",
        reefer_unit="Thermo King T-1200R",
        capacity=16.0,
        minimum_temperature=-20.0,
        maximum_temperature=25.0,
        current_temperature=2.1,
        target_temperature=2.0,
        humidity=55.0,
        rate_per_km=45.0,
        location="Ahmedabad Biotech Park, GJ",
        destination="Surat Logistics Hub, GJ",
        current_latitude=23.0225,
        current_longitude=72.5714,
        route_progress=0,
        rating=4.7,
        trips_completed=31,
        availability_status="Pending Verification",
        verification_status="Pending",
    )
    db.add_all([trk1, trk2, trk3, trk4, trk5])
    db.flush()

    now = datetime.now(timezone.utc)

    bk1 = Booking(
        booking_code="BK-9041",
        customer_id=cust1.id,
        truck_id=trk2.id,
        pickup_location="Chennai Port Cold Storage",
        destination="Hyderabad Pharma Zone",
        cargo_type="Biologics & Vaccines",
        cargo_weight=6.5,
        required_temperature="2°C to 6°C",
        required_min_temp=2.0,
        required_max_temp=6.0,
        distance_km=625.0,
        total_cost=20000.0,
        pickup_date="2026-12-09",
        booking_status="In Transit",
    )
    bk2 = Booking(
        booking_code="BK-9042",
        customer_id=cust1.id,
        truck_id=trk4.id,
        pickup_location="Kanchipuram Dairy Co-op",
        destination="Chennai Airport Cargo",
        cargo_type="Fresh Dairy & Artisanal Cheese",
        cargo_weight=2.8,
        required_temperature="2°C to 5°C",
        required_min_temp=2.0,
        required_max_temp=5.0,
        distance_km=74.0,
        total_cost=1628.0,
        pickup_date="2026-12-09",
        booking_status="In Transit",
    )
    bk3 = Booking(
        booking_code="BK-9043",
        customer_id=cust1.id,
        truck_id=trk1.id,
        pickup_location="Ennore Cold Terminal",
        destination="Bengaluru Cold Park",
        cargo_type="Frozen Marine Seafood",
        cargo_weight=18.0,
        required_temperature="-20°C to -16°C",
        required_min_temp=-20.0,
        required_max_temp=-16.0,
        distance_km=345.0,
        total_cost=16560.0,
        pickup_date="2026-12-11",
        booking_status="Pending",
    )
    bk4 = Booking(
        booking_code="BK-9038",
        customer_id=cust1.id,
        truck_id=trk3.id,
        pickup_location="Pune Agro Terminal",
        destination="Mumbai Nhava Sheva Port",
        cargo_type="Frozen Berry Concentrate",
        cargo_weight=21.0,
        required_temperature="-24°C to -20°C",
        required_min_temp=-24.0,
        required_max_temp=-20.0,
        distance_km=152.0,
        total_cost=8208.0,
        pickup_date="2026-12-05",
        booking_status="Delivered",
    )
    db.add_all([bk1, bk2, bk3, bk4])
    db.flush()

    deliv1 = Delivery(
        booking_id=bk1.id,
        current_latitude=12.5186,
        current_longitude=78.2137,
        origin_latitude=13.0827,
        origin_longitude=80.2707,
        dest_latitude=17.3850,
        dest_longitude=78.4867,
        progress_percent=64,
        delivery_status="In Transit",
        estimated_arrival="3h 45m",
        started_at=now - timedelta(hours=4),
    )
    deliv2 = Delivery(
        booking_id=bk2.id,
        current_latitude=12.9675,
        current_longitude=79.9419,
        origin_latitude=12.8342,
        origin_longitude=79.7036,
        dest_latitude=13.0827,
        dest_longitude=80.2707,
        progress_percent=82,
        delivery_status="In Transit",
        estimated_arrival="35m",
        started_at=now - timedelta(hours=1),
    )
    deliv4 = Delivery(
        booking_id=bk4.id,
        current_latitude=18.9499,
        current_longitude=72.9512,
        origin_latitude=18.5204,
        origin_longitude=73.8567,
        dest_latitude=18.9499,
        dest_longitude=72.9512,
        progress_percent=100,
        delivery_status="Delivered",
        estimated_arrival="Completed",
        started_at=now - timedelta(days=4, hours=4),
        completed_at=now - timedelta(days=4),
    )
    db.add_all([deliv1, deliv2, deliv4])
    db.flush()

    # Initial simulated GPS & temperature history
    for idx, temp in enumerate([3.6, 3.4, 3.3, 3.2]):
        db.add(
            TemperatureReading(
                delivery_id=deliv1.id,
                temperature=temp,
                humidity=70.0 + idx * 0.3,
                reading_source="Simulated Sensor",
                is_violation=False,
                recorded_at=now - timedelta(minutes=(4 - idx) * 10),
            )
        )
    for idx, temp in enumerate([4.1, 4.8, 6.2, 7.8]):
        db.add(
            TemperatureReading(
                delivery_id=deliv2.id,
                temperature=temp,
                humidity=75.0 + idx,
                reading_source="Simulated Sensor",
                is_violation=temp > 5.0,
                recorded_at=now - timedelta(minutes=(4 - idx) * 10),
            )
        )

    db.add_all([
        LocationHistory(
            delivery_id=deliv1.id,
            latitude=12.5186,
            longitude=78.2137,
            progress_percent=64,
            source="Simulated GPS",
            recorded_at=now - timedelta(minutes=2),
        ),
        LocationHistory(
            delivery_id=deliv2.id,
            latitude=12.9675,
            longitude=79.9419,
            progress_percent=82,
            source="Simulated GPS",
            recorded_at=now - timedelta(minutes=2),
        ),
    ])

    db.add_all([
        Alert(
            alert_code="ALT-301",
            delivery_id=deliv2.id,
            booking_id=bk2.id,
            truck_id=trk4.id,
            user_id=cust1.id,
            alert_type="HIGH_TEMPERATURE",
            message="Simulated chamber temperature rose to +7.8°C (Threshold: +5.0°C)",
            severity="Critical",
            is_read=False,
            is_resolved=False,
            created_at=now - timedelta(minutes=4),
        ),
        Alert(
            alert_code="ALT-302",
            delivery_id=deliv1.id,
            booking_id=bk1.id,
            truck_id=trk2.id,
            user_id=cust1.id,
            alert_type="DOOR_SEAL",
            message="Rear door seal pressure fluctuation detected during toll stop (Simulated)",
            severity="Warning",
            is_read=False,
            is_resolved=False,
            created_at=now - timedelta(minutes=28),
        ),
        Alert(
            alert_code="ALT-303",
            booking_id=bk3.id,
            truck_id=trk1.id,
            user_id=cust1.id,
            alert_type="PRE_COOLING",
            message="Pre-cooling cycle completed at -18.4°C (Simulated telemetry)",
            severity="Info",
            is_read=True,
            is_resolved=True,
            created_at=now - timedelta(hours=1),
        ),
    ])

    db.commit()
