// Unit tests for brandDotColor() (brand.js), using the app's real cycle engine from index.html.
// Run: node tests/brand-dot.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const fn = name => {                       // pull one top-level function out of index.html
  const at = html.indexOf(`function ${name}(`); if (at < 0) throw new Error(`${name} not in index.html`);
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { if (html[i] === '{') depth++; else if (html[i] === '}' && --depth === 0) break; }
  return html.slice(at, i + 1);
};
const css = readFileSync('design/tokens.css', 'utf8');
const token = name => (css.match(new RegExp(`${name}:\\s*(#[0-9A-Fa-f]{6})`)) || [])[1] || '';

function run(profile, mode) {
  const store = { mealPlan_cycleStart: profile.cycle && profile.cycle.lastStart };
  const ctx = {
    console, Date, Math, Set, setTimeout: () => 0,
    localStorage: { getItem: k => store[k] ?? null },
    document: { documentElement: { dataset: { mode } }, addEventListener() {}, querySelectorAll: () => [] },
    getComputedStyle: () => ({ getPropertyValue: n => token(n) }),
    EB: { getProfile: () => profile },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(['getCycleStart', 'cycleSettings', 'getCyclePhase', 'getPhaseForDate'].map(fn).join('\n'), ctx);
  vm.runInContext(readFileSync('brand.js', 'utf8'), ctx);
  return ctx;
}

const START = '2027-01-01';                // day 1 of a 28-day cycle, 5-day period
const dayDate = d => { const t = new Date(START + 'T00:00'); t.setDate(t.getDate() + d - 1); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
const tracking = { cycle: { tracks: true, lastStart: START, cycleLength: 28, periodLength: 5 } };
// The app's engine on a 28-day cycle: period 1–5, follicular 6–12, ovulation 13–15, PMS (luteal) 16–28.
const EXPECT = { 1: 'period', 5: 'period', 6: 'follicular', 13: 'ovulation', 14: 'ovulation', 16: 'pms', 17: 'pms', 28: 'pms' };

let pass = 0, fail = 0;
const check = (label, got, want) => { if (got === want) { pass++; console.log(`  ok   ${label}: ${got}`); } else { fail++; console.log(`  FAIL ${label}: got ${got}, want ${want}`); } };

for (const theme of ['dark', 'light']) {
  console.log(`\n${theme}`);
  const ctx = run(tracking, theme);
  for (const [d, key] of Object.entries(EXPECT)) check(`day ${d} (${key})`, ctx.brandDotColor(dayDate(+d), theme), token(`--dot-${key}-${theme}`));
  check('theme taken from the page', ctx.brandDotColor(dayDate(1)), token(`--dot-period-${theme}`));
  check('brand only (first launch, icon)', ctx.brandDotColor(dayDate(1), theme, true), token(`--dot-brand-${theme}`));
  check('no cycle data', run({}, theme).brandDotColor(dayDate(1), theme), token(`--dot-brand-${theme}`));
  check('cycle not tracked', run({ cycle: { tracks: false, lastStart: START } }, theme).brandDotColor(dayDate(1), theme), token(`--dot-brand-${theme}`));
  check('date before her first period', ctx.brandDotColor('2026-12-01', theme), token(`--dot-brand-${theme}`));
}
// The day line under the returning splash's logo
const line = run(tracking, 'dark');
line.EBHormones = { stage: () => ({ name: 'PMS days' }) };
line.EBReasons = { DAY_LINE: (d, s, l) => `${l ? 'Likely day' : 'Day'} ${d} · ${s}`, isLikely: c => c.condition === 'pcos' };
console.log('\nday line');
check('regular cycle', line.EBBrand.dayLine(dayDate(24)), 'Day 24 · PMS days');
tracking.cycle.condition = 'pcos';
check('PCOS: "Likely"', line.EBBrand.dayLine(dayDate(24)), 'Likely day 24 · PMS days');
check('no cycle data: no line', run({}, 'dark').EBBrand.dayLine(dayDate(24)), '');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
