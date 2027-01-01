// Menufi hygiene check: `npm run hygiene` (add --all to list issues already in the baseline).
// Opens the main screens and sheets at iPhone size with the demo person, and flags layout and
// rule slips: sheets on a solid background, cut-off text, button labels that wrap, buttons in a
// row that don't share the width or centre their text, pickers that don't fill their row, things
// that run off the screen, weights over 500, shadows, big non-number text, and old names.
// Prints only problems. Screenshots go to hygiene/screens/. Nothing leaves this computer.
import { createServer } from 'http';
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'fs';
import { join, extname, dirname } from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright-core';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'hygiene'), SHOTS = join(OUT, 'screens'), BASE = join(OUT, 'baseline.json');
const BANNED = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'banned.json'), 'utf8'));
const ALL = process.argv.includes('--all'), REBASE = process.argv.includes('--baseline');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = () => new Promise(r => { const s = createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(f));
}); s.listen(0, '127.0.0.1', () => r(s)); });

function browserPath() {
  if (process.env.AUDIT_CHROME) return process.env.AUDIT_CHROME;
  const cache = join(process.env.HOME, 'Library/Caches/ms-playwright'); if (!existsSync(cache)) return undefined;
  for (const d of readdirSync(cache).filter(d => /^chromium-\d+$/.test(d)).sort((a, b) => +b.split('-')[1] - +a.split('-')[1]))
    for (const sub of ['chrome-mac-arm64', 'chrome-mac']) {
      const base = join(cache, d, sub); if (!existsSync(base)) continue;
      const app = readdirSync(base).find(f => f.endsWith('.app')); if (app) return join(base, app, 'Contents/MacOS', app.replace(/\.app$/, ''));
    }
}

// Screens: a tab, then optional steps run inside the page.
const SCREENS = [
  { id: 'home', tab: 'home' },
  { id: 'cycle', tab: 'cycle' },
  { id: 'period-calendar', tab: 'cycle', step: async () => { window.openPeriodCalendar && openPeriodCalendar(); } },
  { id: 'fitness', tab: 'fitness' },
  { id: 'nutrition', tab: 'food' },
  { id: 'nutrition-pinned-bar', tab: 'food', step: async () => { scrollTo(0, 700); } },
  { id: 'meal-details', tab: 'food', step: async () => { document.querySelector('.ml-sec[data-slot="lunch"] .ml-chev')?.click(); } },
  { id: 'ate-part', tab: 'food', step: async w => { document.querySelector('.ml-sec[data-slot="lunch"] .ml-chev')?.click(); await w(300); document.querySelector('.ml-sec[data-slot="lunch"] [data-ml-part]')?.click(); await w(300); document.querySelector('.ml-sec[data-slot="lunch"] .ml-partial')?.scrollIntoView({ block: 'center' }); } },
  { id: 'manage-meals', tab: 'food', step: async () => { document.querySelector('[data-ml-addslot]')?.click(); } },
  { id: 'search-page', tab: 'food', step: async () => { EBFoodLog.focusSearch(null, ''); } },
  { id: 'replace-search', tab: 'food', step: async w => { EBFoodLog.focusSearch('lunch', '', { replace: true }); await w(400); const s = document.getElementById('flSearch'); s.value = 'roti'; s.dispatchEvent(new Event('input', { bubbles: true })); } },
  { id: 'food-sheet', tab: 'food', step: async w => { EBFoodLog.focusSearch('lunch', ''); await w(400); const s = document.getElementById('flSearch'); s.value = 'dal'; s.dispatchEvent(new Event('input', { bubbles: true })); await w(400); document.querySelector('#flResults [data-fl-open]')?.click(); } },
  { id: 'coffee-builder', tab: 'food', step: async () => { openBuilder('coffee', selectedDateStr()); } },
  { id: 'wrap-up', tab: 'food', step: async () => { window.EBWrapUp && EBWrapUp(); } },
  { id: 'confirm-box', tab: 'food', step: async () => { EB.ask({ title: 'Ready to wrap up?', body: 'Check', ok: 'Wrap up', cancel: 'Not yet' }); } },
  { id: 'shake-builder', tab: 'food', step: async () => { openBuilder('protein', selectedDateStr()); } },
];

// Runs inside the page: returns [[problem, element], …].
function check(banned) {
  const out = [], vw = innerWidth, vh = innerHeight;
  const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05 && r.bottom > 0 && r.top < vh && r.left < vw && r.right > 0; };
  const label = e => { const t = (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40); return `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${[...e.classList].slice(0, 2).map(c => '.' + c).join('')}${t ? ` "${t}"` : ''}`; };
  const alpha = c => { const m = String(c).match(/\/\s*([\d.]+%?)\s*\)$/) || String(c).match(/rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)/); return m ? parseFloat(m[1]) / (m[1].endsWith('%') ? 100 : 1) : 1; };
  const ownText = e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
  // Lines of visible text only (icons and screen-reader-only labels don't count).
  const srOnly = e => { const c = getComputedStyle(e); return e.classList.contains('eb-sr') || (parseFloat(c.width) <= 1 && c.overflow === 'hidden') || c.clipPath.includes('inset(50%') || c.clip.startsWith('rect(0'); };
  // A label wraps when one piece of text breaks onto a second line (a title over a subtitle is fine).
  const textLines = e => { let most = 0; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { if (!n.textContent.trim() || n.parentElement.closest('svg') || srOnly(n.parentElement) || !vis(n.parentElement)) continue;
      const r = document.createRange(); r.selectNodeContents(n); const tops = new Set([...r.getClientRects()].filter(x => x.width > 1).map(x => Math.round(x.top / 4))); most = Math.max(most, tops.size); }
    return most; };
  // A real shadow has an offset or a blur; a 0-offset, 0-blur spread is just a hairline edge.
  const realShadow = v => v && v !== 'none' && v.split(/,(?![^(]*\))/).some(part => { const n = part.replace(/(rgba?|oklch|hsla?|color)\([^)]*\)/g, '').match(/-?[\d.]+px/g) || []; return n.slice(0, 3).some(x => parseFloat(x) !== 0); });
  const all = [...document.querySelectorAll('body *')].filter(e => !e.closest('svg, script, style, template, [aria-hidden="true"]') && vis(e));
  for (const e of all) {
    const cs = getComputedStyle(e), r = e.getBoundingClientRect();
    // A bottom sheet over a solid background (the screen behind should show, dimmed).
    if (cs.position === 'fixed' && r.width >= vw * 0.95 && r.height >= vh * 0.95 && alpha(cs.backgroundColor) > 0.98) {
      // a sheet rising from the bottom, or a box in the middle (a confirmation): either way the screen should show behind
      const sheet = [...e.children].find(k => { const kr = k.getBoundingClientRect(); return vis(k) && kr.height < vh * 0.9 && (Math.abs(kr.bottom - vh) <= 3 || (kr.top > vh * 0.1 && kr.bottom < vh * 0.9)); });
      if (sheet) out.push(['Sheet on a solid background', label(e)]);
    }
    // Text cut off.
    if (ownText(e) && !srOnly(e) && !['INPUT', 'TEXTAREA', 'SELECT'].includes(e.tagName) && !/(auto|scroll)/.test(cs.overflowX) && cs.overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1) out.push(['Text cut off', label(e)]);
    // Off the right edge of the screen (not inside a sideways scroller or a sliding page).
    if (r.right > vw + 1 && r.left < vw && cs.position !== 'fixed') {
      let a = e.parentElement, scrolls = false; while (a) { const ac = getComputedStyle(a); if (/(auto|scroll|hidden|clip)/.test(ac.overflowX) || ac.transform !== 'none') { scrolls = true; break; } a = a.parentElement; }
      if (!scrolls) out.push(['Runs off the screen', label(e)]);
    }
    // Rules: weight 500 at most, no shadows, nothing above 20px unless it's a number.
    if (ownText(e) && +cs.fontWeight > 500) out.push([`Weight ${cs.fontWeight} (max 500)`, label(e)]);
    if (realShadow(cs.boxShadow) && alpha(cs.boxShadow.match(/(rgba?|oklch)\([^)]*\)/)?.[0] || 'rgb(0,0,0)') > 0) out.push(['Shadow', label(e)]);
    if (ownText(e) && parseFloat(cs.fontSize) > 20 && /[A-Za-z]{3,}/.test([...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(''))) out.push([`Text ${cs.fontSize} (max 20 unless a number)`, label(e)]);
    // Buttons: short labels that wrap onto two lines.
    if (e.matches('button, a, [role="button"]') && e.textContent.trim().length <= 32 && !e.querySelector('div, p, li') && textLines(e) > 1) out.push(['Button label wraps', label(e)]);
    // Buttons side by side: share the width and centre their text.
    const kids = [...e.children].filter(vis);
    if (kids.length >= 2 && kids.every(k => k.matches('button, a') && k.textContent.trim().length >= 2 && k.getAttribute('role') !== 'radio')) {
      const kr = kids.map(k => k.getBoundingClientRect()), sameRow = kr.every(x => Math.abs(x.top + x.height / 2 - (kr[0].top + kr[0].height / 2)) < 6);
      const round = kids.some((k, i) => parseFloat(getComputedStyle(k).borderTopLeftRadius) >= kr[i].height / 2 - 1);   // chips: their own width
      if (sameRow && !round && kr.reduce((a, x) => a + x.width, 0) > r.width * 0.8) {
        if (Math.max(...kr.map(x => x.width)) - Math.min(...kr.map(x => x.width)) > 4) out.push(['Buttons in a row have uneven widths', label(e)]);
        kids.forEach((k, i) => { const t = document.createRange(); t.selectNodeContents(k); const tr = t.getBoundingClientRect(); if (tr.width && Math.abs(tr.left + tr.width / 2 - (kr[i].left + kr[i].width / 2)) > 8) out.push(['Button text not centred', label(k)]); });
      }
    }
    // Pickers and grids that don't fill their row.
    if ((e.getAttribute('role') === 'radiogroup' || (cs.display === 'grid' && kids.length >= 3)) && e.parentElement) {
      const p = e.parentElement, pc = getComputedStyle(p), inner = p.clientWidth - parseFloat(pc.paddingLeft) - parseFloat(pc.paddingRight);
      if (inner > 0 && r.width < inner * 0.9) out.push([`Doesn't fill its row (${Math.round(r.width)} of ${Math.round(inner)}px)`, label(e)]);
    }
  }
  // Old names still on screen or read aloud.
  const words = document.body.innerText + ' ' + [...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')).join(' ');
  for (const b of banned) if (new RegExp(b.find, b.matchCase ? '' : 'i').test(words)) out.push([`Old wording "${b.find}" (use "${b.use}")`, 'page text']);
  return out;
}

const srv = await serve(), base = `http://127.0.0.1:${srv.address().port}`;
const browser = await chromium.launch({ executablePath: browserPath(), headless: true });
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
await ctx.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
const page = await ctx.newPage();
await page.goto(base + '/'); await page.waitForTimeout(800);
await page.evaluate(() => { try { EBApp.seedDummy(); } catch {} });
mkdirSync(SHOTS, { recursive: true });
const found = [];
for (const s of SCREENS) {
  await page.goto(`${base}/?h=${Date.now()}#${s.tab}`); await page.waitForTimeout(1000);
  if (process.env.HYGIENE_CSS) await page.addStyleTag({ content: process.env.HYGIENE_CSS });   // self-test only: break things on purpose
  if (s.step) { try { await page.evaluate(`(${s.step})(ms => new Promise(r => setTimeout(r, ms)))`); } catch (e) { found.push({ screen: s.id, problem: 'Could not open', el: String(e.message).split('\n')[0] }); continue; } await page.waitForTimeout(700); }
  await page.screenshot({ path: join(SHOTS, s.id + '.png') });
  const seen = new Set();
  for (const [problem, el] of await page.evaluate(check, BANNED)) { const k = problem + el; if (!seen.has(k)) { seen.add(k); found.push({ screen: s.id, problem, el }); } }
}
await browser.close(); srv.close();

const key = f => `${f.screen} | ${f.problem} | ${f.el}`;
if (REBASE || !existsSync(BASE)) { writeFileSync(BASE, JSON.stringify(found.map(key).sort(), null, 1)); console.log(`Hygiene baseline saved: ${found.length} known issues across ${SCREENS.length} screens.`); process.exit(0); }
const known = new Set(JSON.parse(readFileSync(BASE, 'utf8')));
const show = ALL ? found : found.filter(f => !known.has(key(f)));
if (!show.length) { console.log(`Hygiene check: ${SCREENS.length} screens, no new issues.${ALL ? '' : ` (${found.length} known, see --all)`}`); process.exit(0); }
console.log(`Hygiene check: ${show.length} ${ALL ? '' : 'new '}issue${show.length > 1 ? 's' : ''} (screenshots in hygiene/screens/)`);
for (const f of show.slice(0, 40)) console.log(`- ${f.screen}: ${f.problem} · ${f.el}`);
if (show.length > 40) console.log(`…and ${show.length - 40} more`);
process.exit(1);
