import { Download, LayoutGrid, List, X } from "lucide-react";

function Select({ label, value, onChange, children }) {
  return (
    <label className="field field-compact">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </label>
  );
}

export default function Filters({
  options, filters, setFilters, stats, view, setView, sort, setSort, onExport, hasActive, onClear,
}) {
  const set = (key, value) =>
    setFilters((f) => {
      const next = { ...f, [key]: value };
      if (key === "department" && value) {
        const dept = options.departments.find((d) => d.name === value);
        if (next.doctor && !dept.doctors.includes(next.doctor)) next.doctor = "";
      }
      return next;
    });

  const deptObj = options.departments.find((d) => d.name === filters.department);
  const doctorList = deptObj
    ? deptObj.doctors
    : options.departments.flatMap((d) => d.doctors).sort((a, b) => a.localeCompare(b));

  const tabs = [
    { value: "", label: "All", count: stats?.total },
    { value: "Admitted", label: "Admitted", count: stats?.admitted },
    { value: "Discharged", label: "Discharged", count: stats?.discharged },
  ];

  return (
    <div className="filters">
      <div className="filters-top">
        <div className="segmented" role="tablist" aria-label="Filter by status">
          {tabs.map((t) => (
            <button
              key={t.label}
              type="button"
              role="tab"
              aria-selected={filters.status === t.value}
              className={filters.status === t.value ? "is-on" : ""}
              onClick={() => set("status", t.value)}
            >
              {t.label}
              {t.count !== undefined && <span className="count">{t.count}</span>}
            </button>
          ))}
        </div>

        <div className="filters-tools">
          <label className="field field-compact field-inline">
            <span>Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Newest admission</option>
              <option value="oldest">Oldest admission</option>
              <option value="name">Name A to Z</option>
              <option value="age">Age, oldest first</option>
            </select>
          </label>
          <div className="view-toggle" role="group" aria-label="Choose layout">
            <button type="button" className={view === "grid" ? "is-on" : ""} onClick={() => setView("grid")} aria-label="Card layout" title="Card layout">
              <LayoutGrid size={18} />
            </button>
            <button type="button" className={view === "table" ? "is-on" : ""} onClick={() => setView("table")} aria-label="Table layout" title="Table layout">
              <List size={18} />
            </button>
          </div>
          <button type="button" className="btn btn-quiet" onClick={onExport}>
            <Download size={17} aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="filters-selects">
        <Select label="Ward" value={filters.ward} onChange={(v) => set("ward", v)}>
          <option value="">All wards</option>
          {options.wards.map((w) => <option key={w.name} value={w.name}>{w.name}</option>)}
        </Select>
        <Select label="Department" value={filters.department} onChange={(v) => set("department", v)}>
          <option value="">All departments</option>
          {options.departments.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
        </Select>
        <Select label="Doctor" value={filters.doctor} onChange={(v) => set("doctor", v)}>
          <option value="">All doctors</option>
          {doctorList.map((d) => <option key={d} value={d}>{d}</option>)}
        </Select>
        {hasActive && (
          <button type="button" className="btn btn-quiet clear" onClick={onClear}>
            <X size={16} aria-hidden="true" />
            <span>Clear filters</span>
          </button>
        )}
      </div>
    </div>
  );
}
