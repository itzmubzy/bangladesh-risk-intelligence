# Heavy-rain forecast test: rules fixed before scoring

Committed 22 December 2026, before any forecast was compared with a gauge.

**Question:** how often did the forecast catch days with 44 mm or more, and 89 mm or more, of rain (the live site's limits)? Is it better than assuming the recent weather repeats?

## Data

- **Forecast:** `gfs_seamless` from the Open-Meteo Previous Runs API, at each gauge's coordinates. Leads `previous_day1` (roughly the site's "Tomorrow") and `previous_day2` (roughly "Day 3"). Each daily total is stitched from several model runs at a fixed lead. "Today" is not tested.
- **Observed:** GHCN-Daily rain gauges in Bangladesh (10 stations; source S, from Global Summary of the Day, and source 2 in 2026). Rows with a quality flag are dropped. Missing days stay missing; nothing is filled in.
- **Coverage:** most gauges stop on 24 August 2025. The result is "January 2024 to August 2025, plus partial later data".

## Which 24 hours a gauge day covers

The gauge archive does not say reliably. Candidate windows (24 hours ending 00, 03, 06, 12 or 18 UTC on the same or next date) are compared using ERA5 hourly rain only. The window with the highest correlation with the gauges is used for everything. It is never chosen by forecast skill. A window needs all 24 hours.

## Scores

- All stations pooled: hits, misses, false alarms, correct negatives; detection rate (POD), false alarm ratio (FAR), critical success index (CSI), frequency bias. Accuracy is not reported.
- **Baseline (persistence):** the same limit applied to the gauge two days earlier for lead 1 and three days earlier for lead 2, so it was complete before any run used. A more generous version (one and two days earlier) is also shown.
- **Uncertainty:** 95% intervals from resampling 7-day blocks of dates, with all stations together (2000 resamples, fixed seed).
- **The forecast counts as better than persistence** only if the interval of the CSI difference is above zero.
- Secondary, two only: a match within one day either side; and 15 March to 15 May alone (description only).
- The site's limits are not changed because of this test.

## Already seen when these rules were written

Gauge counts of days above 44 and 89 mm per station; a few gauge values from July 2024; a few GFS and ERA5 daily values at Sunamganj.
