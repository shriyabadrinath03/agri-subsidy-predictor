# 🌱 Agri-Input Subsidy Uptake Predictor

> Binary classification system predicting which farmers will adopt a subsidised drip-irrigation scheme — built for interpretable policy delivery in rural India.

[![CI/CD](https://github.com/YOUR_USERNAME/agri-subsidy-predictor/actions/workflows/ci.yml/badge.svg)](https://github.com/YOUR_USERNAME/agri-subsidy-predictor/actions)

---

## 🎯 Problem Statement

Government agri-subsidy schemes suffer from low uptake due to poor targeting. This system uses a **Decision Tree with Cost-Complexity Pruning (CCP)** to predict farmer adoption likelihood from four features — enabling field officers to prioritise outreach efficiently.

**Target variable:** `adopted` (1 = adopted drip-irrigation subsidy, 0 = did not)

---

## 🔬 ML Approach

| Component | Choice | Rationale |
|-----------|--------|-----------|
| Model | `DecisionTreeClassifier` | Fully interpretable IF-THEN rules |
| Pruning | Cost-Complexity Pruning (`ccp_alpha`) | Controls overfitting without black-box methods |
| Alpha selection | 5-fold CV on ROC-AUC | Data-driven, not manual tuning |
| Evaluation | Accuracy, ROC-AUC, F1, Confusion Matrix | Standard binary classification suite |

### Features

| Feature | Type | Range | Description |
|---------|------|-------|-------------|
| `land_size_acres` | Continuous | 0.5–50 | Farm size in acres |
| `annual_income_inr` | Continuous | ₹40k–₹8L | Household income |
| `social_network_idx` | Bounded | 0–1 | Peer influence score |
| `distance_km` | Continuous | 1–120 km | Distance to service centre |

---

## 🏗️ Architecture

```
agri-subsidy-predictor/
├── backend/
│   ├── train_model.py       # Data generation + CCP Decision Tree training
│   ├── app.py               # Flask REST API (5 endpoints)
│   ├── requirements.txt
│   └── artefacts/           # model.pkl, metrics.json, tree_rules.txt (git-ignored)
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # Navigation shell
│   │   ├── index.css        # Earthy agricultural design system
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx     # Stats, confusion matrix, sample data
│   │   │   ├── Predict.jsx       # Single-farmer prediction form
│   │   │   ├── ModelInsights.jsx # CCP alpha path, feature importances
│   │   │   └── TreeRules.jsx     # Full IF-THEN tree export
│   │   └── utils/api.js     # API client
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── .github/workflows/ci.yml  # GitHub Actions CI/CD
├── render.yaml               # One-click Render deployment
└── README.md
```

---

## 🚀 Local Setup

### Prerequisites
- Python 3.10+
- Node.js 20+

### Backend

```bash
cd backend
pip install -r requirements.txt

# Train the model (generates artefacts/)
python train_model.py

# Start Flask API
python app.py
# → Running on http://localhost:5000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
# → Running on http://localhost:3000
```

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Liveness check |
| `GET` | `/api/metrics` | Model performance + feature importances |
| `POST` | `/api/predict` | Single farmer prediction |
| `POST` | `/api/predict/batch` | CSV batch prediction |
| `GET` | `/api/tree-rules` | Pruned decision tree IF-THEN rules |
| `GET` | `/api/dataset/sample` | 50 random training rows |

### Example: Single Prediction

```bash
curl -X POST http://localhost:5000/api/predict \
  -H "Content-Type: application/json" \
  -d '{
    "land_size_acres": 8.5,
    "annual_income_inr": 180000,
    "social_network_idx": 0.72,
    "distance_km": 12
  }'
```

**Response:**
```json
{
  "adopted": 1,
  "probability": 0.8412,
  "tier": "high",
  "policy_recommendation": "Priority outreach — high adoption likelihood.",
  "inputs": { ... }
}
```

---

## ☁️ Deployment (Render)

1. Push to GitHub
2. Go to [render.com](https://render.com) → **New Blueprint**
3. Connect your repo → Render reads `render.yaml` and deploys both services
4. Add secrets in GitHub repo settings:
   - `RENDER_DEPLOY_HOOK_BACKEND`
   - `RENDER_DEPLOY_HOOK_FRONTEND`
   - `VITE_API_URL` (your backend Render URL)

CI/CD pipeline runs on every push to `main` — trains model, builds frontend, deploys.

---

## 📊 Dataset

Synthetic dataset generated with India-realistic parameters:
- `n = 2000` farmers
- Adoption rate ~45% (realistic for drip-irrigation schemes)
- Based on published rural technology adoption literature

To use the Kaggle dataset instead, modify `train_model.py` to load from:
`https://www.kaggle.com/datasets/adityakishor1/all-agriculture-data-of-india`

---

## 🧪 Extending This Project

| Idea | Effort | Impact |
|------|--------|--------|
| Random Forest ensemble for comparison | Low | Medium |
| SHAP values for individual explanations | Medium | High |
| Real Kaggle dataset integration | Medium | High |
| Batch CSV upload in UI | Low | Medium |
| District-level choropleth map | High | High |
| Blockchain audit log (Ethereum/Sepolia) | High | Very High |

---

## 📄 License

MIT — free to use for academic and policy research.
