# REVIEW_NOTES.md: what was checked in the ChatGPT output

Checked by Claude on 2026-12-21 against the files 01_Placement, 02_Lessons,
03_Resources and 04_Study_System.

## Maths and structure
- Placement: all 54 questions (9 sessions x 6) re-solved by hand: every memo, final
  answer and mark total is correct. Each session = 24 marks; every memo's marks equal
  the question marks; all 54 questions map to a teaching week (23 weeks).
- Lessons: all 38 weeks (T1W01-T4W05): 3 worked examples + 5 checks each re-solved; no
  wrong answers found.
- Weekly probes: all 43 answers correct.
- Dates: all placement dates fall on real days (D1 Tue 22 Dec 2026 ... D9 Sat 9 Jan 2027).

## Two wording fixes applied to data/content/lessons.json
1. T1W03 check 4: "Second gap of 4,9,16?" has answer 2, which is the second DIFFERENCE
   (the second gap is 7). Reworded to "Second difference of 4,9,16?".
2. T3W07 exam-style step: "Count the 7 losing tickets" actually means the 7 tickets you do
   not hold. Reworded.
(If docs/build_content.py is re-run it regenerates the originals; re-apply these fixes.)

## Known soft spots
- Placement D4-6: "a pole at one far end seen from the other" is ambiguous. The intended
  reading is the distance between the two far path ends (7 m) at 45 degrees.
- Resources: 98 YouTube links, 0 verified (ChatGPT flagged them unverified; the video titles
  look specific but the links were not opened). 7 Khan Academy links are for non-SA curricula
  (NCERT/India). Siyavula links go to the grade landing pages; chapter numbers are in the
  notes. Past-paper question numbers (Nov 2022/2023 only) were not checked against the PDFs.
  Add Nov 2024 and later papers when available.
- Lessons are terse: example steps are compressed and some analogies are strained. Use the
  hidden-steps format and the videos as the first explanation; ask for a gentler rewrite of
  any week that stays unclear.
- Calculator key sequences in study_system.json assume the Casio fx-82ZA PLUS family; check
  them against the manual linked in sources.
