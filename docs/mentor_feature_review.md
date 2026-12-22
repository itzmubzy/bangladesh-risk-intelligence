# Feature review: Bangladesh Risk Intelligence (demo)

Live demo: https://kmmubin.me/bangladesh-risk-intelligence/

**The idea:** a forecast says what the weather may do, but a farmer needs to know what to do about their own crop. The site turns a 3-day forecast into a risk level and short actions in Bangla.

**Please tell me:** which features to keep, change or drop, and what to add.

**Read this first:** the risk thresholds have not been tested against past events, and the advice is placeholder text that no agriculture expert has checked. It is a demonstration, not a warning service.

## What the demo does now

To see warnings outside the season, open "Preview a sample" (নমুনা দেখুন), pick a risk level and set the date to 10 April.

| # | Feature | Current limit | Your comment |
|---|---|---|---|
| 1 | Full-screen map of all 64 districts, coloured and patterned by risk | Small districts are hard to tap on a phone | |
| 2 | Three steps: district, upazila, rice stage (picked by drawing) | Upazila does not change the result; forecast is per district | |
| 3 | Rice stages: seedling, tillering, flowering, mature (80% ripe) | Rice only | |
| 4 | Haor flood risk (Sunamganj, Netrokona, Habiganj; 15 March to 15 May) | Uses district rain only, not upstream rain in India or river levels | |
| 5 | Heavy rain risk | Medium from 44 mm a day, high from 89 mm | |
| 6 | High wind risk | Forecast gusts only: medium from 40 km/h, high from 62; no cyclone track or storm surge | |
| 7 | Heat stress risk | Air temperature medium from 33 °C, high from 35 °C; or feels-like medium from 37 °C, high from 40 °C (untested) | |
| 8 | Result card: what to do, when and why | Advice is placeholder text | |
| 9 | 3-day timeline showing the time left to act | 3 days only | |
| 10 | Live forecast (Open-Meteo), refreshed on each visit | Not the official BMD forecast | |
| 11 | "No data" shown when the forecast fails, never "low" | | |
| 12 | Bangla and English | Bangla not yet checked by an editor | |
| 13 | Listen to the advice | Only on devices with a Bangla voice; not yet tried | |
| 14 | Remembers your last choice on the same device | | |
| 15 | Sample preview of each risk level | For demonstration only | |
| 16 | Links to official BMD and flood warning sites | Links only; their warnings are not pulled in | |
| 17 | Research page: past floods, evidence count, 2010 satellite pictures | Study is paused: too few proven floods and flood-free years | |

## Ideas not built yet

Mark the ones worth doing.

| Idea | What it would need | Priority? |
|---|---|---|
| River levels and official flood warnings inside the site | Permission to reuse data from the Flood Forecasting and Warning Centre | |
| Upstream rain for haor floods | Catchment areas and forecast points in India | |
| Upazila-level forecasts | Upazila map boundaries and more forecast requests | |
| Advice checked against DAE and BRRI guidance | An agriculture expert | |
| Testing the alerts against past floods (the paper) | Dated flood records, for example from the Water Development Board | |
| Testing whether farmers understand the advice | Interviews with farmers | |
| SMS or voice-call alerts | A gateway service and running costs | |
| Works offline / installable on a phone | Some development | |
| Drought and cold-wave risk | New rules and advice | |
| Other crops (wheat, maize, jute, vegetables) | New growth stages and advice | |

## Questions for you

1. Who should this be for first: farmers, extension officers or researchers?
2. Is the research question (can rainfall forecasts warn of haor flash floods before harvest?) worth pursuing, or should the focus be the tool?
3. Which one hazard would you make trustworthy first?
4. Do you know an agriculture officer or data contact who could help?
5. What is missing from this list?
