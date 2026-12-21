const WARN_ICON = { wind: "💨", rain: "🌧️", TS: "⛈️", snow: "❄️", ice: "🧊", Tx: "🔥", Tn: "🥶", forestFire: "🌲", avalanche: "🏔️" };

export default function Warnings({ items }) {
  if (!items?.length) return null;
  return (
    <section className="warnings">
      {items.map((w, i) => (
        <a key={i} className={`warn lvl${w.level}`} href="https://meteo.arso.gov.si/met/sl/warning/">
          <span className="warn-icon">{WARN_ICON[w.type] ?? "⚠️"}</span>
          <span>
            <strong>{w.title}</strong>
            <small>do {new Date(w.expires).toLocaleString("sl-SI", { weekday: "short", hour: "2-digit", minute: "2-digit" })}</small>
          </span>
        </a>
      ))}
    </section>
  );
}
