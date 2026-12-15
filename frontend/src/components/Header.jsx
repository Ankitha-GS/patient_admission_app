import { Moon, Plus, Search, Sun } from "lucide-react";

export function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
        <rect x="2" y="9" width="28" height="14" rx="7" fill="currentColor" />
        <circle cx="9" cy="16" r="2.2" fill="var(--surface)" />
        <circle cx="23" cy="16" r="2.2" fill="var(--surface)" />
      </svg>
      <span className="logo-word">Wardroom</span>
    </span>
  );
}

export default function Header({ search, onSearch, searchRef, theme, onToggleTheme, onNew }) {
  return (
    <header className="topbar">
      <div className="wrap topbar-inner">
        <Logo />

        <div className="search">
          <Search size={18} aria-hidden="true" />
          <input
            ref={searchRef}
            type="search"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search patients by name"
            aria-label="Search patients by name"
          />
          <kbd aria-hidden="true">/</kbd>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            title={theme === "dark" ? "Light theme" : "Dark theme"}
          >
            {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          <button type="button" className="btn btn-primary" onClick={onNew}>
            <Plus size={18} aria-hidden="true" />
            <span>Admit patient</span>
          </button>
        </div>
      </div>
    </header>
  );
}
