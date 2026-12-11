# ThermoSync Backend (FastAPI + MySQL + SQLAlchemy + Alembic)

## 1. Prerequisites
- Python 3.11+
- MySQL Server 8.0+ / 9.2 running on `localhost:3306`

## 2. Create MySQL Database
```sql
CREATE DATABASE IF NOT EXISTS thermosync CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

## 3. Configure Environment Variables
Copy `.env.example` to `.env` and set your MySQL credentials in `DATABASE_URL`:
```env
DATABASE_URL=mysql+pymysql://root:YOUR_MYSQL_PASSWORD@localhost:3306/thermosync
SECRET_KEY=your-secure-random-jwt-secret
```

## 4. Install Dependencies & Run Migrations
```powershell
cd backend
.\.venv\Scripts\activate
pip install -r requirements.txt
alembic upgrade head
```

## 5. Start the Backend Server
```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
- Swagger UI: http://localhost:8000/docs
- OpenAPI JSON: http://localhost:8000/openapi.json

## 6. Seeded Demo Accounts
- **Customer**: `customer@thermosync.demo` / `Demo@1234`
- **Truck Owner**: `owner@thermosync.demo` / `Demo@1234`
- **Admin**: `admin@thermosync.demo` / `Admin@1234`
