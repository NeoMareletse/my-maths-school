import { buildPlan } from './placement-rules.js';

export const categories = {
  placement: 'Placement attempts',
  assessments: 'Assessment attempts',
  errors: 'Error-log entries',
  probes: 'Probe scores',
  reviews: 'Review bookings',
  checks: 'Placement rechecks',
  drafts: 'Session drafts',
  selfChecks: 'Self-check results',
  sessions: 'Guided sessions',
  videoFeedback: 'Video feedback'
};

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const instant = value => typeof value === 'string' && Number.isFinite(Date.parse(value));

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function validate(store) {
  check(store?.schemaVersion === 1, 'Unsupported or missing schemaVersion. This app accepts version 1 only.');
  for (const part of [store.settings, store.placement, store.placement?.attempts,
    store.placement?.checks, store.placement?.moves, store.placement?.drafts]) {
    check(part === undefined || object(part), 'Invalid settings or placement data.');
  }
  const settings = store.settings || {};
  for (const day of [settings.paper1, settings.paper2, settings.start, settings.debug,
    settings.placementStart, ...Object.values(store.placement?.moves || {})]) {
    if (day == null || day === '') continue;
    check(typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) &&
      instant(day) && new Date(day).toISOString().slice(0, 10) === day, 'Invalid date in backup settings.');
  }
}

export function parseBackup(text) {
  let file;
  try {
    file = JSON.parse(text, (key, value) => {
      if (['__proto__', 'prototype', 'constructor'].includes(key)) throw Error();
      return value;
    });
  } catch {
    throw Error('Choose a valid My Maths School JSON backup.');
  }
  validate(file);
  check(instant(file.exportedAt) && typeof file.deviceLabel === 'string', 'Missing backup date or device label.');
  check(object(file.settings), 'Missing saved settings. Choose a complete backup.');
  return file;
}

function count(records) {
  if (Array.isArray(records)) return records.length;
  if (!object(records)) return 0;
  return Object.values(records).reduce((n, group) => n + count(group), 0);
}

export function counts(store) {
  return {
    placement: count(store.placement?.attempts),
    assessments: count(store.assessmentAttempts) + count(store.assessments),
    errors: count(store.errorLog) + count(store.errors),
    probes: count(store.probeScores) + count(store.probes),
    reviews: count(store.reviewBookings) + count(store.reviews),
    checks: count(store.placement?.checks),
    drafts: Object.keys(store.placement?.drafts || {}).length,
    selfChecks: count(store.study?.selfChecks),
    sessions: count(store.study?.sessions),
    videoFeedback: count(store.study?.videoFeedback)
  };
}

// A grouped history (such as placement.attempts.D1) uses its parent as the ID.
// Separate groups never share an identity, even for identical timestamps.
function union(local, incoming, path) {
  if (Array.isArray(incoming)) {
    check(local === undefined || Array.isArray(local), 'Incompatible record lists in ' + path);
    const records = new Map();
    for (const item of [...(local || []), ...incoming]) {
      check(object(item) && instant(item.timestamp), 'Missing record timestamp in ' + path);
      const key = JSON.stringify([item.id ?? path, Date.parse(item.timestamp)]);
      const existing = records.get(key);
      if (existing) {
        check(same(existing, item), 'Conflicting records with the same ID and time in ' + path +
          '. Both copies are unchanged. Check the source file.');
      } else records.set(key, item);
    }
    return [...records.values()].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  }
  if (object(incoming)) {
    check(local === undefined || object(local), 'Incompatible record groups in ' + path);
    const result = { ...local };
    for (const [key, value] of Object.entries(incoming)) {
      result[key] = union(result[key], value, path + '.' + key);
    }
    return result;
  }
  check(local === undefined || local === incoming, 'Conflicting data in ' + path);
  return incoming;
}

function same(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' ||
      Array.isArray(a) !== Array.isArray(b)) return false;
  return Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every(key => Object.hasOwn(b, key) && same(a[key], b[key]));
}

function placementData(placement = {}) {
  const { moves, rows, drafts, ...records } = placement;
  return records;
}

export function previewMerge(local, file, source) {
  validate(local);
  const { exportedAt, deviceLabel, backup, settings, placement, ...records } = file;
  const current = local.backup?.settingsExportedAt || local.backup?.lastExported;
  const takeSettings = !current || Date.parse(exportedAt) > Date.parse(current);
  const merged = union(local, records, 'progress');
  const state = union(placementData(local.placement), placementData(placement), 'placement');
  state.attempts ??= {};
  state.checks ??= {};
  state.drafts = { ...local.placement?.drafts };
  for (const [id, draft] of Object.entries(placement?.drafts || {})) {
    check(object(draft) && object(draft.answers), 'Invalid draft for ' + id);
    if (state.attempts[id]?.some(a => a.started === draft.started)) continue;
    state.drafts[id] ??= draft;
  }
  for (const [id, list] of Object.entries(state.checks)) {
    check(Array.isArray(list), 'Invalid recheck list for ' + id);
  }
  for (const [id, list] of Object.entries(state.attempts)) {
    check(Array.isArray(list), 'Invalid attempt list for ' + id);
    for (const attempt of list) {
      check(object(attempt.answers), 'Missing answers for ' + id);
      for (const question of source.sessions[id]?.questions || []) {
        const marks = attempt.answers[question.id]?.marks;
        check(Number.isInteger(marks) && marks >= 0 && marks <= question.marks,
          'Invalid marks for ' + question.id);
      }
    }
  }
  state.rows = buildPlan(source, state);
  state.moves = (takeSettings ? placement : local.placement)?.moves || {};
  merged.placement = state;
  merged.settings = (takeSettings ? settings : local.settings) || {};
  merged.backup = { ...local.backup, settingsExportedAt: takeSettings ? exportedAt : current };
  const before = counts(local);
  const after = counts(merged);
  const added = Object.fromEntries(Object.keys(categories).map(key => [key, after[key] - before[key]]));
  return { merged, takeSettings, before, incoming: counts(file), added };
}
