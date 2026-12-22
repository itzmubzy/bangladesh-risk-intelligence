# Feasibility report (interim), 22 December 2026

**Result so far: the gate does not pass. The blocker is proving flood-free seasons in 2000–2014.**
This is interim: most years have not been compiled. Compiling 2015–2026 is paused until the older period can be met.

## Gate numbers (`python study/evidence.py`)

| Test | Needed | Verified so far |
|---|---|---|
| Regional floods, 2000–2014 | 5 | 1 |
| Flood-free seasons, 2000–2014 | 5 | 1 (2014) |
| Regional floods, 2015–2026 | 5 | 0 (not compiled yet) |

## The six questions

1. **Independent regional floods recorded:** 3 (April 2010, 29 April 2010, March 2011), plus one Netrokona record from 2010 with unknown cause and Boro status. The gate counts 1: the Habiganj flood of 2010 and the Sunamganj flood of 2011 have 9-day onset ranges. Corrected 22 December 2026 after an independent review: there is no dry observation before the 2011 or Netrokona records, so their ranges start on 15 March.
2. **With reliable onset dates (3 days or less):** 0. The Sunamganj April 2010 range spans 4 days.
3. **With evidence of water on Boro land:** 3.
4. **Regionally verified flood-free seasons:** 2 (2014 and 2021), both from FFWC annual reports.
5. **Years lacking evidence:** all others, and parts of 2010 and 2011.
6. **Do the periods pass?** No. The test period is unmeasured. The tuning period is short of both floods and flood-free seasons.

## Can the gate be met?

- **Floods: probably.** A ministry document also lists April 2004, late March 2017 and April 2022 (S016). These are not yet dated by district.
- **Flood-free seasons in 2000–2014: not with the sources in hand.** FFWC annual reports were found online only from 2010. Of 2010–2014, only 2014 states there was no pre-monsoon flash flood. For 2000–2009 no statement was found, and satellite images alone cannot prove a season dry.

## What the satellite images can and cannot do

- They help date floods, when checked by eye with district borders.
- They cannot prove a season flood-free: the automated measure missed the 2011 flood and read glare as dry land.
- Its first-run output is kept in `satellite_screening_first_run.txt`. Do not read those statuses as evidence.

## What could change the answer

- **BWDB reply** (`data_request.md`): water levels and the 2000–2009 annual reports.
- Dated harvest-completion or crop-damage reports from DAE archives or libraries.

## Recommendation

The project owner decided on 22 December 2026 not to send the BWDB request and to build a demo prototype instead, so the study stays paused. Before resuming, send it. If it cannot supply at least four more flood-free seasons for 2000–2014, publish case studies without skill claims, as the design says.
