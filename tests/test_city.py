"""Integration tests use only a temporary SQLite file, even with a local .env."""
import os
from pathlib import Path
import tempfile
import unittest

tmp = tempfile.TemporaryDirectory()
os.environ.update(SMARTCITY_DB="sqlite", SMARTCITY_SQLITE=str(Path(tmp.name) / "test.sqlite3"))

from fastapi.testclient import TestClient
from backend.main import app
from backend.database import engine
from backend.seed import initialize, read_sample


def tearDownModule():
    engine.dispose()
    tmp.cleanup()


class CityTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        initialize()
        cls.client = TestClient(app)
        cls.sample = read_sample()

    @classmethod
    def tearDownClass(cls):
        cls.client.close()

    def test_repeated_seed_keeps_sample(self):
        self.assertEqual(initialize(), 1000)
        self.assertEqual(self.sample.shape, (1000, 59))
        self.assertEqual(self.client.get("/health").json()["database"], "sqlite")

    def test_read_routes(self):
        for path, methods in app.openapi()["paths"].items():
            if "get" in methods:
                with self.subTest(path=path):
                    self.assertEqual(self.client.get(path.replace("{record_id}", "1")).status_code, 200)
        self.assertEqual(self.client.get("/records/55555").status_code, 404)

    def test_summary(self):
        summary = self.client.get("/summary").json()
        self.assertEqual(summary, dict(total_records=1000, total_vehicles=358161,
                                       average_speed=52.56, total_roads=592))
        self.assertEqual(self.client.get("/crime/summary").json()["total_incidents"], 2303)
        self.assertEqual(self.client.get("/records/1").json()["Crime_Type"], "None")
        self.assertEqual(sum(self.client.get("/zones").json().values()), 1000)

    def test_traffic(self):
        rows = self.client.get("/traffic/filter?density=Very%20High").json()
        self.assertEqual(len(rows), 77)
        self.assertTrue(all(r["Traffic_Density"] == "Very High" for r in rows))
        result = self.client.get("/traffic/filter?road_id=R-854&weather=Clear&density=Medium").json()
        self.assertEqual([r["Record_ID"] for r in result], [1])

    def test_weather_and_air(self):
        rows = self.client.get("/weather/filter?temperature=20-30&humidity=26-50").json()
        self.assertTrue(rows)
        self.assertTrue(all(20 <= r["Temperature"] < 30 and 25 < r["Humidity"] <= 50 for r in rows))
        self.assertEqual(self.client.get("/air-quality/filter").json()[0]["PM25"], 55.6)

    def test_model(self):
        body = dict(vehicle_count=796, avg_speed=31, hour=8, temperature=31.5,
                    rainfall=38.6, weather="Fog", vehicle_type="Bus")
        result = self.client.post("/ai-prediction/traffic", json=body).json()
        self.assertEqual(result["prediction"], "Very High")
        self.assertAlmostEqual(sum(result["probabilities"].values()), 100, delta=0.05)
        self.assertEqual(result["test_records"], 200)
        self.assertEqual(result["count_rule_agreement"], 1)
        self.assertEqual(self.client.post("/ai-prediction/traffic", json={**body,"hour":24}).status_code,422)
        self.assertIn("Vehicle_Count", self.client.post("/ai-prediction/traffic",
                      json={**body,"vehicle_count":1200}).json()["outside_sample"])
