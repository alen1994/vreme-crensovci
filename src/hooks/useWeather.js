import { useEffect, useState } from "react";

const REFRESH_MS = 5 * 60 * 1000;

export default function useWeather() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = () =>
      fetch("/api/weather")
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
        .then((d) => { setData(d); setError(null); })
        .catch((e) => setError(e.message));
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => clearInterval(id);
  }, []);

  return { data, error };
}
