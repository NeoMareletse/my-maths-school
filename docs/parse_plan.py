import re, json, datetime as dt, sys
SRC = "docs/year-plan-2027.md"   # run from the repo root: python3 docs/parse_plan.py
OUT = "data/plan"
lines = open(SRC, encoding="utf-8").read().split("\n")

# ---- generic table extraction keyed by nearest preceding heading
tables, heading, i = [], "", 0
while i < len(lines):
    ln = lines[i]
    if ln.startswith("#"): heading = ln.lstrip("# ").strip()
    if ln.startswith("|") and i+1 < len(lines) and re.match(r"^\|[\s\-|]+\|$", lines[i+1]):
        hdr = [c.strip() for c in ln.strip().strip("|").split("|")]
        rows, j = [], i+2
        while j < len(lines) and lines[j].startswith("|"):
            rows.append([c.strip() for c in lines[j].strip().strip("|").split("|")]); j += 1
        tables.append((heading, hdr, rows)); i = j; continue
    i += 1

def by_head(prefix): return [t for t in tables if t[0].startswith(prefix)]
def D(s):  # "11 Jan" -> date in 2027
    return dt.datetime.strptime(f"{s} 2027", "%d %b %Y").date()
def split_ids(s): return [] if s in ("—","-","") else [x.strip() for x in s.split(",")]
CODE = re.compile(r"\b([ANFMCPSTGE])(\d+)\b")
def codes(s): return {c:int(m) for c,m in CODE.findall(s)}

problems = []

# topics
topics = []
for h,hdr,rows in by_head("A • Weekly curriculum")[:1]:
    for r in rows:
        topics.append(dict(code=r[0], paper=int(r[1]), topic=r[2], marks=int(r[3]), share=r[4]))
for p in (1,2):
    s = sum(t["marks"] for t in topics if t["paper"]==p)
    if s != 150: problems.append(f"Paper {p} topic marks sum {s}, expected 150")

# weeks
weeks = []
for h,hdr,rows in tables:
    if hdr[:3] == ["Term","Week","Start"]:
        for r in rows:
            term, wk = int(r[0]), int(r[1])
            weeks.append(dict(
                id=f"T{term}W{wk:02d}", term=term, week=wk, start=str(D(r[2])),
                topic=r[3], subtopic=r[4], content=r[5],
                topic_weights=codes(r[6]), lessons=int(r[7]),
                bridge_ids=split_ids(r[8]), assessment_ids=split_ids(r[9])))
# term names
term_titles = {}
for line in lines:
    m = re.match(r"### Term (\d) • (.+)", line)
    if m: term_titles[int(m.group(1))] = m.group(2)
for w in weeks: w["term_title"] = term_titles[w["term"]]
for a,b in zip(weeks, weeks[1:]):
    if (dt.date.fromisoformat(b["start"]) - dt.date.fromisoformat(a["start"])).days != 7:
        problems.append(f"Gap between {a['id']} and {b['id']} is not 7 days")
for w in weeks:
    if dt.date.fromisoformat(w["start"]).weekday() != 0:
        problems.append(f"{w['id']} start {w['start']} is not a Monday")

# bridges
bridges = []
for h,hdr,rows in tables:
    if hdr[0]=="ID" and "Five-mark check" in hdr:
        for r in rows:
            bridges.append(dict(id=r[0], week_id=r[1], grades=r[2], prerequisite=r[3],
                                five_mark_check=r[4], unlocks=r[5], minutes=int(r[6])))

# assessments
assessments = []
for h,hdr,rows in tables:
    if hdr[0]=="ID" and "Move on at" in hdr:
        for r in rows:
            aid, wk, date, marks, mins, move, cov = r
            rec = dict(id=aid, week_id=wk if re.match(r"T\dW\d\d$", wk) else None,
                       window=None if re.match(r"T\dW\d\d$", wk) else wk,
                       date=None if date=="Pending" else str(D(date)),
                       date_status="pending" if date=="Pending" else "planned",
                       marks=int(marks), minutes=int(mins),
                       move_on_at=int(move) if move.isdigit() else None,
                       move_on_note=None if move.isdigit() else move,
                       coverage_text=cov)
            paper = None
            m = re.match(r"^P([12]) • (.+)$", cov)
            if m: paper, body = int(m.group(1)), m.group(2)
            else: body = cov
            if re.fullmatch(r"[A-Z]\d+( [A-Z]\d+)*", body):
                rec["allocation"] = codes(body)
            m2 = re.match(r"^([A-Z]) • (.+?) • recall (\d+), routine (\d+), linked steps (\d+), unfamiliar problem (\d+)$", cov)
            if m2:
                rec["unit_topic_code"] = m2.group(1)
                rec["cognitive_split"] = dict(recall=int(m2.group(3)), routine=int(m2.group(4)),
                                              linked=int(m2.group(5)), unfamiliar=int(m2.group(6)))
                if sum(rec["cognitive_split"].values()) != rec["marks"]:
                    problems.append(f"{aid} cognitive split != marks")
            if paper: rec["paper"] = paper
            if "allocation" in rec and sum(rec["allocation"].values()) != rec["marks"]:
                problems.append(f"{aid} allocation sum {sum(rec['allocation'].values())} != marks {rec['marks']}")
            if rec["date"]:
                rec["weekday"] = dt.date.fromisoformat(rec["date"]).strftime("%A")
            assessments.append(rec)

# kind
def kind(a):
    i=a["id"]
    if i=="Diagnostic": return "diagnostic"
    if re.match(r"U\d+$", i): return "unit_test"
    if re.match(r"T\d$", i): return "term_test"
    if i.startswith("Mid"): return "mid_year"
    if i.startswith("Slice"): return "section"
    if i.startswith("Trial"): return "trial"
    if re.match(r"R\d$", i): return "revision_test"
    if i.startswith("Mock"): return "rehearsal"
    if i.startswith("Final"): return "official_final"
    return i.lower()
for a in assessments: a["kind"]=kind(a)

# quizzes
quiz_rule = re.search(r"numbered (\d+)-mark quiz in (\d+) minutes, aiming for (\d+)", "\n".join(lines))
if not quiz_rule:
    raise ValueError("Missing weekly quiz marks, minutes or target")
quiz_marks, quiz_minutes, quiz_target = map(int, quiz_rule.groups())
quizzes = []
for h,hdr,rows in tables:
    if hdr==["Term","Quiz dates"]:
        for r in rows:
            for item in r[1].split("·"):
                qid, d = item.strip().split(" ",1)
                quizzes.append(dict(id=qid, date=str(D(d.strip())), term=int(r[0]), marks=quiz_marks, minutes=quiz_minutes, move_on_at=quiz_target))
wk_by_id = {w["id"]:w for w in weeks}
def week_of(datestr):
    d = dt.date.fromisoformat(datestr)
    for w in weeks:
        s = dt.date.fromisoformat(w["start"])
        if s <= d < s+dt.timedelta(days=7): return w["id"]
for q in quizzes:
    q["week_id"] = week_of(q["date"])
    if q["week_id"] is None:
        q["week_id"] = None; q["note"]="falls after last planned week"

# cross-checks
qids = {q["id"] for q in quizzes}; aids = {a["id"] for a in assessments}; bids = {b["id"] for b in bridges}
for w in weeks:
    for x in w["assessment_ids"]:
        if x not in qids|aids: problems.append(f"{w['id']} references unknown {x}")
    for b in w["bridge_ids"]:
        if b not in bids: problems.append(f"{w['id']} references unknown bridge {b}")
    for x in w["assessment_ids"]:
        if x in aids:
            a = next(a for a in assessments if a["id"]==x)
            if a["week_id"] and a["week_id"] != w["id"]:
                problems.append(f"{x}: assessment table says {a['week_id']} but week table lists it in {w['id']}")
        if x in qids:
            q = next(q for q in quizzes if q["id"]==x)
            if q["week_id"] != w["id"]:
                problems.append(f"{x}: quiz date {q['date']} falls in {q['week_id']} but week table lists it in {w['id']}")
for b in bridges:
    if b["week_id"] not in wk_by_id: problems.append(f"{b['id']} unknown week {b['week_id']}")
    elif b["id"] not in wk_by_id[b["week_id"]]["bridge_ids"]:
        problems.append(f"{b['id']} not listed by {b['week_id']}")
for a in assessments:
    if a["week_id"] and a["week_id"] not in wk_by_id: problems.append(f"{a['id']} unknown week")
    if a["week_id"] and a["date"]:
        if week_of(a["date"]) != a["week_id"]:
            problems.append(f"{a['id']} date {a['date']} not in {a['week_id']} (is in {week_of(a['date'])})")
for w in weeks:
    for x in w["assessment_ids"]:
        pass
listed = {x for w in weeks for x in w["assessment_ids"]}
for a in assessments:
    if a["week_id"] and a["id"] not in listed: problems.append(f"{a['id']} not listed in any week")
for q in quizzes:
    if q["id"] not in listed: problems.append(f"{q['id']} not listed in any week")

# timetable, minimum plan, falling behind, lesson plan
timetable = minimum = falling = lesson = []
for h,hdr,rows in tables:
    if hdr==["Day","SAST","Minutes","Session","What to do"]:
        timetable = [dict(day=r[0], sast=r[1], minutes=int(r[2]), session=r[3], what_to_do=r[4]) for r in rows]
    elif hdr==["Day","Minutes","Required work"]:
        minimum = [dict(day=r[0], minutes=int(r[1]), required_work=r[2]) for r in rows]
    elif hdr==["Trigger","Action","Check before moving on"]:
        falling = [dict(trigger=r[0], action=r[1], check=r[2]) for r in rows]
    elif hdr[:3]==["Stage","Min","Teacher or learner prompt"]:
        lesson = [dict(stage=r[0], minutes=int(r[1]), prompt=r[2], example=r[3]) for r in rows]

# sources
sources = []
for ln in lines:
    m = re.match(r"- \[(.+?)\]\((https?://\S+?)\) — (.+)", ln)
    if m: sources.append(dict(label=m.group(1), url=m.group(2), note=m.group(3)))

meta = dict(
    title="Grade 12 Mathematics year plan", exam_year=2027, sitting="October/November",
    plan_start="2027-01-11", timezone="Africa/Johannesburg", paper_marks=150, paper_minutes=180,
    stretch_goal="270/300 across both written papers (practice benchmark, not a prediction)",
    final_exam_dates=dict(paper1=None, paper2=None, status="unconfirmed as of 2026-12-20"),
    unverified_claims=[
      "Plan says DBE retained the 2023/24 Grade 12 Maths ATP for 2027 under Circular S19 of 2026: confirm on the DBE site.",
      "Final exam timetable not published: edit dates in settings once confirmed.",
      "Exam guideline source listed is the 2021 edition: confirm nothing has changed for 2027.",
      "Registration route, deadline and centre requirements for an adult rewrite are NOT covered by the plan."],
)

def dump(name, obj):
    json.dump(obj, open(f"{OUT}/{name}.json","w",encoding="utf-8"), ensure_ascii=False, indent=2)
dump("meta", meta); dump("topics", topics); dump("weeks", weeks); dump("bridges", bridges)
dump("assessments", assessments); dump("quizzes", quizzes); dump("timetable", timetable)
dump("minimum_plan", minimum); dump("falling_behind", falling); dump("lesson_template", lesson)
dump("sources", sources)

print(len(topics),"topics;",len(weeks),"weeks;",len(bridges),"bridges;",len(assessments),"assessments;",
      len(quizzes),"quizzes;",len(timetable),"timetable rows;",len(minimum),"min-plan rows;",
      len(falling),"fallback rules;",len(lesson),"lesson stages;",len(sources),"sources")
print("PROBLEMS:", len(problems))
for p in problems: print(" -", p)
# weekday summary of dated assessments
from collections import Counter
print(Counter(a.get("weekday") for a in assessments if a.get("weekday")))
print("Last week:", weeks[-1]["id"], weeks[-1]["start"], "| last quiz:", quizzes[-1]["id"], quizzes[-1]["date"], quizzes[-1]["week_id"])
