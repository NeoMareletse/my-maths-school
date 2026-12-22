export function add(parent, tag, text = '', cls = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = cls;
  parent.append(el);
  return el;
}

export function button(parent, text, click) {
  const el = add(parent, 'button', text, 'action');
  el.type = 'button';
  el.onclick = click;
  return el;
}

export function input(parent, label, type, value) {
  const wrap = add(parent, 'label', label);
  const el = add(wrap, 'input');
  el.type = type;
  if (type === 'checkbox') el.checked = !!value;
  else {
    el.value = value ?? '';
    el.required = true;
  }
  return el;
}

export function mark(parent, label, max, value) {
  const field = input(parent, label + ' / ' + max, 'number', value);
  field.min = 0;
  field.max = max;
  return field;
}

export function total(attempt) {
  return Object.values(attempt.answers).reduce((sum, answer) => sum + answer.marks, 0);
}

export function history(parent, attempts, max) {
  for (const [i, a] of attempts.entries()) {
    const panel = add(parent, 'details');
    add(panel, 'summary', (i ? 'Attempt ' + (i + 1) : 'First attempt') +
      ' · ' + a.date + ' · ' + total(a) + '/' + max);
    add(panel, 'p', 'Saved ' + new Date(a.timestamp).toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg' }) + ' SAST');
    for (const [id, answer] of Object.entries(a.answers)) {
      add(panel, 'p', id + ' · ' + answer.marks + (answer.u ? ' U' : '') + (answer.t ? ' T' : ''));
    }
    if (a.repair) add(panel, 'p', 'Repair · ' + a.repair);
  }
}
