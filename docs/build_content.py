import re, html, json, shutil
from collections import Counter
U="docs/chatgpt-originals/"
OUT="data/content/"
def clean(x):
    x=re.sub(r'<br\s*/?>',' ',x); x=re.sub(r'</(p|li|aside|small)>',' ',x)
    x=re.sub(r'<[^>]+>','',x); return re.sub(r'\s+',' ',html.unescape(x)).strip()
problems=[]
# ---------- lessons
s=open(U+"02_Lessons.html",encoding="utf-8").read()
lessons={}
for sec in re.findall(r'<section id="(T\dW\d\d)">(.*?)</section>',s,flags=re.S):
    wid,body=sec
    title=clean(re.search(r'<h2>(.*?)</h2>',body).group(1))
    m=re.search(r'</h2><h3>(.*?)</h3><p>(.*?)</p><aside>(.*?)</aside>',body,flags=re.S)
    idea,analogy,limit=[clean(x) for x in m.groups()]
    em=re.search(r'<h3>What earns marks</h3><p>(.*?)</p><small>(.*?)</small>',body,flags=re.S)
    earns,weight=clean(em.group(1)),clean(em.group(2))
    ex=[]
    for lvl in ("Easy","Medium","Exam-style"):
        e=re.search(rf'<h3>{lvl}</h3><p>(.*?)</p><details><summary>.*?</summary><ol>(.*?)</ol></details>',body,flags=re.S)
        steps=[clean(x) for x in re.findall(r'<li>(.*?)</li>',e.group(2),flags=re.S)]
        ex.append(dict(level=lvl.lower().replace("-","_"),question=clean(e.group(1)),steps=steps))
    sl=re.search(r'<h3>Catch these three slips</h3><ol>(.*?)</ol>',body,flags=re.S)
    slips=[]
    for x in re.findall(r'<li>(.*?)</li>',sl.group(1),flags=re.S):
        a,_,b=clean(x).partition(" → "); slips.append(dict(slip=a.strip(),fix=b.strip()))
    ck=re.search(r'<h3>Five checks.*?</h3><ol>(.*?)</ol><details><summary>.*?</summary><ol>(.*?)</ol>',body,flags=re.S)
    qs=[clean(x) for x in re.findall(r'<li>(.*?)</li>',ck.group(1),flags=re.S)]
    an=[clean(x) for x in re.findall(r'<li>(.*?)</li>',ck.group(2),flags=re.S)]
    if len(qs)!=5 or len(an)!=5: problems.append(f"{wid}: checks {len(qs)}/{len(an)}")
    if len(slips)!=3: problems.append(f"{wid}: slips {len(slips)}")
    lessons[wid]=dict(id=wid,title=title,big_idea=idea,analogy=analogy,analogy_limit=limit,
        what_earns_marks=earns,topic_weight_note=weight,examples=ex,slips=slips,
        checks=[dict(question=q,answer=a) for q,a in zip(qs,an)])
json.dump(lessons,open(OUT+"lessons.json","w",encoding="utf-8"),ensure_ascii=False,indent=1)
# ---------- resources
r=open(U+"03_Resources.html",encoding="utf-8").read()
res={}
for wid,body in re.findall(r'<section id="(T\dW\d\d)">(.*?)</section>',r,flags=re.S):
    title=clean(re.search(r'<h2>(.*?)</h2>',body).group(1))
    tip=re.search(r'</h2><aside>(.*?)</aside>',body,flags=re.S)
    parts=re.split(r'<h3>',body)[1:]
    d={}
    for p in parts:
        h,rest=p.split('</h3>',1); d[clean(h)]=rest
    videos=[]
    for ch,url,t,tag in re.findall(r'<p><b>(.*?)</b> · <a href="([^"]+)">(.*?)</a><br><small>(.*?)</small></p>',d.get("Watch one",""),flags=re.S):
        videos.append(dict(channel=clean(ch),title=clean(t),url=url,verified=("unverified" not in tag)))
    read=[]
    rd=d.get("Read or try another explanation","")
    for url,t in re.findall(r'<a href="([^"]+)">(.*?)</a>',rd,flags=re.S):
        kind="siyavula" if "siyavula" in url else "khan_academy" if "khanacademy" in url else "other"
        read.append(dict(kind=kind,label=clean(t),url=url))
    chapter_note=clean(re.sub(r'<a [^>]*>.*?</a>','',rd,flags=re.S)).replace("unverified","").strip(" ·")
    practice=[]
    for url,t in re.findall(r'<a href="([^"#][^"]*)">(.*?)</a>',d.get("Write on paper",""),flags=re.S):
        m=re.match(r"(Nov|Jun|Feb|Mar|Oct)\s+(\d{4})\s+P([12])\s+Q(.+)",clean(t))
        if not m: problems.append(f"{wid}: practice label {clean(t)}"); continue
        practice.append(dict(exam=f"{m.group(1)} {m.group(2)}",paper=int(m.group(3)),question=m.group(4),label=clean(t),url=url))
    res[wid]=dict(id=wid,title=title,tip=clean(tip.group(1)) if tip else None,videos=videos,
        reading=read,reading_note=chapter_note or None,practice=practice)
    if len(videos)<2: problems.append(f"{wid}: only {len(videos)} videos")
json.dump(res,open(OUT+"resources.json","w",encoding="utf-8"),ensure_ascii=False,indent=1)
# ---------- copy provided JSON as-is
shutil.copy(U+"01_Placement.json",OUT+"placement.json")
shutil.copy(U+"04_Study_System.json",OUT+"study_system.json")
# ---------- stats
print(len(lessons),"lessons;",len(res),"resource weeks")
print("videos:",sum(len(v['videos']) for v in res.values()),"verified:",sum(x['verified'] for v in res.values() for x in v['videos']))
print("practice items:",sum(len(v['practice']) for v in res.values()),Counter(p['exam'] for v in res.values() for p in v['practice']))
kh=[x for v in res.values() for x in v['reading'] if x['kind']=="khan_academy"]
print("khan:",len(kh),"non-SA looking (ncert/india/accent):",sum(bool(re.search(r'ncert|in-accent|IN accent',x['url']+x['label'],re.I)) for x in kh))
print("PROBLEMS",problems)
# lessons vs placement weeks
p=json.load(open(OUT+"placement.json",encoding="utf-8"))
print("placement weeks",len(p["weeks"]),"all have lessons:",all(w in lessons for w in p["weeks"]))
# weeks in plan without lessons
plan=json.load(open("data/plan/weeks.json"))
print("plan weeks w/o lesson:",[w['id'] for w in plan if w['id'] not in lessons])
print("lessons w/o resources:",[w for w in lessons if w not in res])
