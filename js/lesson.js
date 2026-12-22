import { add, button } from './placement-ui.js';
import { records, save } from './study-store.js';

function example(parent, item) {
  const box = add(parent, 'section');
  add(box, 'small', item.level.replace('_', '-'));
  add(box, 'p', item.question);
  const list = add(box, 'ol');
  list.setAttribute('aria-live', 'polite');
  let index = 0;
  const reveal = button(box, 'Show each step', () => {
    if (index === item.steps.length) {
      list.replaceChildren();
      index = 0;
      reveal.textContent = 'Show each step';
      return;
    }
    add(list, 'li', item.steps[index++]);
    reveal.textContent = index === item.steps.length ? 'Hide steps' :
      'Next step · ' + (index + 1) + ' of ' + item.steps.length;
  });
}

function checks(parent, lesson) {
  add(parent, 'h2', 'Self-checks').id = 'checks';
  add(parent, 'p', 'Try each question on paper before revealing the answer.');
  const history = add(parent, 'div', '', 'history');
  function scores() {
    const results = records('selfChecks').filter(item => item.id === lesson.id);
    history.replaceChildren();
    for (const [i, result] of results.entries()) {
      const when = new Date(result.timestamp).toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg' });
      add(history, 'p', (i ? 'Attempt ' + (i + 1) : 'First attempt') +
        ' · ' + result.score + '/' + lesson.checks.length + ' · ' + when);
    }
  }
  scores();
  const form = add(parent, 'form');
  const feedback = add(parent, 'p');
  feedback.setAttribute('role', 'status');
  const fields = lesson.checks.map((check, i) => {
    const box = add(form, 'fieldset');
    add(box, 'legend', (i + 1) + '. ' + check.question);
    const reveal = button(box, 'Show answer', () => {
      reveal.remove();
      add(box, 'p', check.answer, 'answer');
      for (const choice of ['Right', 'Wrong']) {
        const label = add(box, 'label', choice);
        const radio = add(label, 'input');
        radio.type = 'radio';
        radio.name = 'check-' + i;
        radio.value = choice;
        radio.required = true;
      }
    });
    return box;
  });
  const submit = add(form, 'button', 'Save result', 'action');
  submit.disabled = true;
  form.onchange = () => {
    submit.disabled = fields.some(box => !box.querySelector(':checked'));
  };
  form.onsubmit = event => {
    event.preventDefault();
    if (submit.disabled) return;
    const right = fields.map(box => box.querySelector(':checked').value === 'Right');
    const score = right.filter(Boolean).length;
    if (!save('selfChecks', { id: lesson.id, score, right }, feedback)) return;
    for (const field of fields) field.disabled = true;
    submit.remove();
    scores();
    feedback.textContent = 'Saved · ' + score + '/' + right.length + ' correct';
    button(parent, 'Try again', () => {
      location.hash = 'checks';
      location.reload();
    });
  };
}

function external(parent, text, url) {
  const link = add(parent, 'a', text, 'resource');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
}

function resources(parent, data) {
  add(parent, 'h2', 'Resources').id = 'resources';
  add(parent, 'p', data.tip);
  for (const video of data.videos) {
    const box = add(parent, 'section');
    add(box, 'strong', video.channel);
    external(box, video.title, video.url);
    const badge = add(box, 'span', '', 'badge');
    badge.setAttribute('role', 'status');
    const useful = button(box, 'Works / useful', () => rate('useful'));
    const broken = button(box, 'Report broken', () => rate('broken'));
    function display(status) {
      useful.disabled = status === 'useful';
      broken.disabled = status === 'broken';
      badge.textContent = useful.disabled ? 'Marked useful' :
        broken.disabled ? 'Reported broken · not yet checked' : 'Not yet checked';
    }
    function rate(status) {
      const row = { id: video.url, week: data.id, title: video.title, status };
      if (save('videoFeedback', row, badge)) display(status);
    }
    display(records('videoFeedback').findLast(row => row.id === video.url)?.status);
  }
  add(parent, 'h3', 'Reading');
  add(parent, 'p', data.reading_note);
  for (const item of data.reading) external(parent, item.label, item.url);
  add(parent, 'h2', 'DBE practice list').id = 'practice';
  for (const item of data.practice) {
    external(parent, item.exam + ' · Paper ' + item.paper + ' · Question ' + item.question + ' (PDF)', item.url);
  }
}

export function lessonView(parent, lesson, links) {
  add(parent, 'a', 'Start guided session →', 'action').href = 'session.html?week=' + lesson.id;
  add(parent, 'h2', 'Big idea');
  add(parent, 'p', lesson.big_idea);
  add(parent, 'h2', 'Analogy');
  add(parent, 'p', lesson.analogy);
  add(parent, 'h3', 'Where it breaks');
  add(parent, 'p', lesson.analogy_limit);
  add(parent, 'h2', 'What earns marks');
  add(parent, 'p', lesson.what_earns_marks);
  add(parent, 'h2', 'Worked examples').id = 'examples';
  add(parent, 'p', 'Try the question first. Predict the next line before showing it.');
  for (const item of lesson.examples) example(parent, item);
  add(parent, 'h2', 'Three slips');
  for (const item of lesson.slips) {
    const box = add(parent, 'section');
    add(box, 'strong', item.slip);
    add(box, 'p', item.fix);
  }
  checks(parent, lesson);
  resources(parent, links);
}
