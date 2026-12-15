import { useEffect, useMemo, useState } from "react";
import { CircleAlert, X } from "lucide-react";
import { ApiError } from "../api.js";
import { patientToValues, toPayload, validatePatient } from "../utils.js";

function Field({ id, label, error, hint, children }) {
  return (
    <div className={`field${error ? " has-error" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <p className="hint">{hint}</p>}
      {error && (
        <p className="error" id={`${id}-err`}>
          <CircleAlert size={14} aria-hidden="true" /> {error}
        </p>
      )}
    </div>
  );
}

const blank = (today) => ({
  name: "", age: "", gender: "", ward: "", department: "", doctor: "",
  admission_date: today, status: "Admitted",
});

export default function PatientForm({ options, patient, today, onClose, onSubmit }) {
  const editing = Boolean(patient);
  const [values, setValues] = useState(() => (patient ? patientToValues(patient) : blank(today)));
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const clientErrors = useMemo(() => validatePatient(values, options, today), [values, options, today]);
  const errorFor = (f) => serverErrors[f] || (submitted || touched[f] ? clientErrors[f] : "");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, busy]);

  const doctors = options.departments.find((d) => d.name === values.department)?.doctors ?? [];

  const change = (field, value) => {
    setValues((v) => {
      const next = { ...v, [field]: value };
      if (field === "department") {
        const list = options.departments.find((d) => d.name === value)?.doctors ?? [];
        if (!list.includes(next.doctor)) next.doctor = "";
      }
      return next;
    });
    setServerErrors((e) => {
      const { [field]: _gone, ...rest } = e;
      if (field === "department") delete rest.doctor;
      return rest;
    });
  };
  const blur = (f) => setTouched((t) => ({ ...t, [f]: true }));

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitted(true);
    setFormError("");
    if (Object.keys(clientErrors).length) {
      setTimeout(() => document.querySelector('.drawer [aria-invalid="true"]')?.focus(), 0);
      return;
    }
    setBusy(true);
    try {
      await onSubmit(toPayload(values));
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.errors).length) setServerErrors(err.errors);
      else setFormError(err.message || "Could not save. Please try again.");
      setBusy(false);
      setTimeout(() => document.querySelector('.drawer [aria-invalid="true"]')?.focus(), 0);
    }
  }

  const props = (f) => ({
    id: `f-${f}`,
    "aria-invalid": errorFor(f) ? "true" : "false",
    "aria-describedby": errorFor(f) ? `f-${f}-err` : undefined,
    onBlur: () => blur(f),
  });

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="form-title">
        <div className="drawer-head">
          <div>
            <h2 id="form-title">{editing ? "Edit patient" : "Admit a patient"}</h2>
            <p className="muted small">{editing ? `Update the record for ${patient.name}.` : "Fill in the details to add them to the ward board."}</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close form" disabled={busy}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="drawer-form">
          {formError && (
            <div className="form-alert" role="alert">
              <CircleAlert size={18} aria-hidden="true" /> {formError}
            </div>
          )}

          <Field id="f-name" label="Full name" error={errorFor("name")} hint="Letters only, for example Asha Menon">
            <input {...props("name")} type="text" autoComplete="off" autoFocus value={values.name} onChange={(e) => change("name", e.target.value)} />
          </Field>

          <div className="two">
            <Field id="f-age" label="Age" error={errorFor("age")} hint="0 to 120">
              <input {...props("age")} type="number" inputMode="numeric" min="0" max="120" step="1" value={values.age} onChange={(e) => change("age", e.target.value)} />
            </Field>
            <Field id="f-gender" label="Gender" error={errorFor("gender")}>
              <select {...props("gender")} value={values.gender} onChange={(e) => change("gender", e.target.value)}>
                <option value="">Select gender</option>
                {options.genders.map((g) => <option key={g}>{g}</option>)}
              </select>
            </Field>
          </div>

          <Field id="f-ward" label="Ward" error={errorFor("ward")}>
            <select {...props("ward")} value={values.ward} onChange={(e) => change("ward", e.target.value)}>
              <option value="">Select ward</option>
              {options.wards.map((w) => <option key={w.name}>{w.name}</option>)}
            </select>
          </Field>

          <div className="two">
            <Field id="f-department" label="Department" error={errorFor("department")}>
              <select {...props("department")} value={values.department} onChange={(e) => change("department", e.target.value)}>
                <option value="">Select department</option>
                {options.departments.map((d) => <option key={d.name}>{d.name}</option>)}
              </select>
            </Field>
            <Field id="f-doctor" label="Doctor" error={errorFor("doctor")}>
              <select {...props("doctor")} value={values.doctor} disabled={!values.department} onChange={(e) => change("doctor", e.target.value)}>
                <option value="">{values.department ? "Select doctor" : "Pick a department first"}</option>
                {doctors.map((d) => <option key={d}>{d}</option>)}
              </select>
            </Field>
          </div>

          <Field id="f-admission_date" label="Admission date" error={errorFor("admission_date")} hint="Today or earlier">
            <input {...props("admission_date")} type="date" max={today} value={values.admission_date} onChange={(e) => change("admission_date", e.target.value)} />
          </Field>

          <fieldset className="field">
            <legend>Status</legend>
            <div className="segmented segmented-form" role="radiogroup">
              {options.statuses.map((s) => (
                <label key={s} className={values.status === s ? "is-on" : ""}>
                  <input type="radio" name="status" value={s} checked={values.status === s} onChange={() => change("status", s)} />
                  {s}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="drawer-actions">
            <button type="button" className="btn btn-quiet" onClick={onClose} disabled={busy}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Saving…" : editing ? "Save changes" : "Admit patient"}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
