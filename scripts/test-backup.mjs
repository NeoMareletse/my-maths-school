import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseBackup, previewMerge, counts } from '../js/backup-merge.js';

const source = JSON.parse(readFileSync(new URL('../data/content/placement.json', import.meta.url)));
const first = '2027-01-01T13:00:00Z';
const second = '2027-01-02T13:00:00Z';
const record = { id: 'one', timestamp: first };
const attempt = (timestamp, marks) => ({
  timestamp, answers: Object.fromEntries(source.sessions.D1.questions.map(q => [q.id, { marks }]))
});
const local = {
  schemaVersion: 1, settings: { paper1: '2027-11-01' },
  placement: { attempts: { D1: [attempt(first, 1)] }, moves: { D1: '2026-12-24' } },
  backup: { lastExported: first, deviceLabel: 'Home' },
  assessmentAttempts: [record], errorLog: [record], reviewBookings: [record], probeScores: [record]
};
const newer = {
  schemaVersion: 1, settings: { paper1: '2027-11-02' }, deviceLabel: 'School', exportedAt: second,
  placement: { attempts: { D1: [attempt(second, 4), attempt(first, 1)] },
    checks: { 'D1-1': [{ timestamp: first, marks: 1 }] }, rows: { invalid: {} } },
  study: {
    selfChecks: [{ id: 'T1W02', timestamp: second, score: 2, right: [true, false, true, false, false] }],
    sessions: [{ id: 'T1W02', timestamp: second, restart: 'Try again.', minutes: [10,8,12,15,25,12,8] }],
    videoFeedback: [{ id: 'clip', timestamp: second, status: 'broken' }]
  },
  assessmentAttempts: [record, { ...record, timestamp: second }],
  errorLog: [record, { ...record, id: 'two' }], reviewBookings: [record], probeScores: []
};
const original = JSON.stringify(local);
const result = previewMerge(local, parseBackup(JSON.stringify(newer)), source);
const { merged } = result;
assert.deepEqual(result.added, { placement: 1, assessments: 1, errors: 1, probes: 0, reviews: 0, checks: 1, drafts: 0, selfChecks: 1, sessions: 1, videoFeedback: 1 });
assert.equal(JSON.stringify(local), original);
assert.equal(merged.placement.rows.T1W01.percent, 100);
assert(!merged.placement.rows.invalid);
assert.deepEqual(merged.placement.attempts.D1, [attempt(first, 1), attempt(second, 4)]);
assert.deepEqual(merged.placement.moves, {});
assert.equal(merged.backup.deviceLabel, 'Home');
assert.deepEqual(merged.settings, newer.settings);
assert.deepEqual(previewMerge(merged, newer, source).merged, merged);
const older = { ...newer, exportedAt: first, settings: {}, placement: local.placement };
const repeat = previewMerge(merged, older, source);
assert(!repeat.takeSettings);
assert.deepEqual(counts(repeat.merged), counts(merged));
assert.deepEqual(repeat.merged.settings, newer.settings);
assert.deepEqual(repeat.merged.placement.moves, {});
for (const schemaVersion of [null, undefined, 0, 2, '1']) {
  assert.throws(() => parseBackup(JSON.stringify({ ...newer, schemaVersion })), /schemaVersion/);
}
assert.throws(() => parseBackup('bad JSON'), /valid/);
assert.throws(() => previewMerge(local, { ...newer, errorLog: [{ ...record, changed: 1 }] }, source), /Conflicting/);
assert.equal(JSON.stringify(local), original);
console.log('Backup and merge checks passed.');
