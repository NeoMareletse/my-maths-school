import { weekAction } from './placement-store.js';
import { today } from "./preferences.js";
import { loadPlan, plan, getWeek, getWeekForDate, getTopic, getAssessment, getQuiz, getBridge } from './data.js';

const root = document.querySelector('#plan');
const weekUrl = week => 'week.html?id=' + encodeURIComponent(week.id);

function add(parent, tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  parent.append(node);
  return node;
}

function dateLabel(date) {
  if (!date) return 'Date pending';
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day, 12).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric'
  });
}

function taskName(id) {
  const assessment = getAssessment(id);
  if (!assessment) return 'Quiz ' + id;
  const kind = assessment.kind.replaceAll('_', ' ');
  return kind === id.toLowerCase() ? id : id + ' · ' + kind;
}

function home() {
  document.querySelector('#year').textContent = plan.meta.exam_year + ' year plan';
  const current = getWeekForDate(today(plan.meta.timezone));
  let section;
  for (const week of plan.weeks) {
    if (week.week === 1) {
      section = add(root, 'section');
      add(section, 'small', 'Term ' + week.term);
      add(section, 'h3', week.term_title);
    }
    const row = add(section, 'a', '', 'week-row');
    row.href = weekUrl(week);
    row.id = week.id;
    const when = add(row, 'span');
    add(when, 'small', week.id);
    add(when, 'time', dateLabel(week.start)).dateTime = week.start;
    if (current === week) {
      row.setAttribute('aria-current', 'date');
      add(when, 'strong', 'This week');
    }
    const subject = add(row, 'span');
    add(subject, 'strong', week.topic);
    add(subject, 'span', week.subtopic);
    const chips = add(row, 'span', '', 'chips');
    for (const id of week.assessment_ids) {
      add(chips, 'span', taskName(id), getQuiz(id) ? 'quiz' : 'test');
    }
  }
}

function topicRow(parent, topic, marks) {
  const row = add(parent, 'div', '', 'weight');
  add(row, 'span', topic.code + ' · ' + topic.topic);
  add(row, 'strong', marks + ' marks');
}

function topics() {
  add(root, 'h1', 'Topic overview');
  for (const paper of new Set(plan.topics.map(t => t.paper))) {
    const group = plan.topics.filter(t => t.paper === paper);
    const total = group.reduce((sum, t) => sum + t.marks, 0);
    const card = add(root, 'section');
    add(card, 'h2', 'Paper ' + paper + ' · ' + total + ' marks');
    for (const topic of group) topicRow(card, topic, topic.marks);
  }
}

function weekView() {
  const week = getWeek(new URLSearchParams(location.search).get('id'));
  if (!week) {
    add(root, 'p', 'Week not found. Choose a week from the year plan.');
    return;
  }
  document.title = week.id + ' · ' + week.topic + ' · My Maths School';
  document.querySelector('nav a').href += '#' + week.id;
  const card = add(root, 'article');
  add(card, 'small', week.id + ' · ' + dateLabel(week.start) + ' · ' + week.lessons + ' lessons');
  add(card, 'h1', week.topic);
  add(card, 'p', week.subtopic);
  weekAction(card, week.id);
  const links = add(card, 'nav');
  add(links, 'a', 'Open lesson').href = 'lesson.html?id=' + week.id;
  if (week.term !== 4 || week.week <= 5) {
    add(links, 'a', 'Guided session →').href = 'session.html?week=' + week.id;
  }
  add(card, 'h2', 'CAPS content');
  add(card, 'p', week.content);
  add(card, 'h2', 'Topic weights');
  add(card, 'p', 'These marks cover the whole topic across all weeks on its paper.');
  for (const [code, marks] of Object.entries(week.topic_weights)) {
    topicRow(card, getTopic(code), marks);
  }

  if (week.bridge_ids.length) add(card, 'h2', 'Bridge checks');
  for (const id of week.bridge_ids) {
    const bridge = getBridge(id);
    const block = add(card, 'section');
    block.id = id;
    add(block, 'a', id + ' · ' + bridge.prerequisite).href = '#' + id;
    add(block, 'p', 'Five-mark check · ' + bridge.minutes + ' minutes');
    add(block, 'p', bridge.five_mark_check);
  }

  add(card, 'h2', 'Assessments');
  for (const id of week.assessment_ids) {
    const task = getQuiz(id) ?? getAssessment(id);
    const block = add(card, 'section');
    block.id = id;
    add(block, 'a', taskName(id)).href = '#' + id;
    const date = task.date_status === 'pending' ? 'Date pending' : dateLabel(task.date);
    add(block, 'p', date + ' · ' + task.marks + ' marks · ' + task.minutes + ' minutes');
    add(block, 'strong', task.move_on_at == null ? 'No move-on threshold' :
      'Move on at ' + task.move_on_at + '/' + task.marks);
  }

  const nav = add(root, 'nav');
  const index = plan.weeks.indexOf(week);
  const previous = plan.weeks[index - 1];
  const next = plan.weeks[index + 1];
  if (previous) add(nav, 'a', '← Previous · ' + previous.id).href = weekUrl(previous);
  if (next) add(nav, 'a', 'Next · ' + next.id + ' →').href = weekUrl(next);
}

try {
  await loadPlan();
  root.replaceChildren();
  const views = { home, topics, week: weekView };
  views[root.dataset.view]();
  const anchor = document.getElementById(location.hash.slice(1));
  anchor?.scrollIntoView();
} catch (error) {
  console.error(error);
  root.textContent = 'We couldn’t load the year plan. Refresh to try again. If you’re running locally, use the static server described in the README.';
}
