# Bangladesh Risk Intelligence

Hazard warnings for Bangladeshi rice farmers, in Bangla.

**[Open the demo](https://kmmubin.me/bangladesh-risk-intelligence/)**: pick a district to see heavy rain, high wind, heat, air quality and haor flood risk for the next 3 days. The [farmer view](https://kmmubin.me/bangladesh-risk-intelligence/farmer.html) adds upazila and rice stage, with what to do, when and why.

> The risk rule is **untested** and the advice is placeholder text. It is not an official warning. Results are per district.

Behind it is a research project. The first study is **haor flash floods and Boro rice** in Sunamganj, Netrokona and Habiganj.

**Question:** can archived rainfall forecasts warn of flash floods that arrive before the Boro harvest?

## Status

The warning rule has **not been tested**; the demo shows how a tested one could be presented. Before testing, the study needs enough dated floods and enough proven flood-free seasons. So far it has not found enough of either. See the [feasibility report](docs/feasibility_report.md).

## What is here

| | |
|---|---|
| Design | [docs/superpowers/specs](docs/superpowers/specs) |
| Rules for counting a flood | [docs/event_protocol.md](docs/event_protocol.md) |
| Recorded floods and seasons | [data/events.csv](data/events.csv), [data/district_seasons.csv](data/district_seasons.csv) |
| Sources | [docs/sources.md](docs/sources.md) |
| Evidence checker and gate count | [study/evidence.py](study/evidence.py) |
| Satellite water screening | [study/satellite.py](study/satellite.py) (a way to suggest dates, not evidence on its own) |
| Demo thresholds and their tests | [web/rules.js](web/rules.js), [tests](tests) |
| Website | [web](web), published by [a GitHub Actions workflow](.github/workflows/site.yml) |

## Run it

```bash
python -m unittest discover -s study   # research tests
node --test tests/*.test.js            # risk rule tests
python study/evidence.py               # check the evidence and count the gate
python study/build_site.py _site       # build the website
python -m http.server -d _site         # view it at http://localhost:8000
```

## Forecast archive

Every morning [a scheduled workflow](.github/workflows/archive.yml) saves that day's 3-day forecast for all 64 districts to the [`forecast-archive`](../../tree/forecast-archive/forecasts) branch, one file per day, never overwritten. These can later be compared with the rain that actually fell.

Only the satellite screening needs a package: `pip install -r requirements.txt`.

## Credits

Satellite images: NASA Worldview (MODIS). District boundaries: geoBoundaries, from BBS and OCHA (CC BY 3.0 IGO). Upazila names: [nuhil/bangladesh-geocode](https://github.com/nuhil/bangladesh-geocode) (MIT). Weather forecast: Open-Meteo (CC BY 4.0, non-commercial free tier). Flood reports are cited in [docs/sources.md](docs/sources.md) and are not redistributed.

Not an official warning. Follow the Bangladesh Meteorological Department and the Flood Forecasting and Warning Centre.
