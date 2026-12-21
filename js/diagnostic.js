const test = document.querySelector('#test');
let questions;
let position = 0;
const answers = [];

function add(parent, tag, text = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

async function readData(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error('Could not load ' + path);
  return response.json();
}

function showQuestion() {
  const current = questions[position];
  test.replaceChildren();
  add(test, 'small', 'Question ' + (position + 1) + ' of ' + questions.length + ' · ' + current.topic);
  const progress = add(test, 'progress');
  progress.max = questions.length;
  progress.value = position + 1;
  progress.setAttribute('aria-label', 'Question progress');

  const prompt = add(test, 'h2', current.question);
  prompt.tabIndex = -1;
  prompt.id = 'prompt';
  const group = add(test, 'div');
  group.setAttribute('role', 'radiogroup');
  group.setAttribute('aria-labelledby', prompt.id);
  for (const option of current.options) {
    const label = add(group, 'label');
    const radio = add(label, 'input');
    radio.type = 'radio';
    radio.name = 'answer';
    radio.checked = answers[position] === option;
    add(label, 'span', option);
    radio.onchange = () => {
      answers[position] = option;
      next.disabled = false;
    };
  }

  const nav = add(test, 'nav');
  const back = add(nav, 'button', 'Back');
  back.disabled = position === 0;
  back.onclick = () => {
    position--;
    showQuestion();
  };
  const last = position === questions.length - 1;
  const next = add(nav, 'button', last ? 'See results' : 'Next');
  next.disabled = !answers[position];
  next.onclick = () => {
    if (last) return showResults();
    position++;
    showQuestion();
  };

  renderMathInElement(test, {
    delimiters: [
      { left: '\\(', right: '\\)', display: false },
      { left: '\\[', right: '\\]', display: true }
    ]
  });
  prompt.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function showResults() {
  const topics = {};
  let score = 0;
  questions.forEach(({ topic, correctAnswer }, index) => {
    const entry = topics[topic] ??= { topic, correct: 0, total: 0 };
    entry.total++;
    if (answers[index] === correctAnswer) {
      entry.correct++;
      score++;
    }
  });

  const ranked = Object.values(topics).sort((a, b) => a.correct / a.total - b.correct / b.total);
  const lowest = ranked[0];
  const weakest = ranked.filter(item => item.correct < item.total &&
    item.correct / item.total === lowest.correct / lowest.total);

  test.replaceChildren();
  const heading = add(test, 'h2', 'Your score · ' + score + ' / ' + questions.length);
  heading.tabIndex = -1;
  heading.focus();
  window.scrollTo(0, 0);
  try {
    localStorage.setItem('latestDiagnostic', JSON.stringify({ score, total: questions.length, topics }));
  } catch {
    add(test, 'p', 'Your browser couldn’t save this score.');
  }

  add(test, 'h2', 'Weakest topics');
  add(test, 'p', weakest.length ? weakest.map(item => item.topic).join(', ') : 'Full marks in every topic!');
  add(test, 'a', 'Browse the year plan').href = 'index.html';

  add(test, 'h2', 'Scores by topic');
  for (const item of ranked) {
    const row = add(test, 'div');
    row.className = 'score';
    add(row, 'span', item.topic);
    add(row, 'strong', item.correct + ' / ' + item.total);
  }
}

async function start() {
  try {
    questions = await readData('data/diagnostic.json');
    showQuestion();
  } catch {
    test.textContent = 'We couldn’t load the questions or maths display. Check your connection and refresh to try again.';
  }
}

start();
