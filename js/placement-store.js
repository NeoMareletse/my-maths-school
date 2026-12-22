import { readStore, preferences, shift } from './preferences.js';
import { buildPlan, followUps, timeLabel } from './placement-rules.js';

function stateFor(store) {
  return store.placement ??= { attempts: {}, drafts: {}, checks: {}, rows: {} };
}

export function progress() {
  try {
    return stateFor(readStore());
  } catch {
    return stateFor({});
  }
}

export function update(change, source) {
  try {
    const store = readStore();
    const state = stateFor(store);
    change(state);
    if (source) state.rows = buildPlan(source, state);
    localStorage.setItem('mms.v1', JSON.stringify(store));
    return true;
  } catch (error) {
    console.error(error);
    const alert = document.querySelector('#save-error') || document.createElement('p');
    alert.id = 'save-error';
    alert.setAttribute('role', 'alert');
    alert.textContent = 'Couldn’t save. Check browser storage or reload if another tab changed this session.';
    document.querySelector('main').prepend(alert);
    alert.scrollIntoView();
    return false;
  }
}

export function schedule(source, day) {
  const state = progress();
  const start = preferences.placementStart;
  return Object.entries(source.sessions).map(([id, session], i) => {
    const date = state.moves?.[id] ?? (start ? shift(start, i) : session.date);
    const done = Boolean(state.attempts[id]?.length);
    const status = done ? 'Done' : date < day ? 'Overdue' : date === day ? 'Due' : 'Upcoming';
    return { ...session, id, date, status, done };
  });
}

export function lateNote(parent, sessions, start) {
  if (sessions.some(s => s.date >= start)) {
    const note = document.createElement('p');
    note.textContent = 'Complete Placement Result before the year plan starts on ' + start +
      ', or run unfinished sessions alongside the first week.';
    parent.append(note);
  }
}

export function weekAction(parent, id) {
  const { rows } = progress();
  if (!Object.keys(rows).length) return;
  const row = rows[id];
  const tasks = followUps(rows, id);
  if (!row && !tasks.length) return;
  const box = document.createElement('section');
  const link = document.createElement('a');
  link.href = 'placement.html#' + (row ? id : 'result');
  link.textContent = row ? row.band + ' · ' + timeLabel(row) : 'Placement follow-up';
  box.append(link);
  if (row) tasks.unshift(row.action, row.bridge.join(', ') + ' · ' + row.repair, ...row.repairs);
  for (const text of tasks) {
    const p = document.createElement('p');
    p.textContent = text;
    box.append(p);
  }
  parent.append(box);
}
