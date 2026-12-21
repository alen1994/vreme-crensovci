// Ikone: Meteocons (Bas Milius), licenca MIT.
export function kindFor(code = "") {
  const parts = (code ?? "").split("_");
  const rest = parts.slice(1).join("_");
  const rain = rest.includes("RA");
  const snow = rest.includes("SN");
  return {
    sky: parts[0],
    night: parts.includes("night"),
    precip: rest.includes("TS") ? "ts"
      : rain && snow ? "sleet"
      : snow ? "snow"
      : rain ? (rest.includes("light") ? "drizzle" : "rain")
      : rest.includes("FG") ? "fog"
      : null,
  };
}

export function iconName({ sky, night, precip }) {
  const t = night ? "night" : "day";
  if (precip === "ts") return sky === "overcast" || sky === "prevCloudy" ? "thunderstorms-rain" : `thunderstorms-${t}-rain`;
  const p = precip ? `-${precip}` : "";
  switch (sky) {
    case "clear": return precip ? (precip === "fog" ? `fog-${t}` : `mostly-clear-${t}${p}`) : `clear-${t}`;
    case "mostClear": return `mostly-clear-${t}${p}`;
    case "partCloudy": return `partly-cloudy-${t}${p}`;
    case "prevCloudy": return `overcast-${t}${p}`;
    default: return precip ? `overcast${p}` : "cloudy";
  }
}

export const iconUrl = (kind) => `/icons/${iconName(kind)}.svg`;

export function WeatherIcon({ kind, size = 48 }) {
  return <img src={iconUrl(kind)} width={size} height={size} alt="" className="wx-icon" />;
}
