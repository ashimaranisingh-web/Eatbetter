// Draws the app icon from the clover mark itself (clover.js) and the colour tokens (design/tokens.css):
// the white clover on black, 1024 × 1024, no transparency (App Store rule). Same mark as the splash.
//   node scripts/make-icon.mjs
import { readFileSync, existsSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright-core';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const tokens = readFileSync(join(ROOT, 'design/tokens.css'), 'utf8');
const tok = name => { const m = tokens.match(new RegExp(`${name}:\\s*([^;]+);`)); if (!m) throw new Error(`token ${name} missing`); return m[1].trim(); };
const clover = readFileSync(join(ROOT, 'clover.js'), 'utf8');
const LEAF = clover.match(/const LEAF = '([^']+)'/)[1];

const SIZE = 1024, MARK = 760;   // the mark's box; the leaves fill about 80% of it, so the clover is ~600px wide
const leaf = (turn, fill) => `<path d="${LEAF}" fill="${fill}"${turn ? ` transform="rotate(${turn} 256 256)"` : ''}/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="${MARK}" height="${MARK}">
  ${leaf(180, tok('--c-brand-leaf'))}${leaf(270, tok('--c-brand-leaf'))}${leaf(90, tok('--c-brand-leaf'))}${leaf(0, tok('--c-brand'))}</svg>`;
const html = `<!doctype html><html><body style="margin:0;width:${SIZE}px;height:${SIZE}px;display:grid;place-items:center;background:${tok('--c-page')}">${svg}</body></html>`;

function browserPath() {
  const cache = join(process.env.HOME, 'Library/Caches/ms-playwright');
  if (!existsSync(cache)) return undefined;
  for (const d of readdirSync(cache).filter(d => /^chromium-\d+$/.test(d)).sort().reverse())
    for (const sub of ['chrome-mac-arm64', 'chrome-mac']) {
      const base = join(cache, d, sub); if (!existsSync(base)) continue;
      const app = readdirSync(base).find(f => f.endsWith('.app')); if (app) return join(base, app, 'Contents/MacOS', app.replace(/\.app$/, ''));
    }
}
const browser = await chromium.launch({ executablePath: browserPath() });
const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE }, deviceScaleFactor: 1 });
await page.setContent(html);
const dir = join(ROOT, 'ios/App/App/Assets.xcassets/AppIcon.appiconset');
for (const f of ['AppIcon-512@2x.png', 'AppIcon-Dark-1024.png']) await page.screenshot({ path: join(dir, f), omitBackground: false });
await browser.close();
console.log('App icon drawn: white clover on black, 1024 × 1024');
