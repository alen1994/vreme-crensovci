import { fmt } from "../lib/format.js";
import { feelsLike } from "../lib/astro.js";
import Stat from "./Stat.jsx";
import Wind from "./Wind.jsx";

export default function CurrentCard({ current: c }) {
  const feels = feelsLike(c.temp, c.windKmh, c.humidity);
  return (
    <section className="card hero">
      <div className="temp">{fmt(c.temp, "°")}</div>
      <div className="grid">
        <Stat label="Občutek">{fmt(feels === null ? null : Math.round(feels * 10) / 10, "°")}</Stat>
        <Stat label="Vlaga">{fmt(c.humidity, " %")}</Stat>
        <Stat label="Veter"><Wind dir={c.windDir} kmh={c.windKmh} /></Stat>
        <Stat label="Sunki">{fmt(c.gustKmh, " km/h")}</Stat>
        <Stat label="Tlak">{fmt(c.pressure, " hPa")}</Stat>
        <Stat label="Rosišče">{fmt(c.dewpoint, "°")}</Stat>
        <Stat label="Padavine">{fmt(c.rain, " mm")}</Stat>
        <Stat label="Sončno obsevanje">{fmt(c.solar, " W/m²")}</Stat>
        <Stat label="Sončni vzhod / zahod">{c.sunrise?.split(" ")[1] ?? "–"} / {c.sunset?.split(" ")[1] ?? "–"}</Stat>
      </div>
    </section>
  );
}
