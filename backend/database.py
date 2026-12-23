"""Database selection. No connection is opened until setup or the first request."""
import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import URL, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / "backend" / ".env")
MODE = os.getenv("SMARTCITY_DB", "sqlite").lower()
if MODE == "postgres":
    url = URL.create("postgresql+psycopg2", username=os.getenv("DB_USER", "postgres"),
                     password=os.getenv("DB_PASSWORD"), host=os.getenv("DB_HOST", "localhost"),
                     port=int(os.getenv("DB_PORT", "5432")), database=os.getenv("DB_NAME", "ai_twin_demo"))
    engine = create_engine(url, pool_pre_ping=True, connect_args={"connect_timeout": 6})
elif MODE == "sqlite":
    path = os.getenv("SMARTCITY_SQLITE", str(ROOT / "database" / "demo.sqlite3"))
    engine = create_engine(URL.create("sqlite", database=path),
                           connect_args={"check_same_thread": False},
                           execution_options={"schema_translate_map": {"public": None}})
else:
    raise ValueError("SMARTCITY_DB must be postgres or sqlite")

SessionLocal = sessionmaker(autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    with SessionLocal() as session:
        yield session
