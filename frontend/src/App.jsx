import { HashRouter, Navigate, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { useState } from "react";
import { Blocks, LayoutDashboard, Car, CloudSun, Wind, Droplets, Zap, ShieldCheck, BrainCircuit, Settings, Menu, X, MapPin } from "lucide-react";
import Dashboard from "./pages/Dashboard/Dashboard";
import Traffic from "./pages/Traffic/Traffic";
import Weather from "./pages/Weather/Weather";
import AQI from "./pages/AQI/AQI";
import Water from "./pages/Water/Water";
import Energy from "./pages/Energy/Energy";
import Crime from "./pages/Crime/Crime";
import AIPrediction from "./pages/AI Prediction/AIPrediction";
import Preferences from "./pages/Settings/Settings";

const routes = [
  ["/", "Overview", LayoutDashboard, Dashboard],
  ["/traffic", "Traffic", Car, Traffic],
  ["/weather", "Weather", CloudSun, Weather],
  ["/aqi", "Air quality", Wind, AQI],
  ["/water", "Water", Droplets, Water],
  ["/energy", "Energy", Zap, Energy],
  ["/crime", "Public safety", ShieldCheck, Crime],
  ["/prediction", "AI prediction", BrainCircuit, AIPrediction],
  ["/settings", "Settings", Settings, Preferences],
];

function Workspace() {
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false);
  const [prefs, setPrefs] = useState(() => ({
    size: Number(localStorage.getItem("rows")) || 12,
    tiles: localStorage.getItem("tiles") !== "off",
  }));
  function update(next) {
    localStorage.setItem("rows", next.size);
    localStorage.setItem("tiles", next.tiles ? "on" : "off");
    setPrefs(next);
  }
  return <div className="shell">
    <aside className={menu ? "open" : ""}>
      <div className="brand"><Blocks size={33}/> AI Twin
        <button className="mobile" onClick={() => setMenu(false)} aria-label="Close menu"><X/></button></div>
      <nav>{routes.map(([path, title, Icon], i) => <div key={path}>
        {i === 0 && <h3>City monitoring</h3>}
        {i === 7 && <h3>Workspace</h3>}
        <NavLink to={path} end onClick={() => { setMenu(false); window.scrollTo(0, 0); }}>
          <Icon size={18}/>{title}</NavLink></div>)}</nav>
      <div className="foot"><MapPin size={16}/> Bengaluru, IN</div>
    </aside>
    {menu && <button aria-label="Dismiss menu" className="scrim" onClick={() => setMenu(false)}/>}
    <main>
      <header><div className="inline">
        <button className="mobile" aria-label="Open menu" onClick={() => setMenu(true)}><Menu size={19}/></button>
        <h1>{routes.find(([path]) => path === pathname)?.[1]}</h1></div>
        <div className="tag">Bengaluru <span>·</span> Sample data</div>
      </header>
      <Routes>{routes.map(([path, , , Page]) =>
        <Route key={path} path={path} element={<Page prefs={prefs} update={update}/>}/>)}
        <Route path="*" element={<Navigate to="/" replace/>}/>
      </Routes>
    </main>
  </div>;
}

export default function App() {
  return <HashRouter><Workspace/></HashRouter>;
}
