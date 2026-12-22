# Flood event protocol

Fixed before any evidence is compiled.

## Rules

- **Do not look up rainfall or forecast data while compiling evidence, and do not date an onset from a mention of rain.**
- Districts: `Sunamganj`, `Netrokona`, `Habiganj`. Season: 15 March to 31 May. Years: 2000–2019 and 2021–2026.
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

Proof of `no_flood`: satellite views through the season, or a report that explicitly covers pre-harvest Boro in that district. News alone is not enough. A river below danger level is not proof. Once a dated source shows harvest is finished, the rest of the season counts as covered.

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
