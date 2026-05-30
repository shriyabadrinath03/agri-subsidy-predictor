"""
Agri-Input Subsidy Uptake Prediction
Decision Tree with Cost-Complexity Pruning
Binary Classification: Will a farmer adopt subsidised drip-irrigation?

Features:
  - land_size_acres    : Farm size in acres
  - annual_income_inr  : Annual household income (INR)
  - social_network_idx : Peer-network influence score (0–1)
  - distance_km        : Distance to nearest service centre (km)

Target:
  - adopted : 1 = adopted scheme, 0 = did not adopt
"""

import numpy as np
import pandas as pd
import json
import pickle
from pathlib import Path
from sklearn.tree import DecisionTreeClassifier, export_text
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import (
    classification_report, confusion_matrix,
    roc_auc_score, accuracy_score
)
from sklearn.preprocessing import StandardScaler

SEED = 42
np.random.seed(SEED)

# ──────────────────────────────────────────────
# 1. Synthetic dataset (India-realistic params)
# ──────────────────────────────────────────────
def generate_dataset(n=2000):
    land_size    = np.random.lognormal(mean=1.2, sigma=0.8, size=n).clip(0.5, 50)
    income       = np.random.lognormal(mean=10.8, sigma=0.6, size=n).clip(40000, 800000)
    social_idx   = np.random.beta(2, 3, size=n)
    distance_km  = np.random.exponential(scale=20, size=n).clip(1, 120)

    # Ground-truth adoption probability (domain knowledge)
    log_odds = (
        -1.5
        + 0.08 * land_size
        + 0.0000015 * income
        + 3.2  * social_idx
        - 0.04 * distance_km
        + np.random.normal(0, 0.4, n)
    )
    prob = 1 / (1 + np.exp(-log_odds))
    adopted = (np.random.rand(n) < prob).astype(int)

    df = pd.DataFrame({
        "land_size_acres":   np.round(land_size, 2),
        "annual_income_inr": np.round(income, 0).astype(int),
        "social_network_idx": np.round(social_idx, 3),
        "distance_km":        np.round(distance_km, 1),
        "adopted":            adopted
    })
    return df


# ──────────────────────────────────────────────
# 2. Train + Cost-Complexity Prune
# ──────────────────────────────────────────────
def train_and_prune(df):
    FEATURES = ["land_size_acres", "annual_income_inr",
                 "social_network_idx", "distance_km"]
    TARGET   = "adopted"

    X = df[FEATURES].values
    y = df[TARGET].values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=SEED, stratify=y
    )

    # Find optimal alpha via cross-validation
    full_tree = DecisionTreeClassifier(random_state=SEED)
    path      = full_tree.cost_complexity_pruning_path(X_train, y_train)
    ccp_alphas = path.ccp_alphas[:-1]   # drop trivial root

    cv_scores = []
    for alpha in ccp_alphas:
        clf = DecisionTreeClassifier(ccp_alpha=alpha, random_state=SEED)
        scores = cross_val_score(clf, X_train, y_train, cv=5, scoring="roc_auc")
        cv_scores.append(scores.mean())

    best_alpha = ccp_alphas[np.argmax(cv_scores)]
    print(f"Best ccp_alpha: {best_alpha:.6f}")

    model = DecisionTreeClassifier(ccp_alpha=best_alpha, random_state=SEED)
    model.fit(X_train, y_train)

    y_pred  = model.predict(X_test)
    y_proba = model.predict_proba(X_test)[:, 1]

    metrics = {
        "accuracy":  round(accuracy_score(y_test, y_pred), 4),
        "roc_auc":   round(roc_auc_score(y_test, y_proba), 4),
        "report":    classification_report(y_test, y_pred, output_dict=True),
        "confusion_matrix": confusion_matrix(y_test, y_pred).tolist(),
        "tree_depth":  model.get_depth(),
        "n_leaves":    model.get_n_leaves(),
        "best_alpha":  round(float(best_alpha), 6),
        "feature_names": FEATURES,
        "feature_importances": dict(zip(
            FEATURES,
            [round(float(v), 4) for v in model.feature_importances_]
        )),
        "alpha_path": {
            "alphas": [round(float(a), 6) for a in ccp_alphas[:40]],
            "cv_scores": [round(float(s), 4) for s in cv_scores[:40]]
        },
        "class_balance": {
            "total": len(df),
            "adopted": int(df["adopted"].sum()),
            "not_adopted": int((df["adopted"] == 0).sum()),
            "adoption_rate": round(float(df["adopted"].mean()), 4)
        }
    }

    tree_text = export_text(model, feature_names=FEATURES)

    return model, metrics, tree_text, (X_test, y_test)


# ──────────────────────────────────────────────
# 3. Save artefacts
# ──────────────────────────────────────────────
def save_artefacts(model, metrics, tree_text, df):
    out = Path(__file__).parent / "artefacts"
    out.mkdir(exist_ok=True)

    with open(out / "model.pkl", "wb") as f:
        pickle.dump(model, f)

    class NpEncoder(json.JSONEncoder):
        def default(self, obj):
            if isinstance(obj, (np.integer,)): return int(obj)
            if isinstance(obj, (np.floating,)): return float(obj)
            if isinstance(obj, np.ndarray): return obj.tolist()
            return super().default(obj)

    with open(out / "metrics.json", "w") as f:
        json.dump(metrics, f, indent=2, cls=NpEncoder)

    with open(out / "tree_rules.txt", "w") as f:
        f.write(tree_text)

    df.to_csv(out / "dataset.csv", index=False)
    print("✓ Artefacts saved to backend/artefacts/")
    print(f"  Accuracy : {metrics['accuracy']}")
    print(f"  ROC-AUC  : {metrics['roc_auc']}")
    print(f"  Depth    : {metrics['tree_depth']}  |  Leaves: {metrics['n_leaves']}")


if __name__ == "__main__":
    print("Generating dataset...")
    df = generate_dataset(n=2000)

    print("Training decision tree with CCP pruning...")
    model, metrics, tree_text, test_data = train_and_prune(df)

    print("\n--- Tree Rules (pruned) ---")
    print(tree_text[:1200], "...")

    save_artefacts(model, metrics, tree_text, df)
