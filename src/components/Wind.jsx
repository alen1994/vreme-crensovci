// Smer, od koder piha veter (stopinje).
const DIR = { S: 0, SV: 45, V: 90, JV: 135, J: 180, JZ: 225, Z: 270, SZ: 315 };

export default function Wind({ dir, kmh }) {
  if (kmh === null || kmh === undefined) return "–";
  return (
    <>
      {dir in DIR && <span className="arrow" style={{ transform: `rotate(${DIR[dir] + 180}deg)` }}>↑</span>}
      {dir} {kmh} km/h
    </>
  );
}
