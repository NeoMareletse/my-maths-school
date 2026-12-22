# My Maths School

A personal study plan for the October/November 2027 South African Grade 12 CAPS Mathematics rewrite.

## Run locally

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1` (on Windows use `py` in place of `python3`). Visit http://127.0.0.1:8000/ to open Today. Press Ctrl+C to stop.

Opening HTML directly from disk can block the fetch requests for plan data. Any static HTTP server works. No build or package installation is needed.

## Today and settings

[Today](today.html) opens by default. Before the year plan, it shows the current or next placement session. The strip uses your own schedule. Done means you have saved an attempt.

During the plan, Today shows the Johannesburg timetable, free days, bridges and assessments. Expand **How a session works** for the seven stages. Short session changes the routine from 90 to 45 minutes. Placement and assessment durations stay fixed.

In [Settings](settings.html), save confirmed paper dates, the short routine and optional date overrides locally under `mms.v1`. Theme changes take effect immediately. A Monday start override shifts the year plan and its weekly assessments together. Placement dates and official exam dates stay fixed. **Pretend today is…** changes the displayed day and shows a banner. Clear either override and save to reset it.

Term 4 ends on the Sunday of the final taper week. Warnings check the seven-day gap before Paper 1 and each rehearsal’s fourteen-day gap before its own paper.

## Placement and results

[Placement](placement.html) shows the nine scheduled sessions. The original dates apply until you change **Placement start date** in Settings. Changing it replaces individual moves with nine consecutive calendar dates. To move only one sitting, edit its date on Placement. Dates never change saved work.

- Start a session and write on paper. Flag unseen questions with U and time pressure with T. The 32, 10 and 3 minute clocks survive refresh. At zero, stop and advance manually. Finish writing to reveal the memo. Tick only lines you demonstrated, then choose one failed question to repair. Full marks need no repair.
- For a completed paper sitting, choose **Enter paper marks**, enter the date written, marks and flags, then save the repair. Retrying appends a timestamped attempt. Open the session to see its history.
- Placement Result uses the latest completed sitting for each question and shows a week once all its marks are available. Complete untimed rechecks in the table. U always counts as zero for planning. The transfer check unlocks 24 real hours after the latest saved evidence, including backfills. The debug calendar does not advance timers. Single-question weeks cannot skip.
- Take the [day-one cross-check](diagnostic.html) on 11 January. Mark the 15 questions independently. The comparison keeps the two scores separate.

Settings, drafts, attempts, checks and the derived plan are local to this browser under `mms.v1`. Clearing site data removes them. Keep your written work.

## Lessons and guided sessions

Open a lesson from Today or a week page. The 38 lessons run through T4W05. The last five weeks are for tapering. In [a lesson](lesson.html?id=T1W02), try each example on paper and choose **Show each step** to reveal one line at a time. Reveal each self-check answer, mark it right or wrong and save all five together. Retrying keeps the earlier results.

Videos start unchecked. Mark a clip useful or report it broken. Settings lists unresolved reports. Reading and DBE links open in another tab.

The [guided session](session.html?week=T1W02) starts a countdown for each of seven stages. Choose **Next** when ready. Opening the lesson in a separate tab keeps the timer running. Refreshing starts the session again. Save a one-sentence restart line at Exit to see it at the start of your next session.

The full and short routines use the supplied 90- and 45-minute schedules. Quick revision caps the session at 45 minutes and a confirmed skip caps it at 30. Shortened stages share the budget proportionally. Rebuild adds two separate 30-minute repair blocks during the week. Completed sessions, self-check results and video feedback travel with your backups.

## Using two devices

1. Save any settings changes. On the first device, open [Settings → Backup and merge](settings.html#backup), name the device and choose **Export backup**. Check that the dated JSON file is in Downloads and transfer it privately.
2. On the second device, choose the file in Settings. Check the device name, export time and counts before choosing **Confirm merge**. If both devices have work, export each first and keep both files.
3. After studying, export from the device you just used and merge that file on the other device. Today shows this browser’s last export and import, with a reminder after three calendar days.

The newest export supplies saved settings and placement dates. Device names and backup history stay local. Attempts are matched by ID and timestamp. Importing the same file twice adds no duplicates. Conflicting copies with the same identity stop the merge. Finish a draft before switching if both devices have one for the same session, since the receiving device keeps its own draft.

## Browse the year plan

- [Year plan](year.html) lists all 43 weeks by term. The current week runs Monday to Sunday in Africa/Johannesburg. Outside the plan dates no week is highlighted.
- [Example week](week.html?id=T1W06) shows CAPS content, lesson count, whole-topic paper weights, bridge checks and assessment requirements. Use the links on each check or assessment to copy its location. Previous and next links cross term boundaries.
- [Topic overview](topics.html) groups the ten topics by paper. Count each topic once per paper, even if it appears in several weeks.

Official final dates are pending. Today and each week show the saved placement action when one is available.

## Update and validate the plan

Edit [the Markdown plan](docs/year-plan-2027.md), then run these commands from the repository root.

```sh
python3 docs/parse_plan.py
node scripts/validate-data.mjs
node scripts/test-placement.mjs
node scripts/test-backup.mjs
node scripts/test-session.mjs
```

Commit the source and regenerated files together. Keep the file list in `js/data.js` in sync with `data/plan/`. Await `loadPlan()` before using the lookup helpers. Week IDs link records across files.

The validator uses Node.js for development only, with no npm dependencies. It exits with an error for invalid Monday starts, gaps, broken references, incorrect mark allocations or paper totals other than 150.

The validator also checks the four files in `data/content/`, including placement mappings, memo marks, study stages and the three examples and five checks per lesson.
