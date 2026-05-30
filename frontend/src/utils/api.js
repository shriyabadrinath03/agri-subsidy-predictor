const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function fetchMetrics() {
  const r = await fetch(`${BASE}/api/metrics`);
  if (!r.ok) throw new Error("Failed to fetch metrics");
  return r.json();
}

export async function fetchSample() {
  const r = await fetch(`${BASE}/api/dataset/sample`);
  if (!r.ok) throw new Error("Failed to fetch sample");
  return r.json();
}

export async function fetchTreeRules() {
  const r = await fetch(`${BASE}/api/tree-rules`);
  if (!r.ok) throw new Error("Failed to fetch tree rules");
  return r.json();
}

export async function postPredict(payload) {
  const r = await fetch(`${BASE}/api/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!r.ok) throw new Error("Prediction failed");
  return r.json();
}
