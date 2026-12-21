import { useState } from "react";
import { fmt } from "../lib/format.js";
import Card from "./Card.jsx";
import Chart from "./Chart.jsx";
import Stat from "./Stat.jsx";
import Wind from "./Wind.jsx";
import { WeatherIcon, kindFor } from "./WeatherIcon.jsx";

// V obetih ARSO dan stoji v tožilniku ("V sredo ...").
const ACCUSATIVE = { ponedeljek: "ponedeljek", torek: "torek", sredo: "sreda", četrtek: "četrtek", petek: "petek", soboto: "sobota", nedeljo: "nedelja" };

const dayLabel = (f) => new Date(f.validUtc).toLocaleDateString("sl-SI", { weekday: "short", day: "numeric", month: "numeric" });

// Besedilo prognostika za izbrani dan (ARSO ga objavi le za prvih nekaj dni).
function textForDay(text, f, index) {
  if (!text) return null;
  if (index === 0) return text.today;
  if (index === 1) return text.tomorrow;
  const weekday = new Date(f.validUtc).toLocaleDateString("sl-SI", { weekday: "long" }).toLowerCase();
  return (text.outlook ?? []).find((p) => ACCUSATIVE[p.match(/^V (\S+)/i)?.[1]?.toLowerCase()] === weekday) ?? null;
}

// Napoved za 10 dni; klik na dan pokaže besedilo, 3-urni graf in številke.
export default function ForecastCard({ forecast, detail, text }) {
  const [sel, setSel] = useState(0);
  if (!forecast?.length) return null;

  const index = Math.min(sel, forecast.length - 1);
  const f = forecast[index];
  const points = detail?.find((d) => d.date === f.date)?.points ?? [];
  const humidity = points.length ? Math.round(points.reduce((s, p) => s + (p.humidity ?? 0), 0) / points.length) : null;
  const body = textForDay(text, f, index);
  const title = new Date(f.validUtc).toLocaleDateString("sl-SI", { weekday: "long", day: "numeric", month: "long" });

  return (
    <Card title="Napoved za 10 dni" note={`Vir: ARSO. Besedilo je napoved dežurnega prognostika za Slovenijo. ${text?.issued ?? ""}`.trim()}>
      {text?.summary && <p className="lead">{text.summary}</p>}

      <div className="forecast" role="tablist">
        {forecast.map((d, i) => (
          <button key={d.validUtc} role="tab" aria-selected={i === index} className={`fc${i === index ? " on" : ""}`} onClick={() => setSel(i)}>
            <span className="muted">{dayLabel(d)}</span>
            <WeatherIcon kind={kindFor(d.icon)} size={64} />
            <strong>{fmt(d.tmax, "°")}</strong>
            <span className="muted">min {fmt(d.tmin, "°")}</span>
            <span>{d.text ?? ""}</span>
            {d.rain > 0 && <span className="rain">{fmt(d.rain, " mm")}</span>}
          </button>
        ))}
      </div>

      <div className="day-detail">
        <h3 className="cap">{title}</h3>
        {body ? <p className="day-text">{body}</p> : <p className="muted">Za ta dan ARSO ne objavlja besedila.</p>}
        {points.length > 1 && (
          <Chart unit="°" height={200} points={points.map((p) => ({ time: p.time, y: p.temp, icon: kindFor(p.icon) }))} />
        )}
        <div className="grid">
          <Stat label="Najnižja">{fmt(f.tmin, "°")}</Stat>
          <Stat label="Najvišja">{fmt(f.tmax, "°")}</Stat>
          <Stat label="Padavine">{fmt(f.rain, " mm")}</Stat>
          <Stat label="Veter"><Wind dir={f.windDir} kmh={f.windKmh} /></Stat>
          {humidity !== null && <Stat label="Vlaga (povprečje)">{humidity} %</Stat>}
        </div>
      </div>
    </Card>
  );
}
