import { useState } from "react";
import { fmt } from "../lib/format.js";
import Card from "./Card.jsx";
import Chart from "./Chart.jsx";
import Tabs from "./Tabs.jsx";
import { kindFor } from "./WeatherIcon.jsx";

const RANGES = {
  next: {
    label: "Naslednjih 24 ur",
    metrics: [["temp", "Temperatura"], ["rain", "Padavine"], ["wind", "Veter"]],
    note: "Vir: ARSO, postaja Lendava.",
    rainText: "v naslednjih 24 urah",
    noRain: "V naslednjih 24 urah ni pričakovanih padavin",
  },
  past: {
    label: "Zadnjih 24 ur",
    metrics: [["temp", "Temperatura"], ["rain", "Padavine"], ["pressure", "Zračni tlak"]],
    note: "Modelski podatki Open-Meteo za Črenšovce (ARSO zgodovine meritev ne ponuja prek javnega vira).",
    rainText: "v zadnjih 24 urah",
    noRain: "V zadnjih 24 urah ni bilo padavin",
  },
};

// Grafi za naslednjih in zadnjih 24 ur z zavihki.
export default function TimelineCard({ hourly, history }) {
  const hasNext = hourly?.length > 1;
  const hasPast = history?.length > 1;
  const [range, setRange] = useState(hasNext ? "next" : "past");
  const [metric, setMetric] = useState("temp");
  if (!hasNext && !hasPast) return null;

  const cfg = RANGES[range];
  const data = range === "next" ? hourly : history;
  const active = cfg.metrics.some(([id]) => id === metric) ? metric : "temp";
  const rainOf = (p) => p.rain ?? 0;
  const totalRain = data.reduce((s, p) => s + rainOf(p), 0);

  const charts = {
    temp: <Chart unit="°" height={range === "next" ? 230 : 200} points={data.map((p) => ({ time: p.time, y: p.temp, icon: range === "next" ? kindFor(p.icon) : undefined }))} />,
    rain: <Chart variant="bars" unit=" mm" height={210} points={data.map((p) => ({ time: p.time, y: rainOf(p) }))} />,
    wind: <Chart unit=" km/h" height={210} points={data.map((p) => ({ time: p.time, y: p.windKmh ?? 0 }))} />,
    pressure: <Chart unit=" hPa" height={200} points={data.map((p) => ({ time: p.time, y: p.pressure }))} />,
  };

  return (
    <Card title="Časovni potek" note={cfg.note}>
      <div className="tabrow">
        <Tabs
          items={[[hasNext && "next", RANGES.next.label], [hasPast && "past", RANGES.past.label]].filter(([id]) => id)}
          value={range}
          onChange={setRange}
        />
        <Tabs items={cfg.metrics} value={active} onChange={setMetric} />
      </div>
      {active === "rain" && (
        <p className="summary">
          {totalRain > 0 ? <>Skupaj <strong>{fmt(Math.round(totalRain * 10) / 10, " mm")}</strong> {cfg.rainText}</> : cfg.noRain}
        </p>
      )}
      {charts[active]}
    </Card>
  );
}
