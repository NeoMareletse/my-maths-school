# AGENTS.md: My Maths School

## What this project is
A personal, static study website for ONE adult learner rewriting the South African
NSC Grade 12 Mathematics exam (October/November 2027 sitting). It works like a
school-in-a-box: a dated year plan, daily sessions, quizzes, tests, error logging and
catch-up rules. It is hosted on GitHub Pages.

The learner studies Mon-Thu 19:00-20:30 and Sat 08:00-10:00 (SAST), around a job.

## Hard technical rules
- Static site only: plain HTML, CSS and vanilla JavaScript (ES modules are fine).
  No bundler, no npm build step, no backend, no API keys in the repo.
- `index.html` stays in the repo root. All paths are RELATIVE (the site is served
  from /my-maths-school/). Keep `.nojekyll`.
- Load data with `fetch()` from `./data/...`. Show a friendly error if loading fails.
- Maths rendering: KaTeX from a CDN with a pinned version, with auto-render.
- Progress lives in `localStorage` under a single namespaced key (`mms.v1`) with a
  `schemaVersion`, plus Export/Import JSON backup buttons. Wrap storage access in
  try/catch. Never commit exported progress files (the repo is public).
- Mobile-first, light and dark mode, large readable type, usable offline later.
- Dev-only tooling (e.g. `scripts/validate-data.mjs` run with Node) is allowed,
  but the site itself must run by just opening it from a static server.

## Data is the source of truth
`data/plan/*.json` was generated from `docs/year-plan-2027.md` (the full plan).
- NEVER invent dates, marks, thresholds or topics. Read them from the data.
- If the plan changes, edit the Markdown plan, re-run `python3 docs/parse_plan.py`
  from the repo root, and commit both. Do not hand-edit generated JSON without
  also updating the Markdown.
- `weeks.json` uses `id` (e.g. `T1W06`) as the stable key. Bridges, quizzes and
  assessments join to weeks through `bridge_ids`, `assessment_ids` and `week_id`.
- Final exam dates are PENDING (`meta.json`). Treat them as user-editable settings
  and keep the plan's rule: finish Term 4 work at least 7 days before the first
  paper and move the rehearsal to at least 14 days before the sitting.
- `date: null` / `date_status: "pending"` must be handled everywhere.

## Behaviour rules that come from the plan
- All dates are local calendar days in Africa/Johannesburg. Do not use UTC maths
  that can shift a date. Weeks start on Monday.
- Never overwrite a first attempt. Store every attempt separately; resits add a new
  attempt and the original score is always kept and shown.
- Paper 1 and Paper 2 thresholds are judged separately, never as a combined score.
- A quiz is 10 marks / 15 minutes (target 8). A unit test is 40 marks / 50 minutes,
  move on at 30. Use `move_on_at` from the data, never hard-code.
- Falling behind follows `data/plan/falling_behind.json`; the 240-minute week
  follows `data/plan/minimum_plan.json`.
- Error log entry: date, assessment or question reference, topic code, cause
  (concept | algebra | reading | calculator | time), correction, retry dates.
  Redo after 2 days and a new variant after 7 days.
- Lesson reviews are booked at +1, +7 and +21 calendar days.
- Free external resources are LINKED, not copied. Past papers link to the DBE page.
- Do not give "tutoring" answers that are unchecked maths. If an AI-assist feature
  is ever added, it only builds a copyable prompt; the learner pastes it elsewhere.

## Quality bar
- Every stage ships as one small pull request with a short summary of what changed.
- Add or update `scripts/validate-data.mjs` so it fails if: a week start is not a
  Monday, weeks are not 7 days apart, an id referenced in weeks.json does not exist,
  an allocation does not add up to `marks`, or a paper's topic weights do not sum to 150.
- Test at 375px wide (phone), tablet and desktop, in light and dark mode.
- Update README.md whenever behaviour or data structure changes.
- Do not add features outside the stage being built.
