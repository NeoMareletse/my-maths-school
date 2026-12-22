# AGENTS.md: My Maths School

## What this project is
A personal, static study website for ONE adult learner rewriting the South African NSC
Grade 12 Mathematics exam (October/November 2027 sitting). It works as a school-in-a-box:
placement diagnostics, a dated 43-week year plan, guided study sessions, plain-language
lessons with analogies, curated free resources, quizzes and tests, an error log and
catch-up rules. Hosted on GitHub Pages.

Study times: Mon-Thu 19:00-20:30 and Sat 08:00-10:00 (SAST), around a job.
Placement sessions run Dec 2026 - 9 Jan 2027; the year plan starts Mon 11 Jan 2027.

## Hard technical rules
- Static site only: plain HTML, CSS and vanilla JavaScript (ES modules are fine).
  No bundler, no npm build step, no backend, no API keys in the repo.
- `index.html` stays in the repo root. All paths are RELATIVE (served from
  /my-maths-school/). Keep `.nojekyll`.
- Load data with `fetch()` from `./data/...`; show a friendly message if loading fails.
- Maths rendering: KaTeX from a CDN, pinned version, auto-render. Content is written
  in plain Unicode (x², √, ≤, −): render it readably even without KaTeX.
- Progress lives in `localStorage` under one namespaced key (`mms.v1`) with a
  `schemaVersion`, plus Export/Import JSON backup. Wrap storage in try/catch. Never
  commit exported progress files (the repo is public).
- Mobile-first, light and dark mode, large readable type.
- Dev-only tooling (e.g. `scripts/validate-data.mjs`) is fine, but the site itself runs
  from a plain static server.

## Data is the source of truth
- `data/plan/*.json`: the calendar (weeks, quizzes, assessments, bridges, timetable,
  catch-up rules). Generated from `docs/year-plan-2027.md` by `docs/parse_plan.py`.
- `data/content/*.json`: the teaching layer.
  - `placement.json`: 9 placement sessions (D1-D9, 54 questions with memos), the
    week mapping and the scoring rules.
  - `lessons.json`: one object per week T1W01-T4W05: big idea, analogy and where it
    breaks, what earns marks, easy/medium/exam-style worked examples (steps hidden by
    default), three slips, five self-checks with answers.
  - `resources.json`: per week, YouTube videos (all `verified:false`), Siyavula and
    Khan Academy links, and DBE past-paper question references.
  - `study_system.json`: the 7-stage session routine, day rules, probe scoring,
    learning levels, spacing days, the error-log schema, and one probe per week.
- NEVER invent dates, marks, thresholds, questions, answers or URLs.
- Generated JSON is not hand-edited unless the matching source in `docs/` is updated too.
- Handle `date: null` / pending exam dates everywhere.

## Behaviour rules
- Dates are local calendar days in Africa/Johannesburg; weeks start Monday.
- Never overwrite a first attempt. Every attempt is stored with a timestamp; resits
  add a new attempt and the original is always visible.
- Paper 1 and Paper 2 results are judged separately, never combined.
- Use `move_on_at` from the data; never hard-code thresholds.
- Placement and adaptation follow `placement.json` rules and `study_system.json`
  exactly (see docs/BUILD_PLAN.md for the algorithm). Do not paraphrase the thresholds.
- Worked-example steps and memos stay HIDDEN until the learner has tried and clicks
  to reveal (the study system is built on try first, then check).
- A "U" flag (unseen material) counts as zero for scheduling and is not evidence that
  a lower grade failed. A "T" flag (time pressure) triggers an untimed recheck.
- The 2015 mark never enters any calculation.
- Videos: show every link with a visible "not yet checked" badge until the learner
  marks it "works / useful"; add a "report broken" button that stores the report
  locally and lists it in Settings. Never present an unchecked link as recommended.
- External resources are linked, never copied. Past papers link to the DBE PDF.
- Error log, spacing (+1, +7, +21 days; +2 after a lost exam mark) and levels
  (Recognised, Reproduced, Transferred, Retained) follow `study_system.json`.
- AI help is only a copyable prompt builder; the app never calls an API.

## Quality bar
- One stage per pull request, with a short summary of what changed.
- `scripts/validate-data.mjs` must fail on: week start not Monday, weeks not 7 days
  apart, unknown ids across files, allocation sums not equal to `marks`, a placement
  question whose `week_id` is not a plan week, a memo whose marks do not equal the
  question marks, a lesson without exactly 3 examples and 5 checks.
- Test at 375px wide, tablet and desktop, in light and dark mode.
- Update README.md when behaviour or data structure changes.
- Do not add features outside the current stage.
