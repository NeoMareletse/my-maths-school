// Round cumulative boundaries so individual stage suggestions sum to the exact budget.
export function sessionTiming(stages, short, placement) {
  const key = short ? 'short_minutes' : 'minutes';
  const base = stages.reduce((sum, stage) => sum + stage[key], 0);
  const full = stages.reduce((sum, stage) => sum + stage.minutes, 0);
  const adjustment = placement?.minutes ?? 0;
  const total = Math.min(base, full + Math.min(0, adjustment));
  const extra = Math.max(0, adjustment);
  let elapsed = 0;
  const minutes = stages.map(stage => {
    const start = Math.round(elapsed * total / base);
    elapsed += stage[key];
    return Math.round(elapsed * total / base) - start;
  });
  return { minutes, total, extra };
}
