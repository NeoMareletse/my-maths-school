import { records } from './study-store.js';
import { add } from './placement-ui.js';

function reports() {
  const latest = new Map(records('videoFeedback').map(row => [row.id, row]));
  const panel = document.querySelector('#broken');
  const list = panel.querySelector('div');
  list.replaceChildren();
  for (const row of latest.values()) {
    if (row.status !== 'broken') continue;
    add(list, 'a', row.week + ' · ' + row.title, 'entry').href =
      'lesson.html?id=' + encodeURIComponent(row.week) + '#resources';
  }
  panel.hidden = !list.childElementCount;
}

reports();
window.addEventListener('backup-merged', reports);
window.addEventListener('storage', reports);
