import re
import unicodedata
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, ValidationInfo, field_validator

from .constants import DEPARTMENTS, GENDERS, STATUSES, WARDS
from .utils import today_ist


def _required_text(value, label: str) -> str:
    """Shared 'required' check for every text/select field."""
    if value is None:
        raise ValueError(f"{label} is required")
    if not isinstance(value, str):
        raise ValueError(f"{label} must be text")
    value = value.strip()
    if not value:
        raise ValueError(f"{label} is required")
    return value


def _choice(value, label: str, allowed) -> str:
    value = _required_text(value, label)
    if value not in allowed:
        raise ValueError(f"Choose a valid {label.lower()} from the list")
    return value


def _is_letter(ch: str) -> bool:
    # Letters from any language, plus combining marks (needed for Hindi, Tamil, accents...)
    return ch.isalpha() or unicodedata.category(ch).startswith("M")


class PatientIn(BaseModel):
    """What the client sends when adding or editing a patient (validated on the server)."""

    name: str
    age: int
    gender: str
    ward: str
    department: str
    doctor: str
    admission_date: date
    status: str = "Admitted"

    # ---- Name: required, letters only (single spaces between words are allowed)
    @field_validator("name", mode="before")
    @classmethod
    def check_name(cls, v):
        v = re.sub(r"\s+", " ", _required_text(v, "Name"))
        if len(v) > 60:
            raise ValueError("Name must be 60 characters or fewer")
        if not all(_is_letter(ch) for part in v.split(" ") for ch in part):
            raise ValueError("Name must contain letters only (no numbers or symbols)")
        return v

    # ---- Age: required, whole number between 0 and 120
    @field_validator("age", mode="before")
    @classmethod
    def check_age(cls, v):
        if v is None or (isinstance(v, str) and not v.strip()):
            raise ValueError("Age is required")
        text = str(v).strip()
        if isinstance(v, bool) or not re.fullmatch(r"-?\d+", text):
            raise ValueError("Age must be a whole number")
        number = int(text)
        if not 0 <= number <= 120:
            raise ValueError("Age must be between 0 and 120")
        return number

    # ---- Select-from-list fields
    @field_validator("gender", mode="before")
    @classmethod
    def check_gender(cls, v):
        return _choice(v, "Gender", GENDERS)

    @field_validator("ward", mode="before")
    @classmethod
    def check_ward(cls, v):
        return _choice(v, "Ward", WARDS)

    @field_validator("department", mode="before")
    @classmethod
    def check_department(cls, v):
        return _choice(v, "Department", DEPARTMENTS)

    @field_validator("doctor", mode="before")
    @classmethod
    def check_doctor(cls, v, info: ValidationInfo):
        v = _required_text(v, "Doctor")
        department = info.data.get("department")
        if department:  # department already passed validation
            if v not in DEPARTMENTS[department]:
                raise ValueError(f"{v} does not work in {department}. Choose a doctor from that department")
        elif v not in [d for docs in DEPARTMENTS.values() for d in docs]:
            raise ValueError("Choose a valid doctor from the list")
        return v

    @field_validator("status", mode="before")
    @classmethod
    def check_status(cls, v):
        return _choice(v, "Status", STATUSES)

    # ---- Admission date: required, not in the future
    @field_validator("admission_date", mode="before")
    @classmethod
    def date_required(cls, v):
        if v is None or (isinstance(v, str) and not v.strip()):
            raise ValueError("Admission date is required")
        return v

    @field_validator("admission_date", mode="after")
    @classmethod
    def date_not_future(cls, v: date):
        if v > today_ist():
            raise ValueError("Admission date cannot be in the future")
        return v


class PatientOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    age: int
    gender: str
    ward: str
    department: str
    doctor: str
    admission_date: date
    status: str
    discharged_on: Optional[date] = None
    created_at: datetime
