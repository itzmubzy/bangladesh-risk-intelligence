import unittest
from rain_test import window_sum, counts, scores, any_near

HOURS = {f"2024-07-0{d}T{h:02d}:00": 1.0 for d in (1, 2, 3) for h in range(24)}

class Rain(unittest.TestCase):
    def test_window_sums_the_24_hours_ending_at_the_hour(self):
        hours = dict(HOURS, **{"2024-07-02T03:00": 11.0, "2024-07-01T03:00": 50.0})
        self.assertEqual(window_sum(hours, "2024-07-02", 3, 0), 34.0)   # 02:03 in, 01:03 out
        self.assertEqual(window_sum(hours, "2024-07-01", 3, 1), 34.0)

    def test_window_with_a_missing_hour_is_missing(self):
        hours = dict(HOURS, **{"2024-07-02T01:00": None})
        self.assertIsNone(window_sum(hours, "2024-07-02", 3, 0))
        self.assertIsNone(window_sum(HOURS, "2024-07-01", 3, 0))

    def test_contingency_and_scores(self):
        pairs = [(50, 60), (50, 10), (10, 44), (10, 10), (None, 90), (90, None)]  # (observed, forecast)
        got = counts(pairs, 44)
        self.assertEqual(got, (1, 1, 1, 1))  # hits, misses, false alarms, correct negatives
        self.assertEqual(scores(got), {"pod": 0.5, "far": 0.5, "csi": 1 / 3, "bias": 1.0})
        self.assertIsNone(scores((0, 0, 0, 5))["csi"])

    def test_near_match_looks_one_day_either_side(self):
        series = {"2024-07-01": 0.0, "2024-07-02": 50.0, "2024-07-03": 0.0, "2024-07-05": 0.0}
        self.assertTrue(any_near(series, "2024-07-01", 44))
        self.assertFalse(any_near(series, "2024-07-05", 44))

if __name__ == "__main__":
    unittest.main()
