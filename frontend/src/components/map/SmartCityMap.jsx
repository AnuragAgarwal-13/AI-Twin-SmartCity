import { useEffect, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from "react-leaflet";
import { palette, fmt } from "../../services/api";
import { Select } from "../Shared";

function Fit() {
  const map = useMap();
  useEffect(() => {
    const observe = new ResizeObserver(() => map.invalidateSize());
    observe.observe(map.getContainer());
    map.fitBounds([[12.89, 77.51], [13.05, 77.67]], {padding: [10, 10]});
    return () => observe.disconnect();
  }, [map]);
  return null;
}

export default function SmartCityMap({ rows, tiles }) {
  const [filter, setFilter] = useState("");
  const [failed, setFailed] = useState(false);
  const visible = rows.filter(r => (!filter || r.Traffic_Density === filter) &&
    Number.isFinite(r.Latitude) && Number.isFinite(r.Longitude));
  return <section className="panel map">
    <div className="row">
      <div><h2>Traffic map</h2><small>{fmt(visible.length)} observations · select a point</small></div>
      <Select label="Density" choices={Object.keys(palette)} value={filter} onChange={setFilter}/>
    </div>
    <MapContainer center={[12.97, 77.59]} zoom={11} scrollWheelZoom={false} preferCanvas className="geo">
      <Fit/>
      {tiles && !failed && <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        eventHandlers={{tileerror: () => setFailed(true)}}/>}
      {visible.map(r => <CircleMarker key={r.Record_ID} center={[r.Latitude, r.Longitude]} radius={4}
        pathOptions={{color:"#132039", weight:0.7, fillColor:palette[r.Traffic_Density], fillOpacity:0.86}}>
        <Popup><b>{r.Road_ID} · {r.Traffic_Density} density</b><br/>{r.Timestamp}<br/>
          {r.Vehicle_Count} vehicles · {r.Avg_Speed} km/h<br/>{r.Weather} · {r.Road_Condition}<br/>
          {r.Latitude}, {r.Longitude}</Popup>
      </CircleMarker>)}
    </MapContainer>
    {(!tiles || failed) && <div className="mapnote">Bengaluru · points only · north up
      {failed && <button onClick={() => setFailed(false)}>Retry map tiles</button>}</div>}
    <div className="legend">{Object.entries(palette).map(([name, c]) =>
      <span key={name}><i className="dot" style={{background:c}}/>{name}</span>)}</div>
  </section>;
}
