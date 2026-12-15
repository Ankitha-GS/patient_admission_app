import { CalendarDays, LogOut, Pencil, Stethoscope, Trash2 } from "lucide-react";
import { formatDate, patientCode, stayLabel, wardVars } from "../utils.js";

export function StatusBadge({ status }) {
  return <span className={`badge ${status === "Admitted" ? "badge-ok" : "badge-gone"}`}>{status}</span>;
}

// A patient card is laid out like a hospital wristband: coloured strip, ward written along it.
export default function PatientCard({ patient: p, today, onEdit, onDischarge, onDelete }) {
  return (
    <article className="card" style={wardVars(p.ward)}>
      <div className="band" aria-hidden="true">
        <span>{p.ward}</span>
      </div>

      <div className="card-body">
        <div className="card-head">
          <div>
            <h3>{p.name}</h3>
            <p className="muted small">
              <span className="code">{patientCode(p.id)}</span>
              {"  "}Age {p.age}, {p.gender}
            </p>
          </div>
          <StatusBadge status={p.status} />
        </div>

        <dl className="facts">
          <div>
            <dt><Stethoscope size={15} aria-hidden="true" /> Doctor</dt>
            <dd>{p.doctor}</dd>
          </div>
          <div>
            <dt>Department</dt>
            <dd>{p.department}</dd>
          </div>
          <div>
            <dt><CalendarDays size={15} aria-hidden="true" /> Admitted</dt>
            <dd>
              {formatDate(p.admission_date)}
              <span className="stay">{stayLabel(p, today)}</span>
            </dd>
          </div>
        </dl>

        <div className="card-actions">
          {p.status === "Admitted" ? (
            <button type="button" className="btn btn-soft" onClick={() => onDischarge(p)}>
              <LogOut size={16} aria-hidden="true" />
              <span>Discharge</span>
            </button>
          ) : (
            <span className="muted small">Discharged {formatDate(p.discharged_on)}</span>
          )}
          <div className="row-gap">
            <button type="button" className="icon-btn" onClick={() => onEdit(p)} aria-label={`Edit ${p.name}`} title="Edit">
              <Pencil size={17} />
            </button>
            <button type="button" className="icon-btn icon-danger" onClick={() => onDelete(p)} aria-label={`Delete ${p.name}`} title="Delete">
              <Trash2 size={17} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
