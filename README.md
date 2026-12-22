# Bangladesh Risk Intelligence

A research project on warning Bangladeshi farmers about hazards. The first study is **haor flash floods and Boro rice** in Sunamganj, Netrokona and Habiganj.

**Question:** can archived rainfall forecasts warn of flash floods that arrive before the Boro harvest?

## Status

The warning rule has **not been tested**, so the project publishes no risk levels and no farming advice. Before testing, the study needs enough dated floods and enough proven flood-free seasons. So far it has not found enough of either. See the [feasibility report](docs/feasibility_report.md).

## What is here

| | |
|---|---|
| Design | [docs/superpowers/specs](docs/superpowers/specs) |
| Rules for counting a flood | [docs/event_protocol.md](docs/event_protocol.md) |
| Recorded floods and seasons | [data/events.csv](data/events.csv), [data/district_seasons.csv](data/district_seasons.csv) |
| Sources | [docs/sources.md](docs/sources.md) |
| Evidence checker and gate count | [study/evidence.py](study/evidence.py) |
| Satellite water screening | [study/satellite.py](study/satellite.py) (a way to suggest dates, not evidence on its own) |
| Website | [web](web), published by [a GitHub Actions workflow](.github/workflows/site.yml) |

## Run it

```bash
python -m unittest discover -s study   # tests
python study/evidence.py               # check the evidence and count the gate
python study/build_site.py _site       # build the website
python -m http.server -d _site         # view it at http://localhost:8000
```

Only the satellite screening needs a package: `pip install -r requirements.txt`.

## Credits

Satellite images: NASA Worldview (MODIS). District boundaries: geoBoundaries, from BBS and OCHA (CC BY 3.0 IGO). Rain forecast: Open-Meteo (CC BY 4.0, non-commercial free tier). Flood reports are cited in [docs/sources.md](docs/sources.md) and are not redistributed.

Not an official warning. Follow the Bangladesh Meteorological Department and the Flood Forecasting and Warning Centre.
