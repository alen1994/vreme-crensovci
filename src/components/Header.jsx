import { clock } from "../lib/weather.js";

export default function Header({ current, theme, onToggleTheme }) {
  return (
    <header>
      <div>
        <h1>Vreme Črenšovci</h1>
        {current && <p className="muted">Postaja {current.station} · meritev ob {clock(current.updated)}</p>}
      </div>
      <button className="theme-btn" onClick={onToggleTheme} aria-label="Zamenjaj temo" title="Zamenjaj temo">
        {theme === "dark" ? "☀️" : "🌙"}
      </button>
    </header>
  );
}
