const LAT = 46.5497;
const RAD = Math.PI / 180;
const SYNODIC = 29.530588853;
const NEW_MOON_REF = Date.UTC(2000, 0, 6, 18, 14);

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Dolžina dneva v minutah (približek iz sončne deklinacije).
function dayLengthMin(date) {
  const n = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 0)) / 86400000);
  const dec = 23.44 * Math.sin((2 * Math.PI * (284 + n)) / 365) * RAD;
  const cosH = (Math.sin(-0.833 * RAD) - Math.sin(LAT * RAD) * Math.sin(dec)) / (Math.cos(LAT * RAD) * Math.cos(dec));
  return ((2 * Math.acos(clamp(cosH, -1, 1))) / RAD / 15) * 60;
}

// Razlika dolžine dneva glede na včeraj, v minutah.
export function dayLengthDelta(date = new Date()) {
  const y = new Date(date);
  y.setDate(y.getDate() - 1);
  return dayLengthMin(date) - dayLengthMin(y);
}

const toMin = (s) => {
  const m = s?.match(/(\d+):(\d+)\s*\w*$/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

// Iz ARSO nizov "21.12.2026 7:35 CET".
export function dayLengthFromTimes(sunrise, sunset) {
  const a = toMin(sunrise);
  const b = toMin(sunset);
  return a === null || b === null ? null : b - a;
}

export const formatDuration = (min) => `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, "0")} min`;

export function moonInfo(date = new Date()) {
  const days = (date.getTime() - NEW_MOON_REF) / 86400000;
  const age = ((days % SYNODIC) + SYNODIC) % SYNODIC;
  const fraction = age / SYNODIC;
  const names = [
    [0.03, "Mlaj"], [0.22, "Rastoči srp"], [0.28, "Prvi krajec"], [0.47, "Rastoča luna"],
    [0.53, "Polna luna"], [0.72, "Padajoča luna"], [0.78, "Zadnji krajec"], [0.97, "Padajoči srp"],
  ];
  const name = names.find(([lim]) => fraction < lim)?.[1] ?? "Mlaj";
  const inDays = (d) => new Date(date.getTime() + d * 86400000);
  return {
    fraction,
    name,
    illumination: Math.round(((1 - Math.cos(2 * Math.PI * fraction)) / 2) * 100),
    nextFull: inDays(((SYNODIC / 2 - age) + SYNODIC) % SYNODIC),
    nextNew: inDays(SYNODIC - age),
  };
}

// Vetrni hlad (pri hladnem) ali indeks vročine (pri vročem); sicer temperatura.
export function feelsLike(t, windKmh, rh) {
  if (t === null || t === undefined) return null;
  if (t <= 10 && windKmh > 4.8) {
    const p = windKmh ** 0.16;
    return 13.12 + 0.6215 * t - 11.37 * p + 0.3965 * t * p;
  }
  if (t >= 26 && rh !== null && rh !== undefined) {
    const f = t * 1.8 + 32;
    const hi =
      -42.379 + 2.04901523 * f + 10.14333127 * rh - 0.22475541 * f * rh - 0.00683783 * f * f -
      0.05481717 * rh * rh + 0.00122874 * f * f * rh + 0.00085282 * f * rh * rh - 0.00000199 * f * f * rh * rh;
    return (hi - 32) / 1.8;
  }
  return t;
}
