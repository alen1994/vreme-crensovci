import { XMLParser } from "fast-xml-parser";

const BASE = "https://meteo.arso.gov.si/uploads/probase/www";
const OBS_URL = `${BASE}/observ/surface/text/sl/observationAms_LENDAVA_latest.xml`;
const FC_URL = `${BASE}/fproduct/text/sl/forecast_si_latest.xml`;
// ARSO nima lokacije Črenšovci; Lendava je najbližja.
const HOURLY_URL = "https://vreme.arso.gov.si/api/1.0/location/?location=Lendava";
const REGION_ID = "SI_POMURSKA_";
const LAT = 46.5497;
const LON = 16.2886;

const parser = new XMLParser({ parseTagValue: false });

async function get(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status}: ${url}`);
  return res;
}
const loadXml = async (url) => parser.parse(await (await get(url)).text());

const num = (v) => (v === undefined || v === null || v === "" ? null : Number(v));
const list = (v) => (Array.isArray(v) ? v : v ? [v] : []);

async function loadCurrent() {
  const xml = await loadXml(OBS_URL);
  const o = list(xml.data.metData)[0];
  if (!o) throw new Error("Postaja ni najdena");
  return {
    station: o.domain_shortTitle,
    updated: o.tsUpdated_RFC822,
    sunrise: o.sunrise,
    sunset: o.sunset,
    temp: num(o.t),
    dewpoint: num(o.td),
    humidity: num(o.rh),
    windDir: o.dd_shortText || null,
    windKmh: num(o.ffavg_val_kmh),
    gustKmh: num(o.ffmax_val_kmh),
    pressure: num(o.msl),
    rain: num(o.rr_val),
    rain12h: num(o.tp_12h_acc),
    solar: num(o.gSunRad),
  };
}

async function loadDaily() {
  const xml = await loadXml(FC_URL);
  return list(xml.data.metData)
    .filter((m) => m.domain_meteosiId === REGION_ID)
    .map((m) => ({
      validUtc: m.valid_UTC,
      day: m.valid_day,
      valid: m.valid,
      icon: m["nn_icon-wwsyn_icon"] || m.nn_icon || null,
      text: m.wwsyn_longText || m.nn_shortText || null,
      temp: num(m.t),
      tmin: num(m.tnsyn),
      tmax: num(m.txsyn),
      windDir: m.dd_shortText || null,
      windKmh: num(m.ff_val_kmh),
    }));
}

async function loadHourly() {
  const json = await (await get(HOURLY_URL)).json();
  const from = Date.now() - 60 * 60 * 1000;
  return json.forecast1h.features[0].properties.days
    .flatMap((d) => d.timeline)
    .filter((e) => new Date(e.valid).getTime() >= from)
    .slice(0, 25)
    .map((e) => ({
      time: e.valid,
      temp: num(e.t),
      rain: num(e.tp_acc),
      snow: num(e.sn_acc),
      windKmh: num(e.ff_val),
      windDir: e.dd_shortText || null,
      humidity: num(e.rh),
      icon: e.clouds_icon_wwsyn_icon || null,
    }));
}

// ARSO ne ponuja zgodovine meritev, zato model Open-Meteo za Črenšovce.
async function loadHistory() {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}` +
    "&hourly=temperature_2m,pressure_msl,precipitation&past_days=2&forecast_days=1&timezone=UTC";
  const h = (await (await get(url)).json()).hourly;
  const now = Date.now();
  return h.time
    .map((t, i) => ({
      time: `${t}:00Z`,
      temp: h.temperature_2m[i],
      pressure: h.pressure_msl[i],
      rain: h.precipitation[i],
    }))
    .filter((p) => new Date(p.time).getTime() <= now)
    .slice(-25);
}

async function loadAir() {
  const url =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${LAT}&longitude=${LON}` +
    "&current=european_aqi,pm10,pm2_5,ozone,nitrogen_dioxide&timezone=UTC";
  const c = (await (await get(url)).json()).current;
  return { aqi: c.european_aqi, pm10: c.pm10, pm25: c.pm2_5, ozone: c.ozone, no2: c.nitrogen_dioxide, time: `${c.time}:00Z` };
}

// Modelski kazalnik (ne dejanske strele): najvišja vrednost v naslednjih 24 urah.
async function loadStorm() {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}` +
    "&hourly=lightning_potential,cape&forecast_days=2&timezone=UTC";
  const h = (await (await get(url)).json()).hourly;
  const now = Date.now();
  const hours = h.time
    .map((t, i) => ({ time: `${t}:00Z`, lpi: h.lightning_potential[i] ?? 0, cape: h.cape[i] ?? 0 }))
    .filter((p) => new Date(p.time).getTime() >= now - 3600 * 1000)
    .slice(0, 24);
  const peak = hours.reduce((a, b) => (b.lpi * 1000 + b.cape > a.lpi * 1000 + a.cape ? b : a), hours[0]);
  return { maxLpi: Math.max(...hours.map((p) => p.lpi)), maxCape: Math.max(...hours.map((p) => p.cape)), peakTime: peak.time };
}

// Prvi sneg v ARSO 3-urni napovedi za naslednjih 5 dni.
async function loadSnow() {
  const json = await (await get(HOURLY_URL)).json();
  const from = Date.now() - 3 * 3600 * 1000;
  const until = Date.now() + 5 * 86400 * 1000;
  const snowy = json.forecast3h.features[0].properties.days
    .flatMap((d) => d.timeline)
    .filter((e) => {
      const t = new Date(e.valid).getTime();
      return t >= from && t <= until && (/SN/.test(e.clouds_icon_wwsyn_icon ?? "") || num(e.sn_acc) > 0);
    });
  return { from: snowy[0]?.valid ?? null, total: snowy.reduce((s, e) => s + (num(e.sn_acc) ?? 0), 0) };
}

const WARNING_TYPES = ["wind", "rain", "TS", "snow", "ice", "Tx", "Tn", "forestFire", "avalanche"];
const warningUrl = (t) => `${BASE}/warning/text/sl/warning_${t}_SLOVENIA_NORTH-EAST_latest_CAP.xml`;

async function loadWarnings() {
  const results = await Promise.allSettled(WARNING_TYPES.map((t) => loadXml(warningUrl(t))));
  const now = Date.now();
  return results
    .filter((r) => r.status === "fulfilled")
    .flatMap((r) => list(r.value.alert?.info))
    .map((info) => {
      const param = (name) => list(info.parameter).find((p) => p.valueName === name)?.value ?? "";
      return {
        type: param("awareness_type").split(";")[1]?.trim() ?? "",
        level: Number(param("awareness_level").split(";")[0]),
        title: info.event,
        expires: info.expires,
      };
    })
    .filter((w) => w.level >= 2 && new Date(w.expires).getTime() > now)
    .sort((a, b) => b.level - a.level);
}

export default async function handler(req, res) {
  const names = ["current", "forecast", "hourly", "history", "warnings", "air", "storm", "snow"];
  const results = await Promise.allSettled([loadCurrent(), loadDaily(), loadHourly(), loadHistory(), loadWarnings(), loadAir(), loadStorm(), loadSnow()]);
  const out = Object.fromEntries(names.map((n, i) => [n, results[i].status === "fulfilled" ? results[i].value : null]));

  if (results.every((r) => r.status === "rejected")) {
    return res.status(502).json({ error: results[0].reason?.message ?? "ARSO ni dosegljiv" });
  }
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
  res.status(200).json(out);
}
