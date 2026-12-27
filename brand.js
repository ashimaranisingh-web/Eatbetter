// ── Menufi brand: the logo and its phase dot ─────────────────────────────
// The logo is the lowercase word "menufi" in Inter Light (300), outlined to paths
// so it never needs the font, with an oversized dot on the i. The dot is the
// only colour, and it shows where she is in her cycle today.
// Drawing (300 × 120, as in the "Menufi home" canvas): "menuf" 96px, letter spacing −2,
// baseline 104, ending at x 274; the i's stem 7 × 52 at (280, 52); the dot r 13 at (283.5, 27).
// The same drawing is in img/logo/menufi-dark.svg and menufi-light.svg.
(function () {
  const MENUF = 'M6.50 104L6.50 51.59L12.69 51.59L12.72 63.53L12.03 63.53Q13.11 59.14 15.50 56.32Q17.89 53.50 21.09 52.11Q24.28 50.72 27.69 50.72Q33.44 50.72 37.16 54.28Q40.89 57.84 41.92 63.84L40.89 63.84Q41.81 59.75 44.27 56.81Q46.72 53.88 50.23 52.30Q53.75 50.72 57.91 50.72Q62.58 50.72 66.27 52.76Q69.95 54.80 72.09 58.80Q74.22 62.80 74.22 68.72L74.22 104L67.88 104L67.88 68.88Q67.88 62.56 64.51 59.56Q61.14 56.56 56.22 56.56Q52.47 56.56 49.61 58.16Q46.75 59.77 45.14 62.66Q43.53 65.56 43.53 69.47L43.53 104L37.19 104L37.19 68.31Q37.19 62.88 34.02 59.72Q30.86 56.56 25.84 56.56Q22.34 56.56 19.37 58.20Q16.41 59.83 14.63 62.89Q12.84 65.95 12.84 70.28L12.84 104ZM109.50 105.12Q102.16 105.12 96.77 101.68Q91.39 98.23 88.46 92.15Q85.53 86.06 85.53 78.12Q85.53 70.19 88.42 64.05Q91.31 57.91 96.50 54.41Q101.69 50.91 108.50 50.91Q112.81 50.91 116.81 52.48Q120.81 54.05 123.98 57.26Q127.16 60.47 129 65.38Q130.84 70.28 130.84 76.97L130.84 79.72L89.72 79.72L89.72 74.25L127.42 74.25L124.48 76.31Q124.48 70.69 122.57 66.23Q120.66 61.77 117.09 59.20Q113.52 56.62 108.50 56.62Q103.55 56.62 99.81 59.24Q96.08 61.86 94.01 66.18Q91.94 70.50 91.94 75.66L91.94 78.91Q91.94 85.08 94.09 89.70Q96.23 94.31 100.20 96.86Q104.16 99.41 109.53 99.41Q113.22 99.41 116 98.24Q118.78 97.08 120.67 95.12Q122.56 93.17 123.53 90.88L129.56 92.78Q128.36 96.06 125.65 98.88Q122.94 101.69 118.87 103.41Q114.80 105.12 109.50 105.12ZM148.25 71.34L148.25 104L141.91 104L141.91 51.59L148.03 51.59L148.06 63.81L147.09 63.81Q149.25 56.97 153.87 53.94Q158.48 50.91 164.44 50.91Q169.77 50.91 173.79 53.12Q177.81 55.33 180.08 59.59Q182.34 63.86 182.34 70.09L182.34 104L176 104L176 70.56Q176 64.16 172.39 60.42Q168.78 56.69 162.75 56.69Q158.62 56.69 155.34 58.46Q152.05 60.23 150.15 63.52Q148.25 66.81 148.25 71.34ZM214.34 104.69Q209.03 104.69 204.98 102.48Q200.94 100.27 198.67 95.98Q196.41 91.69 196.41 85.50L196.41 51.59L202.75 51.59L202.75 85.03Q202.75 91.44 206.37 95.17Q210 98.91 216.03 98.91Q220.16 98.91 223.43 97.13Q226.70 95.36 228.60 92.05Q230.50 88.75 230.50 84.25L230.50 51.59L236.88 51.59L236.88 104L230.72 104L230.72 91.78L231.66 91.78Q229.47 98.69 224.83 101.69Q220.19 104.69 214.34 104.69ZM272.66 51.59L272.66 57.12L243.69 57.12L243.69 51.59ZM253.97 104L253.97 44.09Q253.97 39.83 255.88 36.91Q257.80 33.98 260.92 32.46Q264.05 30.94 267.66 30.94Q270.16 30.94 271.87 31.33Q273.59 31.72 274.53 32.13L272.75 37.62Q272.03 37.36 270.98 37.12Q269.92 36.88 268.31 36.88Q264.42 36.88 262.37 39.08Q260.31 41.28 260.31 45.34L260.31 104Z';

  // logo({ dot: colour, cls: 'extra classes' }): the inline logo. Letters use --logo-ink;
  // the dot uses --logo-dot (set here per logo), glowing in dark mode only (system.css).
  function logo(o = {}) {
    const dot = o.dot || brandDotColor(undefined, undefined, true);
    return `<svg class="mf-logo${o.cls ? ' ' + o.cls : ''}" viewBox="0 0 300 120" role="img" aria-label="Menufi" style="--logo-dot:${dot}">`
      + '<title>Menufi</title><defs><clipPath id="mfOpen"><rect x="-20" y="0" width="298" height="120"/></clipPath></defs>'
      + '<g class="mf-settle"><g clip-path="url(#mfOpen)"><path class="mf-word" d="' + MENUF + '"/></g>'
      + '<rect class="mf-stem" x="280" y="52" width="7" height="52"/><circle id="mf-dot" class="mf-logo-dot" cx="283.5" cy="27" r="13"/></g></svg>';
  }

  // ── The phase dot ──
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const currentTheme = () => (document.documentElement.dataset.mode === 'light' ? 'light' : 'dark');
  // The five dot colours, read from design/tokens.css (--dot-<name>-<theme>), the only place they're written.
  const NAMES = ['brand', 'period', 'follicular', 'ovulation', 'pms'];
  let TOKENS = null;
  function tokens() {
    if (TOKENS) return TOKENS;
    const cs = getComputedStyle(document.documentElement), dot = {};
    NAMES.forEach(n => { dot[n] = { dark: cs.getPropertyValue(`--dot-${n}-dark`).trim(), light: cs.getPropertyValue(`--dot-${n}-light`).trim() }; });
    return (TOKENS = { dot });
  }
  const PHASE_KEY = { menstrual: 'period', follicular: 'follicular', ovulation: 'ovulation', luteal: 'pms' };   // all luteal days = PMS, like "Luteal (PMS)"
  // The phase (or null) for a date, from the app's one cycle engine (index.html getPhaseForDate).
  function phaseInfo(date) {
    const p = window.EB ? EB.getProfile() : {};
    if (!p.cycle || !p.cycle.tracks || !p.cycle.lastStart) return null;
    if (typeof getPhaseForDate !== 'function' || typeof getCycleStart !== 'function') return null;
    try { return getPhaseForDate(date, getCycleStart()) || null; } catch { return null; }
  }
  // Returns the dot colour for a date and theme. brandOnly: the brand pink whatever the phase.
  function brandDotColor(date = today(), theme = currentTheme(), brandOnly = false) {
    const T = tokens().dot;
    if (brandOnly) return T.brand[theme];
    const info = phaseInfo(date);
    const key = info && PHASE_KEY[info.phase];
    return key ? T[key][theme] : T.brand[theme];
  }
  // "Day 24 · PMS days" (or "Likely day 24 · …" for irregular, PCOS/PCOD or unsure cycles), '' with no cycle data.
  // Uses the same stage names as the rest of the app (hormones.js, reasons.js).
  function dayLine(date = today()) {
    const info = phaseInfo(date); if (!info || !window.EBHormones || !window.EBReasons) return '';
    const cyc = EB.getProfile().cycle || {}, per = +cyc.periodLength || 5, len = info.cycleLength || 28;
    const st = EBHormones.stage(Math.min(info.dayNum, len), len, per);
    return EBReasons.DAY_LINE(info.dayNum, st.name, EBReasons.isLikely(cyc));
  }

  // Logos that follow the phase (data-dot="phase") repaint after a period is logged or edited
  // (eb:profile), when the look changes (eb:theme) and at midnight.
  function repaint() {
    document.querySelectorAll('.mf-logo[data-dot="phase"]').forEach(el => el.style.setProperty('--logo-dot', brandDotColor()));
    document.querySelectorAll('.mf-logo[data-dot="brand"]').forEach(el => el.style.setProperty('--logo-dot', brandDotColor(undefined, undefined, true)));
  }
  document.addEventListener('eb:profile', repaint);
  document.addEventListener('eb:theme', repaint);
  (function atMidnight() {
    const n = new Date(), next = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 5);
    setTimeout(() => { repaint(); atMidnight(); }, next - n);
  })();

  // ── Splash · returning (cold launch only) ──
  // The wordmark fades in with an unlit dot, the dot lights up in today's phase colour with
  // one pulse, Glow A and the day line follow, then it crossfades to Home (already drawn
  // underneath). Done within 0.9 s; any tap skips it. Coming back from the background
  // doesn't reload the page, so this never shows then.
  function returning() {
    const dot = brandDotColor(), line = dayLine();
    const s = document.createElement('div');
    s.className = 'ret-splash';
    s.style.setProperty('--logo-dot', dot);
    s.innerHTML = `<div class="spl-glow" aria-hidden="true"></div><div class="spl-stack">${logo({ dot, cls: 'mf-wake' }).replace('<svg ', '<svg data-dot="phase" ')}${line ? `<p class="ret-line">${line}</p>` : ''}</div>`;
    document.body.appendChild(s);
    const ms = v => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(v)) || 0;
    const done = () => { if (!s.isConnected || s.classList.contains('out')) return; s.classList.add('out'); setTimeout(() => s.remove(), ms('--ret-out')); };
    s.addEventListener('pointerdown', done);   // tap to skip
    setTimeout(done, ms('--ret-out-at'));
  }

  window.EBBrand = { logo, brandDotColor, dayLine, returning, repaint, MENUF, _reset: () => { TOKENS = null; } };
  window.brandDotColor = brandDotColor;
})();
