import { useState } from "react";
import { fmt } from "../lib/format.js";
import { clock } from "../lib/weather.js";
import Card from "./Card.jsx";
import Chart from "./Chart.jsx";
import Tabs from "./Tabs.jsx";
import { WeatherIcon, kindFor } from "./WeatherIcon.jsx";

const METRICS = [["temp", "Temperatura"], ["pop", "Možnost dežja"], ["rain", "Količina padavin"], ["wind", "Veter"]];

const CAPTIONS = {
  pop: "Kolikšna je možnost, da bo v tej uri deževalo ali snežilo (odstotki).",
  rain: "Koliko padavin je napovedanih v posamezni uri (milimetri; 1 mm je 1 liter na m²).",
};

const dayKey = (iso) => new Date(iso).toLocaleDateString("sv-SE");

// Dan z 3-urnimi točkami uskladimo: 1-urne točke obdržimo samo na istih urah.
function thin(points) {
  const coarse = points.find((p) => p.step === 3);
  if (!coarse) return points;
  const mod = new Date(coarse.time).getUTCHours() % 3;
  return points.filter((p) => p.step === 3 || new Date(p.time).getUTCHours() % 3 === mod);
}

function groupByDay(hourly) {
  const days = new Map();
  hourly.forEach((p) => {
    const key = dayKey(p.time);
    if (!days.has(key)) days.set(key, []);
    days.get(key).push(p);
  });
  return [...days.entries()].map(([key, pts]) => ({ key, points: thin(pts) })).filter((d) => d.points.length > 1);
}

function dayLabel(key) {
  const today = new Date();
  const tomorrow = new Date(today.getTime() + 86400000);
  if (key === dayKey(today)) return "Danes";
  if (key === dayKey(tomorrow)) return "Jutri";
  return new Date(`${key}T12:00:00`).toLocaleDateString("sl-SI", { weekday: "short", day: "numeric" });
}

// Vreme po urah: izbira dneva, graf in vrstica ur.
export default function HourlyCard({ hourly }) {
  const [selDay, setSelDay] = useState(null);
  const [metric, setMetric] = useState("temp");
  const days = groupByDay(hourly ?? []);
  if (!days.length) return null;

  const day = days.find((d) => d.key === selDay) ?? days[0];
  const pts = day.points;

  const charts = {
    temp: <Chart unit="°" height={230} points={pts.map((p) => ({ time: p.time, y: p.temp, icon: kindFor(p.icon) }))} />,
    rain: <Chart variant="bars" unit=" mm" height={210} points={pts.map((p) => ({ time: p.time, y: p.rain ?? 0 }))} />,
    pop: <Chart variant="bars" unit=" %" height={210} maxValue={100} points={pts.map((p) => ({ time: p.time, y: p.pop ?? 0 }))} />,
    wind: <Chart unit=" km/h" height={210} points={pts.map((p) => ({ time: p.time, y: p.windKmh ?? 0 }))} />,
  };

  return (
    <Card title="Vreme po urah" note="Vir: ARSO, lokacija Lendava; verjetnost padavin je modelska ocena Open-Meteo. Prvi dnevi so po urah, kasnejši po 3 ure.">
      <div className="tabrow">
        <Tabs items={days.map((d) => [d.key, dayLabel(d.key)])} value={day.key} onChange={setSelDay} />
        <Tabs items={METRICS} value={metric} onChange={setMetric} />
      </div>
      {CAPTIONS[metric] && <p className="muted caption">{CAPTIONS[metric]}</p>}
      {charts[metric]}
      <div className="hours">
        {pts.map((p) => (
          <div className="hour" key={p.time}>
            <span className="muted">{clock(p.time)}</span>
            <WeatherIcon kind={kindFor(p.icon)} size={40} />
            <strong>{fmt(p.temp, "°")}</strong>
            <span className="rain">{p.pop > 0 ? `${p.pop} %` : "\u00a0"}</span>
            <span className="muted">{p.rain > 0 ? fmt(p.rain, " mm") : "\u00a0"}</span>
            <span className="muted">{fmt(p.windKmh, " km/h")}</span>
          </div>
        ))}
      </div>
      <p className="muted caption">Pod temperaturo: možnost padavin (%), količina padavin (mm) in veter.</p>
    </Card>
  );
}
