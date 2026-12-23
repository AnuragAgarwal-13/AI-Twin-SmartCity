import { useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { fmt, palette } from "../services/api";

export function Load({ error }) {
  return <section className="panel status" role="status">
    {error ? <><h2>Couldn’t load the records</h2><p>{error}. Check that the API is running.</p>
      <button onClick={() => location.reload()}><RotateCcw size={16}/> Try again</button></>
      : <p>Loading records…</p>}
  </section>;
}

export function Stats({ items }) {
  return <div className="grid stats">{items.map(([title, value, unit]) =>
    <div key={title} className="panel metric"><span>{title}</span>
      <strong>{fmt(value)} <small>{unit}</small></strong>
    </div>)}</div>;
}

export function Bars({ title, values, unit = "records" }) {
  const entries = Object.entries(values);
  const max = Math.max(1, ...Object.values(values));
  return <section className="panel bars">
    <div className="row"><h2>{title}</h2><small>{unit}</small></div>
    {entries.map(([name, count]) => <div key={name} className="bar">
      <span>{name}</span><div><i style={{width: (100 * count / max) + "%", background: palette[name]}}/></div>
      <b>{fmt(count)}</b>
    </div>)}
  </section>;
}

export function Table({ title, rows, columns, size = 12 }) {
  const [page, setPage] = useState(0);
  const pages = Math.ceil(rows.length / size);
  const current = Math.min(page, Math.max(0, pages - 1));
  const first = current * size;
  return <section className="panel table">
    <div className="row"><h2>{title}</h2><small>{fmt(rows.length)} records</small></div>
    <div className="scroll"><table><thead><tr>{columns.map(([key, label]) =>
      <th key={key}>{label || key.replaceAll("_", " ")}</th>)}</tr></thead>
      <tbody>{rows.slice(first, first + size).map(r =>
        <tr key={r.Record_ID}>{columns.map(([key]) =>
          <td key={key}>{key === "Traffic_Density" && <i className="dot" style={{background: palette[r[key]]}}/>}
            {r[key] ?? "—"}</td>)}</tr>)}</tbody>
    </table></div>
    {pages ? <div className="row pager"><small>{first + 1}–{Math.min(first + size, rows.length)} of {fmt(rows.length)}</small>
      <div className="inline">
        <button aria-label="Previous page" disabled={!current} onClick={() => setPage(current - 1)}><ChevronLeft size={16}/></button>
        <span>{current + 1} / {pages}</span>
        <button aria-label="Next page" disabled={current + 1 >= pages} onClick={() => setPage(current + 1)}><ChevronRight size={16}/></button>
      </div></div> : <p className="pager">No matching records. Try a different filter.</p>}
  </section>;
}

export function Select({ label, value, onChange, choices, all = true }) {
  return <label>{label}<select value={value} onChange={e => onChange(e.target.value)}>
    {all && <option value="">All</option>}
    {choices.map(choice => {
      const [id, name] = Array.isArray(choice) ? choice : [choice, choice];
      return <option value={id} key={id}>{name}</option>;
    })}
  </select></label>;
}
