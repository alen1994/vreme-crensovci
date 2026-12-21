// Prazne kartice med nalaganjem; enake so v index.html.
export default function Skeleton() {
  return (
    <>
      {[140, 380, 240].map((h) => <div key={h} className="card skel" style={{ height: h }} />)}
    </>
  );
}
