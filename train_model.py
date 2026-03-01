"""
Train a simple scikit-learn model for disaster priority prediction.
Run this script ONCE locally to generate a clean model.pkl that can be
deployed to Azure Functions without heavy azureml dependencies.

Usage:  python train_model.py
Output: model.pkl (overwritten in the same directory)
"""

import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder
import joblib

# ---------------------------------------------------------------------------
# 1. Generate synthetic training data based on the scoring rules
# ---------------------------------------------------------------------------
data_rows = []

water_levels = [i * 0.5 for i in range(0, 21)]        # 0 to 10
rainfall_options = ["low", "medium", "heavy"]
population_options = ["low", "medium", "high"]

for wl in water_levels:
    for rain in rainfall_options:
        for pop in population_options:
            # replicate the existing scoring logic as ground-truth labels
            score = wl
            if rain == "heavy":
                score += 2
            elif rain == "medium":
                score += 1
            if pop == "high":
                score += 2
            elif pop == "medium":
                score += 1

            if score >= 8:
                priority = "Critical"
            elif score >= 5:
                priority = "Medium"
            else:
                priority = "Low"

            data_rows.append({
                "water_level": wl,
                "rainfall": rain,
                "population_density": pop,
                "priority": priority,
            })

df = pd.DataFrame(data_rows)

# ---------------------------------------------------------------------------
# 2. Encode categorical features
# ---------------------------------------------------------------------------
rainfall_encoder = LabelEncoder().fit(["low", "medium", "heavy"])
population_encoder = LabelEncoder().fit(["low", "medium", "high"])

df["rainfall_encoded"] = rainfall_encoder.transform(df["rainfall"])
df["population_encoded"] = population_encoder.transform(df["population_density"])

X = df[["water_level", "rainfall_encoded", "population_encoded"]]
y = df["priority"]

# ---------------------------------------------------------------------------
# 3. Train a Random Forest classifier
# ---------------------------------------------------------------------------
model = RandomForestClassifier(n_estimators=100, random_state=42)
model.fit(X, y)

# ---------------------------------------------------------------------------
# 4. Bundle model + encoders together and save
# ---------------------------------------------------------------------------
artifact = {
    "model": model,
    "rainfall_encoder": rainfall_encoder,
    "population_encoder": population_encoder,
}

joblib.dump(artifact, "model.pkl")
print("model.pkl saved successfully!")
print(f"Training accuracy: {model.score(X, y):.2%}")
print(f"Classes: {list(model.classes_)}")
