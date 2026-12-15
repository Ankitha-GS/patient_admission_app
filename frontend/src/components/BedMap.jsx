import { useEffect, useState } from "react";
import { wardVars } from "../utils.js";

// The signature element: every ward as a row of beds. Filled bed = admitted patient.
export default function BedMap({ options, stats, activeWard, onSelectWard, greetingLine }) {
  const [intro, setIntro] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setIntro(false), 2400);
    return () => clearTimeout(t);
  }, []);

  const totalBeds = options.wards.reduce((sum, w) => sum + w.beds, 0);
  const taken = stats?.admitted ?? 0;

  return (
    <section className="bedmap" aria-labelledby="bedmap-title">
      <div className="bedmap-head">
        <p className="greeting">{greetingLine}</p>
        <h2 id="bedmap-title">
          {stats ? `${taken} of ${totalBeds} beds ${taken === 1 ? "is" : "are"} taken` : "Loading the ward board"}
        </h2>
        <p className="bedmap-sub">
          {stats
            ? `${stats.admitted_today} admitted today and ${stats.discharged_today} discharged today. Select a ward to filter the list.`
            : "Counting beds…"}
        </p>
      </div>

      <div className="bedrows">
        {options.wards.map((w, r) => {
          const used = stats?.by_ward?.[w.name] ?? 0;
          const filled = Math.min(used, w.beds);
          const over = used - w.beds;
          const active = activeWard === w.name;
          return (
            <button
              key={w.name}
              type="button"
              className={`bedrow${active ? " is-active" : ""}`}
              style={wardVars(w.name)}
              aria-pressed={active}
              aria-label={`${w.name}: ${used} of ${w.beds} beds taken`}
              onClick={() => onSelectWard(active ? "" : w.name)}
            >
              <span className="bedrow-name">
                <span className="band-dot" aria-hidden="true" />
                {w.name}
              </span>
              <span className="beds" aria-hidden="true">
                {Array.from({ length: w.beds }, (_, i) => (
                  <i
                    key={i}
                    className={i < filled ? "bed filled" : "bed"}
                    style={i < filled && intro ? { animationDelay: `${r * 90 + i * 28}ms` } : undefined}
                  />
                ))}
              </span>
              <span className="bedrow-count">
                {used}/{w.beds}
                {over > 0 && <em>over by {over}</em>}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
