import { plan, loadPlan, getWeek, getBridge } from './data.js';
import { today } from './preferences.js';
import { add, input, mark, total } from './placement-ui.js';
import { progress, update, schedule, lateNote } from './placement-store.js';
import { timeLabel } from './placement-rules.js';
import { sessionPage } from './placement-session.js';

const root = document.querySelector('#work');

function comparison(parent, state, sessions) {
  const pair = add(parent, 'div', '', 'comparison');
  const marks = add(pair, 'section');
  add(marks, 'h3', 'Placement');
  const done = sessions.filter(s => s.done);
  add(marks, 'p', done.length + ' of ' + sessions.length + ' sessions complete');
  for (const s of done) {
    const attempt = state.attempts[s.id].at(-1);
    add(marks, 'p', s.id + ' · ' + total(attempt) + '/' + s.marks);
  }
  const cross = add(pair, 'section');
  const diagnostic = plan.diagnostic_day1;
  add(cross, 'h3', 'Day-one cross-check');
  add(cross, 'a', 'Open independent diagnostic').href = 'diagnostic.html';
  const attempt = state.attempts[diagnostic.id]?.at(-1);
  if (!attempt) return;
  add(cross, 'p', total(attempt) + '/' + diagnostic.total_marks + ' · independent score');
  for (const strand of new Set(diagnostic.questions.map(q => q.strand))) {
    const questions = diagnostic.questions.filter(q => q.strand === strand);
    const points = questions.reduce((n,q) => n + attempt.answers[q.id].marks, 0);
    const bridges = [...new Set(questions.flatMap(q => q.bridge_ids))];
    add(cross, 'p', strand + ' · ' + points + '/6' + (points < 5 ? ' · Review ' + bridges.join(', ') : ''));
  }
}

function rechecks(cell, row, source, state) {
  function record(id, data) {
    if (update(store => {
      (store.checks[id] ??= []).push({ ...data, timestamp: new Date().toISOString() });
    }, source)) location.reload();
  }
  for (const id of row.pending) {
    const session = id.split('-')[0];
    const q = source.sessions[session].questions.find(item => item.id === id);
    const form = add(cell, 'form');
    add(form, 'p', q.question);
    const points = mark(form, id + ' untimed', q.marks);
    add(form, 'button', 'Save recheck', 'action');
    form.onsubmit = event => {
      event.preventDefault();
      record(id, { marks: points.valueAsNumber, attempt: state.attempts[session].at(-1).timestamp });
    };
  }
  if (row.pending.length) return;
  if (row.transfer) {
    const form = add(cell, 'form');
    add(form, 'p', 'Check from ' + new Date(row.eligibleAt).toLocaleString('en-ZA', { timeZone: plan.meta.timezone }) + ' SAST');
    const solved = input(form, 'I solved a changed version without help.', 'checkbox');
    const explained = input(form, 'I explained why the first step works.', 'checkbox');
    solved.required = explained.required = true;
    const button = add(form, 'button', 'Confirm transfer', 'action');
    button.disabled = Date.now() < row.eligibleAt;
    if (button.disabled) setTimeout(() => { button.disabled = false; }, row.eligibleAt - Date.now());
    form.onsubmit = event => {
      event.preventDefault();
      if (Date.now() >= row.eligibleAt && solved.checked && explained.checked) {
        record(row.id, { evidence: row.evidence, solved: true, explained: true });
      }
    };
  }
  if (row.bridgeFirst || row.percent < 65 || row.repairs.length) {
    const form = add(cell, 'form');
    const bridge = row.bridgeFirst;
    if (bridge) {
      const previous = state.checks[row.id]?.findLast(c => c.evidence === row.evidence && c.bridge != null);
      if (previous) add(form, 'p', 'Bridge · ' + previous.bridge + '/5');
    }
    const points = mark(form, bridge ? 'Bridge score' : 'Different example without hints', 5);
    add(form, 'button', bridge ? 'Save bridge' : 'Save retest', 'action');
    form.onsubmit = event => {
      event.preventDefault();
      record(row.id, { evidence: row.evidence, [bridge ? 'bridge' : 'retest']: points.valueAsNumber });
    };
    if (row.retest != null) add(cell, 'p', 'Retest ' + row.retest + '/5 · ' +
      (row.retest < 4 ? 'Last chance T4W05' : 'Passed'));
  }
}

function results(source, state, sessions) {
  const section = add(root, 'section');
  section.id = 'result';
  add(section, 'h2', 'Placement Result');
  comparison(section, state, sessions);
  add(section, 'p', 'The latest completed attempt sets your plan. Raw scores above include unseen items. Below, U counts as zero and T needs an untimed recheck. A week appears once all its questions are marked.');
  if (!Object.keys(state.rows).length) return;
  add(section, 'p', 'Limit extra repair to 60 minutes per week. Retest without hints on a different five-part example. Below 4/5, take shortfalls to catch-up in week order, earliest blocking skill first. Keep B11 in T1W10. Use T4W05 for a final failed retest.');
  const table = add(section, 'table');
  const header = add(add(table, 'thead'), 'tr');
  const columns = ['Week', 'Topic', 'Score', 'Band', 'Action', 'Bridges', 'Repair', 'Time'];
  for (const name of columns) add(header, 'th', name);
  const body = add(table, 'tbody');
  for (const row of Object.values(state.rows)) {
    const tr = add(body, 'tr');
    tr.id = row.id;
    const cells = columns.map(name => {
      const td = add(tr, 'td');
      td.dataset.label = name;
      return td;
    });
    const [week, topic, percent, band, action, bridges, repair, minutes] = cells;
    add(week, 'a', row.id).href = 'week.html?id=' + row.id;
    const subject = getWeek(row.id);
    topic.textContent = subject.topic + ' · ' + subject.subtopic;
    percent.textContent = row.earned + '/' + row.max + ' · ' + row.percent + '%';
    add(band, 'strong', row.band);
    if (row.weak) add(band, 'span', 'Weak evidence · one question', 'badge');
    action.textContent = row.action;
    rechecks(action, row, source, state);
    for (const id of row.bridge) {
      add(bridges, 'a', id).href = 'week.html?id=' + getBridge(id).week_id + '#' + id;
    }
    repair.textContent = row.repair;
    for (const text of row.repairs) add(repair, 'p', text);
    add(repair, 'p', 'Catch-up ' + row.catchup + ' · Recheck ' + row.revision);
    minutes.textContent = timeLabel(row);
  }
}

function overview(source, sessions) {
  const state = progress();
  add(root, 'h1', 'Placement');
  add(root, 'a', 'View Placement Result ↓').href = '#result';
  lateNote(root, sessions, plan.originalStart);
  const grid = add(root, 'div', '', 'sittings');
  for (const session of sessions) {
    const { id, status, date } = session;
    const card = add(grid, 'section');
    add(card, 'small', status);
    add(card, 'h2', id + ' · ' + date);
    const attempts = state.attempts[id] || [];
    add(card, 'p', attempts.length ? total(attempts.at(-1)) + '/' + session.marks : 'No score yet');
    if (attempts.length > 1) add(card, 'p', 'First attempt · ' + total(attempts[0]) + '/' + session.marks);
    const text = state.drafts[id] ? 'Resume' : attempts.length ? 'Review or retry' : 'Start or enter marks';
    add(card, 'a', text, 'entry').href = 'placement-session.html?id=' + id;
    const form = add(card, 'form');
    const field = input(form, 'Move ' + id, 'date', date);
    add(form, 'button', 'Save date', 'action');
    form.onsubmit = event => {
      event.preventDefault();
      if (update(store => { (store.moves ??= {})[id] = field.value; })) location.reload();
    };
  }
  results(source, state, sessions);
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

try {
  const [, response] = await Promise.all([loadPlan(), fetch('./data/content/placement.json')]);
  if (!response.ok) throw Error('Placement data unavailable');
  const source = await response.json();
  const day = today(plan.meta.timezone);
  const sessions = schedule(source, day);
  root.replaceChildren();
  if (root.dataset.page === 'placement') overview(source, sessions);
  else if (root.dataset.page === 'diagnostic') {
    const diagnostic = plan.diagnostic_day1;
    sessionPage(root, source, { ...diagnostic, marks: diagnostic.total_marks }, day, true);
  } else {
    const id = new URLSearchParams(location.search).get('id');
    const session = sessions.find(s => s.id === id);
    if (session) sessionPage(root, source, session, day);
    else add(root, 'p', 'Session not found. Choose D1 to D9 from Placement.');
  }
} catch (error) {
  console.error(error);
  root.textContent = 'We couldn’t load placement. Check your connection and refresh to try again.';
}
