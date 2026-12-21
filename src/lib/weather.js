export const STORM_LABELS = ["Ni nevarnosti neviht", "Možne nevihte", "Verjetne nevihte"];

// 0 = brez, 1 = možne, 2 = verjetne nevihte (modelska ocena Open-Meteo).
export const stormLevel = (s) => (!s ? 0 : s.maxLpi >= 2 || s.maxCape >= 1000 ? 2 : s.maxLpi > 0 || s.maxCape >= 300 ? 1 : 0);

export const clock = (iso) => new Date(iso).toLocaleTimeString("sl-SI", { hour: "2-digit", minute: "2-digit" });
