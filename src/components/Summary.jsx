import { fmt } from "../lib/format.js";

const windWord = (kmh) => (kmh < 10 ? "šibek veter" : kmh < 25 ? "zmeren veter" : kmh < 40 ? "močan veter" : "zelo močan veter");

// Enovrstični povzetek naslednjih 24 ur.
export default function Summary({ hourly, forecast }) {
  const until = Date.now() + 24 * 3600 * 1000;
  const next24 = (hourly ?? []).filter((h) => new Date(h.time).getTime() <= until);
  if (!next24.length) return null;
  const temps = next24.map((h) => h.temp).filter((t) => t !== null);
  const rain = next24.reduce((s, h) => s + (h.rain ?? 0), 0);
  const wind = Math.max(...next24.map((h) => h.windKmh ?? 0));
  const parts = [
    forecast?.[0]?.text,
    temps.length && `${Math.round(Math.min(...temps))}° do ${Math.round(Math.max(...temps))}°`,
    rain > 0 ? `padavine do ${fmt(Math.round(rain * 10) / 10, " mm")}` : "brez padavin",
    windWord(wind),
  ].filter(Boolean);
  return (
    <p className="summary-line">
      <strong>Naslednjih 24 ur:</strong> {parts.join(", ")}.
    </p>
  );
}
