// One-off check for audit finding #1: every control that old rules fill with white, placed on the real
// app page, with its text measured against its background. Run: node scripts/audit/filled-controls.mjs
import { chromium } from 'playwright-core';
import { readFileSync, existsSync, readdirSync } from 'fs';
import { createServer } from 'http';
import { join, extname, dirname } from 'path';
import { fileURLToPath } from 'url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CASES = [
  ['', 'button', 'craving-btn'], ['', 'button', 'modal-save'], ['', 'button', 'cycle-setup-btn'], ['', 'button', 'activity-add-btn'],
  ['', 'button', 'skip-done-btn'], ['', 'button', 'as-send'], ['', 'div', 'as-msg me'], ['', 'button', 'eb-mic is-listening'],
  ['', 'div', 'ob-orb listening'], ['', 'button', 'eb-cal-day on'], ['', 'button', 'app-opt-btn'], ['app-health', 'button', 'app-opt-btn'],
  ['', 'button', 'day-tab active'], ['', 'button', 'eb-btn primary'], ['', 'button', 'eb-btn primary danger'], ['', 'button', 'ch-new-out eb-btn primary'],
  ['', 'button', 'gr-swipe-act'], ['craving-option rec', 'button', 'craving-log'], ['', 'button', 'talk-quick-btn selected'], ['', 'button', 'talk-open-claude'],
  ['eb-seg', 'button', 'on'], ['', 'button', 'eb-seg-btn on'], ['mode-toggle-bar', 'button', 'mode-btn active'], ['', 'button', 'pf-switch on'],
  ['', 'div', 'pf-test-card'], ['ob pf', 'div', 'pf-test-card'],
];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = join(ROOT, p); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const cache = join(process.env.HOME, 'Library/Caches/ms-playwright'); const d = readdirSync(cache).filter(x => /^chromium-\d+$/.test(x)).sort().pop();
const base = join(cache, d, 'chrome-mac-arm64'); const app = readdirSync(base).find(f => f.endsWith('.app'));
const b = await chromium.launch({ executablePath: join(base, app, 'Contents/MacOS', app.replace('.app', '')) });
const ctx = await b.newContext({ viewport: { width: 393, height: 852 } });
await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort());
const fx = JSON.parse(readFileSync(join(ROOT, 'audit/fixture.json'), 'utf8'));
await ctx.addInitScript(fx => { if (!sessionStorage.getItem('s')) { localStorage.clear(); for (const [k, v] of Object.entries(fx)) localStorage.setItem(k, v); sessionStorage.setItem('s', 1); } sessionStorage.setItem('eb_launch_seen', '1'); }, fx);
const p = await ctx.newPage(); await p.goto(`http://127.0.0.1:${srv.address().port}/#home`); await p.waitForTimeout(1200);
const rows = await p.evaluate(CASES => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgb = c => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = ([r, g, bb]) => [r, g, bb].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const over = (t, u) => [0, 1, 2].map(i => t[i] * t[3] + u[i] * (1 - t[3]));
  return CASES.map(([wrap, tag, cls]) => {
    const w = document.createElement('div'); w.className = wrap; const e = document.createElement(tag); e.className = cls; e.textContent = 'Aa';
    w.appendChild(e); document.body.appendChild(w);
    let bg = [0, 0, 0]; const layers = [];
    for (let q = e; q; q = q.parentElement) { const c = rgb(getComputedStyle(q).backgroundColor); if (c[3] > 0) layers.push(c); if (c[3] >= .99) break; }
    if (layers.length && layers[layers.length - 1][3] >= .99) bg = layers.pop().slice(0, 3); for (let k = layers.length - 1; k >= 0; k--) bg = over(layers[k], bg);
    const t = over(rgb(getComputedStyle(e).color), bg); const a = lum(t), c = lum(bg);
    const ratio = (Math.max(a, c) + .05) / (Math.min(a, c) + .05); w.remove();
    return `${ratio < 4.5 ? 'FAIL' : 'ok  '}  ${ratio.toFixed(2).padStart(5)}:1  ${(wrap ? '.' + wrap.replace(/ /g, '.') + ' › ' : '') + '.' + cls.replace(/ /g, '.')}`;
  });
}, CASES);
console.log(rows.join('\n')); await b.close(); srv.close();
