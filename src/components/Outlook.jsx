import { fmt } from "../lib/format.js";
import { STORM_LABELS, clock, stormLevel } from "../lib/weather.js";

// Oznake nevihte in snega na vrhu strani.
export default function Outlook({ storm, snow }) {
  if (!storm && !snow) return null;
  const level = stormLevel(storm);
  const sameDay = snow?.from && new Date(snow.from).toDateString() === new Date().toDateString();
  const when = snow?.from && `${sameDay ? "" : new Date(snow.from).toLocaleDateString("sl-SI", { weekday: "long" }) + " "}od ${clock(snow.from)}`;
  return (
    <div className="chips">
      {storm && (
        <span className={`chip ${level === 2 ? "red" : level === 1 ? "yellow" : "gray"}`}>
          ⚡ {level === 0 ? "Brez neviht (24 ur)" : `${STORM_LABELS[level]} · okoli ${clock(storm.peakTime)}`}
        </span>
      )}
      {snow && (
        <span className={`chip ${snow.from ? "blue" : "gray"}`}>
          ❄️ {snow.from ? `Možen sneg · ${when}${snow.total > 0 ? ` · ${fmt(Math.round(snow.total * 10) / 10, " cm")}` : ""}` : "Sneg ni napovedan (5 dni)"}
        </span>
      )}
    </div>
  );
}
