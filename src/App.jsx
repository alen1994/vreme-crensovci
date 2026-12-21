import { useEffect, useState } from "react";
import RadarMap from "./RadarMap.jsx";
import Chart from "./Chart.jsx";
import { fmt } from "./format.js";
import { WeatherIcon, kindFor } from "./WeatherIcon.jsx";
import MoonPhase from "./MoonPhase.jsx";
import { dayLengthDelta, dayLengthFromTimes, feelsLike, formatDuration, moonInfo } from "./astro.js";


const WARN_ICON = { wind: "💨", rain: "🌧️", TS: "⛈️", snow: "❄️", ice: "🧊", Tx: "🔥", Tn: "🥶", forestFire: "🌲", avalanche: "🏔️" };

// Smer, od koder piha veter.
const DIR = { S: 0, SV: 45, V: 90, JV: 135, J: 180, JZ: 225, Z: 270, SZ: 315 };

function Wind({ dir, kmh }) {
  if (kmh === null || kmh === undefined) return "–";
  return (
    <>
      {dir in DIR && <span className="arrow" style={{ transform: `rotate(${DIR[dir] + 180}deg)` }}>↑</span>}
      {dir} {kmh} km/h
    </>
  );
}

function useWeather() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = () =>
      fetch("/api/weather")
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
        .then((d) => { setData(d); setError(null); })
        .catch((e) => setError(e.message));
    load();
    const id = setInterval(load, 5 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  return { data, error };
}

function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || "dark");
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#070b14" : "#f3f6fb");
  }, [theme]);
  return [theme, () => setTheme((t) => (t === "dark" ? "light" : "dark"))];
}

function Stat({ label, children }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{children}</span>
    </div>
  );
}

function Warnings({ items }) {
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

function Card({ title, note, children }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {children}
      {note && <p className="muted note">{note}</p>}
    </section>
  );
}

const dayLabel = (f) => new Date(f.validUtc).toLocaleDateString("sl-SI", { weekday: "short", day: "numeric", month: "numeric" });

const RANGES = {
  next: { label: "Naslednjih 24 ur", metrics: [["temp", "Temperatura"], ["rain", "Padavine"], ["wind", "Veter"]], note: "Vir: ARSO, postaja Lendava.", rainText: "v naslednjih 24 urah", noRain: "V naslednjih 24 urah ni pričakovanih padavin" },
  past: { label: "Zadnjih 24 ur", metrics: [["temp", "Temperatura"], ["rain", "Padavine"], ["pressure", "Zračni tlak"]], note: "Modelski podatki Open-Meteo za Črenšovce (ARSO zgodovine meritev ne ponuja prek javnega vira).", rainText: "v zadnjih 24 urah", noRain: "V zadnjih 24 urah ni bilo padavin" },
};

function Tabs({ items, value, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {items.map(([id, label]) => (
        <button key={id} role="tab" aria-selected={value === id} className={value === id ? "on" : ""} onClick={() => onChange(id)}>
          {label}
        </button>
      ))}
    </div>
  );
}

function TimelineCard({ hourly, history }) {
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

const AQI_LEVELS = [
  [20, "Zelo dobra", "#22c7b8"],
  [40, "Dobra", "#3cc48f"],
  [60, "Zmerna", "#e3c71f"],
  [80, "Slaba", "#f0603d"],
  [100, "Zelo slaba", "#b3123f"],
  [Infinity, "Izjemno slaba", "#7d2181"],
];

const STORM_LABELS = ["Ni nevarnosti neviht", "Možne nevihte", "Verjetne nevihte"];

const stormLevel = (s) => (!s ? 0 : s.maxLpi >= 2 || s.maxCape >= 1000 ? 2 : s.maxLpi > 0 || s.maxCape >= 300 ? 1 : 0);

const clock = (iso) => new Date(iso).toLocaleTimeString("sl-SI", { hour: "2-digit", minute: "2-digit" });
const shortDate = (d) => d.toLocaleDateString("sl-SI", { day: "numeric", month: "numeric" });

function SunMoonCard({ current }) {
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

function AirStormCard({ air, storm }) {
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

const ACCUSATIVE = { ponedeljek: "ponedeljek", torek: "torek", sredo: "sreda", četrtek: "četrtek", petek: "petek", soboto: "sobota", nedeljo: "nedelja" };

function textForDay(text, f, index) {
  if (!text) return null;
  if (index === 0) return text.today;
  if (index === 1) return text.tomorrow;
  const weekday = new Date(f.validUtc).toLocaleDateString("sl-SI", { weekday: "long" }).toLowerCase();
  return (text.outlook ?? []).find((p) => ACCUSATIVE[p.match(/^V (\S+)/i)?.[1]?.toLowerCase()] === weekday) ?? null;
}

function ForecastCard({ forecast, detail, text }) {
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

function Skeleton() {
  return (
    <>
      {[140, 380, 240].map((h) => <div key={h} className="card skel" style={{ height: h }} />)}
    </>
  );
}

const windWord = (kmh) => (kmh < 10 ? "šibek veter" : kmh < 25 ? "zmeren veter" : kmh < 40 ? "močan veter" : "zelo močan veter");

function Summary({ hourly, forecast }) {
  if (!hourly?.length) return null;
  const temps = hourly.map((h) => h.temp).filter((t) => t !== null);
  const rain = hourly.reduce((s, h) => s + (h.rain ?? 0), 0);
  const wind = Math.max(...hourly.map((h) => h.windKmh ?? 0));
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

function Outlook({ storm, snow }) {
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

export default function App() {
  const { data, error } = useWeather();
  const [theme, toggleTheme] = useTheme();
  const c = data?.current;
  const hourly = data?.hourly;
  const history = data?.history;

  return (
    <main>
      <header>
        <div>
          <h1>Vreme Črenšovci</h1>
          {c && (
            <p className="muted">
              Postaja {c.station} · meritev ob{" "}
              {new Date(c.updated).toLocaleTimeString("sl-SI", { hour: "2-digit", minute: "2-digit" })}
            </p>
          )}
        </div>
        <button className="theme-btn" onClick={toggleTheme} aria-label="Zamenjaj temo" title="Zamenjaj temo">
          {theme === "dark" ? "☀️" : "🌙"}
        </button>
      </header>

      {error && !data && <p className="error">Podatkov ni mogoče naložiti ({error}).</p>}
      {error && data && <p className="muted stale">Povezava prekinjena, prikazani so zadnji znani podatki.</p>}
      {!data && !error && <Skeleton />}

      <Warnings items={data?.warnings} />
      <Summary hourly={hourly} forecast={data?.forecast} />
      <Outlook storm={data?.storm} snow={data?.snow} />

      {c && (
        <section className="card hero">
          <div className="temp">{fmt(c.temp, "°")}</div>
          <div className="grid">
            <Stat label="Občutek">{fmt(feelsLike(c.temp, c.windKmh, c.humidity) === null ? null : Math.round(feelsLike(c.temp, c.windKmh, c.humidity) * 10) / 10, "°")}</Stat>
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
      )}

      <ForecastCard forecast={data?.forecast} detail={data?.detail} text={data?.text} />

      <Card title="Radarska slika padavin">
        <RadarMap theme={theme} />
      </Card>

      {(hourly?.length > 1 || history?.length > 1) && <TimelineCard hourly={hourly} history={history} />}

      <div className="pair">
        {c && <SunMoonCard current={c} />}
        {(data?.air || data?.storm) && <AirStormCard air={data.air} storm={data.storm} />}
      </div>

      <footer className="muted">
        Viri: <a href="https://meteo.arso.gov.si/">ARSO</a> (meritve postaje Lendava, napoved, opozorila),{" "}
        <a href="https://www.rainviewer.com/">RainViewer</a> (radar),{" "}
        <a href="https://open-meteo.com/">Open-Meteo</a> (zgodovina, zrak, nevihte), podlaga zemljevida Esri, ikone <a href="https://github.com/basmilius/weather-icons">Meteocons</a>.
      </footer>
    </main>
  );
}
