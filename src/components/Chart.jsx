import { useEffect, useId, useRef, useState } from "react";
import { fmtNum } from "../lib/format.js";
import { iconUrl } from "./WeatherIcon.jsx";

function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(e.contentRect.width, 200)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

const hour = (iso) => new Date(iso).toLocaleTimeString("sl-SI", { hour: "2-digit", minute: "2-digit" });

// points: [{ time, y, rain?, icon? }]
export default function Chart({ points, unit = "", height = 180, variant = "line", maxValue }) {
  const [ref, w] = useWidth();
  const gid = useId();
  const n = points.length;
  if (n < 2) return <div ref={ref} />;
  const asBars = variant === "bars";

  const hasIcons = points.some((p) => p.icon);
  const top = hasIcons ? 62 : 24;
  const bottom = 34;
  const px = 16;
  const plotH = height - top - bottom;

  const ys = points.map((p) => p.y);
  let min = Math.min(...ys);
  let max = Math.max(...ys);
  if (asBars) { min = 0; max = maxValue ?? Math.max(1, max * 1.2); }
  else if (max - min < 2) { max += 1; min -= 1; }

  const x = (i) => px + (i / (n - 1)) * (w - 2 * px);
  const y = (v) => top + (1 - (v - min) / (max - min)) * plotH;
  const baseY = top + plotH;

  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(" ");
  const area = `${line} L${x(n - 1)},${baseY} L${x(0)},${baseY} Z`;

  const iMax = ys.indexOf(Math.max(...ys));
  const iMin = ys.indexOf(Math.min(...ys));
  const labelStep = Math.max(1, Math.round(n / (w < 460 ? 5 : 8)));
  const iconStep = Math.max(1, Math.round(n / (w < 460 ? 6 : 12)));
  const barW = Math.max(3, (w - 2 * px) / n - 4);
  const fmt = (v) => fmtNum(v, unit);

  // Vrednosti ob točkah: dovolj narazen, brez prekrivanja z najvišjo/najnižjo oznako.
  const dx = (w - 2 * px) / (n - 1);
  const valStep = Math.max(1, Math.ceil(46 / dx));
  const short = unit.startsWith(" ") ? (unit.trim() === "%" ? "%" : "") : unit;
  const showVal = (i) =>
    i % valStep === 0 && Math.abs(i - iMax) * dx >= 40 && (asBars || Math.abs(i - iMin) * dx >= 40) && (!asBars || ys[i] > 0);

  return (
    <div ref={ref} className="chart">
      <svg width={w} height={height} role="img">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {asBars && points.map((p, i) => {
          const h = baseY - y(p.y);
          return (
            <g key={`b${i}`}>
              <rect x={x(i) - barW / 2} y={top} width={barW} height={plotH} rx="3" className="chart-track" />
              {h > 0.5 && <rect x={x(i) - barW / 2} y={y(p.y)} width={barW} height={h} rx="3" className="chart-bar" />}
              <rect x={x(i) - barW / 2} y={top} width={barW} height={plotH} fill="transparent">
                <title>{`${hour(p.time)}: ${fmt(p.y)}`}</title>
              </rect>
            </g>
          );
        })}
        {asBars && ys[iMax] > 0 && (
          <text x={Math.min(Math.max(x(iMax), 22), w - 22)} y={y(ys[iMax]) - 6} textAnchor="middle" className="chart-val">{fmt(ys[iMax])}</text>
        )}

        {!asBars && <path d={area} fill={`url(#${gid})`} />}
        {!asBars && <path d={line} className="chart-line" />}

        {points.map((p, i) => i % iconStep === 0 && p.icon && (
          <image key={`i${i}`} href={iconUrl(p.icon)} x={x(i) - 20} y={0} width={40} height={40} />
        ))}

        {!asBars && [iMax, iMin].map((i, k) => (k === 1 && iMin === iMax ? null : (
          <g key={k}>
            <circle cx={x(i)} cy={y(ys[i])} r="4" className="chart-dot" />
            <text x={Math.min(Math.max(x(i), 22), w - 22)} y={y(ys[i]) + (i === iMax ? -9 : 17)} textAnchor="middle" className="chart-val">{fmt(ys[i])}</text>
          </g>
        )))}

        {points.map((p, i) => showVal(i) && (
          <text key={`v${i}`} x={x(i)} y={y(p.y) - (asBars ? 6 : 9)} textAnchor="middle" className="chart-num">{fmtNum(p.y, short)}</text>
        ))}

        {points.map((p, i) => (
          <circle key={`h${i}`} cx={x(i)} cy={y(p.y)} r="9" fill="transparent">
            <title>{`${hour(p.time)}: ${fmt(p.y)}`}</title>
          </circle>
        ))}

        {points.map((p, i) => i % labelStep === 0 && (
          <text key={`l${i}`} x={x(i)} y={height - 5} textAnchor="middle" className="chart-axis">{hour(p.time)}</text>
        ))}
      </svg>
    </div>
  );
}
