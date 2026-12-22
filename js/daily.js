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
  const offset = daysBetween(base, values.start || plan.originalStart);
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

function settings() {
  const fields = form.elements;
  const saved = document.querySelector('#saved');
  for (const name of ['start', 'debug', 'paper1', 'paper2']) {
    fields[name].value = preferences[name] || '';
  }
  fields.short.checked = Boolean(preferences.short);
  function preview() {
    saved.textContent = '';
    const values = Object.fromEntries(new FormData(form));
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
      saved.textContent = 'Settings saved on this device.';
    } catch {
      saved.textContent = 'Couldn’t save settings. Check that browser storage is available.';
    }
  };
  form.querySelector('button').disabled = false;
  preview();
}

function placement(card, day, sessions) {
  const dates = Object.entries(sessions);
  const next = dates.find(([, session]) => session.date >= day);
  if (next) {
    const [id, session] = next;
    const gap = daysBetween(day, session.date);
    add(card, 'h1', 'Placement · ' + id);
    add(card, 'p', gap ? 'In ' + gap + (gap === 1 ? ' day' : ' days') : 'Due today');
    add(card, 'h2', label(session.date));
    add(card, 'p', session.minutes + ' minutes · ' + session.marks + ' marks');
    if (!gap) {
      add(card, 'button', 'Start', 'action').disabled = true;
      add(card, 'p', 'Online sessions open in Stage 3.');
      add(card, 'a', 'Open the paper version').href = 'docs/chatgpt-originals/01_Placement.html#' + id;
    }
  } else {
    const gap = daysBetween(day, plan.meta.plan_start);
    add(card, 'h1', 'Year plan starts in ' + gap + (gap === 1 ? ' day' : ' days'));
    add(card, 'p', label(plan.meta.plan_start));
  }
  add(card, 'h2', 'Placement calendar');
  const strip = add(card, 'div', '', 'strip');
  for (const [id, session] of dates) {
    const state = session.date < day ? 'Done' : session.date === day ? 'Due' : 'Upcoming';
    const item = add(strip, 'div', '', state.toLowerCase());
    add(item, 'strong', id);
    add(item, 'span', state);
  }
  add(card, 'p', 'Done means the scheduled date has passed. Results are not tracked here.', 'caption');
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
    content('study_system'), before ? content('placement') : null
  ]);
  daily.replaceChildren();
  const card = add(daily, 'article');
  add(card, 'small', 'Today · ' + weekday(day) + ' · ' + label(day));
  if (before) placement(card, day, calendar.sessions);
  else if (week) studyDay(card, day, week);
  else add(card, 'h1', 'End of plan');
  if (week || before) routine(system.session);
  examWarnings(preferences);
}

try {
  await loadPlan();
  if (form) settings();
  else await showToday();
} catch (error) {
  console.error(error);
  (daily || warnings).textContent = 'We couldn’t load your schedule. Check your connection and refresh to try again.';
}
