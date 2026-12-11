import os
import sys
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.core.database import Base, get_db
from app.main import app
from app.models.models import ActivityLog, Alert, Booking, Delivery, GPSTracking, TemperatureReading, Truck, User
from app.services.seed import seed_initial_data
from app.services.simulation import step_simulation

SQLALCHEMY_TEST_URL = "sqlite://"
engine = create_engine(
    SQLALCHEMY_TEST_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    seed_initial_data(db)
    db.close()
    app.dependency_overrides[get_db] = override_get_db
    yield
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


client = TestClient(app)


def login_token(email: str, password: str) -> str:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_auth_register_login_and_rbac():
    # Register new customer
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Priya Menon",
            "email": "priya@biovax.in",
            "password": "Password123",
            "company": "BioVax Pharma",
            "role": "customer",
        },
    )
    assert res.status_code == 201
    token = res.json()["access_token"]
    assert res.json()["user"]["role"] == "customer"

    # Admin self-registration must be rejected
    bad_reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Fake Admin",
            "email": "fake@admin.com",
            "password": "Password123",
            "role": "admin",
        },
    )
    assert bad_reg.status_code == 422

    # Invalid login
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "priya@biovax.in", "password": "wrong"},
    )
    assert bad_login.status_code == 401

    # /me works
    me = client.get("/api/auth/me", headers=auth_headers(token))
    assert me.status_code == 200
    assert me.json()["email"] == "priya@biovax.in"

    # Customer cannot access admin endpoint
    admin_res = client.get("/api/admin/dashboard", headers=auth_headers(token))
    assert admin_res.status_code == 403


def test_truck_owner_and_admin_verification_workflow():
    owner_token = login_token("owner@thermosync.demo", "Demo@1234")
    admin_token = login_token("admin@thermosync.demo", "Admin@1234")

    # Owner adds a truck
    create_res = client.post(
        "/api/trucks",
        headers=auth_headers(owner_token),
        json={
            "truck_name": "FrostKing 600",
            "registration_number": "TN-01-CD-9090",
            "capacity": 15.0,
            "minimum_temperature": -20.0,
            "maximum_temperature": 5.0,
            "rate_per_km": 42.0,
            "location": "Chennai Hub, TN",
            "destination": "Bengaluru Cold Park, KA",
        },
    )
    assert create_res.status_code == 201
    truck_id = create_res.json()["id"]
    assert create_res.json()["verification_status"] == "Pending"

    # Owner edits truck
    edit_res = client.put(
        f"/api/trucks/{truck_id}",
        headers=auth_headers(owner_token),
        json={"rate_per_km": 46.0},
    )
    assert edit_res.status_code == 200
    assert edit_res.json()["rate_per_km"] == 46.0

    # Admin verifies truck
    verify_res = client.patch(
        f"/api/admin/trucks/{truck_id}/verification",
        headers=auth_headers(admin_token),
        json={"verification_status": "Verified"},
    )
    assert verify_res.status_code == 200
    assert verify_res.json()["verification_status"] == "Verified"
    assert verify_res.json()["availability_status"] == "Available"

    # Owner updates availability
    avail_res = client.patch(
        f"/api/trucks/{truck_id}/availability",
        headers=auth_headers(owner_token),
        json={"availability_status": "Maintenance"},
    )
    assert avail_res.status_code == 200
    assert avail_res.json()["availability_status"] == "Maintenance"


def test_booking_lifecycle_and_cancellation():
    cust_token = login_token("customer@thermosync.demo", "Demo@1234")
    owner_token = login_token("owner@thermosync.demo", "Demo@1234")

    # Search available trucks
    trucks_res = client.get("/api/trucks?available_only=true&min_capacity=15", headers=auth_headers(cust_token))
    assert trucks_res.status_code == 200
    trucks = trucks_res.json()
    assert len(trucks) >= 1
    truck = next(t for t in trucks if t["truck_code"] == "TRK-101")

    # Reject overweight booking
    overweight = client.post(
        "/api/bookings",
        headers=auth_headers(cust_token),
        json={
            "truck_id": truck["id"],
            "pickup_location": "Chennai Port",
            "destination": "Bengaluru Hub",
            "cargo_type": "Vaccines",
            "cargo_weight": truck["capacity"] + 10,
            "distance_km": 350,
            "pickup_date": "2026-12-15",
        },
    )
    assert overweight.status_code == 400

    # Create valid booking
    bk_res = client.post(
        "/api/bookings",
        headers=auth_headers(cust_token),
        json={
            "truck_id": truck["id"],
            "pickup_location": "Chennai Port",
            "destination": "Bengaluru Hub",
            "cargo_type": "Vaccines",
            "cargo_weight": 5.0,
            "distance_km": 350,
            "pickup_date": "2026-12-15",
        },
    )
    assert bk_res.status_code == 201
    bk_id = bk_res.json()["id"]

    # Customer cancels pending booking
    cancel_res = client.patch(f"/api/bookings/{bk_id}/cancel", headers=auth_headers(cust_token))
    assert cancel_res.status_code == 200
    assert cancel_res.json()["booking_status"] == "Cancelled"

    # Create another booking and let owner accept -> In Transit -> Delivered
    bk2_res = client.post(
        "/api/bookings",
        headers=auth_headers(cust_token),
        json={
            "truck_id": truck["id"],
            "pickup_location": "Chennai Port",
            "destination": "Hyderabad Pharma Zone",
            "cargo_type": "Biologics",
            "cargo_weight": 4.0,
            "distance_km": 600,
            "pickup_date": "2026-12-16",
        },
    )
    assert bk2_res.status_code == 201
    bk2_id = bk2_res.json()["id"]

    accept_res = client.patch(
        f"/api/bookings/{bk2_id}/status",
        headers=auth_headers(owner_token),
        json={"booking_status": "In Transit"},
    )
    assert accept_res.status_code == 200
    assert accept_res.json()["booking_status"] == "In Transit"
    delivery_id = accept_res.json()["delivery_id"]
    assert delivery_id is not None

    # Complete delivery
    deliv_res = client.patch(
        f"/api/bookings/{bk2_id}/status",
        headers=auth_headers(owner_token),
        json={"booking_status": "Delivered"},
    )
    assert deliv_res.status_code == 200
    assert deliv_res.json()["booking_status"] == "Delivered"

    # Invalid transition: Delivered -> In Transit must fail
    invalid_tr = client.patch(
        f"/api/bookings/{bk2_id}/status",
        headers=auth_headers(owner_token),
        json={"booking_status": "In Transit"},
    )
    assert invalid_tr.status_code == 400


def test_gps_and_temperature_simulation_and_alerts():
    db = TestingSessionLocal()
    updated = step_simulation(db)
    assert updated >= 1
    loc_count = db.query(GPSTracking).count()
    temp_count = db.query(TemperatureReading).count()
    assert loc_count > 2
    assert temp_count > 8
    db.close()

    cust_token = login_token("customer@thermosync.demo", "Demo@1234")

    # Intelligent truck search
    search_res = client.get(
        "/api/trucks/search?min_capacity=15&req_min_temp=-20&req_max_temp=0",
        headers=auth_headers(cust_token),
    )
    assert search_res.status_code == 200
    assert len(search_res.json()) >= 1

    deliveries_res = client.get("/api/deliveries", headers=auth_headers(cust_token))
    assert deliveries_res.status_code == 200
    d_id = deliveries_res.json()[0]["id"]
    assert "health_score" in deliveries_res.json()[0]

    loc_res = client.get(f"/api/deliveries/{d_id}/tracking", headers=auth_headers(cust_token))
    assert loc_res.status_code == 200
    assert "SIMULATED" in loc_res.json()["telemetry_source"]

    # Controlled thermal excursion demo
    exc_res = client.post(f"/api/deliveries/{d_id}/simulate-excursion", headers=auth_headers(cust_token))
    assert exc_res.status_code == 200
    assert exc_res.json()["status"] == "CRITICAL"

    temp_res = client.get(f"/api/deliveries/{d_id}/temperature", headers=auth_headers(cust_token))
    assert temp_res.status_code == 200
    assert "SIMULATED" in temp_res.json()["reading_source"]

    alerts_res = client.get("/api/alerts", headers=auth_headers(cust_token))
    assert alerts_res.status_code == 200
    assert len(alerts_res.json()) >= 1
    alert_id = alerts_res.json()[0]["id"]

    read_res = client.patch(f"/api/alerts/{alert_id}/read", headers=auth_headers(cust_token))
    assert read_res.status_code == 200
    assert read_res.json()["is_read"] is True
