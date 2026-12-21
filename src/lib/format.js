export const fmtNum = (v, unit = "") =>
  `${v.toLocaleString("sl-SI", { maximumFractionDigits: 1, useGrouping: false })}${unit}`;

export const fmt = (v, unit = "") => (v === null || v === undefined ? "–" : fmtNum(v, unit));
