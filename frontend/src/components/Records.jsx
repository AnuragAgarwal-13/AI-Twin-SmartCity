import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Select, Table, Load, Stats } from "./Shared";
import { useData, palette } from "../services/api";

export default function Records({ traffic = false, size }) {
  const [filters, setFilters] = useState({});
  const query = new URLSearchParams(Object.entries(filters).filter(([,v]) => v.trim())).toString();
  const { data, error } = useData((traffic ? "/traffic" : "/weather") + "/filter?" + query);
  const field = key => ({ value: filters[key] || "", onChange: v => setFilters(old => ({ ...old, [key]: v })) });
  const rows = data?.[0] || [];
  const sum = name => rows.reduce((total, r) => total + r[name], 0);
  const avg = name => Number((sum(name) / rows.length).toFixed(2));
  const cols = [["Timestamp"], ["Road_ID","Road"], ["Zone"], ["Weather"]];
  if (traffic) cols.push(["Vehicle_Count","Vehicles"], ["Avg_Speed","Speed (km/h)"], ["Traffic_Density","Density"], ["Road_Condition"]);
  else cols.push(["Temperature","Temp (°C)"], ["Humidity","Humidity (%)"], ["Visibility","Visibility (m)"], ["Rainfall","Rain (mm)"]);
  return <div className="stack">
    <section className="panel filters">
      {traffic && <label>Road ID<input placeholder="e.g. R-854" value={field("road_id").value}
        onChange={e => field("road_id").onChange(e.target.value)}/></label>}
      <Select label="Weather" choices={["Clear","Rain","Fog","Storm"]} {...field("weather")}/>
      {traffic ? <Select label="Density" choices={Object.keys(palette)} {...field("density")}/> :
        <><Select label="Temperature (°C)" choices={[["10-20","10 to <20"],["20-30","20 to <30"],["30-40","30 to <40"],"40+"]} {...field("temperature")}/>
          <Select label="Humidity (%)" choices={["0-25",["26-50",">25 to 50"],["51-75",">50 to 75"],["76-100",">75 to 100"]]} {...field("humidity")}/></>}
      <button onClick={() => setFilters({})}><RotateCcw size={15}/> Reset</button>
    </section>
    {!data ? <Load error={error}/> : <>
      {!!rows.length && <Stats items={traffic ? [
        ["Vehicle count (sum)", sum("Vehicle_Count")], ["Average speed", avg("Avg_Speed"), "km/h"],
        ["Distinct roads", new Set(rows.map(r => r.Road_ID)).size], ["Observations", rows.length],
      ] : [["Avg. temperature", avg("Temperature"), "°C"], ["Avg. humidity", avg("Humidity"), "%"],
        ["Avg. visibility", avg("Visibility"), "m"], ["Avg. rainfall", avg("Rainfall"), "mm"]]}/>}
      <Table key={query} title={traffic ? "Traffic observations" : "Weather observations"} rows={rows} columns={cols} size={size}/>
    </>}
  </div>;
}
