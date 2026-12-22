import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sessionTiming } from '../js/session-time.js';

const { session } = JSON.parse(readFileSync(new URL('../data/content/study_system.json', import.meta.url)));
for (const short of [false, true]) {
  const base = session.map(stage => stage[short ? 'short_minutes' : 'minutes']);
  assert.deepEqual(sessionTiming(session, short).minutes, base);
  for (const minutes of [-60, -45, 0, 60]) {
    const timing = sessionTiming(session, short, { minutes });
    const expected = Math.min(short ? 45 : 90, 90 + minutes);
    assert.equal(timing.minutes.length, 7);
    assert(timing.minutes.every(n => n > 0 && Number.isInteger(n)));
    assert.equal(timing.minutes.reduce((a,b) => a + b), expected);
    assert.equal(timing.total, expected);
    assert.equal(timing.extra, Math.max(0, minutes));
  }
}
console.log('Session timing checks passed.');
