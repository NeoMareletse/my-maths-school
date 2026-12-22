# BUILD_PLAN.md: My Maths School, v2

v2 adds a TEACHING LAYER (placement, lessons, resources, study system) on top of the
validated calendar. Stage 1 (year-plan browser) is already merged. Give Codex ONE stage
at a time, read AGENTS.md first every time, and merge each pull request before the next.

The learner can start WITHOUT the site: placement session D1 is Tue 22 Dec 2026 and can
be done on paper from `docs/chatgpt-originals/01_Placement.html`. Never let building
delay studying. Stage 3 includes back-filling results already done on paper.

Placement dates: D1 22 Dec, D2 23 Dec, D3 28 Dec, D4 29 Dec, D5 30 Dec, D6 4 Jan,
D7 5 Jan, D8 7 Jan, D9 9 Jan (45 min, 24 marks each). Year plan starts Mon 11 Jan 2027.

---

## Stage 0: Load v2 (human steps)
1. Unzip the v2 kit. In the GitHub repo choose Add file → Upload files and drag in:
   `AGENTS.md` (overwrites the old one), the `docs/` folder and the `data/` folder
   (this adds `data/content/` and keeps `data/plan/`). Commit directly to `main`.
2. Check `data/content/lessons.json`, `resources.json`, `placement.json`,
   `study_system.json` exist.

---

## Stage 2: Today page, placement calendar and settings
```
Read AGENTS.md and docs/BUILD_PLAN.md. Implement Stage 2 only.

1. today.html is the default landing screen. Use today's date (Africa/Johannesburg).
   - Placement period (before 2027-01-11): if today matches a session date in
     data/content/placement.json, show that session (D1..D9) with its date, 45 minutes
     and 24 marks and a "Start" button (built in Stage 3). Otherwise show the next
     session and how many days away. Show a progress strip D1..D9 (done / due / upcoming).
   - From 2027-01-11: use data/plan/timetable.json and weeks.json: Mon Learn, Tue
     Guided practice, Wed Independent work, Thu Review and quiz, Sat Exam practice,
     Fri and Sun free. Show the week's topic, bridge and assessments.
   - Show the learner the 7-stage routine from data/content/study_system.json
     (session[] with minutes and short_minutes) as a collapsed "How a session works" panel.
2. After the final taper week show an "End of plan" screen.
3. settings.html: Paper 1 and Paper 2 exam dates (localStorage), a start-date override,
   a light/dark toggle, and a "short session" switch (uses short_minutes).
   With exam dates set, warn if Term 4 does not finish at least 7 days before paper 1
   or the rehearsal is less than 14 days before.
4. A debug "pretend today is..." date in settings only, with a visible banner when active.
5. Add scripts/validate-data.mjs checks for data/content (see AGENTS.md quality bar).

Open a pull request when done.
```
Acceptance: pretend date 2026-12-28 shows D3; 2027-01-12 (Tuesday, T1W01) shows Guided practice.

---

## Stage 3: Placement module (highest priority)
```
Implement Stage 3 only (see AGENTS.md). Source: data/content/placement.json.

1. placement.html lists D1..D9 with date, status and score. Remove the old
   20-question multiple-choice diagnostic from v1.
2. Session page placement-session.html?id=D1:
   - Show the instructions text (paper, memo closed, DEG mode, calculator off on D1).
   - Phase 1: six questions, 32-minute countdown that survives refresh. No memo.
     Per question the learner may tick "U" (unseen) and "T" (time pressure).
   - Phase 2 (10 min): reveal each memo. The learner ticks the memo lines they
     demonstrated (one mark per line, equally sound methods accepted, no credit for
     copied or guessed). Show common_wrong and possible_cause only after marking.
   - Phase 3 (3 min): choose ONE repair for the session from the failed questions
     and save it.
   - Allow back-filling a session already done on paper: enter marks per question with
     the real date.
   - Never overwrite an attempt; store it with a timestamp.
3. D9 (and anytime after all sessions are done) shows the Placement Result:
   a) For each teaching week in placement.json "weeks": percentage = marks earned /
      (4 x number of questions), unrounded. Questions flagged U count as zero.
   b) Band by percentage:
      85-100: SKIP INTRO. Compress the 90-minute block to 30 min of fresh questions,
              release 60 min. A skip is only provisional until the learner solves a
              changed version without help after 24 hours AND explains why the first
              step works; until then use "quick revise".
      65 to <85: QUICK REVISE (15 min rebuild the rule, 30 min two variations),
              release 45 min.
      40 to <65: FULL LESSON, original 90 min, use the linked bridge for the first 20.
      <40: REBUILD FROM BASICS: add two 30-minute blocks (one bridge, one named repair).
              If only Grade 12 material was unfamiliar, try the bridge first; a 4/5 on the
              bridge moves it to FULL LESSON.
   c) A zero on any earlier-grade question triggers repair of that skill even when the
      average is good.
   d) Weeks with a single question are weak evidence: show a warning badge and never
      auto-skip them.
   e) Cap extra repair at 60 minutes per week. Released time previews the next weak topic
      and is never banked. If there is no spare time, replace duplicate Tuesday and
      Wednesday exercises with the repair blocks.
   f) Shortfalls go to the week's `catchup` week (T1W10, T2W09 or T3W08), earliest
      blocking skill first. Keep B11 in T1W10. `revision` is the Term 4 week for a recheck;
      T4W05 is the last chance for a failed retest.
   g) T-flagged questions: schedule an untimed recheck before deciding.
   Show the result as a table: week, topic, %, band, action, bridge(s), repair text,
   minutes released or added. Save the placement plan; the week pages and Today page show
   the action for that week.
4. Do NOT use the learner's 2015 mark anywhere.
5. Keep the 15-question day-one diagnostic (data/plan/diagnostic_day1.json) available
   on 11 January as an independent cross-check, and show both results side by side.

Open a pull request when done.
```
Acceptance: entering full marks on D3 questions D3-2 and D3-3 gives T1W04 100% (provisional
skip); 2 of 8 gives 25% = rebuild with B05; a zero on one Grade 10 question flags repair.

---

## Stage 4: Lesson pages and the guided session runner
```
Implement Stage 4 only (see AGENTS.md). Sources: data/content/lessons.json,
resources.json, study_system.json.

1. lesson.html?id=T1W02 for every id in lessons.json (T1W01-T4W05; T4W06-T4W10 show
   "taper weeks: no new lessons"). Sections in this order:
   Big idea, Analogy (and "where it breaks"), What earns marks, three worked examples
   (easy, medium, exam-style) where the question is shown first and the steps are
   hidden behind "Show each step", three slips, five self-checks (answers hidden),
   Resources, DBE practice list.
2. Resources block: videos (channel, title, link) each with a "not yet checked" badge and
   buttons "works / useful" and "report broken" (stored locally); Siyavula and Khan links
   and reading note; DBE past-paper references (exam, paper, question) linking to the PDF.
3. Guided session runner (session.html?week=T1W02): walks through the 7 stages from
   study_system.json (Retrieve 10, Try first 8, Watch and pause 12, Rebuild 15,
   Transfer 25, Mark 12, Exit 8; short version uses short_minutes), one stage per screen
   with its instruction text, a stage timer and Next. The Exit stage asks for a
   one-sentence restart line saved for the next session.
4. Show the placement action for that week (Stage 3) at the top of the lesson page and
   adjust the runner's suggested minutes accordingly.
5. Self-check scoring: the learner marks each of the five checks right or wrong after
   revealing answers; save the result.

Open a pull request when done.
```

---

## Stage 5: Probes, levels, spaced review and error log
```
Implement Stage 5 only (see AGENTS.md). Source: study_system.json.

1. Weekly probe: show the probe question for the week (study_system.json weeks[id].probe)
   with the answer hidden. Score 0-5: one point each for choosing the method, writing a
   valid first line, carrying it through correctly, interpreting or checking, and
   explaining why a tempting alternative fails. Independent means 4/5 or more including
   method and correct conclusion, without hints.
2. Skill level per week: Recognised, Reproduced, Transferred, Retained, set by the
   rules in study_system.json levels, with the suggested action text shown.
3. Spaced review: when a lesson or probe is completed, book reviews at +1, +7 and +21
   calendar days from the actual learning date; after a lost exam mark also +2 days. If
   the date falls on a Friday or Sunday use the next study session. Show at most two
   short retrieval starts per session; priority: blocking skill this week, repeated
   error, then oldest.
4. Error log using the example_log schema: week_id, skill, attempt, first_wrong_line,
   cause, repair, probe_score, probe_max, next_action, reviews. If the same gap survives
   two attempts, show "step back one grade and solve two simpler problems first".
5. Analytics: errors by cause and by topic; repeated-loss ranking.

Open a pull request when done.
```

---

## Stage 6: Quizzes, tests, thresholds (was Stage 4)
Use the earlier Stage 4 prompt from the v1 plan (assessment pages for every id in
`data/plan/assessments.json` and `quizzes.json`, attempts never overwritten, paper
thresholds judged separately, "Needs repair" list), plus: link each failed unit test to
the week's lesson page and probe.

## Stage 7: Catch-up engine and 240-minute plan (was Stage 6)
Use the earlier prompt, plus: catch-up weeks (T1W10, T2W09, T3W08) automatically list the
placement shortfalls carried forward, earliest blocking skill first.

## Stage 8: Exam mode (was Stage 7)
Use the earlier prompt unchanged.

## Stage 9: Resources QA, backup and offline
```
Implement Stage 9 only (see AGENTS.md).

1. resources.html: all videos grouped by week with their checked/broken status, a
   Settings list of "reported broken" links, and a printable list of links still
   unchecked so the learner can verify them in batches.
2. Export / Import progress JSON with schemaVersion check, confirmation before overwrite,
   last-backup date, gentle nag after 7 days.
3. Installable and offline: web app manifest and a service worker caching the app shell,
   data/plan and data/content with a versioned cache and relative paths for /my-maths-school/.
4. README user guide.

Open a pull request when done.
```

## Stage 10 (optional): "Explain my mistake" prompt builder
From an error-log entry, build a copyable prompt for an AI chat (question, my working,
my error type, request for a hint before the full answer). It never calls an API.

---

## Verify first (still open)
1. Registration route, deadline and centre requirements for an adult 2027 rewrite.
2. ATP and Circular S19 of 2026 (placement.json sources list them): confirm on the DBE site.
3. Final exam timetable (enter in Settings when published).
4. Calculator model and its manual (links in study_system.json sources): check the key
   sequences against your own Casio.
5. Every YouTube link: all 98 are unchecked. Verify them over the first weeks.
