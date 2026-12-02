# IT Asset Management System (Intranet Web Portal)

A full-stack **IT Asset Management System** built with **ReactJS (Vite)**, **Django & Django REST Framework**, **JWT Authentication**, and **PostgreSQL**.

## Features

- **Role-Based Access Control (RBAC)**:
  - **User**: Read-only access to the dashboard, IT assets, employees, allocations, search & filtering, and language switching.
  - **Administrator**: Full asset CRUD, employee management, asset allocation & return tracking, and user account management.
- **Real-Time Inventory Dashboard**: Live database counts for Total Assets, Active Users, Assigned/Spare Laptops & Desktops, Total Printers, and Assets Under Maintenance.
- **Asset Allocation Lifecycle**: Assigning an available asset automatically marks it `assigned`; returning an asset restores it to `available`.
- **Multi-Language Support (`react-i18next`)**: English, Spanish, and French.

## Project Structure

- `backend/` — Django + DRF REST API (`accounts`, `inventory`, `config`)
- `frontend/` — React + Vite + Axios + `react-i18next`
- `deploy/` — Intranet HTTPS Nginx configuration

## Quick Start (Local Development)

### 1. Backend

```powershell
cd backend
.\.venv\Scripts\activate
copy .env.example .env   # Configure DB_NAME, DB_USER, DB_PASSWORD for PostgreSQL
python manage.py migrate
python manage.py seed_data
python manage.py runserver
```

> **Note:** When `DB_NAME` is set in `backend/.env`, Django connects to PostgreSQL. If `DB_NAME` is unset, it falls back to local `db.sqlite3` for quick local evaluation.

### 2. Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

### Seeded Accounts

- **Administrator**: `admin` / `admin123`
- **User (Read-only)**: `viewer` / `user123`

## Running Backend Tests

```powershell
cd backend
.\.venv\Scripts\python manage.py test
```

## Intranet Deployment

1. Build the frontend (`cd frontend && npm run build`).
2. Collect static files (`cd backend && python manage.py collectstatic`).
3. Run Gunicorn (`gunicorn config.wsgi:application -c gunicorn.conf.py`).
4. Configure Nginx using [deploy/nginx.conf](deploy/nginx.conf) with internal corporate subnet restrictions and TLS certificates.
