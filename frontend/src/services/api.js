import { useEffect, useState } from "react";

// Production assets are served alongside the API. Vite development uses port 5173.
export const base = window.location.pathname.startsWith("/app/") ? "" : "http://127.0.0.1:8000";

export async function request(path, options = {}) {
  const res = await fetch(base + path, options);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const detail = body.detail;
    throw new Error(Array.isArray(detail) ? detail.map(e => e.loc.at(-1) + " – " + e.msg).join(", ")
      : detail || "API request failed (" + res.status + ")");
  }
  return res.json();
}

// A changing filter cancels the previous request so late replies cannot overwrite new results.
export function useData(...paths) {
  const key = JSON.stringify(paths);
  const [state, setState] = useState({});
  useEffect(() => {
    const controller = new AbortController();
    const ids = JSON.parse(key);
    const timer = setTimeout(() => {
      Promise.all(ids.map(path => request(path, { signal: controller.signal })))
        .then(data => { if (!controller.signal.aborted) setState({ key, data }); })
        .catch(e => { if (!controller.signal.aborted) setState({ key, error: e.message }); });
    }, key.includes("/filter") ? 180 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [key]);
  return state.key === key ? state : {};
}

export const palette = { Low: "#2dd4a6", Medium: "#ffb94f", High: "#ff675e", "Very High": "#da46ad" };
export const fmt = n => Number(n).toLocaleString("en-US", { maximumFractionDigits: 3 });
