# My Maths School

A personal study plan for the October/November 2027 South African Grade 12 CAPS Mathematics rewrite.

## Run locally

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1` (on Windows use `py` in place of `python3`). Visit http://127.0.0.1:8000/ and select a week. Press Ctrl+C to stop.

Opening HTML directly from disk can block the fetch requests for plan data. Any static HTTP server works. No build or package installation is needed.

## Browse the year plan

- [Year plan](index.html) lists all 43 weeks by term. The current week runs Monday to Sunday in Africa/Johannesburg. Outside the plan dates no week is highlighted.
- [Example week](week.html?id=T1W06) shows CAPS content, lesson count, whole-topic paper weights, bridge checks and assessment requirements. Use the links on each check or assessment to copy its location. Previous and next links cross term boundaries.
- [Topic overview](topics.html) groups the ten topics by paper. Count each topic once per paper, even if it appears in several weeks.

Official final dates are pending. The existing practice diagnostic is separate from the planned day-one assessment. Its latest score and the theme preference remain local to the browser. Stage 1 does not record weekly progress.

## Update and validate the plan

Edit [the Markdown plan](docs/year-plan-2027.md), then run these commands from the repository root.

```sh
python3 docs/parse_plan.py
node scripts/validate-data.mjs
```

Commit the source and regenerated files together. Keep the file list in `js/data.js` in sync with `data/plan/`. Await `loadPlan()` before using the lookup helpers. Week IDs link records across files.

The validator uses Node.js for development only, with no npm dependencies. It exits with an error for invalid Monday starts, gaps, broken references, incorrect mark allocations or paper totals other than 150.
