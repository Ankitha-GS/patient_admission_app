import { LogOut, Pencil, Trash2 } from "lucide-react";
import { formatDate, patientCode, stayLabel, wardVars } from "../utils.js";
import { StatusBadge } from "./PatientCard.jsx";

export default function PatientTable({ patients, today, onEdit, onDischarge, onDelete }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col">Patient</th>
            <th scope="col">Ward</th>
            <th scope="col">Department</th>
            <th scope="col">Doctor</th>
            <th scope="col">Admitted</th>
            <th scope="col">Status</th>
            <th scope="col"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {patients.map((p) => (
            <tr key={p.id}>
              <td>
                <strong>{p.name}</strong>
                <div className="muted small">
                  <span className="code">{patientCode(p.id)}</span>
                  {"  "}Age {p.age}, {p.gender}
                </div>
              </td>
              <td>
                <span className="ward-chip" style={wardVars(p.ward)}>
                  <span className="band-dot" aria-hidden="true" />
                  {p.ward}
                </span>
              </td>
              <td>{p.department}</td>
              <td>{p.doctor}</td>
              <td>
                {formatDate(p.admission_date)}
                <div className="muted small">{stayLabel(p, today)}</div>
              </td>
              <td><StatusBadge status={p.status} /></td>
              <td>
                <div className="row-gap end">
                  {p.status === "Admitted" && (
                    <button type="button" className="icon-btn" onClick={() => onDischarge(p)} aria-label={`Discharge ${p.name}`} title="Discharge">
                      <LogOut size={17} />
                    </button>
                  )}
                  <button type="button" className="icon-btn" onClick={() => onEdit(p)} aria-label={`Edit ${p.name}`} title="Edit">
                    <Pencil size={17} />
                  </button>
                  <button type="button" className="icon-btn icon-danger" onClick={() => onDelete(p)} aria-label={`Delete ${p.name}`} title="Delete">
                    <Trash2 size={17} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
