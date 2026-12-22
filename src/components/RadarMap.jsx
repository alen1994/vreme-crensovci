import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const CRENSOVCI = [46.5497, 16.2886];
const SLOVENIA_CENTER = [46.15, 14.99];
const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas";
const BASEMAPS = {
  dark: ["World_Dark_Gray_Base", "World_Dark_Gray_Reference"],
  light: ["World_Light_Gray_Base", "World_Light_Gray_Reference"],
};

const hhmm = (d) => d.toLocaleTimeString("sl-SI", { hour: "2-digit", minute: "2-digit" });

function relative(ms) {
  const m = Math.round((ms - Date.now()) / 60000);
  if (Math.abs(m) < 3) return "zdaj";
  return m < 0 ? `pred ${-m} min` : `čez ${m} min`;
}

export default function RadarMap({ theme }) {
  const el = useRef(null);
  const map = useRef(null);
  const layers = useRef([]);
  const seg = useRef(null);
  const [frames, setFrames] = useState([]);
  const [host, setHost] = useState("");
  const [pastCount, setPastCount] = useState(0);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    map.current = L.map(el.current, {
      center: SLOVENIA_CENTER,
      zoom: 8,
      zoomSnap: 0.25,
      minZoom: 6,
      maxZoom: 11,
      zoomControl: false,
      scrollWheelZoom: false,
      dragging: !L.Browser.mobile, // na telefonu ne ujame drsenja strani
      maxBounds: [[43.5, 11], [49.5, 21.5]],
    });
    map.current.attributionControl.setPrefix(false);
    if (!L.Browser.mobile) L.control.zoom({ position: "topright" }).addTo(map.current);
    map.current.on("click", () => map.current.scrollWheelZoom.enable());

    L.marker(CRENSOVCI, {
      icon: L.divIcon({ className: "pin-wrap", html: '<span class="pin-dot"></span>', iconSize: [14, 14], iconAnchor: [7, 7] }),
      keyboard: false,
    })
      .bindTooltip("Črenšovci", { permanent: true, direction: "right", offset: [8, 0], className: "pin" })
      .addTo(map.current);

    fetch("/slovenia.geojson")
      .then((r) => r.json())
      .then((geo) => {
        if (!map.current) return;
        const opts = { interactive: false, fill: false };
        L.geoJSON(geo, { ...opts, style: { color: "#ef4444", weight: 7, opacity: 0.18 } }).addTo(map.current);
        const border = L.geoJSON(geo, { ...opts, style: { color: "#ef4444", weight: 2, opacity: 0.95 } }).addTo(map.current);
        map.current.fitBounds(border.getBounds(), { padding: [12, 12] });
      })
      .catch(() => {});

    const load = () =>
      fetch("https://api.rainviewer.com/public/weather-maps.json")
        .then((r) => r.json())
        .then((d) => {
          setHost(d.host);
          setPastCount(d.radar.past.length);
          setFrames([...d.radar.past, ...(d.radar.nowcast ?? [])]);
          setIdx(d.radar.past.length - 1);
        })
        .catch(() => {});
    load();
    const id = setInterval(load, 5 * 60 * 1000);
    return () => { clearInterval(id); map.current.remove(); };
  }, []);

  useEffect(() => {
    const [base, ref] = BASEMAPS[theme];
    const attribution = "Tiles © Esri | Radar: RainViewer";
    const a = L.tileLayer(`${ESRI}/${base}/MapServer/tile/{z}/{y}/{x}`, { attribution, maxZoom: 12, zIndex: 1 }).addTo(map.current);
    const b = L.tileLayer(`${ESRI}/${ref}/MapServer/tile/{z}/{y}/{x}`, { maxZoom: 12, pane: "shadowPane" }).addTo(map.current);
    return () => { a.remove(); b.remove(); };
  }, [theme]);

  useEffect(() => {
    layers.current.forEach((l) => l.remove());
    layers.current = frames.map((f) =>
      L.tileLayer(`${host}${f.path}/256/{z}/{x}/{y}/2/1_1.png`, { opacity: 0, maxNativeZoom: 7, maxZoom: 12, zIndex: 5, className: "radar-frame" }).addTo(map.current)
    );
  }, [frames, host]);

  useEffect(() => {
    layers.current.forEach((l, i) => l.setOpacity(i === idx ? 0.72 : 0));
  }, [idx, frames]);

  // Daljša pavza pri "zdaj" in na zadnjem posnetku napovedi.
  useEffect(() => {
    if (!playing || frames.length === 0) return;
    const hold = idx === pastCount - 1 || idx === frames.length - 1;
    const id = setTimeout(() => setIdx((i) => (i + 1) % frames.length), hold ? 1600 : 600);
    return () => clearTimeout(id);
  }, [playing, frames, idx, pastCount]);

  const scrub = (e) => {
    const r = seg.current.getBoundingClientRect();
    const i = Math.floor(((e.clientX - r.left) / r.width) * frames.length);
    setIdx(Math.min(frames.length - 1, Math.max(0, i)));
  };

  const f = frames[idx];
  const isForecast = idx >= pastCount;

  return (
    <div className="radar">
      <div ref={el} className="radar-map" />

      <div className="radar-legend">
        <span>šibko</span><i /><span>močno</span>
      </div>

      <div className="radar-bar">
        <div className="radar-controls">
          <button onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Ustavi" : "Predvajaj"}>
            {playing ? (
              <svg viewBox="0 0 24 24" width="18" height="18"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18"><path d="M8 5l11 7-11 7z" fill="currentColor" /></svg>
            )}
          </button>
          <div
            ref={seg}
            className="radar-seg"
            tabIndex={0}
            role="slider"
            aria-valuemin={0}
            aria-valuemax={Math.max(frames.length - 1, 0)}
            aria-valuenow={idx}
            onPointerDown={(e) => { setPlaying(false); e.currentTarget.setPointerCapture(e.pointerId); scrub(e); }}
            onPointerMove={(e) => e.buttons === 1 && scrub(e)}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") { setPlaying(false); setIdx((i) => Math.max(0, i - 1)); }
              if (e.key === "ArrowRight") { setPlaying(false); setIdx((i) => Math.min(frames.length - 1, i + 1)); }
            }}
          >
            {frames.map((_, i) => (
              <span key={i} className={`${i >= pastCount ? "fc" : ""} ${i === idx ? "on" : ""}`} />
            ))}
          </div>
        </div>
        <div className="radar-time">
          <strong>{f ? hhmm(new Date(f.time * 1000)) : "…"}</strong>
          <span>{f ? relative(f.time * 1000) : ""}</span>
          <em className={isForecast ? "fc" : ""}>{isForecast ? "napoved" : "izmerjeno"}</em>
        </div>
      </div>
    </div>
  );
}
