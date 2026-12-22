import json, tempfile, unittest
from pathlib import Path
from archive import record, save

POINTS = {"Dhaka": [23.8, 90.4], "Bogura": [24.8, 89.4]}
ONE = {"daily": {"time": ["2026-12-22", "2026-12-23", "2026-12-24"], "precipitation_sum": [0, None, 2],
                 "temperature_2m_max": [30, 31, 32], "apparent_temperature_max": [35, 36, 37], "wind_gusts_10m_max": [9, 8, 7]}}

class Archive(unittest.TestCase):
    def test_record_keeps_what_was_forecast_and_when(self):
        got = record(POINTS, [ONE, ONE], "2026-12-22T01:17:00Z", "2026-12-21T18:00:00Z")
        self.assertEqual(got["model"], "gfs_seamless")
        self.assertEqual(got["model_run_utc"], "2026-12-21T18:00:00Z")
        self.assertEqual(got["days"], ONE["daily"]["time"])
        self.assertEqual(got["districts"]["Bogura"], {"lat": 24.8, "lon": 89.4, "rain": [0, None, 2], "heat": [30, 31, 32], "feels": [35, 36, 37], "wind": [9, 8, 7]})

    def test_short_answer_is_rejected(self):
        with self.assertRaises(ValueError):
            record(POINTS, [ONE], "2026-12-22T01:17:00Z", None)

    def test_first_record_of_a_day_is_never_overwritten(self):
        first = record(POINTS, [ONE, ONE], "2026-12-22T01:17:00Z", None)
        later = record(POINTS, [ONE, ONE], "2026-12-22T09:00:00Z", None)
        with tempfile.TemporaryDirectory() as tmp:
            self.assertTrue(save(Path(tmp), first))
            self.assertFalse(save(Path(tmp), later))
            saved = json.loads((Path(tmp) / "forecasts/2026-12-22.json").read_text(encoding="utf-8"))
        self.assertEqual(saved["fetched_utc"], "2026-12-22T01:17:00Z")

    def test_every_district_has_a_forecast_point(self):
        root = Path(__file__).resolve().parent.parent
        points = json.loads((root / "web/points.json").read_text(encoding="utf-8"))
        places = json.loads((root / "web/places.json").read_text(encoding="utf-8"))
        self.assertEqual(sorted(points), sorted(places))

if __name__ == "__main__":
    unittest.main()
