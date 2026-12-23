"""Traffic density classification for current conditions, with a chronological holdout."""
from threading import Lock
from typing import Literal
import pandas as pd
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from backend.database import get_db
from backend.models import SmartCityData

router = APIRouter(prefix="/ai-prediction", tags=["Traffic classification"])
NUMERIC = ["Vehicle_Count", "Avg_Speed", "Hour", "Temperature", "Rainfall"]
CATEGORIES = ["Weather", "Vehicle_Type"]
FEATURES = NUMERIC + CATEGORIES
ADVICE = {
    "Low": "Light traffic in this scenario. Check current road conditions before travelling.",
    "Medium": "Moderate traffic in this scenario. Allow some extra travel time.",
    "High": "Heavy traffic in this scenario. Compare alternate routes.",
    "Very High": "Severe congestion in this scenario. Consider a different route or departure time.",
}


class TrafficPredictionRequest(BaseModel):
    vehicle_count: int = Field(ge=0, le=100000)
    avg_speed: float = Field(ge=0, le=300)
    hour: int = Field(ge=0, le=23)
    temperature: float = Field(ge=-50, le=70)
    rainfall: float = Field(ge=0, le=1000)
    weather: Literal["Clear", "Rain", "Storm", "Fog"]
    vehicle_type: Literal["Car", "Bus", "Truck", "Bike"]


def pipeline():
    return Pipeline([
        ("inputs", ColumnTransformer([
            ("numeric", "passthrough", NUMERIC),
            ("category", OneHotEncoder(handle_unknown="ignore"), CATEGORIES),
        ])),
        ("model", RandomForestClassifier(n_estimators=150, random_state=42, class_weight="balanced")),
    ])


def train(db):
    columns = [getattr(SmartCityData, name) for name in FEATURES + ["Traffic_Density", "Timestamp"]]
    df = pd.DataFrame(db.query(*columns).all(), columns=[col.key for col in columns])
    for feature in NUMERIC:
        df[feature] = pd.to_numeric(df[feature], errors="coerce")
    df["time"] = pd.to_datetime(df.Timestamp, format="%m/%d/%Y %H:%M", errors="coerce")
    df = df.dropna().sort_values("time")
    split = int(len(df) * 0.8)
    if len(df) < 20 or df.Traffic_Density.iloc[:split].nunique() < 2:
        raise HTTPException(503, "Need at least 20 valid observations and two training classes.")
    X, y = df[FEATURES], df.Traffic_Density
    model = pipeline().fit(X.iloc[:split], y.iloc[:split])
    score = accuracy_score(y.iloc[split:], model.predict(X.iloc[split:]))
    # Count-only reference describes this particular sample, not a universal traffic rule.
    baseline = pd.cut(X.Vehicle_Count.iloc[split:], [-1, 199, 449, 700, float("inf")],
                      labels=["Low", "Medium", "High", "Very High"])
    status = {
        "status": "ready", "model_type": "RandomForestClassifier", "target": "Traffic_Density",
        "training_records": len(df), "test_records": len(df)-split, "test_accuracy": float(score),
        "count_rule_agreement": float((baseline == y.iloc[split:]).mean()),
        "ranges": {col: [float(X[col].min()), float(X[col].max())] for col in NUMERIC},
        "accuracy_note": "Last 20% by time, before fitting the final model to all records. "
                         "Vehicle counts alone separate the sample labels. This cannot establish real-world accuracy.",
    }
    return pipeline().fit(X, y), status


_cache = None
_lock = Lock()


def trained(db):
    global _cache
    with _lock:
        if _cache is None:
            _cache = train(db)
        return _cache


@router.get("/status")
def status(db: Session = Depends(get_db)):
    return trained(db)[1]


@router.post("/traffic")
def classify(request: TrafficPredictionRequest, db: Session = Depends(get_db)):
    model, details = trained(db)
    row = {name: getattr(request, name.lower()) for name in FEATURES}
    probabilities = model.predict_proba(pd.DataFrame([row]))[0]
    label = str(model.classes_[probabilities.argmax()])
    outside = [key for key, (low, high) in details["ranges"].items() if not low <= row[key] <= high]
    return {
        **details, "prediction": label, "confidence_percent": round(float(max(probabilities))*100, 2),
        "probabilities": {str(k): round(float(v)*100, 2) for k, v in zip(model.classes_, probabilities)},
        "outside_sample": outside, "recommendation": ADVICE.get(label, "Check current conditions."),
        "disclaimer": "Classification of supplied conditions. No live or future traffic data.",
    }
