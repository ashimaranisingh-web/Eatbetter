// Claude Code "Stop" hook: before Claude finishes a reply, run the hygiene check if any app file
// changed since the last check. Silent when nothing changed or nothing is wrong. New issues are
// sent back to Claude (exit 2) so it fixes them before replying. Never blocks twice in a row.
import { execSync, spawnSync } from 'child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { createHash } from 'crypto';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
let input = {}; try { input = JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch {}
if (input.stop_hook_active) process.exit(0);   // already sent issues back once this turn

// The app's own files only: not the iOS copy, the web build, scripts or tests.
const SPEC = "'*.js' '*.css' '*.html' 'design/*' ':!www' ':!ios' ':!scripts' ':!tests' ':!node_modules' ':!menufi-standalone.html' ':!*.test.*'";
let diff = '';
try { diff = execSync(`git diff HEAD -- ${SPEC}`, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 }); } catch { process.exit(0); }
if (!diff.trim()) process.exit(0);
const sum = createHash('sha1').update(diff).digest('hex'), LAST = join(ROOT, 'hygiene', '.last');
if (existsSync(LAST) && readFileSync(LAST, 'utf8') === sum) process.exit(0);
mkdirSync(join(ROOT, 'hygiene'), { recursive: true }); writeFileSync(LAST, sum);

const r = spawnSync('node', [join(ROOT, 'scripts/hygiene/run.mjs')], { cwd: ROOT, encoding: 'utf8', timeout: 150000 });
if (r.status === 1) { process.stderr.write(`${r.stdout}\nFix these (or tell Ash why they're fine) before replying.\n`); process.exit(2); }
process.exit(0);
