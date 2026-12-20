# BUILD_PLAN.md: My Maths School (Codex stages)

The study plan itself already exists (`docs/year-plan-2027.md`, parsed into
`data/plan/*.json`). The website's job is to RUN that plan day by day: show what to do
today, record results, enforce the move-on thresholds, log errors and bring them back
for review, and re-plan when the learner falls behind.

Studying starts Monday 11 January 2027. The site does not need to be finished by then.
A working Stage 1-3 is enough to start. Do not let building delay studying.

Give Codex ONE stage at a time. Read `AGENTS.md` first in every stage. Review and merge
each pull request before starting the next one.

---

## Stage 0: Load the kit (human steps, no Codex)
1. In the GitHub repo choose Add file → Upload files and drag in: `AGENTS.md`,
   the `docs/` folder and the `data/` folder from the kit. Commit to `main`.
2. Check that `data/plan/weeks.json` shows 43 weeks and `docs/year-plan-2027.md` exists.
3. Confirm the facts under "Verify first" at the bottom of this file.

---

## Stage 1: Replace the roadmap with the year plan
```
Read AGENTS.md and docs/BUILD_PLAN.md. Implement Stage 1 only.

The old phase/unit roadmap and sample lessons from v1 are replaced by the real
year plan in data/plan/*.json. Keep the existing design system, dark/light mode and
README conventions.

1. Create js/data.js: loads all files in data/plan/ once, exposes typed helpers
   (getWeek(id), getWeekForDate(date), getBridge(id), getAssessment(id),
   getQuiz(id), getTopic(code)), and shows a friendly error on failure.
2. Home page: show 4 terms as sections with their titles, each listing its weeks
   (week id, start date, topic, subtopic, assessment chips for quizzes/tests).
   Highlight the current week using today's date in Africa/Johannesburg.
3. Week page (week.html?id=T1W06): show topic, subtopic, CAPS content text,
   number of lessons, topic weights as marks, linked bridge checks (with their
   five-mark checks), and linked assessments with date, marks, minutes and
   move-on score. Show previous/next week navigation.
4. Topic overview page: the 10 topics with paper and marks (Paper 1 = 150, Paper 2 = 150).
5. Add scripts/validate-data.mjs (Node, dev-only) with the checks listed in AGENTS.md
   and document how to run it in the README.
6. Remove the old lessons.json structure. Do not build progress tracking yet.

Open a pull request when done.
```
Acceptance: all 43 weeks render; T1W06 shows B07, Q06 and U3 (40 marks, move on at 30);
the validate script passes; nothing breaks on a phone.

---

## Stage 2: Today page, pre-start mode and settings
```
Implement Stage 2 only (see AGENTS.md).

1. today.html becomes the default landing screen. It uses today's date
   (Africa/Johannesburg) and data/plan/timetable.json:
   - Mon = Learn, Tue = Guided practice, Wed = Independent work,
     Thu = Review (quiz 15 min, mark 15, redo errors 30, retrieve older 30),
     Sat = Exam practice. Fri and Sun = free day.
   - Show the session time, minutes, the week's topic/subtopic and the
     "what to do" text. On Thursday show that week's quiz; on Saturday show any
     assessment scheduled that day.
   - If a bridge is listed for the week, show it as the first 30 minutes on Monday
     (week 1: Tuesday and Wednesday 45-minute blocks, as in the plan).
2. Pre-start mode before 2027-01-11: show a countdown to the start date and a
   "Take the day-one diagnostic" button placeholder (built in Stage 3).
3. After the final taper week, show an "End of plan" screen.
4. settings.html: editable Paper 1 and Paper 2 exam dates (stored in localStorage),
   a "plan start date" override for testing, and a light/dark toggle.
   When exam dates are set, show a countdown on the Today page and warn if the
   plan's rule is broken (Term 4 must finish >= 7 days before the first paper,
   rehearsal >= 14 days before).
5. Add a "pretend today is..." debug date (settings only) so every day type can be tested.

Open a pull request when done.
```
Acceptance: with the debug date set to 2027-02-15 (Monday, T1W06) the page shows
"Learn" for inverse functions and bridge B07; on Thursday 2027-02-18 it shows quiz Q06.

---

## Stage 3: Day-one diagnostic and bridge checks
```
Implement Stage 3 only (see AGENTS.md).

1. diagnostic.html uses data/plan/diagnostic_day1.json (15 questions, 30 marks,
   45 minutes). Free-response, on paper: the page shows the questions with a 45-minute
   timer; afterwards the learner self-marks each question with
   0 / 1 (valid method) / 2 (method and correct answer) after revealing the answer.
2. Results: score per strand out of 6. Flag every strand under 5. Show the matching
   bridge checks (the bridge_ids on each question) and mark them "scheduled".
   Flagged bridges must be scheduled even when the total looks good.
3. Bridge page (bridge.html?id=B03): show the five-mark check from bridges.json, and
   a score entry (0-5). Rule from the plan: 4/5 or better = done; below 4 = add one
   worked example and three fresh attempts, then retest five new items on Thursday;
   still below 4 = continue the week's work and trigger the falling-behind rule.
4. Save diagnostic and bridge attempts in the progress store (attempts are never
   overwritten; keep every attempt with a timestamp).
5. Add a Progress page section "Foundations" showing the diagnostic strand scores
   and bridge status.

Open a pull request when done.
```
Acceptance: strand scores Number 5, Algebra 6, Patterns 4, Graphs 6, Geometry 3 flag exactly
Patterns and Geometry, and schedule B04, B05 and B08-B11 (and nothing else).

---

## Stage 4: Quizzes, tests and thresholds
```
Implement Stage 4 only (see AGENTS.md).

1. Assessment pages for every id in data/plan/assessments.json and quizzes.json.
   Each shows date, marks, minutes, coverage allocation, and move_on_at.
2. Result entry: marks scored (0..marks), optional per-topic marks for assessments
   that have an allocation, and optional minutes used. Store EVERY attempt
   separately with a timestamp. Show the first attempt prominently and later attempts
   as resits. Never overwrite.
3. Status logic: passed when score >= move_on_at, "below threshold" when under it,
   "no threshold" when move_on_at is null (diagnostic, Final1, Final2).
   Official finals are recorded as official results.
4. Paper thresholds are judged separately for Paper 1 and Paper 2 assessments
   (Trial1/2, Mock1/2, Mid1/2) and never combined.
5. Quiz target is 8/10. Show a running quiz average and a sparkline.
6. Progress page: per-topic marks achieved vs available (using the allocations),
   a timeline of unit tests and papers, and a stretch-goal meter (270/300 benchmark,
   labelled as a practice benchmark only).
7. Any "below threshold" result creates an entry in a "Needs repair" list. The Today page
   shows it. The repair flow is built in Stage 6.

Open a pull request when done.
```

---

## Stage 5: Error log and review queue
```
Implement Stage 5 only (see AGENTS.md).

1. errors.html: add an error entry (date, source = assessment/quiz id or free text,
   question reference, topic code, cause = concept|algebra|reading|calculator|time,
   what went wrong, the correction). Edit and filter by topic, cause and status.
2. Each error gets retry dates automatically: redo after 2 days, a new variant after 7.
   Record each retry result (correct / incorrect) with a date, and keep the history.
3. Lesson reviews: when the learner marks a lesson done, book reviews at +1, +7 and
   +21 calendar days (moved to the next study session if the date is not a study day).
4. Today page "Due for review" list combining retries and lesson reviews, oldest first.
5. Analytics: errors by cause (pie or bars) and by topic, and "recoverable marks"
   ranking (topic with the most repeated losses).

Open a pull request when done.
```

---

## Stage 6: Falling-behind engine and the 240-minute plan
```
Implement Stage 6 only (see AGENTS.md).

Using data/plan/falling_behind.json and data/plan/minimum_plan.json:
1. Track planned vs completed outcomes per week (learner ticks lesson blocks).
2. Compute "weeks behind". Show the matching trigger and action from the data on the Today
   page: one missed session; below a quiz/test cutoff (open a repair task due in
   72 hours and a 10-mark, 15-minute retest needing 8/10, or 9/10 after an October
   rehearsal); one week behind (use the next catch-up week's reserve blocks);
   two or more weeks behind (switch to the 240-minute minimum plan until two quizzes
   score 8/10 and at most one unit is overdue); two failed retests (suggest a tutor or
   study partner: show a printable summary of the original attempt, corrections and
   the failed retests); within 14 days of a final.
3. Minimum plan mode toggle: swaps the timetable to the five 45/45/45/45/60 minute
   sessions and keeps the same topic order.
4. Never delete or rewrite earlier results when the mode changes.

Open a pull request when done.
```

---

## Stage 7: Exam mode
```
Implement Stage 7 only (see AGENTS.md).

1. exam.html?id=Trial1 (works for any 120/150-mark paper in assessments.json):
   a full-screen 180-minute countdown that survives a page refresh, with the plan's
   pacing checkpoints: 50 marks attempted by minute 55, 100 by minute 110, and the
   last 15 minutes reserved for checks after minute 150. A "mark as attempted" counter.
   No pause button.
2. Pre-exam checklist from the plan: printed paper and information sheet, permitted
   non-programmable calculator in degree mode, ruler, pens, phone outside, clear desk.
3. After time: a marking screen with marks per question and topic (the allocation from
   the data), lost-marks logging directly into the Stage 5 error log, and a comparison of
   marks lost to content vs time.
4. Trial and rehearsal marks save as attempts through the Stage 4 logic.

Open a pull request when done.
```

---

## Stage 8: Resources, backup and offline
```
Implement Stage 8 only (see AGENTS.md).

1. resources.html listing data/plan/sources.json plus a resources.json of free links
   (Siyavula, Mindset Learn, Khan Academy, chosen YouTube channels) keyed by
   week id or topic code. Show each week's resources on the week page. Link only;
   do not copy content.
2. Export / Import progress as JSON, with a schemaVersion check and a confirmation
   before import overwrites anything. Show "last backup" date and nag gently after 7 days.
3. Make the site installable and usable offline: a web app manifest and a service worker
   that caches the app shell, CSS, JS and data/plan files with a versioned cache.
   Use relative paths and a scope that works under /my-maths-school/.
4. Update README.md with a full user guide.

Open a pull request when done.
```

---

## Stage 9 (optional): Lesson pages and tutor prompts
- Lesson pages per week using `data/plan/lesson_template.json` (outcomes, prior knowledge,
  direct teaching, worked examples, guided practice, independent practice, exit quiz,
  homework, review dates), with the learner's own notes box.
- "Explain my mistake" prompt builder: from an error-log entry, create a copyable prompt
  for an AI chat (question, my working, my error type). It never calls an API.
- Ask Claude or the learner's tutor to check any AI-written explanation before it goes
  in a lesson page.

---

## Verify first (the plan itself flags these)
1. Registration: how and when an adult candidate registers for the 2027 Oct/Nov NSC
   rewrite, the deadline, any fee, the exam centre, and what ID/documents are needed.
   The plan does not cover this, and a missed deadline cancels the whole year.
2. DBE circular and ATP: confirm the plan's claim that the 2023/24 Grade 12 Maths ATP
   is retained for 2027 (Circular S19 of 2026) and that the exam guidelines (2021
   edition listed) still apply.
3. Final timetable: when the DBE publishes the NSC timetable, enter both paper dates in
   Settings and check the taper weeks against it.
4. Calculator: check the exam rules for permitted calculators and buy one early to use
   all year.
