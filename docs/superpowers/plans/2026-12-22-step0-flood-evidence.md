# Step 0: Flood Evidence Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Find out whether there are enough dated, verified haor floods and flood-free seasons to test a warning rule.

**Architecture:** Evidence goes in two hand-compiled CSV files and one source list. One small script checks the files and counts the gate numbers, so the pass or fail answer is computed, not judged by eye.

**Tech Stack:** Python 3 standard library only (`csv`, `datetime`, `unittest`).

**Spec:** `docs/superpowers/specs/2026-12-22-haor-flood-alert-design.md`

## Global Constraints

- **Do not look up rainfall or forecast data while compiling evidence, and do not date an onset from a mention of rain.**
- No forecasting, threshold or website code in this plan.
- Districts: `Sunamganj`, `Netrokona`, `Habiganj`.
- Season: 15 March to 15 May (changed after the pilot). Years: 2000–2019 and 2021–2026 (78 district-season rows).
- A flood is flash-flood water entering **unharvested** Boro land. Haor water arriving after harvest does not count. River level above danger is supporting evidence only.
- Waterlogging from local rain is recorded but not counted.
- A lack of news is not evidence of no flood.
- A publication date is not an onset date.
- Dates are `YYYY-MM-DD`. Every claim cites a source ID.
- Gate: 2000–2014 has at least 5 regional floods and 5 regionally flood-free seasons; 2015–2026 (without 2020) has at least 5 regional floods. A flood counts only if its onset range is 7 days or less.

## Review Focus

- A district-season row that is missing must be an error, never read as "no flood".
- One flood across three districts must count once.
- A spreadsheet re-saving dates as `4/3/2017` must fail loudly, naming the row.
- A "no flood" row backed only by news, or covering only part of the season, must be rejected.
- A source ID that is not in the source list must be rejected.

---

### Task 1: Protocol, file formats and checker

**Files:**
- Create: `docs/event_protocol.md`, `docs/sources.md`, `data/events.csv`, `data/district_seasons.csv`, `study/evidence.py`, `study/test_evidence.py`, `.gitignore`

**Interfaces:**
- Produces:
  - `load(root: Path) -> tuple[list[dict], list[dict], dict[str, str]]`: event rows, season rows, `{source_id: type}`
  - `validate(events, seasons, sources) -> list[str]`: empty when the files are sound

File formats (the headers are the whole content of the two CSVs at this point):

```
data/events.csv
event_id,regional_id,district,earliest_onset,latest_onset,end_date,boro_inundation,cause,confidence,sources

data/district_seasons.csv
district,year,status,evidence,covered_from,covered_to
```

- `boro_inundation`: `yes`, `no`, `unknown`. `cause`: `flash_flood`, `waterlogging`, `unknown`. `confidence`: `high`, `medium`, `low`. `status`: `flood`, `no_flood`, `unknown`.
- `end_date` may be empty. Multiple source IDs are separated by `;`.
- Each source in `docs/sources.md` is a heading `## S001` followed by lines `type:`, `title:`, `url:`, `accessed:`, `covers:`, `notes:`. `type` is one of `satellite`, `water_level`, `report`, `news`.

- [ ] **Step 1: Start the repository**

Run `git init`. Put `__pycache__/` and `raw/` in `.gitignore`.

- [ ] **Step 2: Write `docs/event_protocol.md`**

Cover the Global Constraints and the formats above, plus:
- Evidence order: satellite, water level, SPARRSO and ICIMOD reports, government crop-damage reports, dated news.
- `earliest_onset` is the day after the last evidence of dry land; `latest_onset` is the first day water is shown. With no dry observation, set `earliest_onset` to 15 March of that year and `confidence` to `low`. Never narrow a range without evidence.
- Satellite evidence of a flood: **new** water over cropland compared with an earlier image of the same season. Permanent haor water and irrigated fields are not floods.
- Proof of `no_flood`: satellite views through the season, or a report that explicitly covers pre-harvest Boro in that district. A river below danger level is not proof. Once a dated source shows harvest is finished, the rest of the season counts as covered.
- Regional grouping: sort by `earliest_onset`; a flood starting within 7 days of the previous one shares its `regional_id`.
- Disclosure: during design, Open-Meteo rainfall totals for Sunamganj and Cherrapunji (25 March to 15 May, 2024–2026) and news of a forecast-based flood warning for April 2026 were seen. No threshold was set from them.

- [ ] **Step 3: Write the failing tests**

```python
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
        rows = seasons(Sunamganj_2001={**DRY, "evidence": "S002"})
        self.assertIn("news", self.errors(rows=rows))

    def test_dry_needs_whole_season(self):
        rows = seasons(Sunamganj_2001={**DRY, "covered_from": "2001-04-01"})
        self.assertIn("cover", self.errors(rows=rows))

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
```

- [ ] **Step 4: Run them and see them fail**

Run: `python -m unittest discover -s study -v`
Expected: FAIL, `No module named 'evidence'`

- [ ] **Step 5: Write `study/evidence.py`**

Constants `DISTRICTS`, `YEARS` (2000–2019 and 2021–2026), plus `load` and `validate`. Read CSVs with `encoding="utf-8-sig"` so a spreadsheet's byte-order mark is harmless. Each error message names the `event_id`, or the district and year. A `flood` row needs an event with `boro_inundation=yes` and `cause=flash_flood` for that district and year, and every such event needs a `flood` row. Reject duplicate `event_id`s, duplicate district-year rows, and a `regional_id` used in two years.

- [ ] **Step 6: Run the tests and the real files**

Run: `python -m unittest discover -s study -v` → all PASS.
Add `if __name__ == "__main__":` to `evidence.py`: print each error and exit 1, else print `OK`. Run `python study/evidence.py`; expected: 78 missing-row errors.

- [ ] **Step 7: Commit**

Add 78 `unknown` rows to `district_seasons.csv`, rerun to get `OK`, then `git add .gitignore docs data study` and commit `feat: flood evidence format and checker`.

---

### Task 2: Gate counts

**Files:**
- Modify: `study/evidence.py`, `study/test_evidence.py`

**Interfaces:**
- Consumes: `load`, `validate`, the test helpers `event`, `seasons`, `FLOOD`, `DRY`
- Produces: `gate(events, seasons) -> dict` with keys `tuning_floods: int`, `tuning_dry: int`, `test_floods: int`, `main_test_floods: int` (2015–2019), `transfer_floods: int` (2021–2026), `reliable_onsets: int`, `boro_floods: int`, `years_lacking: list[int]`, `passes: bool`

Meanings: floods are counted by distinct `regional_id` among events with `boro_inundation=yes`, `cause=flash_flood` and at least one row whose `latest_onset - earliest_onset` is 7 days or less. `boro_floods` is that count over all years. `tuning_dry` counts years 2000–2014 where all three districts are `no_flood`. `reliable_onsets` counts those floods that also have a row with a range of 3 days or less and `confidence` not `low`. `years_lacking` lists years with any `unknown` row.

- [ ] **Step 1: Write the failing tests** (add `gate` to the import)

```python
class Gate(unittest.TestCase):
    def test_three_districts_count_once(self):
        events = [event(event_id=f"F00{i}", district=d) for i, d in enumerate(DISTRICTS, 1)]
        self.assertEqual(gate(events, seasons())["test_floods"], 1)

    def test_no_boro_water_does_not_count(self):
        self.assertEqual(gate([event(boro_inundation="unknown")], seasons())["test_floods"], 0)

    def test_wide_onset_and_waterlogging_do_not_count(self):
        wide = event(earliest_onset="2017-03-15", latest_onset="2017-04-20")
        self.assertEqual(gate([wide], seasons())["test_floods"], 0)
        self.assertEqual(gate([event(cause="waterlogging")], seasons())["test_floods"], 0)

    def test_test_periods_are_split(self):
        result = gate([event()], seasons())
        self.assertEqual((result["main_test_floods"], result["transfer_floods"]), (1, 0))

    def test_dry_year_needs_all_districts(self):
        one = seasons(Sunamganj_2001=DRY)
        self.assertEqual(gate([], one)["tuning_dry"], 0)
        all_three = seasons(**{f"{d}_2001": DRY for d in DISTRICTS})
        self.assertEqual(gate([], all_three)["tuning_dry"], 1)

    def test_pass_boundary(self):
        def flood(year, n):
            return event(event_id=f"F{n}", regional_id=f"R{n}",
                         earliest_onset=f"{year}-04-01", latest_onset=f"{year}-04-02")
        events = [flood(y, i) for i, y in enumerate([2000, 2002, 2004, 2006, 2010, 2015, 2016, 2017, 2019, 2022])]
        rows = seasons(**{f"{d}_{y}": DRY for d in DISTRICTS for y in (2001, 2003, 2005, 2007, 2008)})
        self.assertTrue(gate(events, rows)["passes"])
        self.assertFalse(gate(events[:-1], rows)["passes"])
```

- [ ] **Step 2: Run them and see them fail**

Run: `python -m unittest discover -s study -v`
Expected: FAIL, `cannot import name 'gate'`

- [ ] **Step 3: Implement `gate` in `study/evidence.py`**

When `validate` returns no errors, the script also prints the `gate` result.

- [ ] **Step 4: Run the tests** → all PASS.

- [ ] **Step 5: Commit** `feat: feasibility gate counts`

---

### Task 3: Source inventory

**Files:**
- Modify: `docs/sources.md`
- Create: `docs/data_request.md`

- [ ] **Step 1: Check each source and record what it really offers**

One entry each, stating years covered, how to get it, licence, and whether it can show a season was **dry**:
Copernicus Global Flood Monitoring; Sentinel-1; NASA MODIS flood products and Worldview imagery (from 2000); Global Flood Database; Dartmouth Flood Observatory; ICIMOD; SPARRSO; BWDB/FFWC water levels and annual flood reports; DAE crop-damage reports; ReliefWeb and EM-DAT; The Daily Star and Prothom Alo archives.

A source that cannot be reached gets `notes: not accessible` with the reason.

- [ ] **Step 2: Write `docs/data_request.md`**

A draft letter asking BWDB for daily water levels at stations in the three districts, 15 March to 15 May, 2000–2026. **The user sends it**; do not send it. Start this early, since the reply time is unknown.

- [ ] **Step 3: Tell the user** which sources need an account, a fee or a request. Wait for nothing else; continue with what is open.

- [ ] **Step 4: Run `python study/evidence.py`** → `OK`. Commit `docs: flood evidence sources`.

---

### Task 4: Pilot, one hard year of each kind

**Files:** `data/events.csv`, `data/district_seasons.csv`, `docs/sources.md`

- [ ] **Step 1:** Take one likely flood year and one likely quiet year from 2000–2014 through the whole protocol, all three districts.
- [ ] **Step 2:** Run `python study/evidence.py` → `OK`. Commit `data: evidence pilot`.
- [ ] **Step 3: Stop and report to the user.** If no open source can prove the quiet year dry, ask how to proceed before compiling any other year.

---

### Task 5: Evidence, 2000–2014

Same files as Task 4.

- [ ] **Step 1: Work year by year, all three districts**

Satellite evidence here is mostly MODIS, which clouds often block; record what was actually visible in the source `notes`.

Apply `docs/event_protocol.md`. Search in English and Bangla (`হাওর আগাম বন্যা`, the district name, the year). Treat 2017, 2022 and 2026 as leads to verify, not as facts. A year with nothing found stays `unknown`.

- [ ] **Step 2: Run `python study/evidence.py`** after each year → `OK`.

- [ ] **Step 3: Commit** `data: flood evidence 2000-2014`

---

### Task 6: Evidence, 2015–2026

Same files, steps and check as Task 5. Commit `data: flood evidence 2015-2026`.

---

### Task 7: Feasibility report

**Files:**
- Create: `docs/feasibility_report.md`

- [ ] **Step 1: Run `python study/evidence.py`** and copy the gate numbers.

- [ ] **Step 2: Write the report**, answering in order:
1. How many independent regional floods are there?
2. How many have reliable onset dates (range of 3 days or less)?
3. How many have evidence of water on Boro land?
4. How many regionally verified flood-free seasons are there?
5. Which years lack evidence, and why?
6. Do the tuning and test periods pass the gate?

For question 1, count all recorded floods, including those the gate excludes, and say why each is excluded. Give 2015–2019 and 2021–2026 counts separately. End with one recommendation: proceed, narrow to case studies, or change the periods or districts. List what a pending BWDB reply could change.

- [ ] **Step 3: Commit** `docs: feasibility report`
