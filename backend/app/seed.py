from datetime import timedelta

from sqlalchemy.orm import Session

from .models import AppMeta, Patient
from .utils import today_ist

# name, age, gender, ward, department, doctor, days ago admitted, stay in days (None = still admitted)
DEMO = [
    ("Aarav Mehta", 54, "Male", "ICU", "Cardiology", "Dr. Anita Sharma", 3, None),
    ("Priya Nair", 29, "Female", "Maternity Ward", "Gynecology", "Dr. Lakshmi Pillai", 1, None),
    ("Rohan Das", 8, "Male", "Pediatric Ward", "Pediatrics", "Dr. Meera Krishnan", 2, None),
    ("Fatima Sheikh", 67, "Female", "General Ward", "General Medicine", "Dr. Suresh Reddy", 5, None),
    ("Karthik Subramanian", 41, "Male", "Orthopedic Ward", "Orthopedics", "Dr. Arjun Patel", 4, None),
    ("Ishita Rao", 35, "Female", "Surgical Ward", "Oncology", "Dr. Neha Kulkarni", 6, None),
    ("Vivek Kulkarni", 72, "Male", "ICU", "Neurology", "Dr. Vikram Rao", 0, None),
    ("Ananya Pillai", 5, "Female", "Pediatric Ward", "Pediatrics", "Dr. Rohan Gupta", 1, None),
    ("Mohammed Irfan", 48, "Male", "Emergency Ward", "General Medicine", "Dr. Pooja Verma", 0, None),
    ("Sunita Verma", 59, "Female", "General Ward", "Cardiology", "Dr. Rajesh Menon", 7, None),
    ("Dev Malhotra", 23, "Male", "Orthopedic Ward", "Orthopedics", "Dr. Kavya Nair", 2, None),
    ("Lakshmi Iyer", 31, "Female", "Maternity Ward", "Gynecology", "Dr. Farah Khan", 0, None),
    ("Rahul Joshi", 45, "Male", "General Ward", "General Medicine", "Dr. Suresh Reddy", 12, 4),
    ("Meena Kapoor", 63, "Female", "Surgical Ward", "Oncology", "Dr. Imran Qureshi", 15, 6),
    ("Arjun Bhat", 17, "Male", "Orthopedic Ward", "Orthopedics", "Dr. Arjun Patel", 9, 3),
]


def seed_demo_data(db: Session) -> None:
    """Insert demo patients exactly once (a flag row stops it from ever running again)."""
    if db.get(AppMeta, "seeded"):
        return
    today = today_ist()
    for name, age, gender, ward, dept, doctor, days_ago, stay in DEMO:
        admitted = today - timedelta(days=days_ago)
        db.add(
            Patient(
                name=name, age=age, gender=gender, ward=ward, department=dept, doctor=doctor,
                admission_date=admitted,
                status="Admitted" if stay is None else "Discharged",
                discharged_on=None if stay is None else admitted + timedelta(days=stay),
            )
        )
    db.add(AppMeta(key="seeded", value="yes"))
    db.commit()
