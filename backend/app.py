"""
Flask REST API — Agri Subsidy Uptake Predictor
Routes:
  GET  /api/health           → liveness check
  GET  /api/metrics          → model performance + feature importances
  POST /api/predict          → single farmer prediction
  POST /api/predict/batch    → CSV batch prediction
  GET  /api/tree-rules       → pruned decision tree text
  GET  /api/dataset/sample   → 50 random rows for UI demo
"""

import json
import pickle
import numpy as np
import pandas as pd
from pathlib import Path
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

ARTEFACTS = Path(__file__).parent / "artefacts"
FEATURES  = ["land_size_acres", "annual_income_inr",
             "social_network_idx", "distance_km"]

# Load model + metrics at startup
with open(ARTEFACTS / "model.pkl", "rb") as f:
    MODEL = pickle.load(f)

with open(ARTEFACTS / "metrics.json") as f:
    METRICS = json.load(f)

with open(ARTEFACTS / "tree_rules.txt") as f:
    TREE_RULES = f.read()

DF = pd.read_csv(ARTEFACTS / "dataset.csv")


# ── Helpers ──────────────────────────────────

def predict_row(land, income, social, distance):
    x = np.array([[land, income, social, distance]])
    proba  = MODEL.predict_proba(x)[0][1]
    label  = int(MODEL.predict(x)[0])
    # Policy tier
    if proba >= 0.70:
        tier = "high"
    elif proba >= 0.40:
        tier = "medium"
    else:
        tier = "low"
    return {"adopted": label, "probability": round(float(proba), 4),
            "tier": tier}


# ── Routes ──────────────────────────────────

@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "model": "decision_tree_ccp"})


@app.get("/api/metrics")
def metrics():
    return jsonify(METRICS)


@app.post("/api/predict")
def predict():
    body = request.get_json(force=True)
    try:
        land     = float(body["land_size_acres"])
        income   = float(body["annual_income_inr"])
        social   = float(body["social_network_idx"])
        distance = float(body["distance_km"])
    except (KeyError, ValueError) as e:
        return jsonify({"error": str(e)}), 400

    result = predict_row(land, income, social, distance)
    result.update({
        "inputs": {
            "land_size_acres": land,
            "annual_income_inr": income,
            "social_network_idx": social,
            "distance_km": distance
        },
        "policy_recommendation": (
            "Priority outreach — high adoption likelihood." if result["tier"] == "high"
            else "Eligible — targeted support advised." if result["tier"] == "medium"
            else "Low uptake risk — consider awareness campaign."
        )
    })
    return jsonify(result)


@app.post("/api/predict/batch")
def predict_batch():
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    df = pd.read_csv(request.files["file"])
    missing = set(FEATURES) - set(df.columns)
    if missing:
        return jsonify({"error": f"Missing columns: {missing}"}), 400

    X = df[FEATURES].values
    probas  = MODEL.predict_proba(X)[:, 1]
    labels  = MODEL.predict(X)

    df["predicted_adoption"] = labels
    df["adoption_probability"] = np.round(probas, 4)
    df["policy_tier"] = pd.cut(
        probas,
        bins=[0, 0.40, 0.70, 1.0],
        labels=["low", "medium", "high"]
    )

    summary = {
        "total_farmers": len(df),
        "predicted_adopters": int(labels.sum()),
        "adoption_rate": round(float(labels.mean()), 4),
        "high_priority": int((df["policy_tier"] == "high").sum()),
        "medium_priority": int((df["policy_tier"] == "medium").sum()),
        "low_priority": int((df["policy_tier"] == "low").sum()),
    }
    records = df.head(100).to_dict(orient="records")
    return jsonify({"summary": summary, "records": records})


@app.get("/api/tree-rules")
def tree_rules():
    return jsonify({"rules": TREE_RULES})


@app.get("/api/dataset/sample")
def dataset_sample():
    sample = DF.sample(50, random_state=42).to_dict(orient="records")
    return jsonify({"records": sample, "total": len(DF)})


if __name__ == "__main__":
    app.run(debug=True, port=5000)
