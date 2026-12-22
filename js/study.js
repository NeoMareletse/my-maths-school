import { add } from './placement-ui.js';
import { progress, weekAction } from './placement-store.js';
import { lessonView } from './lesson.js';
import { sessionView } from './session.js';

const root = document.querySelector('#study');
const running = root.dataset.view === 'session';
const id = new URLSearchParams(location.search).get(running ? 'week' : 'id');

async function content(name) {
  const response = await fetch('./data/content/' + name + '.json');
  if (!response.ok) throw Error('Could not load ' + name);
  return response.json();
}

async function show() {
  const [lessons, data] = await Promise.all([
    content('lessons'), content(running ? 'study_system' : 'resources')
  ]);
  const lesson = Object.hasOwn(lessons, id) && lessons[id];
  if (!lesson && !/^T4W(0[6-9]|10)$/.test(id)) {
    root.textContent = 'Week not found. Choose a week from the year plan.';
    return;
  }
  const week = document.querySelector('#week-link');
  week.href = 'week.html?id=' + id;
  week.textContent = id + ' overview';
  root.replaceChildren();
  add(root, 'small', id + (running ? ' · Guided session' : ' · Lesson'));
  if (!lesson) {
    add(root, 'h1', 'Taper weeks: no new lessons');
    return;
  }
  document.title = lesson.title + ' · ' + document.title;
  add(root, 'h1', lesson.title);
  weekAction(root, id);
  if (running) sessionView(root, lesson, data.session, progress().rows[id]);
  else lessonView(root, lesson, data[id]);
  if (window.renderMathInElement && window.katex) {
    renderMathInElement(root, { delimiters: [
      { left: '\\(', right: '\\)', display: false },
      { left: '\\[', right: '\\]', display: true }
    ] });
  }
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

show().catch(error => {
  console.error(error);
  root.textContent = 'We couldn’t load this study material. Check your connection and refresh to try again.';
});
