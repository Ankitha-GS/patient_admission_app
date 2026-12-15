import os
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import models
from .constants import DEPARTMENTS, GENDERS, STATUSES, WARDS
from .database import Base, SessionLocal, engine, get_db
from .models import Patient
from .schemas import PatientIn, PatientOut
from .seed import seed_demo_data
from .utils import today_ist


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)  # creates tables on first run
    if os.getenv("SEED_DEMO_DATA", "true").lower() == "true":
        with SessionLocal() as db:
            seed_demo_data(db)
    yield


app = FastAPI(title="Wardroom API", version="1.0.0", lifespan=lifespan)

origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------- clear error messages
FIELD_LABELS = {
    "name": "Name", "age": "Age", "gender": "Gender", "ward": "Ward",
    "department": "Department", "doctor": "Doctor",
    "admission_date": "Admission date", "status": "Status",
}


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    """Turn Pydantic's technical errors into {"errors": {"field": "plain message"}}."""
    errors: dict[str, str] = {}
    for err in exc.errors():
        loc = [p for p in err["loc"] if p != "body"]
        field = loc[0] if loc and isinstance(loc[0], str) else "body"
        label = FIELD_LABELS.get(field, field.replace("_", " ").capitalize())
        kind = err["type"]

        if kind == "missing":
            message = f"{label} is required"
        elif kind == "json_invalid":
            message = "The request body is not valid JSON"
        elif kind in ("model_attributes_type", "dict_type"):
            message = "Send the patient details as a JSON object"
        elif kind.startswith("date"):
            message = "Admission date must be a valid date in YYYY-MM-DD format"
        elif kind == "value_error":
            message = str(err["msg"]).removeprefix("Value error, ")
        else:
            message = f"{label}: {err['msg']}"
        errors.setdefault(field, message)

    first = next(iter(errors.values()))
    return JSONResponse(
        status_code=422,
        content={"detail": first if len(errors) == 1 else f"{first} (and {len(errors) - 1} more)", "errors": errors},
    )


# ---------------------------------------------------------------- helpers
def get_or_404(db: Session, patient_id: int) -> Patient:
    patient = db.get(Patient, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


# ---------------------------------------------------------------- routes
@app.get("/")
def root():
    return {"app": "Wardroom API", "docs": "/docs", "health": "/health"}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/api/options")
def options():
    """Dropdown values, so frontend and backend can never disagree."""
    return {
        "genders": GENDERS,
        "wards": [{"name": n, "beds": b} for n, b in WARDS.items()],
        "departments": [{"name": d, "doctors": docs} for d, docs in DEPARTMENTS.items()],
        "statuses": STATUSES,
        "today": today_ist().isoformat(),
    }


@app.get("/api/stats")
def stats(db: Session = Depends(get_db)):
    today = today_ist()
    admitted = db.scalar(select(func.count()).where(Patient.status == "Admitted")) or 0
    discharged = db.scalar(select(func.count()).where(Patient.status == "Discharged")) or 0
    admitted_today = db.scalar(select(func.count()).where(Patient.admission_date == today)) or 0
    discharged_today = db.scalar(select(func.count()).where(Patient.discharged_on == today)) or 0
    rows = db.execute(
        select(Patient.ward, func.count()).where(Patient.status == "Admitted").group_by(Patient.ward)
    ).all()
    return {
        "total": admitted + discharged,
        "admitted": admitted,
        "discharged": discharged,
        "admitted_today": admitted_today,
        "discharged_today": discharged_today,
        "by_ward": {ward: count for ward, count in rows},
    }


@app.get("/api/patients", response_model=list[PatientOut])
def list_patients(
    search: str | None = None,
    ward: str | None = None,
    department: str | None = None,
    doctor: str | None = None,
    status: str | None = None,
    db: Session = Depends(get_db),
):
    query = select(Patient)
    if search and search.strip():
        term = search.strip().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(Patient.name.ilike(f"%{term}%", escape="\\"))
    if ward:
        query = query.where(Patient.ward == ward)
    if department:
        query = query.where(Patient.department == department)
    if doctor:
        query = query.where(Patient.doctor == doctor)
    if status:
        query = query.where(Patient.status == status)
    query = query.order_by(Patient.admission_date.desc(), Patient.id.desc())
    return db.scalars(query).all()


@app.get("/api/patients/{patient_id}", response_model=PatientOut)
def get_patient(patient_id: int, db: Session = Depends(get_db)):
    return get_or_404(db, patient_id)


@app.post("/api/patients", response_model=PatientOut, status_code=201)
def create_patient(data: PatientIn, db: Session = Depends(get_db)):
    patient = Patient(**data.model_dump())
    if patient.status == "Discharged":
        patient.discharged_on = today_ist()
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return patient


@app.put("/api/patients/{patient_id}", response_model=PatientOut)
def update_patient(patient_id: int, data: PatientIn, db: Session = Depends(get_db)):
    patient = get_or_404(db, patient_id)
    for field, value in data.model_dump().items():
        setattr(patient, field, value)

    if patient.status == "Admitted":
        patient.discharged_on = None
    elif patient.discharged_on is None:
        patient.discharged_on = today_ist()
    if patient.discharged_on and patient.discharged_on < patient.admission_date:
        patient.discharged_on = patient.admission_date

    db.commit()
    db.refresh(patient)
    return patient


@app.patch("/api/patients/{patient_id}/discharge", response_model=PatientOut)
def discharge_patient(patient_id: int, db: Session = Depends(get_db)):
    patient = get_or_404(db, patient_id)
    if patient.status == "Discharged":
        raise HTTPException(status_code=400, detail=f"{patient.name} is already discharged")
    patient.status = "Discharged"
    patient.discharged_on = max(today_ist(), patient.admission_date)
    db.commit()
    db.refresh(patient)
    return patient


@app.delete("/api/patients/{patient_id}", status_code=204)
def delete_patient(patient_id: int, db: Session = Depends(get_db)):
    patient = get_or_404(db, patient_id)
    db.delete(patient)
    db.commit()
    return Response(status_code=204)
