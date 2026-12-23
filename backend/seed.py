"""Validate the sample and insert it transactionally into an empty table only."""
import pandas as pd
from sqlalchemy import select, func
from backend.database import ROOT, engine, Base
from backend.models import SmartCityData

SOURCE = ROOT / "datasets" / "SmartCity_Master_Dataset_Bengaluru.csv"


def read_sample(source=SOURCE):
    # 'None' is a category for Crime_Type and Emergency_Service, not a null.
    df = pd.read_csv(source, keep_default_na=False)
    expected = set(SmartCityData.__table__.columns.keys())
    if set(df.columns) != expected or df.empty:
        raise ValueError("Dataset is empty or its headers do not match the model")
    if df.eq("").any().any() or not df.Record_ID.is_unique:
        raise ValueError("Missing values or duplicate record IDs")
    if not (df.Latitude.between(-90, 90) & df.Longitude.between(-180, 180)).all():
        raise ValueError("Coordinates out of bounds")
    if not df.Traffic_Density.isin(["Low", "Medium", "High", "Very High"]).all():
        raise ValueError("Unknown traffic density")
    timestamp = pd.to_datetime(df.Timestamp, format="%m/%d/%Y %H:%M")
    for col in ("Hour", "Day", "Month", "Year"):
        if not (df[col] == getattr(timestamp.dt, col.lower())).all():
            raise ValueError(f"Inconsistent timestamp and {col}")
    return df


def initialize():
    table = SmartCityData.__table__
    with engine.begin() as conn:
        Base.metadata.create_all(conn)
        count = conn.scalar(select(func.count()).select_from(table))
        if count:
            print(f"Keeping {count:,} existing records. No rows changed.")
            return count
        df = read_sample()
        conn.execute(table.insert(), df.to_dict(orient="records"))
        print(f"Loaded {len(df):,} Bengaluru records.")
        return len(df)


if __name__ == "__main__":
    initialize()
