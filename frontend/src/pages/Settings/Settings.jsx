import { base, fmt, useData } from "../../services/api";
import { Select, Load } from "../../components/Shared";

export default function Settings({ prefs, update }) {
  const { data, error } = useData("/health");
  return <div className="grid two">
    <section className="panel stack">
      <h2>Display preferences</h2>
      <Select label="Rows per page" all={false} choices={[12, 25, 50]} value={prefs.size}
        onChange={v => update({ ...prefs, size: Number(v) })}/>
      <label className="inline"><input type="checkbox" checked={prefs.tiles}
        onChange={e => update({ ...prefs, tiles: e.target.checked })}/> Show OpenStreetMap tiles</label>
      <p>Turning this off keeps the traffic points visible on a coordinate grid. Preferences are saved in this browser.</p>
    </section>
    {data ? <section className="panel stack"><h2>Data source</h2>
      <p>{data[0].database === "postgres" ? "PostgreSQL" : "SQLite"} · {fmt(data[0].records)} stored observations</p>
      <p>The included dataset covers 1–11 January 2026. All pages use stored records. No live sensors are connected.</p>
      <a href={base + "/docs"} target="_blank" rel="noreferrer">Open API documentation ↗</a>
    </section> : <Load error={error}/>}
  </div>;
}
