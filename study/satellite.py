"""Measure water per district per day from NASA MODIS images (bands 7-2-1)."""
import csv
import io
import json
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from pathlib import Path
from statistics import median

from evidence import DISTRICTS, YEARS

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "raw"
BOX = (24.0, 90.5, 25.3, 92.1)  # south, west, north, east
SIZE = (400, 325)
BOUNDARIES = "https://www.geoboundaries.org/api/current/gbOpen/BGD/ADM2/"
SPELLINGS = {"sunamganj": "Sunamganj", "netrakona": "Netrokona", "netrokona": "Netrokona",
             "habiganj": "Habiganj"}


def measure(pixels):
    """(share seen clearly, water share of the clear part or None) for a district's (R, G, B) pixels."""
    clear = water = 0
    for r, g, b in pixels:
        if max(r, g, b) < 8 or (b > 100 and g > 120):  # no data, or cloud
            continue
        clear += 1
        water += r < 60 and g < 80
    return (clear / len(pixels), water / clear) if clear else (0.0, None)


def season(views):
    """Judge one district-season from (iso date, clear share, water share) views."""
    usable = sorted((date.fromisoformat(d), w) for d, clear, w in views if clear >= 0.5)
    unknown = {"status": "unknown", "earliest": "", "latest": ""}
    if not usable:
        return unknown
    year = usable[0][0].year
    start = [w for d, w in usable if date(year, 3, 10) <= d <= date(year, 3, 25)]
    if not start:
        return unknown
    base = median(start)
    later = [(d, w >= base + 0.02) for d, w in usable if date(year, 3, 26) <= d <= date(year, 5, 15)]
    for (d, new), (_, again) in zip(later, later[1:]):
        if new and again:
            dry = max(x for x, w in usable if x < d and w < base + 0.02)
            return {"status": "flood", "earliest": str(dry + timedelta(1)), "latest": str(d)}
    seen = [max(d for d, _ in usable if d <= date(year, 3, 25))] + [d for d, _ in later]
    if (any(new for _, new in later) or seen[-1] < date(year, 5, 10)
            or any((b - a).days > 10 for a, b in zip(seen, seen[1:]))):
        return unknown
    return {"status": "no_flood", "earliest": "", "latest": ""}


def get(url):
    for attempt in range(4):
        try:
            request = urllib.request.Request(url, headers={"User-Agent": "haor-flood-study"})
            with urllib.request.urlopen(request, timeout=90) as response:
                return response.read()
        except OSError:
            if attempt == 3:
                raise
            time.sleep(5 * (attempt + 1))


def image(day, sat):
    path = RAW / "sat" / f"{sat}_{day}.jpg"
    if not path.exists():
        s, w, n, e = BOX
        path.write_bytes(get(
            "https://wvs.earthdata.nasa.gov/api/v1/snapshot?REQUEST=GetSnapshot&CRS=EPSG:4326"
            f"&LAYERS=MODIS_{sat}_CorrectedReflectance_Bands721&TIME={day}"
            f"&BBOX={s},{w},{n},{e}&WIDTH={SIZE[0]}&HEIGHT={SIZE[1]}&FORMAT=image/jpeg"))
    return path


def masks():
    """Pixel indexes inside each district."""
    from PIL import Image, ImageDraw

    path = RAW / "adm2.geojson"
    if not path.exists():
        path.write_bytes(get(json.loads(get(BOUNDARIES))["simplifiedGeometryGeoJSON"]))
    s, w, n, e = BOX
    drawn = {d: Image.new("1", SIZE) for d in DISTRICTS}
    for feature in json.loads(path.read_text(encoding="utf-8"))["features"]:
        district = SPELLINGS.get(feature["properties"]["shapeName"].lower().strip())
        if district:
            shape = feature["geometry"]
            polygons = [shape["coordinates"]] if shape["type"] == "Polygon" else shape["coordinates"]
            for polygon in polygons:
                ImageDraw.Draw(drawn[district]).polygon(
                    [((p[0] - w) / (e - w) * SIZE[0], (n - p[1]) / (n - s) * SIZE[1]) for p in polygon[0]], fill=1)
    found = {d: [i for i, v in enumerate(m.getdata()) if v] for d, m in drawn.items()}
    assert all(found.values()), "a district is missing from the boundary file"
    return found


def main():
    from PIL import Image

    (RAW / "sat").mkdir(parents=True, exist_ok=True)
    inside = masks()
    jobs = [(date(y, 3, 10) + timedelta(n), sat) for y in YEARS for n in range(67)
            for sat in ("Terra", "Aqua") if sat == "Terra" or y >= 2003]
    with ThreadPoolExecutor(6) as pool:
        paths = list(pool.map(lambda job: image(*job), jobs))
    rows = []
    for (day, sat), path in zip(jobs, paths):
        with Image.open(path) as im:
            pixels = list(im.convert("RGB").getdata())
        for district in DISTRICTS:
            clear, water = measure([pixels[i] for i in inside[district]])
            rows.append([day, sat, district, f"{clear:.3f}", "" if water is None else f"{water:.4f}"])
    with open(ROOT / "data" / "satellite_water.csv", "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["date", "sat", "district", "clear", "water"])
        writer.writerows(rows)
    for district in DISTRICTS:
        for year in YEARS:
            views = [(r[0].isoformat(), float(r[3]), float(r[4])) for r in rows
                     if r[2] == district and r[0].year == year and r[4]]
            print(district, year, *season(views).values())


if __name__ == "__main__":
    main()
