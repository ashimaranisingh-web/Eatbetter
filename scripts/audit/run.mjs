// Menufi audit: `npm run audit`.
// Opens every screen at iPhone size for a day in each phase, takes screenshots, runs the checks,
// and writes audit/report.md plus audit/screens/*.png. Nothing leaves this computer: every
// request to another site is blocked.
import { createServer } from 'http';
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'fs';
import { join, extname, dirname } from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright-core';
import { staticChecks, NOT_APP } from './static.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'audit'), SHOTS = join(OUT, 'screens');
const VIEW = { width: 393, height: 852 };
const PHASES = [{ key: 'period', day: 2 }, { key: 'follicular', day: 8 }, { key: 'ovulation', day: 14 }, { key: 'pms', day: 22 }, { key: 'nocycle', day: 0 }];   // nocycle: no period dates yet
const RANK = { Blocks: 0, Wrong: 1, Polish: 2 };

// ── A small local web server for the app files ──
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
function serve() {
  const srv = createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = join(ROOT, p);
    if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(readFileSync(f));
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

// ── The browser: Playwright's own Chromium if present, else the newest cached copy ──
function browserPath() {
  if (process.env.AUDIT_CHROME) return process.env.AUDIT_CHROME;
  const cache = join(process.env.HOME, 'Library/Caches/ms-playwright');
  if (!existsSync(cache)) return undefined;
  const dirs = readdirSync(cache).filter(d => /^chromium-\d+$/.test(d)).sort((a, b) => +b.split('-')[1] - +a.split('-')[1]);
  for (const d of dirs) for (const sub of ['chrome-mac-arm64', 'chrome-mac']) {
    const base = join(cache, d, sub); if (!existsSync(base)) continue;
    const app = readdirSync(base).find(f => f.endsWith('.app')); if (!app) continue;
    return join(base, app, 'Contents/MacOS', app.replace(/\.app$/, ''));
  }
  return undefined;
}

// ── Test data: the fixture, with the period start moved so today is cycle day N ──
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function fixtureFor(day) {
  const fx = JSON.parse(readFileSync(join(OUT, 'fixture.json'), 'utf8'));
  const p = JSON.parse(fx.eb_profile);
  if (!day) {   // no cycle data at all: the person skipped the period question
    p.cycle.lastStart = null; p.cycle.history = []; fx.eb_profile = JSON.stringify(p);
    delete fx.mealPlan_cycleStart; delete fx.mealPlan_cycleHistory; delete fx.eb_cycle_daily;
    return fx;
  }
  const start = new Date(); start.setDate(start.getDate() - (day - 1));
  p.cycle.lastStart = iso(start); p.cycle.history = [iso(start)];
  fx.eb_profile = JSON.stringify(p); fx.mealPlan_cycleStart = iso(start);
  return fx;
}

// ── Data shape: localStorage keys, Supabase tables and the widget payload ──
const normKey = k => k.replace(/\d{4}-\d{2}-\d{2}/g, 'YYYY-MM-DD');
function codeShape() {
  const keys = new Set(), tables = new Set();
  const walk = dir => { for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) { if (!/^(node_modules|www|ios|\.git|\.claude|audit|scripts|vendor)$/.test(f)) walk(p); continue; }
    if (!/\.(js|html)$/.test(f) || f === 'menufi-standalone.html') continue;   // a generated copy, not app code
    const s = readFileSync(p, 'utf8');
    for (const m of s.matchAll(/(?:getItem|setItem|removeItem)\(\s*['"`]([A-Za-z][\w.-]*)(\$\{)?/g)) keys.add(m[1] + (m[2] ? '…' : ''));
    // Keys saved through helper functions: any quoted name with the app's own prefixes.
    for (const m of s.matchAll(/['"`]((?:eb_|mealPlan_|slots_|slotEaten_|dayMode_|wakeup_)[A-Za-z_]*)/g)) keys.add(m[1]);
    for (const m of s.matchAll(/\bKEY\w*\s*=\s*['"]([A-Za-z][\w.-]+)['"]/g)) keys.add(m[1]);
    for (const m of s.matchAll(/\.from\(\s*['"]([a-z_]+)['"]\s*\)/g)) tables.add(m[1]);
  } };
  walk(ROOT);
  return { keysInCode: [...keys].sort(), supabaseTables: [...tables].sort() };
}
function shapeOf(v) {
  if (Array.isArray(v)) return v.length ? [shapeOf(v[0])] : [];
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map(k => [k, shapeOf(v[k])]));
  return v === null ? 'null' : typeof v;
}
function diffShape(a, b, path = '') {
  const out = [];
  if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) return [`${path || 'top'}: was ${JSON.stringify(a)}, now ${JSON.stringify(b)}`];
  if (a && typeof a === 'object') {
    const ka = Array.isArray(a) ? [0] : Object.keys(a), kb = Array.isArray(b) ? [0] : Object.keys(b);
    for (const k of ka) if (!kb.includes(k) && !(Array.isArray(a) && !b.length)) out.push(`${path}${path ? '.' : ''}${k}: removed`);
    for (const k of kb) if (!ka.includes(k) && !(Array.isArray(b) && !a.length)) out.push(`${path}${path ? '.' : ''}${k}: added`);
    for (const k of ka) if (kb.includes(k) && a[k] !== undefined && b[k] !== undefined) out.push(...diffShape(a[k], b[k], `${path}${path ? '.' : ''}${k}`));
  } else if (a !== b) out.push(`${path}: was ${a}, now ${b}`);
  return out;
}

// ── Screens ──
const sleep = ms => new Promise(r => setTimeout(r, ms));
// A tap, not a keyboard press: detail 1 is how the browser marks a pointer click (element.click() counts as keyboard).
const click = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); if (!e) return false; e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, view: window })); return true; }, sel);
const TABS = ['home', 'cycle', 'food', 'fitness'];
const TAB_NAME = { home: 'Home', cycle: 'Menstruation', food: 'Nutrition', fitness: 'Fitness' };
// Sheets and pages opened from a button. Each returns false if it could not be opened.
// Screens added with the food tray and the cycle reasons: checked in every phase, not just PMS.
// Adds three foods from search (the tray keeps them until "Add to …").
const trayUp = page => page.evaluate(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const tap = e => e && e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, view: window }));
  tap(document.querySelector('[data-ml-add], [data-tools-search]')); await wait(700);
  for (const q of ['dal', 'roti', 'curd']) {
    const s = document.getElementById('flSearch'); if (!s) return false;
    s.value = q; s.dispatchEvent(new Event('input', { bubbles: true })); await wait(400);
    tap(document.querySelector('[data-fl-open]')); await wait(400);
    tap(document.querySelector('[data-fl-add]')); await wait(500);
  }
  return !!document.querySelector('.fl-tray');
});
const NEW_SCREENS = [
  { id: 'food-tray', name: 'Food tray · list open, One meal', tab: 'food', open: async p => (await trayUp(p)) && click(p, '[data-fl-traytoggle]') },
  { id: 'saved-meal', name: 'Saved meal row', tab: 'food', full: true, open: async p => (await trayUp(p)) && click(p, '[data-fl-traydone]') },
  { id: 'meal-sheet', name: 'Saved meal · its foods', tab: 'food', open: async p => (await trayUp(p)) && (await click(p, '[data-fl-traydone]')) && (await sleep(600), click(p, '[data-ml-meal]')) },
  { id: 'reasons', name: 'Cycle log · reason for every craving chip', tab: 'cycle', open: async p => {
    if (!(await click(p, '[data-cyclog-open]'))) return false; await sleep(600);
    for (const sel of ['[data-sym="cramps"]', '[data-mood="low"]', '[data-crave="chocolate"]', '[data-crave="sweet"]', '[data-crave="salty"]', '[data-crave="fried"]', '[data-crave="carbs"]', '[data-crave="spicy"]', '[data-crave="other"]']) { await click(p, sel); await sleep(250); }
    return p.evaluate(() => document.querySelectorAll('.cl-reason').length > 0);
  } }
];
const EXTRAS = [
  { id: 'profile', name: 'Profile', open: p => click(p, '.eb-avatar-btn, [data-open-profile], #avatarBtn') },
  { id: 'pms-plan', name: 'PMS plan', tab: 'food', open: p => click(p, '#pmsPlanBtn') },
  { id: 'pms-why', name: 'PMS plan · Why drawer', tab: 'food', open: async p => (await click(p, '#pmsPlanBtn')) && (await sleep(300), click(p, '[data-pms-sheet="why"]')) },
  { id: 'craving', name: 'Craving something?', tab: 'food', open: p => click(p, '[data-crave-open]') },
  { id: 'food-search', name: 'Ate something else? (search)', tab: 'food', open: p => click(p, '[data-tools-search]') },
  { id: 'hormones-info', name: 'Hormones explained', tab: 'cycle', open: p => click(p, '[data-hz-info]') },
  { id: 'log-today', name: 'Log today', tab: 'cycle', open: p => click(p, '[data-cyclog-open]') },
  { id: 'goals-manage', name: 'Weekly goals · Manage', tab: 'fitness', open: p => click(p, '[data-goals-manage]') },
  { id: 'challenge-new', name: 'Start a challenge', tab: 'fitness', open: p => click(p, '[data-ch-new]') },
  { id: 'dm-change', name: 'Plan / Log / Guide picker', tab: 'food', open: p => click(p, '[data-dm-toggle]') },
];

// The whole page in one picture. Playwright's own full-page mode stretches the screen, which makes
// snap-scrolling rows (the date strip) jump to another week; so stretch it ourselves, put every
// sideways-scrolled row back where it was, and the tab bar out of the way, then take the picture.
async function fullShot(page, path) {
  const keep = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('*')].filter(e => e.scrollLeft > 0);
    window.__keepRows = rows.map(e => [e, e.scrollLeft]);
    document.querySelectorAll('.eb-tabbar').forEach(b => b.style.visibility = 'hidden');
    return Math.ceil(Math.max(document.documentElement.scrollHeight, innerHeight));
  });
  await page.setViewportSize({ width: VIEW.width, height: Math.min(keep, 12000) }); await sleep(150);
  await page.evaluate(() => (window.__keepRows || []).forEach(([e, x]) => { e.style.scrollBehavior = 'auto'; e.scrollLeft = x; e.style.scrollBehavior = ''; }));
  await sleep(100);
  await page.screenshot({ path });
  await page.setViewportSize(VIEW); await sleep(150);
  await page.evaluate(() => { (window.__keepRows || []).forEach(([e, x]) => { e.scrollLeft = x; }); document.querySelectorAll('.eb-tabbar').forEach(b => b.style.visibility = ''); });
}

// Wait until the screen has been still for 1.5 s (the hormone chart plays through the cycle on open, pausing on each phase), up to 10 s.
async function settle(page) {
  await page.evaluate(async () => {
    const snap = () => document.body.innerText + '|' + [...document.querySelectorAll('svg circle, svg line, input[type=range]')].map(e => (e.getAttribute('cx') || '') + (e.getAttribute('x1') || '') + (e.value || '')).join(',');
    let last = snap(), still = 0;
    for (let t = 0; t < 10000 && still < 1500; t += 200) {
      await new Promise(r => setTimeout(r, 200));
      // Fades and moves that have an end (a cross-fade, a sheet sliding up). Endless ones, like a spinner, don't count.
      const moving = document.getAnimations().some(an => an.playState === 'running' && isFinite(an.effect?.getComputedTiming().endTime));
      const now = snap(); still = now === last && !moving ? still + 200 : 0; last = now;
    }
  });
}

async function checkScreen(page, ctx, screenId, screenName, phase, results, { scrollEl } = {}) {
  await settle(page);
  await page.evaluate(() => { scrollTo(0, 0); document.querySelectorAll('*').forEach(e => { if (e.scrollTop > 0) e.scrollTop = 0; }); });
  await sleep(250);
  const tag = `${screenId}${phase ? '-' + phase : ''}`;
  const full = !scrollEl;
  const add = (list, when) => list.forEach(f => results.push({ ...f, screen: screenName, phase: phase || '', when }));
  add(await page.evaluate(() => window.__menufiAudit()), 'top');   // check first: taking the picture can disturb the page
  if (full) await fullShot(page, join(SHOTS, `${tag}.png`));
  else await page.screenshot({ path: join(SHOTS, `${tag}.png`) });
  // Scroll to the very end and look again: what's hidden behind the tab bar, what only appears lower down.
  // Every area that scrolls (the page, a sheet, a page opened on top), not a fixed list of names.
  await page.evaluate(() => { scrollTo(0, 1e6); document.querySelectorAll('*').forEach(e => { if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) e.scrollTop = 1e6; }); });
  await settle(page);
  await page.screenshot({ path: join(SHOTS, `${tag}-end.png`) });
  add(await page.evaluate(() => window.__menufiAudit()), 'end');
  add(await page.evaluate(() => window.__menufiBehindTabbar()), 'end');
  // Accessibility (axe-core) on the layer that's open
  const ax = await page.evaluate(async () => {
    const root = window.__menufiScope();
    const r = await axe.run(root, { runOnly: ['color-contrast', 'button-name', 'image-alt', 'link-name', 'label', 'aria-command-name', 'svg-img-alt', 'aria-toggle-field-name', 'input-button-name'] });
    const rows = (list, sure) => list.flatMap(v => v.nodes.map(n => ({ id: v.id, sure, help: v.help, target: n.target.join(' '), summary: (n.failureSummary || '').split('\n').slice(1, 2).join(' ').trim() })));
    return [...rows(r.violations, true), ...rows(r.incomplete.filter(v => v.id !== 'color-contrast'), false)];   // our own check covers contrast it can't decide
  });
  ax.forEach(v => results.push({ check: v.id === 'color-contrast' ? 'Contrast below 4.5:1' : v.sure ? 'Missing label or name' : 'Label: needs a look', severity: v.sure ? 'Wrong' : 'Polish', where: v.target, detail: v.summary || v.help, screen: screenName, phase: phase || '', when: 'axe' }));
  return tag;
}

async function newPage(browser, base, fixture, logs, { fresh = false } = {}) {
  const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.route('**/*', r => (new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort()));
  await ctx.addInitScript(([fx, fresh]) => {
    if (!sessionStorage.getItem('__seeded')) { localStorage.clear(); if (!fresh) for (const [k, v] of Object.entries(fx)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }
    sessionStorage.setItem('eb_launch_seen', '1');
    // Catch what the app would send to the widget, without changing the app. The app only builds it
    // inside the iPhone app, so this test page reports "native" and keeps the data instead of sending it.
    let real; Object.defineProperty(window, 'EBNative', { configurable: true, get: () => real, set: v => {
      real = v; if (!v || !v.widget) return;
      let on = false; Object.defineProperty(v, 'native', { configurable: true, get: () => on || new Error().stack.includes('pushWidget') });
      v.widget = d => { window.__widgetData = d; };
    } });
  }, [fixture, fresh]);
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push({ type: m.type(), text: m.text().slice(0, 200), url: page.url() }); });
  page.on('pageerror', e => logs.push({ type: 'error', text: String(e.message).slice(0, 200), url: page.url() }));
  return { ctx, page };
}
async function prep(page) {
  await page.addScriptTag({ path: join(ROOT, 'scripts/audit/page-checks.js') });
  await page.addScriptTag({ path: join(ROOT, 'node_modules/axe-core/axe.min.js') });
}

async function main() {
  if (!existsSync(join(OUT, 'fixture.json'))) { console.error('audit/fixture.json is missing (test data). See scripts/audit/README.md.'); process.exit(1); }
  rmSync(SHOTS, { recursive: true, force: true }); mkdirSync(SHOTS, { recursive: true });
  const srv = await serve(), base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch({ executablePath: browserPath() });
  const results = [], logs = [], shots = [], skipped = [];
  let widget = null, lsKeys = new Set();

  // 1. The four tabs, one day in each phase
  for (const ph of PHASES) {
    const { ctx, page } = await newPage(browser, base, fixtureFor(ph.day), logs);
    await page.goto(base + '#home'); await sleep(1200); await prep(page);
    for (const t of TABS) {
      await page.evaluate(t => EBApp.go(t), t); await sleep(700);
      shots.push(await checkScreen(page, ctx, t, TAB_NAME[t], ph.key, results));
    }
    for (const x of NEW_SCREENS) {
      await page.goto(base + '#' + x.tab); await page.reload(); await sleep(1100); await prep(page);
      await page.evaluate(t => EBApp.go(t), x.tab); await sleep(500);
      const ok = await x.open(page); await sleep(700);
      if (!ok) { skipped.push(`${x.name} (${ph.key})`); continue; }
      shots.push(await checkScreen(page, ctx, x.id, x.name, ph.key, results, { scrollEl: !x.full }));
    }
    if (ph.key === 'pms') {
      widget = await page.evaluate(() => window.__widgetData || null);
      // 2. Sheets and pages opened from buttons (on the PMS day)
      for (const x of EXTRAS) {
        await page.goto(base + '#' + (x.tab || 'home')); await page.reload(); await sleep(1100); await prep(page);
        if (x.tab) { await page.evaluate(t => EBApp.go(t), x.tab); await sleep(500); }
        const ok = await x.open(page); await sleep(700);
        if (!ok) { skipped.push(x.name); continue; }
        shots.push(await checkScreen(page, ctx, x.id, x.name, '', results, { scrollEl: true }));
      }
      (await page.evaluate(() => Object.keys(localStorage))).filter(k => !/^ph_|posthog/.test(k)).forEach(k => lsKeys.add(normKey(k)));   // analytics library's own keys aren't app data
    }
    await ctx.close();
  }

  // 3. Splash and setup (a brand-new person, no saved data)
  {
    // Setup with every answer already filled in (the test profile, minus "setup finished"),
    // so Continue is always on and every screen can be reached without guessing answers.
    const fx = fixtureFor(22), prof = JSON.parse(fx.eb_profile); delete prof.completedAt; fx.eb_profile = JSON.stringify(prof);
    const { ctx, page } = await newPage(browser, base, fx, logs);
    await page.addInitScript(() => sessionStorage.removeItem('eb_launch_seen'));
    await page.goto(base); await sleep(350);
    await page.screenshot({ path: join(SHOTS, 'splash.png') }); shots.push('splash');
    await sleep(2500); await prep(page);
    for (let step = 0; step < 30; step++) {
      const id = `setup-${String(step).padStart(2, '0')}`;
      shots.push(await checkScreen(page, ctx, id, `Setup step ${step}`, '', results, { scrollEl: true }));
      const moved = await page.evaluate(async () => {
        const ob = document.querySelector('.ob'); if (!ob) return false;
        const title = () => (document.querySelector('#obTitle') || {}).textContent || '';
        const before = title();
        if (/look right/i.test(before)) return false;          // the review screen: stop before finishing setup
        const b = ob.querySelector('[data-ob="start"], [data-ob="continue"], [data-ob="next"]:not([disabled])'); if (!b) return false;
        b.click(); await new Promise(r => setTimeout(r, 500));
        return title() !== before;
      });
      if (!moved) break; await sleep(500);
    }
    await ctx.close();
  }
  await browser.close(); srv.close();

  // 4. Code checks
  const code = staticChecks(ROOT);

  // 5. Data shape
  const shapeNow = { ...codeShape(), localStorageKeysSeen: [...lsKeys].sort(), widgetData: widget ? shapeOf(widget) : 'not captured' };
  const shapeFile = join(OUT, 'data-shape.json'); let dataNotes = [];
  if (!existsSync(shapeFile)) { writeFileSync(shapeFile, JSON.stringify(shapeNow, null, 2)); dataNotes.push('First run: saved today’s data shape as the baseline (audit/data-shape.json).'); }
  else {
    const was = JSON.parse(readFileSync(shapeFile, 'utf8'));
    for (const k of ['keysInCode', 'supabaseTables']) {
      const gone = was[k].filter(x => !shapeNow[k].includes(x)), added = shapeNow[k].filter(x => !was[k].includes(x));
      gone.forEach(x => results.push({ check: 'Data shape changed', severity: 'Blocks', screen: 'Code', phase: '', where: k, detail: `“${x}” no longer used` }));
      added.forEach(x => results.push({ check: 'Data shape changed', severity: 'Polish', screen: 'Code', phase: '', where: k, detail: `new: “${x}” (check old saved data still opens)` }));
    }
    if (was.widgetData !== 'not captured' && shapeNow.widgetData !== 'not captured')
      diffShape(was.widgetData, shapeNow.widgetData).forEach(d => results.push({ check: 'Data shape changed', severity: 'Blocks', screen: 'Widget', phase: '', where: 'widgetData', detail: d }));
  }

  writeReport({ results, code, logs, shots, skipped, dataNotes, widgetCaught: !!widget });
}

// ── Report ──
function writeReport({ results, code, logs, shots, skipped, dataNotes, widgetCaught }) {
  // Group screen findings: same check + same element + same detail = one row, listing every screen.
  const groups = new Map();
  for (const f of results) {
    const key = `${f.check}|${f.where.replace(/ “.*”$/, '')}|${f.detail}`;
    const g = groups.get(key) || { ...f, screens: new Set() };
    g.screens.add(f.phase ? `${f.screen} (${f.phase})` : f.screen); groups.set(key, g);
  }
  const rows = [...groups.values()].sort((a, b) => RANK[a.severity] - RANK[b.severity] || a.check.localeCompare(b.check));
  const byCheck = {}; rows.forEach(r => { byCheck[r.check] = (byCheck[r.check] || 0) + 1; });
  const codeBy = {}; code.forEach(c => { const k = `${c.check}|${c.file}`; (codeBy[k] = codeBy[k] || { ...c, lines: [] }).lines.push(c.line); });
  const esc = s => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const sev = { Blocks: rows.filter(r => r.severity === 'Blocks').length, Wrong: rows.filter(r => r.severity === 'Wrong').length, Polish: rows.filter(r => r.severity === 'Polish').length };
  const errs = logs.filter(l => l.type === 'error'), warns = logs.filter(l => l.type === 'warning');
  const md = [
    `# Menufi audit`, ``, `Run: ${new Date().toLocaleString('en-GB')} · iPhone size ${VIEW.width} × ${VIEW.height} · ${shots.length} screenshots in \`audit/screens/\``, ``,
    `## Summary`, ``,
    `| | Count |`, `|---|---|`,
    `| On-screen findings: Blocks | ${sev.Blocks} |`, `| On-screen findings: Wrong | ${sev.Wrong} |`, `| On-screen findings: Polish | ${sev.Polish} |`,
    `| Code findings (raw values and rule breaks) | ${code.length} |`, `| Console errors / warnings | ${errs.length} / ${warns.length} |`,
    ``, `### On-screen findings by check`, ``, `| Check | Distinct findings |`, `|---|---|`,
    ...Object.entries(byCheck).sort((a, b) => b[1] - a[1]).map(([k, v]) => `| ${k} | ${v} |`),
    ``, `## On-screen findings (grouped: one row per element, every screen it appears on)`, ``,
    `| # | How serious | Check | Element | Detail | Screens |`, `|---|---|---|---|---|---|`,
    ...rows.map((r, i) => `| ${i + 1} | ${r.severity} | ${r.check} | ${esc(r.where)} | ${esc(r.detail)} | ${esc([...r.screens].join(', '))} |`),
    ``, `## Code findings (grouped by file)`, ``, `| Check | File | How many | Lines (first 12) | Example |`, `|---|---|---|---|---|`,
    ...Object.values(codeBy).sort((a, b) => b.lines.length - a.lines.length).map(c => `| ${c.check} | ${c.file} | ${c.lines.length} | ${c.lines.slice(0, 12).join(', ')} | ${esc(c.detail)} |`),
    ``, `## Console`, ``, errs.length + warns.length ? [...new Map(logs.map(l => [l.text, l])).values()].map(l => `- **${l.type}**: ${esc(l.text)}`).join('\n') : 'No errors or warnings.',
    ``, `## Data`, ``, ...(dataNotes.length ? dataNotes.map(n => `- ${n}`) : ['- Compared with audit/data-shape.json.']),
    `- Widget payload ${widgetCaught ? 'captured and compared' : 'not captured (the widget call did not run in the browser)'}.`,
    ``, skipped.length ? `## Could not open\n\n${skipped.map(s => `- ${s}`).join('\n')}\n` : '',
    `## Not checked`, ``, `These aren't app screens, so the app's design rules don't apply: ${NOT_APP.map(f => '`' + f + '`').join(', ')}.`, ``,
    `## Screenshots`, ``, ...shots.map(s => `- \`audit/screens/${s}.png\``), ``,
  ].join('\n');
  writeFileSync(join(OUT, 'report.md'), md);
  console.log(`Audit done: ${sev.Blocks} blocks, ${sev.Wrong} wrong, ${sev.Polish} polish on screen; ${code.length} code findings; ${errs.length} console errors. Report: audit/report.md`);
}

main().catch(e => { console.error(e); process.exit(1); });
