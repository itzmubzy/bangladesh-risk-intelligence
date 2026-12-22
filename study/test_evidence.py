import tempfile, unittest
from pathlib import Path
from evidence import load, validate, DISTRICTS, YEARS

SOURCES = {"S001": "satellite", "S002": "news"}

def event(**kw):
    return {"event_id": "F001", "regional_id": "R001", "district": "Sunamganj",
            "earliest_onset": "2017-03-28", "latest_onset": "2017-03-30", "end_date": "",
            "boro_inundation": "yes", "cause": "flash_flood", "confidence": "medium", "sources": "S001", **kw}

def seasons(**changes):
    rows = [{"district": d, "year": str(y), "status": "unknown", "evidence": "",
             "covered_from": "", "covered_to": ""} for d in DISTRICTS for y in YEARS]
    for key, value in changes.items():
        district, year = key.split("_")
        next(r for r in rows if r["district"] == district and r["year"] == year).update(value)
    return rows

FLOOD = {"status": "flood", "evidence": "S001"}
DRY = {"status": "no_flood", "evidence": "S001", "covered_from": "2001-03-15", "covered_to": "2001-05-31"}

class Validate(unittest.TestCase):
    def errors(self, events=(), rows=None):
        return "\n".join(validate(list(events), rows or seasons(Sunamganj_2017=FLOOD), SOURCES))

    def test_sound_files(self):
        self.assertEqual(self.errors([event()]), "")

    def test_missing_season_row(self):
        self.assertIn("missing", self.errors([event()], seasons(Sunamganj_2017=FLOOD)[1:]))

    def test_bad_date_names_the_row(self):
        self.assertIn("F001", self.errors([event(earliest_onset="3/28/2017")]))

    def test_onset_order(self):
        self.assertIn("F001", self.errors([event(latest_onset="2017-03-20")]))

    def test_out_of_season(self):
        self.assertIn("season", self.errors([event(earliest_onset="2017-07-01", latest_onset="2017-07-02")]))

    def test_unknown_source(self):
        self.assertIn("S999", self.errors([event(sources="S999")]))

    def test_dry_needs_more_than_news(self):
        self.assertIn("news", self.errors(rows=seasons(Sunamganj_2001={**DRY, "evidence": "S002"})))

    def test_dry_needs_whole_season(self):
        self.assertIn("cover", self.errors(rows=seasons(Sunamganj_2001={**DRY, "covered_from": "2001-04-01"})))

    def test_flood_row_needs_an_event(self):
        self.assertIn("no event", self.errors())

    def test_event_needs_a_flood_row(self):
        self.assertIn("F001", self.errors([event()], seasons()))

    def test_close_floods_share_regional_id(self):
        other = event(event_id="F002", regional_id="R002", district="Netrokona",
                      earliest_onset="2017-04-02", latest_onset="2017-04-03")
        rows = seasons(Sunamganj_2017=FLOOD, Netrokona_2017=FLOOD)
        self.assertIn("regional_id", self.errors([event(), other], rows))

    def test_duplicate_event_id(self):
        self.assertIn("duplicate", self.errors([event(), event()]))

    def test_duplicate_season_row(self):
        rows = seasons(Sunamganj_2017=FLOOD)
        self.assertIn("duplicate", self.errors([event()], rows + rows[:1]))

    def test_regional_id_cannot_span_years(self):
        other = event(event_id="F002", earliest_onset="2019-04-01", latest_onset="2019-04-02")
        rows = seasons(Sunamganj_2017=FLOOD, Sunamganj_2019=FLOOD)
        self.assertIn("regional_id", self.errors([event(), other], rows))

class Load(unittest.TestCase):
    def test_reads_source_types(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "data").mkdir(); (root / "docs").mkdir()
            (root / "data/events.csv").write_text("event_id\nF001\n", encoding="utf-8-sig")
            (root / "data/district_seasons.csv").write_text("district\n", encoding="utf-8")
            (root / "docs/sources.md").write_text("## S001\ntype: news\n", encoding="utf-8")
            events, _, sources = load(root)
        self.assertEqual(events, [{"event_id": "F001"}])
        self.assertEqual(sources, {"S001": "news"})

if __name__ == "__main__":
    unittest.main()
