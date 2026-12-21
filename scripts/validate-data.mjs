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
