import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';

const directory = new URL('../data/plan/', import.meta.url);
const files = readdirSync(directory).filter(name => name.endsWith('.json'));
const data = Object.fromEntries(files.map(name => [
  name.slice(0, -5), JSON.parse(readFileSync(new URL(name, directory), 'utf8'))
]));
const { weeks, topics, bridges, quizzes, assessments } = data;

function index(rows, key = 'id') {
  const result = new Map();
  for (const row of rows) {
    const id = row[key];
    assert(id && !result.has(id), 'Missing or duplicate key ' + id);
    result.set(id, row);
  }
  return result;
}

const weekMap = index(weeks);
const topicMap = index(topics, 'code');
const bridgeMap = index(bridges);
const taskMap = index([...quizzes, ...assessments]);
assert.equal(weeks.length, 43, 'Expected 43 weeks');
assert.equal(topics.length, 10, 'Expected 10 topics');

process.env.TZ = data.meta.timezone;
let expected;
for (const week of weeks) {
  const start = new Date(week.start + 'T12:00:00');
  assert.equal(start.toLocaleDateString('sv-SE'), week.start, week.id + ' invalid date');
  assert.equal(start.getDay(), 1, week.id + ' must start on Monday');
  if (expected) assert.equal(week.start, expected, week.id + ' must follow by seven days');
  start.setDate(start.getDate() + 7);
  expected = start.toLocaleDateString('sv-SE');

  for (const [code, marks] of Object.entries(week.topic_weights)) {
    assert.equal(topicMap.get(code)?.marks, marks, week.id + ' invalid topic weight ' + code);
  }
  for (const id of week.bridge_ids) {
    assert.equal(bridgeMap.get(id)?.week_id, week.id, week.id + ' invalid bridge ' + id);
  }
  for (const id of week.assessment_ids) {
    assert.equal(taskMap.get(id)?.week_id, week.id, week.id + ' invalid assessment ' + id);
  }
}

for (const row of [...bridges, ...taskMap.values()]) {
  if (row.week_id == null && row.date_status === 'pending') continue;
  const field = bridgeMap.has(row.id) ? 'bridge_ids' : 'assessment_ids';
  assert(weekMap.get(row.week_id)?.[field].includes(row.id), row.id + ' missing week link');
}

const sum = values => values.reduce((total, n) => total + n, 0);
for (const task of taskMap.values()) {
  for (const code of Object.keys(task.allocation ?? {})) {
    assert(topicMap.has(code), task.id + ' unknown topic ' + code);
  }
  for (const split of [task.allocation, task.cognitive_split]) {
    if (split) assert.equal(sum(Object.values(split)), task.marks, task.id + ' invalid allocation');
  }
}
for (const paper of [1, 2]) {
  const marks = topics.filter(t => t.paper === paper).map(t => t.marks);
  assert.equal(sum(marks), 150, 'Paper ' + paper + ' must total 150 marks');
}
console.log('Validated ' + files.length + ' files, 43 weeks and both 150-mark papers.');

function content(name) {
  return JSON.parse(readFileSync(new URL('../data/content/' + name + '.json', import.meta.url), 'utf8'));
}
for (const question of data.diagnostic_day1.questions) {
  for (const id of question.bridge_ids) assert(bridgeMap.has(id), "Unknown diagnostic bridge " + id);
}
const placement = content('placement');
const lessons = content('lessons');
const resources = content('resources');
const system = content('study_system');
function knownWeek(id) {
  assert(weekMap.has(id), 'Unknown week ' + id);
}

assert.equal(Object.keys(placement.sessions).length, 9);
const questions = new Map();
let lastDate = '';
for (let i = 1; i <= 9; i++) {
  const id = 'D' + i;
  const session = placement.sessions[id];
  assert(session && session.date > lastDate && session.date < data.meta.plan_start, id + ' invalid schedule');
  lastDate = session.date;
  assert.equal(session.questions.length, 6, id + ' question count');
  assert.equal(sum(session.questions.map(q => q.marks)), session.marks, id + ' marks');
  for (const q of session.questions) {
    knownWeek(q.week_id);
    assert(!questions.has(q.id) && q.id.startsWith(id + '-'), 'Invalid question ' + q.id);
    questions.set(q.id, q);
    assert.equal(sum(q.memo.map(line => line.mark)), q.marks, q.id + ' memo marks');
    assert(placement.weeks[q.week_id]?.questions.includes(q.id), q.id + ' missing week mapping');
  }
}
for (const [week, mapping] of Object.entries(placement.weeks)) {
  knownWeek(week);
  knownWeek(mapping.catchup);
  knownWeek(mapping.revision);
  for (const id of mapping.bridge) assert(bridgeMap.has(id), week + ' unknown bridge ' + id);
  for (const id of mapping.questions) assert.equal(questions.get(id)?.week_id, week, 'Invalid mapping ' + id);
  assert.equal(sum(mapping.questions.map(id => questions.get(id).marks)), mapping.max_marks, week + ' placement marks');
}
for (const group of [lessons, resources]) {
  for (const [id, item] of Object.entries(group)) {
    knownWeek(id);
    assert.equal(item.id, id, 'Mismatched content ID ' + id);
  }
}
for (const [id, lesson] of Object.entries(lessons)) {
  assert(Array.isArray(lesson.examples) && lesson.examples.length === 3, id + ' requires three examples');
  assert(Array.isArray(lesson.checks) && lesson.checks.length === 5, id + ' requires five checks');
}
for (const week of weeks) {
  assert(resources[week.id] && system.weeks[week.id], week.id + " missing resources or probe");
  if (week.term < 4 || week.week <= 5) assert(lessons[week.id], week.id + " missing lesson");
}
knownWeek(system.example_log.week_id);
Object.keys(system.weeks).forEach(knownWeek);
assert.equal(system.session.length, 7);
for (const stage of system.session) {
  assert(stage.minutes > 0 && stage.short_minutes > 0, stage.stage + ' invalid duration');
}
console.log('Validated placement, lessons, resources and study system.');
