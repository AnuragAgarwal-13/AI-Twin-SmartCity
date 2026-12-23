import { Link } from "react-router-dom";
import { Car, CloudSun, Wind, Droplets, Zap, ShieldCheck, ArrowUpRight } from "lucide-react";
import SmartCityMap from "../../components/map/SmartCityMap";
import DashboardCharts from "../../components/charts/DashboardCharts";
import { Bars, Load } from "../../components/Shared";
import { fmt, useData, palette } from "../../services/api";

export default function Dashboard({prefs}) {
  const {data, error} = useData("/summary", "/weather/summary", "/air-quality/summary", "/water/summary",
    "/energy/summary", "/crime/summary", "/traffic");
  if (!data) return <Load error={error}/>;
  const [traffic, weather, air, water, energy, safety, rows] = data;
  const cards = [
    ["/traffic", Car, "Avg. speed", traffic.average_speed, "km/h", fmt(traffic.total_roads) + " road IDs"],
    ["/weather", CloudSun, "Temperature", weather.average_temperature, "°C", "Average"],
    ["/aqi", Wind, "Air quality", air.average_aqi, "AQI", "Average"],
    ["/water", Droplets, "Leaks", water.leakage_count, "", "Flagged records"],
    ["/energy", Zap, "Outages", energy.outage_count, "", "Flagged records"],
    ["/crime", ShieldCheck, "Incidents", safety.total_incidents, "", "Reported crimes"],
  ];
  const counts = Object.fromEntries(Object.keys(palette).map(name =>
    [name, rows.filter(r => r.Traffic_Density === name).length]));
  return <div className="stack">
    <div className="row intro"><p>{fmt(rows.length)} observations across {new Set(rows.map(r => r.Zone)).size} zones · 1–11 Jan 2026</p>
      <Link className="action" to="/prediction">Classify traffic <ArrowUpRight size={16}/></Link></div>
    <div className="grid quick">{cards.map(([to, Icon, label, value, unit, note]) =>
      <Link key={to} className="panel metric" to={to}>
        <span><Icon size={16}/>{label}</span><strong>{fmt(value)} <small>{unit}</small></strong>
        <small>{note}</small>
      </Link>)}</div>
    <div className="overview">
      <SmartCityMap rows={rows} tiles={prefs.tiles}/>
      <div className="stack"><Bars title="Traffic density" values={counts}/><DashboardCharts rows={rows}/></div>
    </div>
  </div>;
}
