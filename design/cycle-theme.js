// Menufi phase colours (Phase 2). The old red → purple → pink engine is gone:
// each phase has one signal colour (design/tokens.css, --ph-*). This file only
// works out which phase a cycle day is in and points the "today" tokens at it.
// cycleTheme / applyCycleTheme keep their names so existing callers work.
function cyclePhaseName(day, cycleLen, ovuDay) {
  let period = 5;
  try { if (typeof cycleSettings === 'function') period = cycleSettings().period || 5; } catch {}
  if (day <= period) return 'period';
  if (day >= ovuDay - 1 && day <= ovuDay + 1) return 'ovulation';
  if (day < ovuDay - 1) return 'follicular';
  return 'pms';
}
function cycleTheme(day, cycleLen, ovuDay) {
  const ph = cyclePhaseName(day, cycleLen, ovuDay);
  return {
    '--cy-accent': `var(--ph-${ph})`,   // dots and mood faces for that day
    '--ph-now': `var(--ph-${ph})`,
    '--ph-now-rgb': `var(--ph-${ph}-rgb)`,
    '--ph-now-core': `var(--ph-${ph}-core)`,
  };
}
function applyCycleTheme(el, day, cycleLen, ovuDay) {
  const t = cycleTheme(day, cycleLen, ovuDay);
  ['--ph-now', '--ph-now-rgb', '--ph-now-core'].forEach(k => el.style.setProperty(k, t[k]));
}
