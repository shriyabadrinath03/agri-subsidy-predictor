import { useEffect, useState } from "react";
import { fetchMetrics, fetchSample } from "../utils/api";

function ProgressBar({ label, value, max, colorClass }) {
  const pct = Math.round((value / max) * 100);
  return (
    <div className="progress-wrap">
      <div className="progress-label">
        <span>{label}</span>
        <span>{value.toLocaleString()}</span>
      </div>
      <div className="progress-bar">
        <div className={`progress-fill ${colorClass}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [metrics, setMetrics] = useState(null);
  const [sample,  setSample]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [err,     setErr]     = useState(null);

  useEffect(() => {
    Promise.all([fetchMetrics(), fetchSample()])
      .then(([m, s]) => { setMetrics(m); setSample(s.records); })
      .catch(e => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading"><div className="spinner"/><span>Loading model data…</span></div>;
  if (err)     return <div className="error-box">⚠ {err} — make sure the backend is running on port 5000.</div>;

  const cb = metrics.class_balance;
  const rep = metrics.report;

  return (
    <>
      <div className="page-header">
        <h1>Subsidy Uptake Overview</h1>
        <p>Drip-irrigation scheme · Decision Tree with Cost-Complexity Pruning · Sepolia-ready</p>
      </div>

      <div className="stat-grid">
        <div className="stat-card green">
          <div className="stat-label">Model Accuracy</div>
          <div className="stat-value">{(metrics.accuracy * 100).toFixed(1)}%</div>
          <div className="stat-sub">Held-out test set</div>
        </div>
        <div className="stat-card blue">
          <div className="stat-label">ROC-AUC Score</div>
          <div className="stat-value">{metrics.roc_auc}</div>
          <div className="stat-sub">Area under curve</div>
        </div>
        <div className="stat-card amber">
          <div className="stat-label">Tree Depth</div>
          <div className="stat-value">{metrics.tree_depth}</div>
          <div className="stat-sub">{metrics.n_leaves} leaf nodes (pruned)</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-label">Adoption Rate</div>
          <div className="stat-value">{(cb.adoption_rate * 100).toFixed(1)}%</div>
          <div className="stat-sub">{cb.adopted} / {cb.total} farmers</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
        <div className="card">
          <div className="card-title">Dataset Composition</div>
          <div className="card-sub">Training sample n = {cb.total.toLocaleString()}</div>
          <ProgressBar label="Adopted scheme" value={cb.adopted}     max={cb.total} colorClass="fill-green" />
          <ProgressBar label="Did not adopt"  value={cb.not_adopted} max={cb.total} colorClass="fill-red"   />
        </div>

        <div className="card">
          <div className="card-title">Confusion Matrix</div>
          <div className="card-sub">Predicted vs actual on 20% test split</div>
          <div className="cm-grid">
            <div className="cm-label" />
            <div className="cm-label">Pred: No</div>
            <div className="cm-label">Pred: Yes</div>
            <div className="cm-label">Act: No</div>
            <div className="cm-cell cm-tn">{metrics.confusion_matrix[0][0]}</div>
            <div className="cm-cell cm-fp">{metrics.confusion_matrix[0][1]}</div>
            <div className="cm-label">Act: Yes</div>
            <div className="cm-cell cm-fn">{metrics.confusion_matrix[1][0]}</div>
            <div className="cm-cell cm-tp">{metrics.confusion_matrix[1][1]}</div>
          </div>
        </div>

        <div className="card">
          <div className="card-title">Feature Importances</div>
          <div className="card-sub">Gini-based importance from pruned tree</div>
          {Object.entries(metrics.feature_importances)
            .sort((a, b) => b[1] - a[1])
            .map(([feat, val]) => (
              <ProgressBar
                key={feat}
                label={feat.replace(/_/g, " ")}
                value={Math.round(val * 100)}
                max={100}
                colorClass="fill-green"
              />
            ))}
        </div>

        <div className="card">
          <div className="card-title">Classification Report</div>
          <div className="card-sub">Per-class precision, recall, F1</div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Class</th><th>Precision</th><th>Recall</th><th>F1</th>
              </tr>
            </thead>
            <tbody>
              {["0", "1"].map(cls => (
                <tr key={cls}>
                  <td>{cls === "1" ? "✅ Adopted" : "❌ Not adopted"}</td>
                  <td>{(rep[cls].precision * 100).toFixed(1)}%</td>
                  <td>{(rep[cls].recall * 100).toFixed(1)}%</td>
                  <td>{(rep[cls]["f1-score"] * 100).toFixed(1)}%</td>
                </tr>
              ))}
              <tr style={{ fontWeight: 600 }}>
                <td>Macro avg</td>
                <td>{(rep["macro avg"].precision * 100).toFixed(1)}%</td>
                <td>{(rep["macro avg"].recall * 100).toFixed(1)}%</td>
                <td>{(rep["macro avg"]["f1-score"] * 100).toFixed(1)}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="card" style={{ marginTop: "20px" }}>
        <div className="card-title">Sample Dataset — 50 Farmers</div>
        <div className="card-sub">Live from backend · randomly sampled each load</div>
        <div style={{ overflowX: "auto" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Land (acres)</th>
                <th>Income (₹)</th>
                <th>Social Idx</th>
                <th>Distance (km)</th>
                <th>Adopted?</th>
              </tr>
            </thead>
            <tbody>
              {sample.slice(0, 15).map((r, i) => (
                <tr key={i}>
                  <td className="mono" style={{ color: "var(--text-3)" }}>{i + 1}</td>
                  <td>{r.land_size_acres}</td>
                  <td>₹{r.annual_income_inr.toLocaleString()}</td>
                  <td>{r.social_network_idx}</td>
                  <td>{r.distance_km}</td>
                  <td>
                    <span className={`result-tier ${r.adopted ? "tier-high" : "tier-low"}`}>
                      {r.adopted ? "Yes" : "No"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
