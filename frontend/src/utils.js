// ---------- dates
export function todayStr() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function parseISO(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatDate(iso) {
  if (!iso) return "";
  return parseISO(iso).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });
}

export function daysBetween(fromISO, toISO) {
  return Math.round((parseISO(toISO) - parseISO(fromISO)) / 86400000);
}

export function stayLabel(patient, today) {
  if (patient.status === "Discharged") {
    const n = daysBetween(patient.admission_date, patient.discharged_on || today);
    if (n <= 0) return "Same-day stay";
    return `Stayed ${n} day${n === 1 ? "" : "s"}`;
  }
  return `Day ${daysBetween(patient.admission_date, today) + 1}`;
}

export function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

// ---------- wristband colours (hospitals colour-code wristbands, so do we)
// ink = true means the label on the band is dark instead of white (for contrast)
const WARD_STYLE = {
  "General Ward": { hue: 212 },
  ICU: { hue: 355 },
  "Pediatric Ward": { hue: 45, ink: true },
  "Maternity Ward": { hue: 320 },
  "Surgical Ward": { hue: 160, ink: true },
  "Orthopedic Ward": { hue: 268 },
  "Emergency Ward": { hue: 28, ink: true },
};

export function wardVars(ward) {
  const s = WARD_STYLE[ward] || { hue: 200 };
  return { "--wh": s.hue, "--on-ward-light": s.ink ? "#10243a" : "#ffffff" };
}

// ---------- people
export function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
}

export function patientCode(id) {
  return `P-${String(id).padStart(4, "0")}`;
}

// ---------- validation (mirrors the backend rules exactly)
const NAME_RE = /^[\p{L}\p{M}]+(?: [\p{L}\p{M}]+)*$/u;

export function cleanName(name) {
  return name.trim().replace(/\s+/g, " ");
}

export function validatePatient(v, options, today) {
  const e = {};

  const name = cleanName(v.name);
  if (!name) e.name = "Name is required";
  else if (name.length > 60) e.name = "Name must be 60 characters or fewer";
  else if (!NAME_RE.test(name)) e.name = "Name must contain letters only (no numbers or symbols)";

  const age = String(v.age).trim();
  if (age === "") e.age = "Age is required";
  else if (!/^-?\d+$/.test(age)) e.age = "Age must be a whole number";
  else if (Number(age) < 0 || Number(age) > 120) e.age = "Age must be between 0 and 120";

  if (!v.gender) e.gender = "Select a gender";
  if (!v.ward) e.ward = "Select a ward";
  if (!v.department) e.department = "Select a department";
  if (!v.doctor) e.doctor = "Select a doctor";
  else if (v.department) {
    const dept = options.departments.find((d) => d.name === v.department);
    if (dept && !dept.doctors.includes(v.doctor)) e.doctor = `${v.doctor} does not work in ${v.department}`;
  }

  if (!v.admission_date) e.admission_date = "Admission date is required";
  else if (v.admission_date > today) e.admission_date = "Admission date cannot be in the future";

  return e;
}

export function toPayload(v) {
  return {
    name: cleanName(v.name),
    age: Number(String(v.age).trim()),
    gender: v.gender,
    ward: v.ward,
    department: v.department,
    doctor: v.doctor,
    admission_date: v.admission_date,
    status: v.status,
  };
}

export function patientToValues(p) {
  return {
    name: p.name, age: String(p.age), gender: p.gender, ward: p.ward,
    department: p.department, doctor: p.doctor, admission_date: p.admission_date, status: p.status,
  };
}

// ---------- CSV export
export function downloadCSV(patients) {
  const head = ["ID", "Name", "Age", "Gender", "Ward", "Department", "Doctor", "Admission date", "Status", "Discharged on"];
  const esc = (x) => `"${String(x ?? "").replace(/"/g, '""')}"`;
  const rows = patients.map((p) =>
    [patientCode(p.id), p.name, p.age, p.gender, p.ward, p.department, p.doctor, p.admission_date, p.status, p.discharged_on]
      .map(esc).join(",")
  );
  const blob = new Blob([[head.map(esc).join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `wardroom-patients-${todayStr()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
