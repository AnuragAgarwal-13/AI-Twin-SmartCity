import { Stats, Bars, Load, Table } from "../../components/Shared";
import { useData } from "../../services/api";

export default function Energy({ prefs }) {
  const {data, error} = useData("/energy/summary","/energy/sources","/energy/outages");
  if (!data) return <Load error={error}/>;
  const [s, sources, outages] = data;
  return <div className="stack">
    <Stats items={[["Avg. consumption",s.average_consumption],["Avg. renewable",s.average_renewable],
      ["Avg. peak load",s.average_peak_load],["Avg. voltage",s.average_voltage,"V"],
      ["Avg. power factor",s.average_power_factor],["Outage flags",s.outage_count]]}/>
    <Bars title="Energy sources" values={sources}/>
    <Table title="Power outage records" size={prefs.size} rows={outages} columns={[
      ["Timestamp"],["Zone"],["Energy_Consumption","Consumption"],["Peak_Load"],["Energy_Source"],["Grid_Status"],["Power_Outage"]]}/>
  </div>;
}
