"""Load and check the flood evidence files."""
import csv
import re
import sys
from datetime import date, timedelta
from pathlib import Path

DISTRICTS = ["Sunamganj", "Netrokona", "Habiganj"]
YEARS = [*range(2000, 2020), *range(2021, 2027)]
SEASON_END = (5, 15)  # FFWC pre-monsoon; 15 March is the start

CHOICES = {
    "district": set(DISTRICTS),
    "boro_inundation": {"yes", "no", "unknown"},
    "cause": {"flash_flood", "waterlogging", "unknown"},
    "confidence": {"high", "medium", "low"},
}
STATUSES = {"flood", "no_flood", "unknown"}


def load(root):
    """Return (event rows, season rows, {source_id: type})."""
    def rows(name):
        # utf-8-sig: spreadsheets add a byte-order mark
        with open(root / "data" / name, encoding="utf-8-sig", newline="") as f:
            return list(csv.DictReader(f))

    text = (root / "docs" / "sources.md").read_text(encoding="utf-8-sig")
    sources = {}
    for block in re.split(r"^## (?=S\d+\s*$)", text, flags=re.M)[1:]:
        kind = re.search(r"^type:\s*(\w+)", block, flags=re.M)
        sources[block.split()[0]] = kind.group(1) if kind else ""
    return rows("events.csv"), rows("district_seasons.csv"), sources


def day(text):
    """Strict YYYY-MM-DD; raises ValueError otherwise."""
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", text or ""):
        raise ValueError(text)
    return date.fromisoformat(text)


def ids(cell):
    return [s.strip() for s in (cell or "").split(";") if s.strip()]


def is_flood(e):
    return e["boro_inundation"] == "yes" and e["cause"] == "flash_flood"


def validate(events, seasons, sources):
    """Return a list of problems; empty when the files are sound."""
    errors = []

    def check_sources(who, cell):
        if not ids(cell):
            errors.append(f"{who}: no source cited")
        errors.extend(f"{who}: unknown source {s}" for s in ids(cell) if s not in sources)

    seen_ids, dated = set(), []
    for e in events:
        who = e.get("event_id") or "event without an id"
        if who in seen_ids:
            errors.append(f"{who}: duplicate event_id")
        seen_ids.add(who)
        for field, allowed in CHOICES.items():
            if e.get(field) not in allowed:
                errors.append(f"{who}: bad {field} {e.get(field)!r}")
        check_sources(who, e.get("sources"))
        try:
            early, late = day(e.get("earliest_onset")), day(e.get("latest_onset"))
            end = day(e["end_date"]) if e.get("end_date") else None
        except ValueError as bad:
            errors.append(f"{who}: date {bad} is not YYYY-MM-DD")
            continue
        if late < early or (end and end < early):
            errors.append(f"{who}: dates out of order")
        if early.year not in YEARS or not all(
                date(early.year, 3, 15) <= d <= date(early.year, *SEASON_END) for d in (early, late)):
            errors.append(f"{who}: onset outside the season")
        dated.append((early, e))

    regional, previous = {}, None
    for early, e in sorted(dated, key=lambda pair: pair[0]):
        rid = e.get("regional_id")
        if previous:
            close = early - previous[0] <= timedelta(days=7) and early.year == previous[0].year
            if close != (rid == previous[1]):
                errors.append(f"{e.get('event_id')}: regional_id {rid} breaks the 7-day grouping")
        if regional.setdefault(rid, early.year) != early.year:
            errors.append(f"{e.get('event_id')}: regional_id {rid} used in two years")
        previous = (early, rid)

    floods = {(e.get("district"), str(d.year)) for d, e in dated if is_flood(e)}
    unresolved = {(e.get("district"), str(d.year)) for d, e in dated
                  if e.get("boro_inundation") != "no" and e.get("cause") in ("flash_flood", "unknown")}
    seen_rows = set()
    for r in seasons:
        key = (r.get("district"), r.get("year"))
        who = f"{key[0]} {key[1]}"
        if key in seen_rows:
            errors.append(f"{who}: duplicate row")
        seen_rows.add(key)
        if key[0] not in DISTRICTS or key[1] not in map(str, YEARS):
            errors.append(f"{who}: not a study district and year")
            continue
        status = r.get("status")
        if status not in STATUSES:
            errors.append(f"{who}: bad status {status!r}")
        if status in ("flood", "no_flood"):
            check_sources(who, r.get("evidence"))
        if status == "flood" and key not in floods:
            errors.append(f"{who}: marked flood but no event")
        if status == "no_flood":
            if key in unresolved:
                errors.append(f"{who}: marked no_flood but has an unresolved flood event")
            if all(sources.get(s) == "news" for s in ids(r.get("evidence"))):
                errors.append(f"{who}: news alone cannot show there was no flood")
            year = int(key[1])
            try:
                whole = (day(r.get("covered_from")) <= date(year, 3, 15)
                         and day(r.get("covered_to")) >= date(year, *SEASON_END))
            except ValueError:
                whole = False
            if not whole:
                errors.append(f"{who}: evidence must cover 15 March to 15 May")

    status_of = {(r.get("district"), r.get("year")): r.get("status") for r in seasons}
    for d, e in dated:
        if is_flood(e) and status_of.get((e.get("district"), str(d.year))) != "flood":
            errors.append(f"{e.get('event_id')}: its district season is not marked flood")
    errors.extend(f"{d} {y}: missing row" for d in DISTRICTS for y in YEARS
                  if (d, str(y)) not in seen_rows)
    return errors


def gate(events, seasons):
    """Counts that decide whether skill scores are possible."""
    onsets = {}
    for e in filter(is_flood, events):
        early, late = day(e["earliest_onset"]), day(e["latest_onset"])
        onsets.setdefault(e["regional_id"], []).append((early, (late - early).days, e["confidence"]))
    counted = [rows for rows in onsets.values() if min(width for _, width, _ in rows) <= 7]
    years = [min(early for early, _, _ in rows).year for rows in counted]

    def floods(first, last):
        return sum(first <= y <= last for y in years)

    dry = {(r["district"], int(r["year"])) for r in seasons if r["status"] == "no_flood"}
    result = {
        "tuning_floods": floods(2000, 2014),
        "tuning_dry": sum(all((d, y) in dry for d in DISTRICTS) for y in range(2000, 2015)),
        "test_floods": floods(2015, 2026),
        "main_test_floods": floods(2015, 2019),
        "transfer_floods": floods(2021, 2026),
        "boro_floods": len(counted),
        "reliable_onsets": sum(any(width <= 3 and sure != "low" for _, width, sure in rows) for rows in counted),
        "years_lacking": sorted({int(r["year"]) for r in seasons if r["status"] == "unknown"}),
    }
    result["passes"] = min(result["tuning_floods"], result["tuning_dry"], result["test_floods"]) >= 5
    return result


if __name__ == "__main__":
    found = load(Path(__file__).resolve().parent.parent)
    problems = validate(*found)
    print("\n".join(problems) or "OK")
    if not problems:
        for name, value in gate(found[0], found[1]).items():
            print(f"{name}: {value}")
    sys.exit(bool(problems))
