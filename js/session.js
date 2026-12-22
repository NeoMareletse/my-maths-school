import { add, button } from './placement-ui.js';
import { records, save } from './study-store.js';
import { sessionTiming } from './session-time.js';
import { preferences } from './preferences.js';

export function sessionView(parent, lesson, stages, placement) {
  const { minutes, total, extra } = sessionTiming(stages, preferences.short, placement);
  const lessonUrl = 'lesson.html?id=' + lesson.id;
  const last = records('sessions').at(-1);
  const screen = add(parent, 'section', '', 'stage');
  let interval;
  let index = 0;

  function startTimer(clock, duration) {
    const deadline = Date.now() + duration * 60000;
    function tick() {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      clock.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
      if (!seconds) {
        clearInterval(interval);
        clock.textContent = 'Time’s up';
      }
    }
    interval = setInterval(tick, 250);
    tick();
  }

  function render() {
    clearInterval(interval);
    screen.replaceChildren();
    const stage = stages[index];
    const final = index === stages.length - 1;
    add(screen, 'small', 'Stage ' + (index + 1) + ' of ' + stages.length + ' · ' + total + ' min session');
    const heading = add(screen, 'h2', stage.stage);
    heading.tabIndex = -1;
    if (index) heading.focus();
    const clock = add(screen, 'div', '', 'stage-time');
    clock.setAttribute('role', 'timer');
    startTimer(clock, minutes[index]);
    add(screen, 'strong', minutes[index] + ' minutes suggested');
    if (index === 0 && last) {
      add(screen, 'h3', 'Restart line · ' + last.id);
      add(screen, 'p', last.restart);
    }
    if (extra && !index) {
      add(screen, 'p', 'This week also needs ' + extra + ' minutes of repair outside this session.');
    }
    if (placement?.band === 'SKIP INTRO') {
      add(screen, 'p', 'Use fresh questions. Skip introductory explanations and apply this stage to your own work.');
    }
    add(screen, 'p', stage.instruction);
    const anchors = ['', 'examples', 'resources', 'examples', 'practice', 'checks'];
    if (anchors[index]) {
      const link = add(screen, 'a', 'Open ' + anchors[index] + ' in another tab ↗', 'resource');
      link.href = lessonUrl + '#' + anchors[index];
      link.target = '_blank';
      link.rel = 'noopener';
    }
    if (!final) {
      button(screen, 'Next', () => { index++; render(); });
      return;
    }
    const form = add(screen, 'form');
    const label = add(form, 'label', 'Restart line · one sentence for your next session');
    const field = add(label, 'input');
    field.type = 'text';
    field.required = true;
    field.pattern = '.*\\S.*';
    add(form, 'button', 'Save and finish', 'action');
    const status = add(form, 'p');
    status.setAttribute('role', 'status');
    form.onsubmit = event => {
      event.preventDefault();
      const restart = field.value.trim();
      if (!restart || !save('sessions', { id: lesson.id, restart, minutes }, status)) return;
      clearInterval(interval);
      screen.replaceChildren();
      add(screen, 'h2', 'Session complete');
      add(screen, 'p', 'Restart line saved for your next session.');
      add(screen, 'p', restart);
      add(screen, 'a', 'Return to lesson', 'resource').href = lessonUrl;
    };
  }

  render();
}
