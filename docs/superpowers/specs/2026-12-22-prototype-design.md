# Demo prototype: farmer risk map

Decided by the project owner on 22 December 2026. It replaces the earlier rule "no risk level until tested" for the website; the research study and its gate are unchanged and paused.

- All 64 districts on a full-screen map; pick district, upazila and rice stage; Bangla by default.
- Hazards: haor flood (three districts, 15 March to 15 May), heavy rain, high wind (not cyclone tracking), heat stress.
- Risk per day for 3 days from the NOAA GFS forecast (through Open-Meteo) at the district centre. Results are per district, not per upazila.
- High / medium thresholds: rain 89 / 44 mm a day, temperature 35 / 33 °C, gust 62 / 40 km/h. Untested.
- Medium or high rain or wind today replaces all field advice with "stay out"; a later such day shortens the time to act.
- Air quality: daily peak US AQI from CAMS global (about 45 km, modelled). Medium from 101, high from 151. Health advice only.
- Missing data shows as "no data", never as low.
- Advice is fixed placeholder text, not checked by an agriculture expert. No chemicals or doses.
- Design: mockup B (answer first) with mockup C's 3-day timeline.

## Known limits

- Haor floods often start with rain upstream in India; the demo checks district rain only.
- Cyclone wind is forecast gust only, not cyclone tracking or storm surge.
- The Bangla text needs review by a native speaker.
