// No DOM or storage here. Each decision can be reproduced from the attempt history.
export function score(answer) {
  return answer.u ? 0 : answer.marks;
}

export function buildPlan(source, state) {
  const responses = {};
  for (const [id, session] of Object.entries(source.sessions)) {
    const attempt = state.attempts[id]?.at(-1);
    if (!attempt) continue;
    for (const q of session.questions) {
      const answer = attempt.answers[q.id];
      const check = state.checks[q.id]?.at(-1);
      const checked = answer.t && check?.attempt === attempt.timestamp;
      responses[q.id] = {
        ...q, ...answer, max: q.marks,
        marks: checked ? check.marks : answer.marks,
        pending: answer.t && !checked,
        evidence: checked ? check.timestamp : attempt.timestamp
      };
    }
  }

  const rows = {};
  for (const [id, mapping] of Object.entries(source.weeks)) {
    const items = mapping.questions.map(q => responses[q]);
    if (!items.every(Boolean)) continue;
    const earned = items.reduce((n, q) => n + score(q), 0);
    const max = 4 * items.length;
    const percent = 100 * earned / max;
    const pending = items.filter(q => q.pending).map(q => q.id);
    const zeros = items.filter(q => q.grade < 12 && !q.u && !q.pending && !score(q));
    const weak = items.length === 1;
    const evidence = items.map(q => q.evidence).join('|');
    const checks = state.checks[id]?.filter(c => c.evidence === evidence) ?? [];
    const eligibleAt = Math.max(...items.map(q => Date.parse(q.evidence))) + 86400000;
    const transfer = percent >= 85 && !weak;
    const confirmed = checks.some(c => c.solved && c.explained && Date.parse(c.timestamp) >= eligibleAt);
    const lost = items.filter(q => score(q) < q.max);
    const bridgeFirst = percent < 40 && lost.every(q => q.grade === 12 && q.u);
    const passed = checks.some(c => c.bridge >= 4);
    let band, action, minutes = 0;
    if (pending.length) {
      band = 'Decision pending';
      action = 'Recheck untimed before deciding · ' + pending.join(', ');
    } else if (transfer && confirmed) {
      band = 'SKIP INTRO';
      action = 'Do 30 minutes of fresh questions. Keep all quizzes and assessments.';
      minutes = -60;
    } else if (percent >= 65) {
      band = 'QUICK REVISE';
      action = 'Rebuild the rule for 15 minutes. Spend 30 minutes solving two variations.';
      if (transfer) action += ' Provisional SKIP INTRO only after the 24-hour check.';
      minutes = -45;
    } else if (percent >= 40 || (bridgeFirst && passed)) {
      band = 'FULL LESSON';
      action = 'Keep 90 minutes. Use the bridge for the first 20 and correct the first failed step.';
    } else {
      band = 'REBUILD FROM BASICS';
      action = 'Add 30 minutes for the bridge and 30 for the named repair. Replace duplicate Tuesday and Wednesday exercises if needed.';
      if (bridgeFirst) action += ' Try the bridge first. At 4/5 or better, switch to FULL LESSON.';
      minutes = 60;
    }
    const repairs = zeros.map(q => q.id + ' · ' + q.caps_topic + ' — ' + q.question);
    if (repairs.length) action += ' Repair the earlier-grade skill even if the average is high.';
    rows[id] = { ...mapping, id, earned, max, percent, band, action, minutes, repairs,
      weak, pending, evidence, eligibleAt, transfer: transfer && !confirmed,
      bridgeFirst: bridgeFirst && !passed, retest: checks.findLast(c => c.retest != null)?.retest };
  }

  const ordered = Object.values(rows).sort((a, b) => a.id.localeCompare(b.id));
  for (const [i, row] of ordered.entries()) {
    if (row.minutes < 0) {
      const target = ordered.slice(i + 1).find(r => r.percent < 65 || r.repairs.length);
      row.action += ' Preview ' + (target?.id || 'the next weak topic') + '. Never bank this time.';
    }
  }
  return rows;
}

export function timeLabel(row) {
  if (!row.minutes) return row.pending.length ? 'Pending' : 'No change';
  return Math.abs(row.minutes) + (row.minutes > 0 ? ' min added' : ' min released');
}

export function followUps(rows, week) {
  const tasks = [];
  if (week === 'T1W10') tasks.push('Keep B11 in this catch-up week.');
  for (const row of Object.values(rows).sort((a, b) => a.id.localeCompare(b.id))) {
    if (row.pending.length) continue;
    const weak = row.percent < 65 || row.repairs.length;
    if (row.catchup === week && weak && !(row.retest >= 4)) {
      tasks.push('If still short, repair ' + row.id + ' · ' + row.repair);
    }
    if (row.revision === week) tasks.push('Recheck ' + row.id + ' · ' + row.repair);
    if (week === 'T4W05' && row.retest < 4) tasks.push('Last chance · ' + row.id + ' · ' + row.repair);
  }
  return tasks;
}
