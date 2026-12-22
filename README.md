# My Maths School

A personal study plan for the October/November 2027 South African Grade 12 CAPS Mathematics rewrite.

## Run locally

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1` (on Windows use `py` in place of `python3`). Visit http://127.0.0.1:8000/ to open Today. Press Ctrl+C to stop.

Opening HTML directly from disk can block the fetch requests for plan data. Any static HTTP server works. No build or package installation is needed.

## Today and settings

[Today](today.html) opens by default. Before the year plan, it shows the current or next placement session. The strip tracks scheduled dates only. Done means the date has passed. Use the paper version until Stage 3 enables Start and records attempts.

During the plan, Today shows the Johannesburg timetable, free days, bridges and assessments. Expand **How a session works** for the seven stages. Short session changes the routine from 90 to 45 minutes. Placement and assessment durations stay fixed.

In [Settings](settings.html), save confirmed paper dates, the short routine and optional date overrides locally under `mms.v1`. Theme changes take effect immediately. A Monday start override shifts the year plan and its weekly assessments together. Placement dates and official exam dates stay fixed. **Pretend today is…** changes the displayed day and shows a banner. Clear either override and save to reset it.

Term 4 ends on the Sunday of the final taper week. Warnings check the seven-day gap before Paper 1 and each rehearsal’s fourteen-day gap before its own paper.

## Browse the year plan

- [Year plan](year.html) lists all 43 weeks by term. The current week runs Monday to Sunday in Africa/Johannesburg. Outside the plan dates no week is highlighted.
- [Example week](week.html?id=T1W06) shows CAPS content, lesson count, whole-topic paper weights, bridge checks and assessment requirements. Use the links on each check or assessment to copy its location. Previous and next links cross term boundaries.
- [Topic overview](topics.html) groups the ten topics by paper. Count each topic once per paper, even if it appears in several weeks.

Official final dates are pending. The existing practice diagnostic is separate from the planned day-one assessment. Its latest score and the theme preference remain local to the browser. Weekly progress is not recorded yet.

## Update and validate the plan

Edit [the Markdown plan](docs/year-plan-2027.md), then run these commands from the repository root.

```sh
python3 docs/parse_plan.py
node scripts/validate-data.mjs
```

Commit the source and regenerated files together. Keep the file list in `js/data.js` in sync with `data/plan/`. Await `loadPlan()` before using the lookup helpers. Week IDs link records across files.

The validator uses Node.js for development only, with no npm dependencies. It exits with an error for invalid Monday starts, gaps, broken references, incorrect mark allocations or paper totals other than 150.

The same command validates the four files in `data/content/`, including placement mappings, memo marks, study stages and the three examples and five checks per lesson.
