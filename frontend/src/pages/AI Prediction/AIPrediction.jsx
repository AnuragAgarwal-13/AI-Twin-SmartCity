import { useState } from "react";
import { BrainCircuit } from "lucide-react";
import { Select, Bars, Load } from "../../components/Shared";
import { fmt, palette, request, useData } from "../../services/api";

const fields = [
  ["vehicle_count", "Vehicle count", 0, 100000, 1],
  ["avg_speed", "Avg. speed (km/h)", 0, 300, "any"],
  ["hour", "Hour (0–23)", 0, 23, 1],
  ["temperature", "Temperature (°C)", -50, 70, "any"],
  ["rainfall", "Rainfall (mm)", 0, 1000, "any"],
];
const examples = {
  "Night bike": [107,65,1,28.3,0,"Clear","Bike"],
  "City car": [407,50,0,34.5,0,"Clear","Car"],
  "Rush hour bus": [796,31,8,31.5,38.6,"Fog","Bus"],
};
function example(name) {
  const keys = [...fields.map(([id]) => id), "weather", "vehicle_type"];
  return Object.fromEntries(keys.map((key,i) => [key, examples[name][i]]));
}

export default function AIPrediction() {
  const { data, error } = useData("/ai-prediction/status");
  const [values,setValues] = useState(() => example("City car"));
  const [result,setResult] = useState(null);
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  function change(next) {
    setValues(next);
    setResult(null);
    setMessage("");
  }
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    setResult(null);
    const payload = {...values};
    for (const [id] of fields) payload[id] = Number(payload[id]);
    try {
      setResult(await request("/ai-prediction/traffic", {
        method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(payload),
      }));
    } catch (err) { setMessage(err.message); }
    finally { setBusy(false); }
  }
  if (!data) return <Load error={error}/>;
  const model = data[0];
  return <div className="stack">
    <p>Estimate traffic density for a set of conditions. This model classifies the inputs you enter and does not forecast future traffic.</p>
    <div className="grid two">
      <form className="panel" onSubmit={submit}>
        <fieldset className="stack" disabled={busy}>
          <h2>Traffic conditions</h2>
          <div className="inline presets">{Object.keys(examples).map(name =>
            <button key={name} type="button" onClick={() => change(example(name))}>{name}</button>)}</div>
          <div className="grid two">{fields.map(([id, label, min, max, step]) =>
            <label key={id}>{label}<input type="number" required min={min} max={max} step={step}
              value={values[id]} onChange={e => change({...values,[id]:e.target.value})}/></label>)}
            <Select label="Weather" choices={["Clear","Rain","Storm","Fog"]} all={false}
              value={values.weather} onChange={v => change({...values,weather:v})}/>
            <Select label="Vehicle type" choices={["Car","Bike","Bus","Truck"]} all={false}
              value={values.vehicle_type} onChange={v => change({...values,vehicle_type:v})}/>
          </div>
          <button type="submit" className="action"><BrainCircuit size={18}/>{busy ? "Classifying…" : "Predict density"}</button>
          {message && <p role="alert">{message}</p>}
        </fieldset>
      </form>
      <div className="stack" aria-live="polite">
        {result ? <>
          <section className="panel stack"><h2>Estimated density</h2>
            <strong className="result" style={{color:palette[result.prediction]}}>{result.prediction}</strong>
            <p>{result.recommendation}</p>
            {!!result.outside_sample.length && <p role="alert">Outside the training range for {result.outside_sample.join(", ").replaceAll("_"," ")}. Treat this result with caution.</p>}
          </section>
          <Bars title="Class scores" unit="%" values={Object.fromEntries(Object.keys(palette).map(k => [k, result.probabilities[k] || 0]))}/>
        </> : <section className="panel empty"><BrainCircuit size={42}/><h2>Estimate traffic density</h2>
          <p>Pick a sample or enter your own values, then select Predict density to see the four class scores.</p></section>}
      </div>
    </div>
    <details className="panel"><summary>Random Forest · {fmt(model.training_records)} records · evaluation details</summary>
      <p>Held-out accuracy on {model.test_records} records was {fmt(model.test_accuracy * 100)}%. A vehicle-count rule matched {fmt(model.count_rule_agreement * 100)}% of the same labels.</p>
      <p>{model.accuracy_note} Class scores describe the model output and are not calibrated probabilities of future events.</p>
    </details>
  </div>;
}
