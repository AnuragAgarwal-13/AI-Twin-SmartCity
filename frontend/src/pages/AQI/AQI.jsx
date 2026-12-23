import { useState } from "react";
import { Stats, Bars, Load, Table, Select } from "../../components/Shared";
import { useData } from "../../services/api";

export default function AQI({ prefs }) {
  const [category, setCategory] = useState("");
  const { data, error } = useData("/air-quality/summary", "/air-quality/categories", "/air-quality/filter");
  if (!data) return <Load error={error}/>;
  const [s, counts, rows] = data;
  return <div className="stack">
    <Stats items={[["Average AQI", s.average_aqi], ["Average PM2.5", s.average_pm25, "µg/m³"], ["Average PM10", s.average_pm10, "µg/m³"]]}/>
    <Bars title="Recorded categories" values={counts}/>
    <Select label="Filter table by category" choices={Object.keys(counts)} value={category} onChange={setCategory}/>
    <Table title="Air quality readings" key={category} size={prefs.size}
      rows={rows.filter(r => !category || r.AQI_Category === category)}
      columns={[["Timestamp"],["Zone"],["AQI"],["AQI_Category","Category"],["PM25","PM2.5"],["PM10"],["NO2"],["SO2"]]}/>
  </div>;
}
