import unittest
from satellite import measure, season

WATER, LAND, CLOUD, ICE, NODATA = (10, 30, 70), (40, 170, 40), (210, 235, 235), (60, 220, 230), (0, 0, 0)

class Measure(unittest.TestCase):
    def test_water_share_is_of_clear_pixels(self):
        clear, water = measure([WATER, LAND, LAND, LAND, CLOUD, ICE, NODATA, NODATA])
        self.assertEqual((clear, water), (0.5, 0.25))

    def test_nothing_clear(self):
        self.assertEqual(measure([CLOUD, NODATA]), (0.0, None))

def views(*pairs):
    return [(f"2001-{d}", 0.9, w) for d, w in pairs]

DRY = views(("03-12", .01), ("03-20", .01), ("03-28", .01), ("04-05", .012), ("04-14", .01),
            ("04-23", .01), ("05-02", .01), ("05-11", .01))

class Season(unittest.TestCase):
    def test_dry(self):
        self.assertEqual(season(DRY)["status"], "no_flood")

    def test_gap_over_ten_days_is_unknown(self):
        self.assertEqual(season([v for v in DRY if v[0] != "2001-04-14"])["status"], "unknown")

    def test_season_end_must_be_seen(self):
        self.assertEqual(season(DRY[:-1])["status"], "unknown")

    def test_cloudy_views_are_ignored(self):
        self.assertEqual(season(DRY + [("2001-04-18", 0.3, 0.5)])["status"], "no_flood")

    def test_flood_needs_two_views_and_gives_a_range(self):
        one = season(DRY + views(("04-18", .08)))
        self.assertEqual(one["status"], "unknown")
        two = season(DRY[:5] + views(("04-18", .08), ("04-20", .09)))
        self.assertEqual((two["status"], two["earliest"], two["latest"]), ("flood", "2001-04-15", "2001-04-18"))

    def test_no_baseline(self):
        self.assertEqual(season(DRY[2:])["status"], "unknown")

if __name__ == "__main__":
    unittest.main()
