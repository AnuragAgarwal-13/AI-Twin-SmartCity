import { useState } from "react";
import { fmt } from "../../services/api";

export default function DashboardCharts({rows}) {
  const [metric, setMetric] = useState("Avg_Speed");
  const hourly = Array.from({length:24}, (_, h) => {
    const group = rows.filter(r => r.Hour === h);
    return group.length ? group.reduce((sum, r) => sum + r[metric], 0) / group.length : 0;
  });
  const max = Math.max(1, ...hourly);
  const unit = metric === "Avg_Speed" ? "km/h" : "vehicles";
  const [hour, setHour] = useState(8);
  return <section className="panel hourly">
    <div className="row"><h2>Hourly averages</h2>
      <select aria-label="Hourly metric" value={metric} onChange={e => setMetric(e.target.value)}>
        <option value="Avg_Speed">Speed</option><option value="Vehicle_Count">Vehicles</option>
      </select>
    </div>
    <p>{String(hour).padStart(2, "0")}:00 · <b>{fmt(hourly[hour].toFixed(2))} {unit}</b></p>
    <div className="hours">{hourly.map((value, h) =>
      <button key={h} className={hour === h ? "picked" : ""} aria-label={h + ":00 " + fmt(value) + " " + unit}
        onFocus={() => setHour(h)} onMouseEnter={() => setHour(h)} onClick={() => setHour(h)}>
        <i style={{height:(100*value/max) + "%"}}/>
      </button>)}</div>
    <div className="row"><small>00:00</small><small>06:00</small><small>12:00</small><small>18:00</small><small>23:00</small></div>
  </section>;
}
