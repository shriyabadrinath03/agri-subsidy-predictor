import { useState } from "react";
import { postPredict } from "../utils/api";

const DEFAULTS = {
  land_size_acres:    "5.0",
  annual_income_inr:  "120000",
  social_network_idx: "0.55",
  distance_km:        "15"
};

const FIELDS = [
  {
    key: "land_size_acres",
    label: "Land Size (acres)",
    hint: "Farm area (0.5 – 50 acres)",
    min: 0.5, max: 50, step: 0.5
  },
  {
    key: "annual_income_inr",
    label: "Annual Income (₹)",
    hint: "Household income in Indian Rupees",
    min: 40000, max: 800000, step: 1000
  },
  {
    key: "social_network_idx",
    label: "Social Network Index",
    hint: "Peer influence score (0 = isolated, 1 = highly connected)",
    min: 0, max: 1, step: 0.01
  },
  {
    key: "distance_km",
    label: "Distance to Service Centre (km)",
    hint: "Nearest agri-service centre distance",
    min: 1, max: 120, step: 0.5
  }
];

function ProbabilityMeter({ prob }) {
  const pct = Math.round(prob * 100);
  const color = pct >= 70 ? "var(--crop)" : pct >= 40 ? "var(--amber)" : "var(--danger)";
  return (
    <div style={{ margin: "14px 0" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text-2)", marginBottom: 6 }}>
        <span>Adoption Probability</span>
        <span style={{ fontWeight: 600, color }}>{pct}%</span>
      </div>
      <div className="progress-bar" style={{ height: 14 }}>
        <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 7, transition: "width .5s ease" }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "var(--text-3)", marginTop: 4 }}>
        <span>Low (&lt;40%)</span><span>Medium (40-70%)</span><span>High (&gt;70%)</span>
      </div>
    </div>
  );
}

export default function Predict() {
  const [form, setForm]     = useState(DEFAULTS);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr]       = useState(null);

  function change(k, v) {
    setForm(f => ({ ...f, [k]: v }));
    setResult(null);
  }

  async function submit() {
    setLoading(true);
    setErr(null);
    try {
      const payload = {
        land_size_acres:    parseFloat(form.land_size_acres),
        annual_income_inr:  parseFloat(form.annual_income_inr),
        social_network_idx: parseFloat(form.social_network_idx),
        distance_km:        parseFloat(form.distance_km)
      };
      const r = await postPredict(payload);
      setResult(r);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setForm(DEFAULTS);
    setResult(null);
    setErr(null);
  }

  return (
    <>
      <div className="page-header">
        <h1>Farmer Prediction</h1>
        <p>Enter farmer profile data to predict subsidy adoption likelihood</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", alignItems: "start" }}>
        <div className="card">
          <div className="card-title">Farmer Profile</div>
          <div className="card-sub">All four features are required by the model</div>
          <div className="form-grid">
            {FIELDS.map(f => (
              <div className="form-group" key={f.key}>
                <label>{f.label}</label>
                <input
                  type="number"
                  value={form[f.key]}
                  min={f.min}
                  max={f.max}
                  step={f.step}
                  onChange={e => change(f.key, e.target.value)}
                />
                <span className="hint">{f.hint}</span>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
            <button className="btn btn-primary" onClick={submit} disabled={loading}>
              {loading ? "Predicting…" : "🔍 Predict Adoption"}
            </button>
            <button className="btn btn-outline" onClick={reset}>Reset</button>
          </div>
          {err && <div className="error-box" style={{ marginTop: 12 }}>⚠ {err}</div>}
        </div>

        <div>
          {result ? (
            <div className={`result-box ${result.tier}`}>
              <div className={`result-tier tier-${result.tier}`}>
                {result.tier.toUpperCase()} PRIORITY
              </div>
              <div className="result-prob">
                {Math.round(result.probability * 100)}%
              </div>
              <p style={{ fontSize: 13, color: "var(--text-1)", margin: "6px 0 14px", fontWeight: 500 }}>
                {result.adopted ? "✅ Likely to adopt" : "❌ Unlikely to adopt"} subsidy scheme
              </p>
              <ProbabilityMeter prob={result.probability} />
              <div style={{ marginTop: 14, padding: "12px 14px", background: "rgba(255,255,255,.6)", borderRadius: "var(--radius-md)" }}>
                <p style={{ fontSize: 12, fontWeight: 600, color: "var(--soil)", marginBottom: 4 }}>Policy Recommendation</p>
                <p style={{ fontSize: 13, color: "var(--text-1)" }}>{result.policy_recommendation}</p>
              </div>
            </div>
          ) : (
            <div className="card" style={{ textAlign: "center", padding: "48px 24px" }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>💧</div>
              <p style={{ color: "var(--text-2)", fontSize: 14 }}>Fill in the farmer profile and click <strong>Predict Adoption</strong> to see the model output.</p>
            </div>
          )}

          <div className="card" style={{ marginTop: 20 }}>
            <div className="card-title">How to Read This</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 8 }}>
              {[
                { tier: "high",   icon: "🟢", label: "High Priority (≥70%)",   desc: "Strong adoption signal — schedule outreach immediately." },
                { tier: "medium", icon: "🟡", label: "Medium Priority (40–70%)", desc: "Eligible with nudge — provide awareness support." },
                { tier: "low",    icon: "🔴", label: "Low Priority (<40%)",     desc: "Structural barriers likely — consider awareness campaign first." }
              ].map(t => (
                <div key={t.tier} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <span style={{ fontSize: 16 }}>{t.icon}</span>
                  <div>
                    <p style={{ fontWeight: 600, fontSize: 12 }}>{t.label}</p>
                    <p style={{ fontSize: 12, color: "var(--text-2)" }}>{t.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
