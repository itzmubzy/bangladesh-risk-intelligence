"""Save today's forecast for every district, so it can later be compared with what happened."""
import json
import sys
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

MODEL = "gfs_seamless"
FIELDS = {"rain": "precipitation_sum", "heat": "temperature_2m_max", "feels": "apparent_temperature_max", "wind": "wind_gusts_10m_max"}


def record(points, response, fetched, run):
    if not isinstance(response, list) or len(response) != len(points):
        raise ValueError("forecast does not match the district list")
    return {
        "fetched_utc": fetched,
        "model": MODEL,
        "model_run_utc": run,
        "days": response[0]["daily"]["time"],
        "districts": {
            name: {"lat": lat, "lon": lon, **{key: one["daily"][field] for key, field in FIELDS.items()}}
            for (name, (lat, lon)), one in zip(points.items(), response)
        },
    }


def save(folder, data):
    """One file per UTC day; the first one written stays."""
    path = folder / "forecasts" / f"{data['fetched_utc'][:10]}.json"
    if path.exists():
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
    return True


def get(url):
    for wait in (30, 120, None):
        try:
            request = urllib.request.Request(url, headers={"User-Agent": "haor-flood-study"})
            with urllib.request.urlopen(request, timeout=60) as response:
                return json.load(response)
        except OSError:
            if wait is None:
                raise
            time.sleep(wait)


def stamp(moment):
    return moment.strftime("%Y-%m-%dT%H:%M:%SZ")


def main(folder):
    points = json.loads((Path(__file__).resolve().parent.parent / "web/points.json").read_text(encoding="utf-8"))
    url = (
        f"https://api.open-meteo.com/v1/forecast?models={MODEL}&daily={','.join(FIELDS.values())}"
        "&forecast_days=3&timezone=Asia%2FDhaka"
        f"&latitude={','.join(str(p[0]) for p in points.values())}"
        f"&longitude={','.join(str(p[1]) for p in points.values())}"
    )
    response = get(url)
    fetched = stamp(datetime.now(timezone.utc))
    try:
        meta = get("https://api.open-meteo.com/data/ncep_gfs013/static/meta.json")
        run = stamp(datetime.fromtimestamp(meta["last_run_initialisation_time"], timezone.utc))
    except (OSError, KeyError, ValueError):
        run = None  # the forecast is still worth keeping
    print("saved" if save(Path(folder), record(points, response, fetched, run)) else "already saved today")


if __name__ == "__main__":
    main(sys.argv[1])
