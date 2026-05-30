import { useState } from "react";
import Dashboard from "./pages/Dashboard";
import Predict from "./pages/Predict";
import ModelInsights from "./pages/ModelInsights";
import TreeRules from "./pages/TreeRules";
import "./index.css";

const NAV = [
  { id: "dashboard",  label: "Dashboard",      icon: "🌾" },
  { id: "predict",    label: "Predict",         icon: "🔍" },
  { id: "insights",   label: "Model Insights",  icon: "📊" },
  { id: "tree",       label: "Decision Tree",   icon: "🌳" },
];

export default function App() {
  const [page, setPage] = useState("dashboard");

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-icon">🌱</span>
          <div>
            <p className="brand-title">AgriSubsidy</p>
            <p className="brand-sub">Uptake Predictor</p>
          </div>
        </div>
        <nav className="sidebar-nav">
          {NAV.map(n => (
            <button
              key={n.id}
              className={`nav-item ${page === n.id ? "active" : ""}`}
              onClick={() => setPage(n.id)}
            >
              <span className="nav-icon">{n.icon}</span>
              <span>{n.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <p className="footer-badge">Decision Tree · CCP Pruning</p>
          <p className="footer-sub">Drip Irrigation Scheme · India</p>
        </div>
      </aside>

      <main className="content">
        {page === "dashboard"  && <Dashboard />}
        {page === "predict"    && <Predict />}
        {page === "insights"   && <ModelInsights />}
        {page === "tree"       && <TreeRules />}
      </main>
    </div>
  );
}
