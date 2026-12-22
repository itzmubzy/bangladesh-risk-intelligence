# Flood event protocol

Fixed before any evidence is compiled.

## Rules

- **Do not look up rainfall or forecast data while compiling evidence, and do not date an onset from a mention of rain.**
- Districts: `Sunamganj`, `Netrokona`, `Habiganj`. Season: 15 March to 15 May (changed from 31 May after the pilot; FFWC's 2019 and 2020 reports define the pre-monsoon this way). Years: 2000–2019 and 2021–2026.
- A flood is flash-flood water entering **unharvested** Boro land. Haor water arriving after harvest does not count. River level above danger is supporting evidence only.
- Waterlogging from local rain is recorded but not counted.
- A lack of news is not evidence of no flood. A publication date is not an onset date.
- Evidence order: satellite, water level, SPARRSO and ICIMOD reports, government crop-damage reports, dated news.
- Every claim cites a source ID from `sources.md`.

## Onset

- `earliest_onset` is the day after the last evidence of dry land; `latest_onset` is the first day water is shown.
- With no dry observation, set `earliest_onset` to 15 March of that year and `confidence` to `low`. Never narrow a range without evidence.
- Compare the **same place** before and after. A clear view of a spot counts as dry evidence for that spot even if the rest of the image is cloudy; flooding may have started earlier elsewhere under cloud.
- Satellite evidence of a flood: **new** water over cropland compared with an earlier image of the same season. Permanent haor water and irrigated fields are not floods.

## Flood-free seasons

Proof of `no_flood`: satellite views through the season, or a report that explicitly covers pre-harvest Boro in that district. An FFWC annual report stating there was no pre-monsoon flash flood in the north-east is accepted for all three districts (decided after the pilot, with 2014 known to qualify). News alone is not enough. A river below danger level is not proof. Once a dated source shows harvest is finished, the rest of the season counts as covered.

## Satellite water measure

Fixed before the years other than 2010 and 2014 were measured. `study/satellite.py` gives, per district, day and satellite, the share of the district seen clearly and the share of that clear area that is water.

- A view is usable when at least half the district is clear.
- Baseline: the median water share of the usable views from 10 to 25 March.
- **New water** is a water share at least 2 percentage points above baseline.
- A season is flood-free by satellite when no usable view from 26 March to 15 May shows new water, usable views are never more than 10 days apart, and the last one is on or after 10 May.
- A flood onset range runs from the day after the last usable view without new water to the first usable view with it. New water must appear in two usable views.

### Change made after seeing the first results

The first run (`satellite_screening_first_run.txt`) missed known floods (2011), showed some dry views that were really sun glare or missed water, and flagged late-season water in most years that may be normal haor filling. So the satellite measure is **screening only**: it suggests dates. A flood onset is recorded only after the last dry and first wet views are checked by eye with district borders drawn, or from a dated source. `boro_inundation=yes` needs a source on crops. `no_flood` needs a season checked by eye with no contrary report, or an FFWC statement. The thresholds were not tuned.

## Regional floods

Sort by `earliest_onset`; a flood starting within 7 days of the previous one shares its `regional_id`. An ID is never reused across years.

## Files

`data/events.csv`: `event_id,regional_id,district,earliest_onset,latest_onset,end_date,boro_inundation,cause,confidence,sources`

`data/district_seasons.csv`: `district,year,status,evidence,covered_from,covered_to`

- `boro_inundation`: `yes`, `no`, `unknown`. `cause`: `flash_flood`, `waterlogging`, `unknown`.
- `confidence`: `high`, `medium`, `low`. `status`: `flood`, `no_flood`, `unknown`.
- Dates are `YYYY-MM-DD`. `end_date` may be empty. Separate several source IDs with `;`.
- Gate: a flood counts only if its onset range is 7 days or less.

## Disclosure

During design, Open-Meteo rainfall totals for Sunamganj and Cherrapunji (25 March to 15 May, 2024–2026) and news of a forecast-based flood warning for April 2026 were seen. No threshold was set from them. While searching sources, some 2010 rainfall figures from an FFWC annual report also appeared on screen; they were not used to date any onset.

## Disclosure added 22 December 2026

The heavy-rain test (`rain_test_protocol.md`) looks at 2024–2026 forecasts and rain. Flood evidence for 2015–2026 has not been compiled yet, so whoever compiles it may have seen that rain.
