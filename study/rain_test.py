"""Heavy-rain forecast test. Rules: docs/rain_test_protocol.md. Downloads are cached in raw/rain/."""
import csv
import io
import json
import math
import random
import time
import urllib.error
import urllib.request
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "raw" / "rain"
START, END = "2024-01-01", "2026-12-15"
LIMITS = (44, 89)
LEADS = {1: "precipitation_previous_day1", 2: "precipitation_previous_day2"}
WINDOWS = [(hour, shift) for shift in (0, 1) for hour in (0, 3, 6, 12, 18)]
GHCN = "https://www.ncei.noaa.gov/"


def day(text, offset=0):
    return (date.fromisoformat(text) + timedelta(offset)).isoformat()


def window_sum(hours, on, end_hour, shift):
    """Rain in the 24 hours ending at end_hour UTC on date on+shift; None unless all 24 are there."""
    last = day(on, shift)
    keys = [f"{day(last, -1) if h > end_hour else last}T{h:02d}:00" for h in range(24)]
    values = [hours.get(k) for k in keys]
    return None if any(v is None for v in values) else round(sum(values), 2)


def counts(pairs, limit):
    """(hits, misses, false alarms, correct negatives) over (observed, forecast) pairs."""
    table = [0, 0, 0, 0]
    for observed, forecast in pairs:
        if observed is None or forecast is None:
            continue
        seen, said = observed >= limit, forecast >= limit
        table[0 if seen and said else 1 if seen else 2 if said else 3] += 1
    return tuple(table)


def scores(table):
    hits, misses, false, _ = table
    ratio = lambda top, bottom: top / bottom if bottom else None
    return {"pod": ratio(hits, hits + misses), "far": ratio(false, hits + false),
            "csi": ratio(hits, hits + misses + false), "bias": ratio(hits + false, hits + misses)}


def any_near(series, on, limit):
    return any((series.get(day(on, k)) or 0) >= limit for k in (-1, 0, 1))


def fetch(name, url):
    path = RAW / name
    if not path.exists():
        for wait in (65, 65, 300, None):
            try:
                request = urllib.request.Request(url, headers={"User-Agent": "haor-flood-study"})
                with urllib.request.urlopen(request, timeout=300) as response:
                    body = response.read()
                break
            except (urllib.error.URLError, TimeoutError):
                if wait is None:
                    raise
                time.sleep(wait)  # the free weather API limits calls per minute
        RAW.mkdir(parents=True, exist_ok=True)
        path.write_bytes(body)
    return path.read_text(encoding="utf-8")


def gauges():
    places = {}
    for line in fetch("stations.txt", GHCN + "pub/data/ghcn/daily/ghcnd-stations.txt").splitlines():
        if line.startswith("BG"):
            places[line[:11]] = (float(line[12:20]), float(line[21:30]), line[41:71].strip())
    text = fetch("gauges.csv", GHCN + "access/services/data/v1?dataset=daily-summaries"
                 f"&stations={','.join(places)}&startDate={START}&endDate={END}"
                 "&dataTypes=PRCP&format=csv&units=metric&includeAttributes=true")
    rain = {}
    for row in csv.DictReader(io.StringIO(text)):
        flags = (row["PRCP_ATTRIBUTES"].split(",") + ["", ""])[1]  # measurement, quality, source
        if row["PRCP"].strip() and not flags.strip():
            rain.setdefault(row["STATION"], {})[row["DATE"]] = float(row["PRCP"])
    return {s: (places[s], rain[s]) for s in sorted(rain)}


def hourly(prefix, station, lat, lon, base, variables, extra):
    """{variable: {time: mm}} in UTC, one cached file per station and year."""
    out = {v: {} for v in variables}
    for year in (2024, 2025, 2026):
        text = fetch(f"{prefix}-{station}-{year}.json",
                     f"{base}?latitude={lat}&longitude={lon}&hourly={','.join(variables)}&timezone=GMT"
                     f"&start_date={year}-01-01&end_date={min(f'{year}-12-31', '2026-12-17')}{extra}")
        got = json.loads(text)["hourly"]
        for v in variables:
            out[v].update(zip(got["time"], got[v]))
    return out


def correlation(pairs):
    n = len(pairs)
    mx, my = sum(x for x, _ in pairs) / n, sum(y for _, y in pairs) / n
    cov = sum((x - mx) * (y - my) for x, y in pairs)
    return cov / math.sqrt(sum((x - mx) ** 2 for x, _ in pairs) * sum((y - my) ** 2 for _, y in pairs))


def interval(rows, statistic, seed=1, draws=2000):
    """95% interval, resampling whole 7-day blocks of dates with every station together."""
    blocks = {}
    for row in rows:
        blocks.setdefault(date.fromisoformat(row["date"]).toordinal() // 7, []).append(row)
    blocks, pick = list(blocks.values()), random.Random(seed)
    values = sorted(v for v in (statistic([r for b in pick.choices(blocks, k=len(blocks)) for r in b])
                                for _ in range(draws)) if v is not None)
    return (values[int(0.025 * len(values))], values[int(0.975 * len(values))]) if values else (None, None)


def main():
    stations = gauges()
    era, forecast = {}, {}
    for s, ((lat, lon, _), _) in stations.items():
        era[s] = hourly("era5", s, lat, lon, "https://archive-api.open-meteo.com/v1/archive",
                        ["precipitation"], "&models=era5")["precipitation"]
    # 1. the gauge day, chosen from ERA5 only
    fit = {}
    for window in WINDOWS:
        pairs = [(seen, total) for s, (_, rain) in stations.items() for on, seen in rain.items()
                 if (total := window_sum(era[s], on, *window)) is not None]
        fit[window] = (correlation(pairs), len(pairs))
    best = max(fit, key=lambda w: fit[w][0])
    print("window fit (end hour UTC, date shift): correlation, days")
    for w in WINDOWS:
        print(f"  {w}: {fit[w][0]:.3f} {fit[w][1]}{'  <- used' if w == best else ''}")
    # 2. forecasts, summed over that window
    for s, ((lat, lon, _), _) in stations.items():
        forecast[s] = hourly("gfs", s, lat, lon, "https://previous-runs-api.open-meteo.com/v1/forecast",
                             list(LEADS.values()), "&models=gfs_seamless")
    rows = []
    for s, ((_, _, name), rain) in stations.items():
        series = {lead: {on: window_sum(forecast[s][var], on, *best)
                         for on in {day(d, k) for d in rain for k in (-1, 0, 1)}} for lead, var in LEADS.items()}
        for on, seen in sorted(rain.items()):
            rows.append({"station": s, "name": name, "date": on, "observed": seen,
                         "era5": window_sum(era[s], on, *best),
                         **{f"f{lead}": series[lead][on] for lead in LEADS},
                         **{f"p{lag}": rain.get(day(on, -lag)) for lag in (1, 2, 3)},
                         "_near_obs": rain, "_near_fc": series})
    report(rows)
    with open(ROOT / "raw" / "rain_pairs.csv", "w", newline="", encoding="utf-8") as out:
        writer = csv.DictWriter(out, [k for k in rows[0] if not k.startswith("_")], extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)


def csi_of(column, limit):
    return lambda rows: scores(counts([(r["observed"], r[column]) for r in rows], limit))["csi"]


def line(label, rows, column, limit):
    table = counts([(r["observed"], r[column]) for r in rows], limit)
    s = scores(table)
    low, high = interval(rows, csi_of(column, limit))
    show = lambda v: "  - " if v is None else f"{v:.2f}"
    print(f"  {label:<28} hits {table[0]:3} misses {table[1]:3} false {table[2]:3} | POD {show(s['pod'])} "
          f"FAR {show(s['far'])} CSI {show(s['csi'])} [{show(low)}, {show(high)}] bias {show(s['bias'])}")


def report(rows):
    print("\ncoverage: station, days, first, last, days with 0 mm where ERA5 >= 44")
    for s in sorted({r["station"] for r in rows}):
        own = [r for r in rows if r["station"] == s]
        wet = sum(r["observed"] == 0 and (r["era5"] or 0) >= 44 for r in own)
        print(f"  {s} {own[0]['name'][:22]:<22} {len(own):4} {own[0]['date']} {own[-1]['date']} {wet}")
    for lead in LEADS:
        # every method is scored on the same days
        same = [r for r in rows if all(r[c] is not None for c in (f"f{lead}", f"p{lead}", f"p{lead + 1}"))]
        season = [r for r in same if "03-15" <= r["date"][5:] <= "05-15"]
        for limit in LIMITS:
            print(f"\nlead {lead}, >= {limit} mm, {len(same)} station-days, "
                  f"{sum(r['observed'] >= limit for r in same)} heavy")
            line("GFS forecast", same, f"f{lead}", limit)
            line("persistence (fair)", same, f"p{lead + 1}", limit)
            line("persistence (generous)", same, f"p{lead}", limit)
            for label, base in (("fair", f"p{lead + 1}"), ("generous", f"p{lead}")):
                diff = lambda rs: (lambda a, b: None if a is None or b is None else a - b)(
                    csi_of(f"f{lead}", limit)(rs), csi_of(base, limit)(rs))
                low, high = interval(same, diff)
                print(f"  CSI difference vs {label}: {diff(same):+.2f} [{low:+.2f}, {high:+.2f}]")
            heavy = [r for r in same if r["observed"] >= limit]
            said = [r for r in same if r[f"f{lead}"] >= limit]
            found = sum(any_near(r["_near_fc"][lead], r["date"], limit) for r in heavy)
            right = sum(any_near(r["_near_obs"], r["date"], limit) for r in said)
            print(f"  within one day: caught {found}/{len(heavy)}; forecasts with rain nearby {right}/{len(said)}")
            line("15 Mar-15 May only", season, f"f{lead}", limit)


if __name__ == "__main__":
    main()
