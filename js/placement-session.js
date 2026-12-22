import { add, button, input, mark, history } from './placement-ui.js';
import { progress, update } from './placement-store.js';
import { score } from './placement-rules.js';

export function sessionPage(root, source, session, day, baseline = false) {
  const { id, questions } = session;
  const state = progress();
  const attempts = state.attempts[id] || [];
  let draft = state.drafts[id];
  let timer;
  const card = add(root, 'article');
  const work = add(card, 'div');
  if (!draft) history(card, attempts, session.marks);

  function persist() {
    return update(store => {
      const current = store.drafts[id];
      if (current && current.started !== draft.started) throw Error('Another sitting is open');
      if ((store.attempts[id]?.length || 0) !== attempts.length) throw Error('Stale attempt');
      store.drafts[id] = draft;
    });
  }

  function start(paper) {
    card.querySelectorAll('details').forEach(panel => panel.remove());
    draft = { started: Date.now(), date: day, paper, phase: paper ? 'paper' : 'write',
      answers: Object.fromEntries(questions.map(q => [q.id, { lines: [] }])) };
    advance(draft.phase);
  }

  function advance(phase) {
    clearInterval(timer);
    draft.phase = phase;
    const minutes = { write: baseline ? session.minutes : 32, mark: 10, repair: 3 }[phase];
    draft.until = minutes && !draft.paper && !(baseline && phase === 'mark')
      ? Date.now() + minutes * 60000 : null;
    if (persist()) render();
  }

  function countdown() {
    const clock = add(work, 'strong', '', 'clock');
    function tick() {
      const remaining = Math.max(0, Math.ceil((draft.until - Date.now()) / 1000));
      clock.textContent = Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0');
      if (!remaining) {
        clearInterval(timer);
        clock.textContent = 'Time is up. Finish this phase before continuing.';
      }
    }
    timer = setInterval(tick, 500);
    tick();
  }

  function finish(repair = '') {
    const saved = update(store => {
      const list = store.attempts[id] ??= [];
      if (store.drafts[id]?.started !== draft.started || list.length !== attempts.length) {
        throw Error('Attempt already saved');
      }
      list.push({ ...draft, timestamp: new Date().toISOString(), repair });
      delete store.drafts[id];
    }, source);
    if (saved) location.replace('placement.html#result');
  }

  function flags(box, answer) {
    for (const [key, text] of [['u', 'U · Unseen'], ['t', 'T · Time pressure']]) {
      const field = input(box, text, 'checkbox', answer[key]);
      field.onchange = () => { answer[key] = field.checked; persist(); };
    }
  }

  function repair(form) {
    add(form, 'h2', 'Phase 3 · Choose one repair');
    const failed = questions.filter(q => score(draft.answers[q.id]) < q.marks);
    for (const q of questions) {
      const box = add(form, 'section');
      add(box, 'strong', q.id + ' · ' + draft.answers[q.id].marks + '/' + q.marks);
      add(box, 'p', q.question);
      add(box, 'p', 'Common wrong answer · ' + q.common_wrong);
      add(box, 'p', 'Possible cause · ' + q.possible_cause);
      if (failed.includes(q)) {
        const radio = input(box, 'Repair · ' + source.weeks[q.week_id].repair, 'radio', q.id);
        radio.name = 'repair';
        radio.checked = draft.choice === q.id;
        radio.onchange = () => { draft.choice = q.id; persist(); };
      }
    }
    if (!failed.length) add(form, 'p', 'Full marks. No repair needed.');
    add(form, 'button', 'Save attempt', 'action');
    form.onsubmit = event => {
      event.preventDefault();
      const q = failed.find(item => item.id === draft.choice);
      if (!failed.length || q) finish(q ? q.id + ' · ' + source.weeks[q.week_id].repair : '');
    };
  }

  function render() {
    work.replaceChildren();
    add(work, 'small', baseline ? 'Independent cross-check' : session.date + ' · ' + session.minutes + ' minutes · ' + session.marks + ' marks');
    add(work, 'h1', baseline ? session.title : 'Placement · ' + id);
    window.scrollTo(0, 0);
    if (!draft || draft.phase === 'write') {
      const instructions = baseline ? session.rules.join(' ') : source.instructions.replace(/Your \d{4} mark[^.]*\./, '');
      add(work, 'p', instructions);
    }
    if (!draft) {
      button(work, attempts.length ? 'Start another attempt' : 'Start', () => start(false));
      if (!baseline) button(work, 'Enter paper marks', () => start(true));
      return;
    }
    const phase = draft.phase;
    if (phase === 'write' || phase === 'paper') {
      button(work, 'Discard draft', () => {
        if (!confirm('Discard this unfinished draft? Saved attempts will be kept.')) return;
        if (update(store => {
          if (store.drafts[id]?.started === draft.started) delete store.drafts[id];
        })) location.reload();
      });
    }
    if (draft.until) countdown();
    const form = add(work, 'form');
    if (phase === 'repair') return repair(form);
    const writing = phase === 'write';
    const paper = phase === 'paper';
    add(form, 'h2', writing ? 'Phase 1 · Work on paper' : paper ? 'Paper marks' : 'Phase 2 · Mark your work');
    if (paper) {
      const date = input(form, 'Date written', 'date', draft.date);
      date.oninput = () => { draft.date = date.value; persist(); };
    } else if (!writing) {
      add(form, 'p', baseline ? 'Give 1 for a valid method and 2 for a valid method and correct answer.' :
        'Tick each demonstrated line for one mark. Accept equally sound methods. No credit for copied or guessed work.');
    }
    for (const q of questions) {
      const answer = draft.answers[q.id];
      const box = add(form, 'section');
      add(box, 'small', q.id + ' · ' + (q.caps_topic || q.strand) + ' · ' + q.marks + ' marks');
      add(box, 'p', q.question || q.prompt);
      if (!baseline && (writing || paper)) flags(box, answer);
      if (writing) continue;
      if (baseline || paper) {
        if (baseline) add(box, 'p', 'Answer · ' + q.answer);
        const field = mark(box, 'Marks', q.marks, answer.marks);
        field.oninput = () => { answer.marks = field.value === '' ? null : field.valueAsNumber; persist(); };
      } else {
        answer.marks ??= 0;
        q.memo.forEach((line, i) => {
          const field = input(box, line.step, 'checkbox', answer.lines.includes(i));
          field.onchange = () => {
            answer.lines = [...box.querySelectorAll('input')].flatMap((el, j) => el.checked ? [j] : []);
            answer.marks = answer.lines.length;
            persist();
          };
        });
      }
    }
    add(form, 'button', writing ? 'Finish writing and reveal memo' : baseline ? 'Save cross-check' : 'Finish marking', 'action');
    form.onsubmit = event => {
      event.preventDefault();
      if (writing) advance('mark');
      else if (baseline) finish();
      else advance('repair');
    };
  }
  render();
}
