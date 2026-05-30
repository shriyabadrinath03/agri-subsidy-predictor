import { useEffect, useState } from "react";
import { fetchMetrics } from "../utils/api";

function AlphaChart({ alphas, scores }) {
  if (!alphas?.length) return null;
  const W = 500, H = 200, PAD = { t: 20, r: 20, b: 40, l: 50 };
  const chartW = W - PAD.l - PAD.r;
  const chartH = H - PAD.t - PAD.b;

  const minA = Math.min(...alphas), maxA = Math.max(...alphas);
  const minS = Math.min(...scores) - 0.01, maxS = Math.max(...scores) + 0.005;
  const bestIdx = scores.indexOf(Math.max(...scores));

  const sx = a => PAD.l + ((a - minA) / (maxA - minA || 1)) * chartW;
  const sy = s => PAD.t + chartH - ((s - minS) / (maxS - minS || 1)) * chartH;

  const pts = alphas.map((a, i) => `${sx(a)},${sy(scores[i])}`).join(" ");

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", fontFamily: "'IBM Plex Sans', sans-serif" }}>
      {/* Axes */}
      <line x1={PAD.l} y1={PAD.t} x2={PAD.l} y2={PAD.t + chartH} stroke="#e5ddd6" strokeWidth="1" />
      <line x1={PAD.l} y1={PAD.t + chartH} x2={PAD.l + chartW} y2={PAD.t + chartH} stroke="#e5ddd6" strokeWidth="1" />

      {/* Grid */}
      {[0, 0.25, 0.5, 0.75, 1].map(t => {
        const y = PAD.t + chartH * (1 - t);
        const val = minS + t * (maxS - minS);
        return (
          <g key={t}>
            <line x1={PAD.l} y1={y} x2={PAD.l + chartW} y2={y} stroke="#f0ebe6" strokeWidth="1" />
            <text x={PAD.l - 6} y={y + 4} fontSize="9" fill="#9c8878" textAnchor="end">
              {val.toFixed(3)}
            </text>
          </g>
        );
      })}

      {/* Line */}
      <polyline points={pts} fill="none" stroke="#4a7c59" strokeWidth="2" />

      {/* Best point */}
      <circle
        cx={sx(alphas[bestIdx])} cy={sy(scores[bestIdx])}
        r="5" fill="#4a7c59" stroke="white" strokeWidth="2"
      />
      <text x={sx(alphas[bestIdx])} y={sy(scores[bestIdx]) - 9} fontSize="9" fill="#3d2b1f" textAnchor="middle">
        Best α
      </text>

      {/* Axis labels */}
      <text x={PAD.l + chartW / 2} y={H - 4} fontSize="10" fill="#9c8878" textAnchor="middle">
        ccp_alpha
      </text>
      <text
        x={12} y={PAD.t + chartH / 2}
        fontSize="10" fill="#9c8878" textAnchor="middle"
        transform={`rotate(-90, 12, ${PAD.t + chartH / 2})`}
      >
        CV ROC-AUC
      </text>
    </svg>
  );
}

function BarChart({ items }) {
  const max = Math.max(...items.map(i => i.value));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {items.sort((a, b) => b.value - a.value).map(item => (
        <div key={item.label}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4, color: "var(--text-2)" }}>
            <span style={{ textTransform: "capitalize" }}>{item.label.replace(/_/g, " ")}</span>
            <span style={{ fontWeight: 600 }}>{(item.value * 100).toFixed(1)}%</span>
          </div>
          <div className="progress-bar">
            <div
              className="progress-fill fill-green"
              style={{ width: `${(item.value / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

const FEATURE_DESCRIPTIONS = {
  land_size_acres:    "Larger farms benefit more from drip efficiency — strongest economic incentive to adopt.",
  annual_income_inr:  "Higher income farmers have capital for co-investment; lower income may need credit support.",
  social_network_idx: "Peer pressure and knowledge-sharing heavily influence technology adoption in rural India.",
  distance_km:        "Distance is a major friction point — service inaccessibility reduces perceived feasibility."
};

export default function ModelInsights() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr]         = useState(null);

  useEffect(() => {
    fetchMetrics()
      .then(setMetrics)
      .catch(e => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading"><div className="spinner"/><span>Loading insights…</span></div>;
  if (err)     return <div className="error-box">⚠ {err}</div>;

  const fi = Object.entries(metrics.feature_importances).map(([label, value]) => ({ label, value }));
  const { alphas, cv_scores } = metrics.alpha_path;

  return (
    <>
      <div className="page-header">
        <h1>Model Insights</h1>
        <p>Cost-complexity pruning path · feature importances · interpretability analysis</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
        <div className="card">
          <div className="card-title">CCP Alpha Selection</div>
          <div className="card-sub">5-fold CV ROC-AUC vs ccp_alpha — optimal pruning point shown</div>
          <AlphaChart alphas={alphas} scores={cv_scores} />
          <div style={{ marginTop: 12, padding: "10px 14px", background: "var(--soil-pale)", borderRadius: "var(--radius-md)" }}>
            <p style={{ fontSize: 12, fontWeight: 600, color: "var(--soil)" }}>Selected α = {metrics.best_alpha}</p>
            <p style={{ fontSize: 12, color: "var(--text-2)", marginTop: 2 }}>
              Reduces tree from full depth to {metrics.tree_depth} levels, {metrics.n_leaves} leaves — interpretable without sacrificing accuracy.
            </p>
          </div>
        </div>

        <div className="card">
          <div className="card-title">Feature Importances</div>
          <div className="card-sub">Gini impurity reduction — how much each feature splits decisions</div>
          <BarChart items={fi} />
        </div>

        <div className="card" style={{ gridColumn: "1 / -1" }}>
          <div className="card-title">Feature Interpretation</div>
          <div className="card-sub">Domain context for each predictor variable</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 4 }}>
            {fi.sort((a,b) => b.value - a.value).map(f => (
              <div key={f.label} style={{ padding: "14px 16px", background: "var(--surface)", borderRadius: "var(--radius-md)", borderLeft: "3px solid var(--crop)" }}>
                <p style={{ fontWeight: 600, fontSize: 13, marginBottom: 4, textTransform: "capitalize" }}>
                  {f.label.replace(/_/g, " ")}
                </p>
                <p style={{ fontSize: 12, color: "var(--text-2)", lineHeight: 1.5 }}>
                  {FEATURE_DESCRIPTIONS[f.label]}
                </p>
                <p style={{ marginTop: 8, fontSize: 11, fontWeight: 700, color: "var(--crop)" }}>
                  Importance: {(f.value * 100).toFixed(1)}%
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-title">Why Decision Tree?</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 8 }}>
            {[
              { icon: "📋", title: "Policy explainability",     desc: "Government officials can follow IF-THEN rules — no black box." },
              { icon: "🌾", title: "Mixed feature types",       desc: "Handles continuous (income, land) and bounded (social index) naturally." },
              { icon: "✂️",  title: "CCP pruning",               desc: "Removes overfitting sub-trees via penalised leaf cost minimisation." },
              { icon: "📊", title: "Feature importance",        desc: "Direct interpretability of which factors drive adoption." },
            ].map(item => (
              <div key={item.title} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <span style={{ fontSize: 18 }}>{item.icon}</span>
                <div>
                  <p style={{ fontWeight: 600, fontSize: 13 }}>{item.title}</p>
                  <p style={{ fontSize: 12, color: "var(--text-2)" }}>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-title">CCP Pruning — How it Works</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 8 }}>
            {[
              { step: "1", title: "Grow full tree",          desc: "Train an unconstrained decision tree until each leaf is pure." },
              { step: "2", title: "Compute pruning path",     desc: "sklearn computes all (alpha, impurity) pairs for every sub-tree." },
              { step: "3", title: "Cross-validate",          desc: "5-fold CV evaluates each alpha on ROC-AUC." },
              { step: "4", title: "Select optimal alpha",     desc: "Best CV score → chosen alpha → retrain on full train set." },
            ].map(s => (
              <div key={s.step} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <div style={{
                  width: 24, height: 24, borderRadius: "50%",
                  background: "var(--crop-pale)", color: "var(--crop)",
                  fontWeight: 700, fontSize: 12, display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0
                }}>{s.step}</div>
                <div>
                  <p style={{ fontWeight: 600, fontSize: 13 }}>{s.title}</p>
                  <p style={{ fontSize: 12, color: "var(--text-2)" }}>{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
