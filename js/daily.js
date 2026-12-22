import { schedule, lateNote, weekAction } from './placement-store.js';
import { loadPlan, plan, getWeekForDate, getAssessment, getQuiz, getBridge } from './data.js';
import { preferences, savePreferences, today, noon, shift, daysBetween } from './preferences.js';

const daily = document.querySelector('#daily');
const form = document.querySelector('#settings');
const warnings = document.querySelector('#warnings');
const format = (date, options) => new Intl.DateTimeFormat('en-GB', {
  timeZone: plan.meta.timezone, ...options
}).format(noon(date));
const label = date => format(date, { dateStyle: 'long' });
const weekday = date => format(date, { weekday: 'long' });

function add(parent, tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  parent.append(node);
  return node;
}

async function content(name) {
  const response = await fetch('./data/content/' + name + '.json');
  if (!response.ok) throw new Error('Cannot load ' + name);
  return response.json();
}

function examWarnings(values) {
  warnings.replaceChildren();
  const base = plan.meta.plan_start;
  const offset = daysBetween(base, plan.originalStart);
  const end = shift(plan.weeks.at(-1).start, offset + 6);
  if (values.paper1 && daysBetween(end, values.paper1) < 7) {
    add(warnings, 'p', 'Term 4 ends on ' + label(end) + '. Finish at least 7 days before Paper 1.');
  }
  for (const mock of plan.assessments.filter(task => task.kind === 'rehearsal')) {
    const exam = values['paper' + mock.paper];
    if (!exam || !mock.date) continue;
    const rehearsal = shift(mock.date, offset);
    if (daysBetween(rehearsal, exam) < 14) {
      add(warnings, 'p', 'Paper ' + mock.paper + ' rehearsal on ' + label(rehearsal) +
        ' is too late. Rehearse at least 14 days before the exam.');
    }
  }
}

function settings(source) {
  const first = source.sessions.D1.date;
  const fields = form.elements;
  const saved = document.querySelector('#saved');
  for (const name of ['start', 'debug', 'paper1', 'paper2']) {
    fields[name].value = preferences[name] || '';
  }
  fields.placementStart.value = preferences.placementStart || first;
  fields.short.checked = Boolean(preferences.short);
  function preview() {
    saved.textContent = '';
    const values = Object.fromEntries(new FormData(form));
    if (!preferences.placementStart && values.placementStart === first) delete values.placementStart;
    values.short = fields.short.checked;
    const valid = !values.start || weekday(values.start) === 'Monday';
    fields.start.setCustomValidity(valid ? '' : 'Choose a Monday for the first week.');
    if (valid) examWarnings(values);
    return values;
  }
  form.oninput = preview;
  form.onsubmit = event => {
    event.preventDefault();
    const values = preview();
    if (!form.reportValidity()) return;
    try {
      savePreferences(values);
      const note = document.querySelector('#schedule-note') || add(form, 'div');
      note.id = 'schedule-note';
      note.replaceChildren();
      lateNote(note, schedule(source, today(plan.meta.timezone)), plan.originalStart);
      saved.textContent = 'Settings saved on this device.';
    } catch {
      saved.textContent = 'Couldn’t save settings. Check that browser storage is available.';
    }
  };
  form.querySelector('button').disabled = false;
  preview();
}

function placement(card, day, source) {
  const sessions = schedule(source, day);
  const remaining = sessions.filter(s => !s.done).sort((a,b) => a.date.localeCompare(b.date));
  const next = remaining.find(s => s.date >= day) || remaining[0];
  if (next) {
    const gap = daysBetween(day, next.date);
    add(card, 'h2', 'Placement · ' + next.id);
    add(card, 'p', label(next.date) + ' · ' + (gap > 0 ? 'In ' + gap + (gap === 1 ? ' day' : ' days') : next.status));
    add(card, 'p', next.minutes + ' minutes · ' + next.marks + ' marks');
    add(card, 'a', 'Start ' + next.id, 'action').href = 'placement-session.html?id=' + next.id;
  } else {
    add(card, 'a', 'View Placement Result').href = 'placement.html#result';
  }
  const overdue = remaining.filter(s => s.status === 'Overdue');
  if (overdue.length) add(card, 'p', 'Overdue · ' + overdue.map(s => s.id).join(', '));
  lateNote(card, sessions, plan.originalStart);
  const strip = add(card, 'div', '', 'strip');
  for (const session of sessions) {
    const item = add(strip, 'div', '', session.status.toLowerCase());
    add(item, 'a', session.id).href = 'placement-session.html?id=' + session.id;
    add(item, 'span', session.status);
  }
  if (!sessions.some(s => s.date > day) && day < plan.meta.plan_start) {
    add(card, 'p', 'Year plan starts ' + label(plan.meta.plan_start));
  }
}

function studyDay(card, day, week) {
  const session = plan.timetable.find(row => row.day === weekday(day));
  const quiz = week.assessment_ids.map(getQuiz).find(q => q?.date === day);
  add(card, 'h1', session ? session.session + (quiz ? ' and quiz' : '') : 'Free day');
  if (session) {
    add(card, 'small', session.sast + ' SAST');
    add(card, 'p', session.what_to_do);
  }
  const url = 'week.html?id=' + week.id;
  add(card, 'h2', week.topic);
  add(card, 'a', week.id + ' · ' + week.subtopic).href = url;
  weekAction(card, week.id);
  const links = add(card, 'nav');
  add(links, 'a', 'Open lesson').href = 'lesson.html?id=' + week.id;
  if (week.term !== 4 || week.week <= 5) {
    add(links, 'a', 'Guided session →').href = 'session.html?week=' + week.id;
  }
  if (week.bridge_ids.length) add(card, 'h2', 'Bridge checks');
  for (const id of week.bridge_ids) {
    const bridge = getBridge(id);
    add(card, 'a', id + ' · ' + bridge.prerequisite, 'entry').href = url + '#' + id;
  }
  add(card, 'h2', 'This week’s assessments');
  for (const id of week.assessment_ids) {
    const task = getQuiz(id) ?? getAssessment(id);
    const when = !task.date ? 'Pending' : task.date === day ? 'Today' : label(task.date);
    const name = getQuiz(id) ? 'Quiz ' + id : id;
    const link = add(card, 'a', name + ' · ' + when, 'entry');
    link.href = url + '#' + id;
    if (task.date === day) link.setAttribute('aria-current', 'date');
    add(link, 'span', task.minutes + ' minutes · ' + task.marks + ' marks');
  }
}

function routine(stages) {
  const panel = add(daily, 'details');
  add(panel, 'summary', 'How a session works');
  const key = preferences.short ? 'short_minutes' : 'minutes';
  const total = stages.reduce((sum, stage) => sum + stage[key], 0);
  add(panel, 'p', (preferences.short ? 'Short' : 'Full') + ' routine · ' + total + ' minutes');
  for (const stage of stages) {
    add(panel, 'h3', stage.stage + ' · ' + stage[key] + ' min');
    add(panel, 'p', stage.instruction);
  }
}

async function showToday() {
  const day = today(plan.meta.timezone);
  const week = getWeekForDate(day);
  const before = day < plan.meta.plan_start;
  const [system, calendar] = await Promise.all([
    content('study_system'), content('placement')
  ]);
  daily.replaceChildren();
  const card = add(daily, 'article');
  add(card, 'small', 'Today · ' + weekday(day) + ' · ' + label(day));
  if (day === plan.originalStart || day === plan.meta.plan_start) {
    add(card, 'a', 'Day-one diagnostic · independent cross-check', 'entry').href = 'diagnostic.html';
  }
  if (before) {
    add(card, 'h1', 'Placement calendar');
    placement(card, day, calendar);
  }
  else if (week) studyDay(card, day, week);
  else add(card, 'h1', 'End of plan');
  if (week && (week.id === plan.weeks[0].id ||
      schedule(calendar, day).some(s => !s.done && s.date >= plan.originalStart))) {
    placement(add(daily, 'article'), day, calendar);
  }
  if (week || before) routine(system.session);
  examWarnings(preferences);
}

try {
  await loadPlan();
  if (form) {
    const source = await content('placement');
    settings(source);
    window.addEventListener('backup-merged', () => {
      document.querySelector('#schedule-note')?.remove();
      settings(source);
    });
  } else await showToday();
} catch (error) {
  console.error(error);
  (daily || warnings).textContent = 'We couldn’t load your schedule. Check your connection and refresh to try again.';
}
