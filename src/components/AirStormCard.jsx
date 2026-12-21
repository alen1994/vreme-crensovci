import { fmt } from "../lib/format.js";
import { STORM_LABELS, clock, stormLevel } from "../lib/weather.js";
import Card from "./Card.jsx";
import Stat from "./Stat.jsx";

// [zgornja meja EAQI, oznaka, barva]
const AQI_LEVELS = [
  [20, "Zelo dobra", "#22c7b8"],
  [40, "Dobra", "#3cc48f"],
  [60, "Zmerna", "#e3c71f"],
  [80, "Slaba", "#f0603d"],
  [100, "Zelo slaba", "#b3123f"],
  [Infinity, "Izjemno slaba", "#7d2181"],
];

export default function AirStormCard({ air, storm }) {
  const level = stormLevel(storm);
  const aqi = air && AQI_LEVELS.find(([max]) => air.aqi <= max);

  return (
    <Card title="Zrak in nevihte" note="Vir: Open-Meteo (model). Nevihe so modelska ocena za naslednjih 24 ur, ne dejanski udarci strel.">
      <div className="air">
        {air && (
          <div>
            <div className="aqi">
              <span className="aqi-num" style={{ color: aqi[2] }}>{air.aqi}</span>
              <span><strong>{aqi[1]}</strong><small className="muted">Evropski indeks kakovosti zraka</small></span>
            </div>
            <div className="aqi-bar">
              {AQI_LEVELS.map(([, , color]) => <i key={color} style={{ background: color }} />)}
              <b style={{ left: `${Math.min(air.aqi, 120) / 1.2}%` }} />
            </div>
            <div className="grid">
              <Stat label="PM2,5">{fmt(air.pm25, " µg/m³")}</Stat>
              <Stat label="PM10">{fmt(air.pm10, " µg/m³")}</Stat>
              <Stat label="Ozon">{fmt(air.ozone, " µg/m³")}</Stat>
              <Stat label="NO₂">{fmt(air.no2, " µg/m³")}</Stat>
            </div>
          </div>
        )}
        {storm && (
          <div className={`storm lvl${level}`}>
            <span className="storm-icon">⚡</span>
            <div>
              <strong>{STORM_LABELS[level]}</strong>
              <span className="muted">
                {level === 0 ? "V naslednjih 24 urah model ne napoveduje neviht." : `Najvišje tveganje okoli ${clock(storm.peakTime)}.`}
              </span>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
