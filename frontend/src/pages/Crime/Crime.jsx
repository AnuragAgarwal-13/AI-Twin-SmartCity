import { Stats, Bars, Load, Table } from "../../components/Shared";
import { useData } from "../../services/api";

export default function Crime({ prefs }) {
  const {data, error} = useData("/crime/summary","/crime/types","/crime/severity","/zones","/crime/hotspots");
  if (!data) return <Load error={error}/>;
  const [s, types, severity, zones, hotspots] = data;
  return <div className="stack">
    <Stats items={[["Crime incidents",s.total_incidents],["Avg. response",s.average_response_time,"min"],
      ["High-risk records",s.hotspot_count],["Alert flags",s.emergency_alerts]]}/>
    <div className="grid two"><Bars title="Crime type" unit="incidents" values={types}/>
      <Bars title="Recorded severity" values={severity}/></div>
    <Bars title="All observations by zone" values={zones}/>
    <Table title="High-risk observations" size={prefs.size} rows={hotspots} columns={[
      ["Timestamp"],["Zone"],["Crime_Type","Type"],["Incident_Count","Incidents"],["Crime_Severity","Severity"],
      ["Crime_Status","Status"],["Police_Station"],["Crime_Hotspot","Risk"]]}/>
  </div>;
}
