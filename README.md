# Wardroom: Patient Admission Management

A ward board for hospital staff to admit, track, edit, discharge and remove patients.

**Live app:** https://YOUR-APP.vercel.app
**API:** https://YOUR-API.onrender.com (interactive docs at `/docs`)
**Repo:** https://github.com/YOUR-USERNAME/wardroom

> The API runs on a free host that sleeps when idle. If the first load is slow, wait up to a minute for it to wake up.

## Screenshots

| Light theme | Dark theme |
| --- | --- |
| ![Light](screenshots/light.png) | ![Dark](screenshots/dark.png) |
| ![Mobile](screenshots/mobile.png) | ![Form](screenshots/form.png) |

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | React (Vite), plain CSS, lucide icons |
| Backend | Python 3.12, FastAPI, SQLAlchemy, Pydantic |
| Database | PostgreSQL on Neon in production, SQLite file locally. Data persists across restarts. |
| Hosting | Vercel (frontend), Render (backend), Neon (database) |

## Features

All required features:

1. Add a patient
2. View all patients
3. Filter by ward, department and doctor
4. Search by name
5. Edit a patient
6. Delete a patient (with confirmation dialog)
7. Mark a patient as discharged
8. Responsive design for mobile, tablet and desktop

Validation is enforced in both the browser and the API (the API returns a clear message per field):

- Name: required, letters only
- Age: required, whole number from 0 to 120
- Gender, ward, department, doctor: required, must be from the list (the doctor must work in the chosen department)
- Admission date: required, cannot be in the future

Extras: bed map of every ward (click a ward to filter), wristband-style patient cards, light and dark theme, card and table layouts, sort, status tabs, undo after discharge, CSV export, keyboard shortcuts (`/` to search, `n` to admit), and a friendly "server is waking up" message.

## Run it locally

You need Python 3.12+ and Node 20.19+ (or 22.12+).

**Backend** (terminal 1)

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate      Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API is now at http://localhost:8000 (docs at http://localhost:8000/docs). A `patients.db` SQLite file is created automatically with a few demo patients.

**Frontend** (terminal 2)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The frontend talks to `http://localhost:8000` by default. To point it elsewhere, copy `frontend/.env.example` to `frontend/.env` and edit `VITE_API_URL`.

**Backend tests**

```bash
cd backend
pip install -r requirements-dev.txt
python -m pytest -q
```

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/options` | Dropdown values (genders, wards, departments with doctors) |
| GET | `/api/patients` | List. Query: `search`, `ward`, `department`, `doctor`, `status` |
| POST | `/api/patients` | Add a patient |
| GET | `/api/patients/{id}` | One patient |
| PUT | `/api/patients/{id}` | Edit a patient |
| PATCH | `/api/patients/{id}/discharge` | Mark as discharged |
| DELETE | `/api/patients/{id}` | Delete a patient |
| GET | `/api/stats` | Counts and bed occupancy per ward |
| GET | `/health` | Health check |

Invalid data returns HTTP 422 with `{"detail": "...", "errors": {"field": "message"}}`.

## Deploy

- **Database:** a free Neon Postgres project. Copy its connection string.
- **Backend:** Render web service, root directory `backend`, build `pip install -r requirements.txt`, start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Environment variables: `DATABASE_URL` (Neon string), `PYTHON_VERSION` (3.12.8), `CORS_ORIGINS` (the Vercel URL).
- **Frontend:** Vercel project, root directory `frontend`, environment variable `VITE_API_URL` set to the Render URL.

No secrets are stored in this repo. Real values live only in the hosts' environment settings (see the `.env.example` files).

## Project structure

```
backend/
  app/
    main.py        routes + friendly error messages
    schemas.py     validation rules (Pydantic)
    models.py      database tables
    database.py    connection (SQLite locally, Postgres in production)
    constants.py   wards, departments, doctors, genders
    seed.py        demo data, inserted once
  tests/           API and validation tests
frontend/
  src/
    App.jsx        state, data loading, actions
    api.js         all calls to the backend
    utils.js       dates, wristband colours, form validation
    components/    Header, BedMap, Filters, PatientCard, PatientTable, PatientForm, ...
    index.css      design tokens and styles (light and dark)
```
