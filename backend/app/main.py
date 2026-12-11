import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.routers import admin, alerts, auth, bookings, dashboards, deliveries, trucks
from app.services.seed import seed_initial_data
from app.services.simulation import step_simulation

settings = get_settings()


async def simulation_worker():
    """Periodic background loop updating simulated GPS & temperature telemetry."""
    while True:
        await asyncio.sleep(settings.SIMULATION_INTERVAL_SECONDS)
        db = SessionLocal()
        try:
            step_simulation(db)
        except Exception as exc:
            print(f"[SimulationWorker] Error: {exc}")
        finally:
            db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure tables exist if running without prior manual migration (dev convenience)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()

    task = asyncio.create_task(simulation_worker())
    try:
        yield
    finally:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="ThermoSync – Smart Cold-Chain Intelligence & Reefer Fleet Aggregation Platform API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(trucks.router)
app.include_router(bookings.router)
app.include_router(deliveries.router)
app.include_router(alerts.router)
app.include_router(dashboards.router)
app.include_router(admin.router)


@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "telemetry_mode": "Simulated GPS & Sensor Telemetry",
    }
