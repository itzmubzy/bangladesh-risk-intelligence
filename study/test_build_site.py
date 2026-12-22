import json, re, tempfile, unittest
from pathlib import Path
from build_site import build

ROOT = Path(__file__).resolve().parent.parent

class Build(unittest.TestCase):
    def test_site_carries_the_real_evidence_and_verdict(self):
        with tempfile.TemporaryDirectory() as tmp:
            build(ROOT, Path(tmp))
            data = json.loads((Path(tmp) / "data.json").read_text(encoding="utf-8"))
            self.assertTrue((Path(tmp) / "index.html").exists())
        self.assertIn("F001", [e["event_id"] for e in data["events"]])
        self.assertEqual(data["gate"]["passes"], False)
        self.assertNotIn("risk", json.dumps(data))  # untested rule: never publish a level

    def test_every_district_on_the_map_has_names_and_upazilas(self):
        shapes = json.loads((ROOT / "web/districts.geojson").read_text(encoding="utf-8"))
        places = json.loads((ROOT / "web/places.json").read_text(encoding="utf-8"))
        self.assertEqual(sorted(f["properties"]["name"] for f in shapes["features"]), sorted(places))
        self.assertTrue(all(p["bn"] and p["up"] for p in places.values()))

    def test_pages_only_point_at_files_that_exist(self):
        web = ROOT / "web"
        for page in web.glob("*.html"):
            for target in re.findall(r'(?:src|href)="([^"]+)"', page.read_text(encoding="utf-8")):
                target = target.split("#")[0]
                if target and target != "./" and ":" not in target:
                    self.assertTrue((web / target).exists() or target == "data.json", f"{page.name}: {target}")

    def test_broken_evidence_stops_the_build(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for part in ("data", "docs", "web"):
                (root / part).mkdir()
            (root / "data/events.csv").write_text("event_id\n", encoding="utf-8")
            (root / "data/district_seasons.csv").write_text("district,year\n", encoding="utf-8")
            (root / "docs/sources.md").write_text("", encoding="utf-8")
            with self.assertRaises(SystemExit):
                build(root, root / "_site")

if __name__ == "__main__":
    unittest.main()
