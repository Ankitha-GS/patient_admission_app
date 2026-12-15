"""Single source of truth for every dropdown. The frontend reads these from /api/options."""

GENDERS = ["Male", "Female", "Other"]

# ward name -> number of beds
WARDS = {
    "General Ward": 20,
    "ICU": 8,
    "Pediatric Ward": 12,
    "Maternity Ward": 10,
    "Surgical Ward": 12,
    "Orthopedic Ward": 10,
    "Emergency Ward": 8,
}

# department -> doctors who work in it
DEPARTMENTS = {
    "Cardiology": ["Dr. Anita Sharma", "Dr. Rajesh Menon"],
    "Neurology": ["Dr. Vikram Rao", "Dr. Sneha Iyer"],
    "Orthopedics": ["Dr. Arjun Patel", "Dr. Kavya Nair"],
    "Pediatrics": ["Dr. Meera Krishnan", "Dr. Rohan Gupta"],
    "General Medicine": ["Dr. Suresh Reddy", "Dr. Pooja Verma"],
    "Gynecology": ["Dr. Lakshmi Pillai", "Dr. Farah Khan"],
    "Oncology": ["Dr. Imran Qureshi", "Dr. Neha Kulkarni"],
}

STATUSES = ["Admitted", "Discharged"]

ALL_DOCTORS = [d for docs in DEPARTMENTS.values() for d in docs]
