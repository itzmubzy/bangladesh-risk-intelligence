# Haor flash-flood alerts for Boro rice: design

Date: 2026-12-22
Status: approved 2026-12-22. Only Step 0 is cleared to build; forecasting and the website wait for the gate.

## Why

A forecast says what the weather may do. A farmer needs to know what to do about their crop.
This is a research project, published on GitHub, that asks:

> How well can archived rainfall forecasts warn of haor flash floods that threaten Boro rice near harvest?

The website shows the same rule running on today's forecast.

## Goals

- A simple, fixed rule that rates risk as low, medium or high.
- An honest score of that rule against past floods.
- A Bangla-first website with a map, a current alert, and a past-season view.
- Data that updates itself daily.
- Anyone can rerun the study from the repo.

## Non-goals

- Districts outside the study, other hazards, other crops.
- Upazila-level alerts.
- Testing with farmers (a later study).
- Accounts, SMS, a server, a database, a mobile app.
- Advice written by AI while the site runs.
- A combined hazard and crop-damage score.

## Anti-goals (any of these is a failure)

- Missing or old data shown as "low risk".
- A district we do not cover shown as safe.
- Thresholds tuned on the years used to report skill.
- "No record" counted as "no flood".
- The site looking like an official government warning.

## Scope

| Item | Choice |
|------|--------|
| Districts | Sunamganj, Netrokona, Habiganj |
| Crop | Boro rice |
| Hazard | Flash flood before harvest |
| Season | 15 March to 15 May (was 31 May until the Step 0 pilot) |
| Stages | growing, flowering, ripening (under 80%), ripe (80% or more). **The user picks the stage**; the site never estimates it |

The three districts are a pilot: neighbouring haor districts with reported Boro flood damage. Step 0 must confirm the evidence for each. They are not claimed to be the most exposed.

## Approaches

| Approach | Trade-off |
|----------|-----------|
| 2024–2026 only | Little data work, but very few floods |
| **2000–2019 plus 2021–2026 (chosen)** | Many more seasons, much more data work |

2021–2023 are added to the earlier choice because NOAA's archive holds them. 2020 is left out: the reforecast ends in 2019 and the operational GEFSv12 started late in 2020.

Rejected as the main trigger: GloFAS river discharge. It is simulated at 5 km and can pick the wrong river.

## Data

| Use | Source | Notes |
|-----|--------|-------|
| Forecasts 2000–2019 | NOAA GEFSv12 reforecast (AWS `noaa-gefs-retrospective`) | 00 UTC run, members c00 and p01–p04 |
| Forecasts 2021–2026 and live | NOAA operational GEFS (AWS `noaa-gefs-pds`) | **The same five members**: `gec00`, `gep01`–`gep04` |
| Rain before the issue time (baseline) | ERA5 reanalysis through Open-Meteo | A model reconstruction, not a gauge measurement. Access to be checked |
| River catchments | HydroBASINS | Licence to be checked |
| District shapes | An openly licensed boundary file | Licence to be checked |
| Flood evidence | See Step 0 | **Not yet confirmed to exist for enough seasons** |

Checked: the member folders exist in both archives (sampled 2017, 2021, 2025, December 2026).
**Decide before forecasting work starts:** whether these five operational members are a fair match for the five reforecast members. Matching names and counts does not make them equivalent.
Still to check: identical grid and rain accumulation periods, and that NOAA has not changed the model version since 2020. GEFSv13 is planned; I found no confirmed start date.

The files are large. Use each file's `.idx` to fetch only the hours needed, keep only the values for our catchments, and do not add overlapping accumulation periods twice.

## Step 0: flood evidence (do this first, on its own)

**What counts as a flood:** flash-flood water entering unharvested Boro rice land. Waterlogging from local rain is recorded but not counted. A river above danger level supports this but is not enough by itself.

Two files, compiled **without looking at any forecast**:

`data/events.csv`, one row per flood per district:
`event_id, regional_id, district, earliest_onset, latest_onset, end_date, boro_inundation, cause, confidence, sources`

`regional_id` groups the district rows of one regional flood; each district keeps its own row.

`data/district_seasons.csv`, one row per district per year:
`district, year, status (flood / no flood / unknown), evidence, covered_from, covered_to`

Evidence, strongest first: satellite flood maps (Sentinel-1, from about 2014), BWDB/FFWC water levels, SPARRSO and ICIMOD reports, government crop-damage reports, dated news. A news publication date is not the onset date. A satellite image shows that water was there by that day, not when it arrived.

**Gate:** floods in neighbouring districts with onsets within 7 days are one regional flood. Continue to skill scores only if 2000–2014 has at least 5 regional floods and 5 regionally verified flood-free seasons (all three districts have evidence of no flood; a lack of news is not evidence), and the test years have at least 5 regional floods. Otherwise publish case studies of the documented floods, with no skill claims, and rethink the plan.
A flood counts toward the gate only if its onset range is 7 days or less. Five is a minimum to proceed, not a statistically strong sample. 2026 is treated like any year: whatever lacks evidence is **unknown**.

**Step 0 delivers:** `data/events.csv`, `data/district_seasons.csv`, `docs/sources.md`, `docs/event_protocol.md` and `docs/feasibility_report.md`. The report answers:
1. How many independent regional floods are there?
2. How many have reliable onset dates?
3. How many have evidence of water on Boro land?
4. How many regionally verified flood-free seasons are there?
5. Which years lack evidence?
6. Do the tuning and test periods pass the gate?

## The risk rule

- One rainfall number per district: rain over **that district's upstream river catchments**, averaged over the catchment and then over the five members.
- Two candidate features, chosen on 2000–2014 only: the 72-hour total, or the wettest 24 hours within those 72.
- Low, medium or high from two thresholds:
  - **High:** the threshold with the best critical success index on 2000–2014.
  - **Medium:** the highest lower threshold that catches at least 80% of the tuning floods.
- Commit `rule.json` **before** the first test run, so the freeze is visible in the history.
- Stage does not change the risk level. It changes the advice.

## Testing

| Period | Role |
|--------|------|
| 2000–2014 | Choose feature, catchments and thresholds |
| 2015–2019 | Main test, rule frozen |
| 2021–2026 | Transfer test on the operational model, reported separately |
| 2027 onward | Forward record from the live site |

A season is scored only if its flood evidence is verified. The periods are never merged into one figure.

**Forecast windows**, counted from the 00 UTC issue time (06:00 in Bangladesh): hours 0–72 (short lead) and 48–120 (longer lead), scored separately.

**Matching**, per district:
1. High days separated by 2 days or less form one alert.
2. An alert matches a flood if the earliest possible onset is after the alert's first day and no more than 7 days after its last day.
3. One alert matches at most one flood, and one flood at most one alert, in date order.
4. An unmatched flood is a **miss**.
5. An unmatched alert is a **false alarm** only if the evidence shows no flood through 7 days after it. Otherwise it is **unverified** and counted separately.
6. Alerts starting while a flood is under way are not counted.
7. **Warning time** is the days from the first high day within the 7 days before onset to the earliest possible onset.
8. The onset range is kept: warning time is reported as a range, and any flood whose hit or miss changes within that range is flagged.

**Report:** probability of detection, false alarm ratio, critical success index, median warning time, alert days per season, unverified alerts, and every flood with its result. Give both district counts and regional counts. Score "high" and also "medium or higher", because farmers see both.

**Baseline:** the same method on ERA5 rain from the 72 hours **before** the issue time (fixed window), predicting the same future window as the forecast rule. It answers whether the forecast adds anything beyond the rain already fallen.

## Website

Static site on GitHub Pages, plain HTML, CSS and JavaScript, with Leaflet for the map.
Layout borrows from the reference map page: list on the left, map on the right, বাং/EN switch.
Own colours, text and map files.

```
┌─────────────────────────────────────────────────────────┐
│  হাওর বন্যা সতর্কতা        [আজ] [আগের মৌসুম]    বাং | EN │
├──────────────────┬──────────────────────────────────────┤
│ জেলা: সুনামগঞ্জ    │                                      │
│ ধানের অবস্থা: [বাছুন] │            মানচিত্র                    │
│ ──────────────── │   ৩ জেলা রঙিন, বাকি সব "আওতার বাইরে"       │
│ ঝুঁকি: বেশি        │                                      │
│ কী করবেন          │                                      │
│ কখন              │                                      │
│ কেন: বৃষ্টি … মিমি  │                                      │
│ ৫টির ৪টি পূর্বাভাস একমত │                                      │
│ জারি: …           │                                      │
└──────────────────┴──────────────────────────────────────┘
```

- **Today:** risk, advice, expected rain, the period it covers, how many of the five forecasts cross the threshold, and when it was issued. The agreement count is not a flood probability.
- **Past seasons:** each day's alert against the recorded floods, plus the scores.
- Risk is shown with a word as well as a colour.
- Works on a small phone screen.
- Every page says it is a research prototype and to follow official BMD and FFWC warnings.

## Advice

A small table in `data/advice.json`: stage × risk → what to do, when, why, in Bangla and English, each with a DAE or BRRI source and a reviewed flag.
A row with no source is not shown. An unreviewed row says so.
"Harvest now" appears only for ripe crops.
Someone with farming knowledge should review the table before the site is shared with farmers.

## Keeping it up to date

A GitHub Actions job runs daily at about 06:20 UTC (the files sampled were posted around 04:15 UTC), and can also be started by hand. It:

1. fetches the forecast, with a few retries,
2. validates it and applies the rule,
3. commits `latest.json` and a dated copy in `data/forecast_archive/`,
4. runs the tests,
5. bundles `web/` and `data/` and deploys GitHub Pages in the same job. A commit made with the job's default token does not rebuild Pages by itself.

- A missing member, hour or grid cell makes that district **unavailable**. Missing rain is never filled with zero.
- The browser checks the issue time. Older than 36 hours shows "no current data", even if the job has died.
- Each output records the model run and rule version.
- Outside the season the page shows the rain forecast, with no risk level or advice.
- GitHub can delay scheduled runs, and disables them in public repos after 60 days without activity. Check that the daily commit prevents this.
- Only the forecast updates itself. Flood records and scores are updated by hand after each season.

## Layout

```
study/    Python: fetch, apply rule, score
data/     events.csv, district_seasons.csv, advice.json, rule.json,
          latest.json, forecast_archive/, results/
web/      the static site
.github/  daily update job
README.md, requirements.txt
```

The study and the daily job share one fetch-and-rule code path, with a test for it. Raw GRIB2 files are not committed. Sources and licences are listed in the README.

## Order of work

1. **Step 0 only.** First build plan.
2. If the gate passes: forecast extraction, rule, testing.
3. Then the website and daily job.

## Left to the builder

Catchment selection within HydroBASINS, threshold values (from 2000–2014 only), library for reading GRIB2 files, visual style, boundary file.
