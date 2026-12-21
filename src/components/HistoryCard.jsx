import { useState } from "react";
import { fmt } from "../lib/format.js";
import Card from "./Card.jsx";
import Chart from "./Chart.jsx";
import Tabs from "./Tabs.jsx";

const METRICS = [["temp", "Temperatura"], ["rain", "Padavine"], ["pressure", "Zračni tlak"]];

// Zadnjih 24 ur (model Open-Meteo, ker ARSO zgodovine meritev ne ponuja).
export default function HistoryCard({ history }) {
  const [metric, setMetric] = useState("temp");
  if (!(history?.length > 1)) return null;

  const rainOf = (p) => p.rain ?? 0;
  const totalRain = history.reduce((s, p) => s + rainOf(p), 0);

  const charts = {
    temp: <Chart unit="°" height={200} points={history.map((p) => ({ time: p.time, y: p.temp }))} />,
    rain: <Chart variant="bars" unit=" mm" height={210} points={history.map((p) => ({ time: p.time, y: rainOf(p) }))} />,
    pressure: <Chart unit=" hPa" height={200} points={history.map((p) => ({ time: p.time, y: p.pressure }))} />,
  };

  return (
    <Card title="Zadnjih 24 ur" note="Modelski podatki Open-Meteo za Črenšovce (ARSO zgodovine meritev ne ponuja prek javnega vira).">
      <div className="tabrow">
        <Tabs items={METRICS} value={metric} onChange={setMetric} />
      </div>
      {metric === "rain" && (
        <p className="summary">
          {totalRain > 0 ? <>Skupaj <strong>{fmt(Math.round(totalRain * 10) / 10, " mm")}</strong> v zadnjih 24 urah</> : "V zadnjih 24 urah ni bilo padavin"}
        </p>
      )}
      {charts[metric]}
    </Card>
  );
}
