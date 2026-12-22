# Heavy-rain forecast test: results

Run 22 December 2026 under the rules in [rain_test_protocol.md](rain_test_protocol.md). Reproduce with `python study/rain_test.py`.

**Result: the forecast misses most heavy-rain days at the site's limits, and is not shown to be better than assuming the recent weather repeats.**

## Data used

- 10 rain gauges, about 4,100 station-days with both a forecast and an observation.
- Coverage is **January 2024 to August 2025 for seven gauges**, Bogra to May 2024, and three gauges with scattered data to December 2026. It is not a full 2024–2026 test.
- Gauge day (chosen with ERA5 only): the UTC calendar day, correlation 0.69.

## Main results, all gauges together

| Lead | Limit | Heavy days | Caught | False alarms | POD | FAR | CSI (95% interval) | Persistence CSI (fair) |
|---|---|---|---|---|---|---|---|---|
| Tomorrow | 44 mm | 275 | 60 | 30 | 0.22 | 0.33 | 0.20 (0.12–0.28) | 0.13 |
| Tomorrow | 89 mm | 91 | 12 | 11 | 0.13 | 0.48 | 0.12 (0.04–0.21) | 0.11 |
| Day 3 | 44 mm | 269 | 47 | 40 | 0.17 | 0.46 | 0.15 (0.07–0.23) | 0.12 |
| Day 3 | 89 mm | 90 | 5 | 13 | 0.06 | 0.72 | 0.05 (0.00–0.10) | 0.06 |

- **Difference from persistence:** every 95% interval includes zero (for example +0.06, from −0.03 to +0.17, for tomorrow at 44 mm). Under the rule set in advance, the forecast does not count as better.
- **Under-forecasting:** the forecast says "heavy" only about a third as often as it happens at 44 mm (bias 0.33) and a fifth to a quarter as often at 89 mm.
- **When it does say heavy, rain usually follows nearby in time:** 79 of 90 tomorrow forecasts at 44 mm had such a day within one day either side.
- **Within one day:** tomorrow's forecast caught 94 of 275 heavy days at 44 mm.

## 15 March to 15 May (Boro harvest, description only)

The tomorrow forecast caught **0 of 22** days with 44 mm or more. On those days the median gauge reading was 61 mm, against 6 mm forecast and 12 mm in the ERA5 reanalysis.

## Limits

- A forecast is an average over a grid cell of about 13–25 km; a gauge is one point. Short local storms are hard for any such model.
- Gauge values come from Global Summary of the Day, whose daily rain can differ from a true daily total.
- Ten gauges, not 64 districts. This says nothing about flood risk or the advice.
- Each lead is stitched from several model runs. "Today" was not tested.

## What it means

- A "low" heavy-rain result on the site does **not** mean heavy rain is unlikely.
- The haor flood rule uses the same forecast and limits, so it is likely to miss too.
- The limits have not been changed. Lower triggers or a different model should be chosen on one period and checked on another.
