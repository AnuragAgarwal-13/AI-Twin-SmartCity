import { Stats, Bars, Load, Table } from "../../components/Shared";
import { useData } from "../../services/api";

export default function Water({ prefs }) {
  const {data, error} = useData("/water/summary","/water/supply","/water/leakages");
  if (!data) return <Load error={error}/>;
  const [s, supply, leaks] = data;
  return <div className="stack">
    <Stats items={[["Avg. water level",s.average_water_level],["Avg. consumption",s.average_consumption],
      ["Avg. pressure",s.average_pressure],["Leakage flags",s.leakage_count]]}/>
    <Bars title="Supply status" values={supply}/>
    <Table title="Leakage records" size={prefs.size} rows={leaks} columns={[
      ["Timestamp"],["Zone"],["Water_Level"],["Water_Pressure"],["Supply_Status"],["Pipeline_Status"],["Leakage"]]}/>
  </div>;
}
