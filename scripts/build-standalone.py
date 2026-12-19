# Usage, from the project folder: python3 scripts/build-standalone.py . menufi-standalone.html
# Packs index.html and everything it loads into one self-contained HTML file.
# Analytics (PostHog) is left out on purpose and replaced by a stand-in that does nothing.
import base64, re, sys, pathlib
root = pathlib.Path(sys.argv[1]); out = pathlib.Path(sys.argv[2])
html = (root / 'index.html').read_text()
def safe_js(s): return s.replace('</script', '<\\/script').replace('<!--', '<\\!--')
def data_uri(p, mime): return f"data:{mime};base64," + base64.b64encode((root / p).read_bytes()).decode()
imgs = {'design/brand/m-glossy.png': data_uri('design/brand/m-glossy.png', 'image/png'), 'img/coach-bust.png': data_uri('img/coach-bust.png', 'image/png')}
def fix_assets(s):
    for k, v in imgs.items(): s = s.replace(f'"{k}"', f'"{v}"').replace(f"'{k}'", f"'{v}'").replace(f'({k})', f'({v})')
    return s
STUB = """<script>/* standalone copy: no analytics */
window.EBAnalytics = { track(){}, setConsent(){}, consent(){ return { analytics: false }; }, enabled(){ return false; },
  acceptTesterNotice(){}, identifyTester(){}, statsOn(){ return false; }, setStats(){} };</script>"""
def css(m):
    return f"<style>/* {m.group(1)} */\n{fix_assets((root / m.group(1)).read_text())}\n</style>"
html = re.sub(r'<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>', css, html)
def js(m):
    src = m.group(1)
    if src in ('analytics.js', 'vendor/posthog.js'): return STUB if src == 'analytics.js' else ''
    code = (root / src).read_text()
    if src == 'foodlog.js':
        code = code.replace("sc.src = 'offindia.js'", "sc.src = URL.createObjectURL(new Blob([document.getElementById('offindia-src').textContent], { type: 'text/javascript' }))")
    return f"<script>/* {src} */\n{safe_js(fix_assets(code))}\n</script>"
html = re.sub(r'<script src="([^"]+)"></script>', js, html)
html = fix_assets(html)
off = safe_js((root / 'offindia.js').read_text())
html = html.replace('</body>', f'<script type="text/plain" id="offindia-src">{off}</script>\n</body>')
left = re.findall(r'<(?:script|link)[^>]+(?:src|href)="(?!data:|https?:)[^"]+"', html)
out.write_text(html)
print(f"wrote {out} ({out.stat().st_size/1e6:.1f} MB); local references left: {left}")
