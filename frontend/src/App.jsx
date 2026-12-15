import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CircleAlert, Plus, RefreshCw, SearchX } from "lucide-react";
import { api } from "./api.js";
import { useDebounce, useTheme, useToasts } from "./hooks.js";
import { downloadCSV, greeting, patientToValues, todayStr, toPayload } from "./utils.js";
import Header from "./components/Header.jsx";
import BedMap from "./components/BedMap.jsx";
import Filters from "./components/Filters.jsx";
import PatientCard from "./components/PatientCard.jsx";
import PatientTable from "./components/PatientTable.jsx";
import PatientForm from "./components/PatientForm.jsx";
import ConfirmDialog from "./components/ConfirmDialog.jsx";
import Toasts from "./components/Toasts.jsx";

const NO_FILTERS = { search: "", ward: "", department: "", doctor: "", status: "" };

function sortPatients(list, sort) {
  const out = [...list];
  if (sort === "oldest") out.sort((a, b) => a.admission_date.localeCompare(b.admission_date) || a.id - b.id);
  if (sort === "name") out.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "age") out.sort((a, b) => b.age - a.age);
  return out; // "newest" is the order the server already returns
}

export default function App() {
  const [theme, toggleTheme] = useTheme();
  const { toasts, push, dismiss } = useToasts();

  const [options, setOptions] = useState(null);
  const [stats, setStats] = useState(null);
  const [patients, setPatients] = useState([]);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [sort, setSort] = useState("newest");
  const [view, setView] = useState("grid");
  const [narrow, setNarrow] = useState(() => window.matchMedia("(max-width: 719px)").matches);

  const [loading, setLoading] = useState(true);
  const [slow, setSlow] = useState(false);
  const [loadError, setLoadError] = useState("");

  const [form, setForm] = useState(null); // { patient: null | patientObject }
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const searchRef = useRef(null);
  const latest = useRef(0);

  const debouncedSearch = useDebounce(filters.search, 250);
  const query = useMemo(
    () => ({ search: debouncedSearch, ward: filters.ward, department: filters.department, doctor: filters.doctor, status: filters.status }),
    [debouncedSearch, filters.ward, filters.department, filters.doctor, filters.status]
  );
  const today = options?.today || todayStr();
  const hasActive = Object.values(filters).some(Boolean);

  // ----- data loading
  const loadPatients = useCallback(async () => {
    const id = ++latest.current; // ignore answers that arrive late
    try {
      const data = await api.patients(query);
      if (id !== latest.current) return;
      setPatients(data);
      setLoadError("");
    } catch (err) {
      if (id === latest.current) setLoadError(err.message);
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, [query]);

  const loadStats = useCallback(() => api.stats().then(setStats).catch(() => {}), []);
  const loadOptions = useCallback(() => api.options().then(setOptions).catch((e) => setLoadError(e.message)), []);

  useEffect(() => { loadOptions(); loadStats(); }, [loadOptions, loadStats]);
  useEffect(() => { loadPatients(); }, [loadPatients]);

  const refresh = () => Promise.all([loadPatients(), loadStats()]);
  const retry = () => { setLoading(true); setLoadError(""); loadOptions(); loadStats(); loadPatients(); };

  // The free host sleeps when idle; tell the person why the first load is slow.
  useEffect(() => {
    if (!loading) { setSlow(false); return; }
    const t = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(t);
  }, [loading]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 719px)");
    const onChange = (e) => setNarrow(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // ----- keyboard shortcuts: "/" search, "n" new patient
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || form || toDelete) return;
      const t = e.target;
      if (["INPUT", "SELECT", "TEXTAREA"].includes(t.tagName) || t.isContentEditable) return;
      if (e.key === "/") { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === "n") { e.preventDefault(); setForm({ patient: null }); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [form, toDelete]);

  // ----- actions
  async function savePatient(payload) {
    if (form.patient) {
      await api.update(form.patient.id, payload);
      push("Changes saved");
    } else {
      await api.create(payload);
      push("Patient admitted");
    }
    setForm(null);
    refresh();
  }

  async function undoDischarge(p) {
    try {
      await api.update(p.id, { ...toPayload(patientToValues(p)), status: "Admitted" });
      push(`${p.name} is admitted again`);
    } catch (err) {
      push(err.message, { tone: "error" });
    }
    refresh();
  }

  async function discharge(p) {
    try {
      await api.discharge(p.id);
      push(`${p.name} discharged`, { duration: 8000, action: { label: "Undo", run: () => undoDischarge(p) } });
    } catch (err) {
      push(err.message, { tone: "error" });
    }
    refresh();
  }

  async function confirmDelete() {
    setDeleting(true);
    try {
      await api.remove(toDelete.id);
      push(`${toDelete.name} deleted`);
    } catch (err) {
      push(err.message, { tone: "error" });
    }
    setDeleting(false);
    setToDelete(null);
    refresh();
  }

  const shown = useMemo(() => sortPatients(patients, sort), [patients, sort]);
  const layout = narrow ? "grid" : view;
  const actions = { onEdit: (p) => setForm({ patient: p }), onDischarge: discharge, onDelete: setToDelete };

  // ----- what goes in the list area
  let list;
  if (loading) {
    list = (
      <>
        {slow && (
          <p className="notice" role="status">
            Waking up the server. The free host sleeps when idle, so the first load can take up to a minute.
          </p>
        )}
        <div className="grid" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="card skeleton" />)}
        </div>
      </>
    );
  } else if (loadError) {
    list = (
      <div className="empty">
        <CircleAlert size={30} aria-hidden="true" />
        <h3>Couldn't load patients</h3>
        <p>{loadError}</p>
        <button type="button" className="btn btn-primary" onClick={retry}>
          <RefreshCw size={17} aria-hidden="true" /> <span>Try again</span>
        </button>
      </div>
    );
  } else if (shown.length === 0) {
    list = hasActive ? (
      <div className="empty">
        <SearchX size={30} aria-hidden="true" />
        <h3>No patients match these filters</h3>
        <p>Try a different name, or remove a filter to see more of the ward.</p>
        <button type="button" className="btn btn-primary" onClick={() => setFilters(NO_FILTERS)}>Clear filters</button>
      </div>
    ) : (
      <div className="empty">
        <Plus size={30} aria-hidden="true" />
        <h3>No patients on the board yet</h3>
        <p>Admit the first patient to start tracking beds and discharges.</p>
        <button type="button" className="btn btn-primary" onClick={() => setForm({ patient: null })}>Admit patient</button>
      </div>
    );
  } else if (layout === "table") {
    list = <PatientTable patients={shown} today={today} {...actions} />;
  } else {
    list = (
      <div className="grid">
        {shown.map((p) => <PatientCard key={p.id} patient={p} today={today} {...actions} />)}
      </div>
    );
  }

  const dateLine = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <>
      <Header
        search={filters.search}
        onSearch={(v) => setFilters((f) => ({ ...f, search: v }))}
        searchRef={searchRef}
        theme={theme}
        onToggleTheme={toggleTheme}
        onNew={() => setForm({ patient: null })}
      />

      <main className="wrap">
        {options ? (
          <>
            <BedMap
              options={options}
              stats={stats}
              greetingLine={`${greeting()}. It is ${dateLine}.`}
              activeWard={filters.ward}
              onSelectWard={(ward) => setFilters((f) => ({ ...f, ward }))}
            />
            <Filters
              options={options}
              filters={filters}
              setFilters={setFilters}
              stats={stats}
              view={layout}
              setView={setView}
              sort={sort}
              setSort={setSort}
              onExport={() => (shown.length ? downloadCSV(shown) : push("Nothing to export with these filters", { tone: "error" }))}
              hasActive={hasActive}
              onClear={() => setFilters(NO_FILTERS)}
            />
            {!loading && !loadError && shown.length > 0 && (
              <p className="results" aria-live="polite">
                Showing {shown.length} {shown.length === 1 ? "patient" : "patients"}
              </p>
            )}
            {list}
          </>
        ) : (
          list
        )}
      </main>

      <footer className="wrap foot">
        <span>Press <kbd>/</kbd> to search and <kbd>n</kbd> to admit a patient.</span>
      </footer>

      {form && options && (
        <PatientForm
          key={form.patient?.id ?? "new"}
          options={options}
          patient={form.patient}
          today={today}
          onClose={() => setForm(null)}
          onSubmit={savePatient}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          title={`Delete ${toDelete.name}?`}
          body="This permanently removes the patient record. It can't be undone."
          confirmLabel="Delete patient"
          cancelLabel="Keep patient"
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => !deleting && setToDelete(null)}
        />
      )}

      <Toasts toasts={toasts} onDismiss={dismiss} />
    </>
  );
}
