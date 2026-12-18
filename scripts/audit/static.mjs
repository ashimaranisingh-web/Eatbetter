// Code checks: raw values written outside design/tokens.css, and rules that can be read from the code.
// Each finding: { check, severity, file, line, detail }.
import { readFileSync, readdirSync, statSync } from 'fs';
import { join, relative } from 'path';

const SCALE = new Set([0, 4, 8, 12, 16, 24, 32, 40]);
const SKIP_DIRS = new Set(['node_modules', 'www', 'ios', '.git', '.claude', 'audit', 'scripts', 'vendor', 'appstore-screenshots', 'screenshots', 'supabase']);
// Not app screens: the public privacy and support pages, and the tester page. Listed in the report as skipped.
export const NOT_APP = ['privacy.html', 'support.html', 'testing/menufi-testing.html'];
const SKIP_FILES = new Set(['design/tokens.css', 'feedback.html', 'menufi-home.html', 'menufi-standalone.html', ...NOT_APP]);   // menufi-standalone.html: a generated copy (scripts/build-standalone.py)

function files(root, dir = root, out = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f), rel = relative(root, p);
    if (statSync(p).isDirectory()) { if (!SKIP_DIRS.has(f)) files(root, p, out); continue; }
    if (/\.(css|html|js)$/.test(f) && !SKIP_FILES.has(rel) && !rel.startsWith('testing/')) out.push(rel);
  }
  return out;
}

// Only the parts of a JS file that are styling: style="…" attributes and .style.x = '…'.
function styleBits(line, isJs) {
  if (!isJs) return [line];
  const bits = [];
  for (const m of line.matchAll(/style=\\?["'`]([^"'`]*)["'`]/g)) bits.push(m[1]);
  for (const m of line.matchAll(/\.style\.(\w+)\s*=\s*["'`]([^"'`]*)["'`]/g)) bits.push(`${m[1]}: ${m[2]}`);
  for (const m of line.matchAll(/setProperty\(\s*["'`]([\w-]+)["'`]\s*,\s*["'`]([^"'`]*)["'`]/g)) bits.push(`${m[1]}: ${m[2]}`);
  return bits;
}

export function staticChecks(root) {
  const out = [];
  const add = (check, severity, file, line, detail) => out.push({ check, severity, file, line, detail });
  for (const file of files(root)) {
    const isJs = file.endsWith('.js');
    const lines = readFileSync(join(root, file), 'utf8').split('\n');
    let inComment = false;
    lines.forEach((raw, i) => {
      // Strip CSS/JS block comments so notes about old colours don't count.
      let line = raw;
      if (inComment) { const e = line.indexOf('*/'); if (e < 0) return; line = line.slice(e + 2); inComment = false; }
      line = line.replace(/\/\*.*?\*\//g, '');
      const s = line.indexOf('/*'); if (s >= 0) { line = line.slice(0, s); inComment = true; }
      if (isJs) line = line.replace(/^\s*\/\/.*$/, '');
      const n = i + 1;
      if (/safe-fallback/.test(line)) return;   // notch heights for older phones: device measurements, not spacing
      if (/!important/.test(line)) add('No !important', 'Wrong', file, n, '`!important` found');
      if (/:not\(#_x\)/.test(line)) add('No :not(#_x) hacks', 'Wrong', file, n, '`:not(#_x)` found');
      for (const bit of styleBits(line, isJs)) {
        for (const m of bit.matchAll(/(?<![\w&-])#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g)) {
          if (/theme-color|%23/.test(raw)) continue;   // browsers need a literal theme colour
          add('Raw colour', 'Wrong', file, n, `#${m[1]}`);
        }
        for (const m of bit.matchAll(/\b(rgba?|hsla?)\(([^)]*)\)?/g)) if (!/var\(/.test(m[2] || '')) add('Raw colour', 'Wrong', file, n, `${m[1]}(…)`);
        for (const m of bit.matchAll(/font-size:\s*([\d.]+)(px|rem|em)/g)) {
          add('Raw font size', 'Wrong', file, n, `${m[1]}${m[2]}`);
          if (m[2] === 'px' && +m[1] > 20) add('Text above 20px', 'Wrong', file, n, `${m[1]}px`);
        }
        for (const m of bit.matchAll(/font-weight:\s*(\d{3}|bold|bolder)/g)) {
          add('Raw font weight', 'Wrong', file, n, m[1]);
          if (m[1] === 'bold' || m[1] === 'bolder' || +m[1] > 500) add('Weight above 500', 'Wrong', file, n, m[1]);
        }
        for (const m of bit.matchAll(/\b(margin|padding|gap|row-gap|column-gap)(-[a-z]+)?:\s*([^;}"'`]+)/g)) {
          for (const px of m[3].matchAll(/(-?[\d.]+)px/g)) {
            const v = Math.abs(+px[1]);
            add('Raw spacing', 'Wrong', file, n, `${m[1]}${m[2] || ''}: ${px[1]}px${SCALE.has(v) ? '' : ' (off the scale)'}`);
          }
        }
        for (const m of bit.matchAll(/border-radius:\s*([^;}"'`]+)/g)) if (/\d+px/.test(m[1])) add('Raw corner radius', 'Wrong', file, n, m[1].trim());
        for (const m of bit.matchAll(/box-shadow:\s*([^;}"'`]+)/g)) {
          const v = m[1].trim();
          if (/^(none|var\()/.test(v) || /inset/.test(v)) continue;
          if (/--ph-/.test(v)) continue;   // the phase glow on the card edge, allowed by the rules
          if (v.split(/,(?![^(]*\))/).every(x => /^\s*0 0 0 [\d.]+px/.test(x))) { add('Outline drawn as a shadow', 'Polish', file, n, v.slice(0, 60)); continue; }
          add('Shadow for depth', 'Wrong', file, n, v.slice(0, 60));
        }
      }
    });
  }
  // The tokens themselves: a spacing token must hold a value on the scale.
  readFileSync(join(root, 'design/tokens.css'), 'utf8').split('\n').forEach((line, i) => {
    for (const m of line.matchAll(/(--[\w-]*(?:pad|gap|space|margin|inset)[\w-]*|--s-\d+)\s*:\s*([\d.]+)px/g))
      if (!SCALE.has(+m[2])) add('Spacing token off the scale', 'Wrong', 'design/tokens.css', i + 1, `${m[1]}: ${m[2]}px`);
  });
  return out;
}
