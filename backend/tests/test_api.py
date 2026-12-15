import os
import tempfile
from datetime import timedelta

# Use a throwaway database for tests
os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mkdtemp()}/test.db"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.utils import today_ist  # noqa: E402

GOOD = {
    "name": "Test Person", "age": 30, "gender": "Female", "ward": "ICU",
    "department": "Cardiology", "doctor": "Dr. Anita Sharma",
    "admission_date": today_ist().isoformat(),
}


def test_full_flow():
    with TestClient(app) as c:
        assert c.get("/health").json() == {"status": "ok"}
        seeded = c.get("/api/patients").json()
        assert len(seeded) == 15

        r = c.post("/api/patients", json=GOOD)
        assert r.status_code == 201
        pid = r.json()["id"]
        assert r.json()["status"] == "Admitted"

        assert any(p["id"] == pid for p in c.get("/api/patients", params={"search": "test per"}).json())
        assert all(p["ward"] == "ICU" for p in c.get("/api/patients", params={"ward": "ICU"}).json())
        assert all(p["doctor"] == "Dr. Anita Sharma" for p in c.get("/api/patients", params={"doctor": "Dr. Anita Sharma"}).json())
        assert all(p["department"] == "Cardiology" for p in c.get("/api/patients", params={"department": "Cardiology"}).json())

        r = c.put(f"/api/patients/{pid}", json={**GOOD, "name": "Renamed Person", "age": 31})
        assert r.status_code == 200 and r.json()["name"] == "Renamed Person"

        r = c.patch(f"/api/patients/{pid}/discharge")
        assert r.json()["status"] == "Discharged" and r.json()["discharged_on"]
        assert c.patch(f"/api/patients/{pid}/discharge").status_code == 400

        assert c.delete(f"/api/patients/{pid}").status_code == 204
        assert c.get(f"/api/patients/{pid}").status_code == 404
        assert c.delete(f"/api/patients/{pid}").status_code == 404


def bad(**changes):
    with TestClient(app) as c:
        body = {**GOOD, **changes}
        r = c.post("/api/patients", json=body)
        assert r.status_code == 422, (changes, r.text)
        return r.json()["errors"]


def test_validation_rules():
    assert "letters only" in bad(name="John123")["name"]
    assert "letters only" in bad(name="Jo@hn")["name"]
    assert "required" in bad(name="   ")["name"]
    assert "between 0 and 120" in bad(age=121)["age"]
    assert "between 0 and 120" in bad(age=-1)["age"]
    assert "whole number" in bad(age="abc")["age"]
    assert "whole number" in bad(age=12.5)["age"]
    assert "required" in bad(age=None)["age"]
    assert "valid gender" in bad(gender="Robot")["gender"]
    assert "valid ward" in bad(ward="Moon Base")["ward"]
    assert "valid department" in bad(department="Magic")["department"]
    assert "does not work in" in bad(doctor="Dr. Vikram Rao")["doctor"]
    future = (today_ist() + timedelta(days=1)).isoformat()
    assert "future" in bad(admission_date=future)["admission_date"]
    assert "valid date" in bad(admission_date="31-02-2026")["admission_date"]
    assert "required" in bad(admission_date="")["admission_date"]
    assert "valid" in bad(status="Missing")["status"]


def test_edge_values_accepted():
    with TestClient(app) as c:
        assert c.post("/api/patients", json={**GOOD, "age": 0}).status_code == 201
        assert c.post("/api/patients", json={**GOOD, "age": 120, "name": "Suresh Kumar"}).status_code == 201
        assert c.post("/api/patients", json={**GOOD, "name": "सुरेश कुमार"}).status_code == 201


def test_missing_fields_and_bad_json():
    with TestClient(app) as c:
        r = c.post("/api/patients", json={})
        assert r.status_code == 422
        assert set(r.json()["errors"]) == {"name", "age", "gender", "ward", "department", "doctor", "admission_date"}
        r = c.post("/api/patients", content="{not json", headers={"Content-Type": "application/json"})
        assert r.status_code == 422 and "JSON" in r.json()["detail"]
