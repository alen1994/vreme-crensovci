import { dayLengthDelta, dayLengthFromTimes, formatDuration, moonInfo } from "../lib/astro.js";
import Card from "./Card.jsx";
import MoonPhase from "./MoonPhase.jsx";
import Stat from "./Stat.jsx";

const shortDate = (d) => d.toLocaleDateString("sl-SI", { day: "numeric", month: "numeric" });

export default function SunMoonCard({ current }) {
  const now = new Date();
  const moon = moonInfo(now);
  const length = dayLengthFromTimes(current?.sunrise, current?.sunset);
  const delta = dayLengthDelta(now);
  const deltaText = `${delta >= 0 ? "+" : "−"}${Math.floor(Math.abs(delta))} min ${Math.round((Math.abs(delta) % 1) * 60)} s`;

  return (
    <Card title="Sonce in luna" note="Faza lune in naslednji datumi so približni.">
      <div className="sunmoon">
        <div className="grid">
          <Stat label="Sončni vzhod">{current?.sunrise?.split(" ")[1] ?? "–"}</Stat>
          <Stat label="Sončni zahod">{current?.sunset?.split(" ")[1] ?? "–"}</Stat>
          <Stat label="Dolžina dneva">{length === null ? "–" : formatDuration(length)}</Stat>
          <Stat label="Glede na včeraj">{deltaText}</Stat>
        </div>
        <div className="moon">
          <MoonPhase fraction={moon.fraction} size={64} />
          <div>
            <strong>{moon.name}</strong>
            <span className="muted">Osvetljena {moon.illumination} %</span>
            <span className="muted">Polna luna {shortDate(moon.nextFull)} · mlaj {shortDate(moon.nextNew)}</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
