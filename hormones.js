// Hormones card on the Cycle tab: the same five hormones over the same days,
// hers (a monthly cycle) above, a man's (flat all month) below, on one x- and
// y-scale. Only one line is lit at a time (--ph-now); chips pick which.
// Typical shapes, not her measurements. Design rules: DESIGN_SYSTEM.md §14.
(function () {
  const H = [['e2', 'Estradiol'], ['p4', 'Progesterone'], ['lh', 'LH'], ['fsh', 'FSH'], ['t', 'Testosterone']];
  // Chips show short names; the full names are on the explainer page (ⓘ).
  const SHORT = { e2: 'E2', p4: 'P4', lh: 'LH', fsh: 'FSH', t: 'T' };
  // Each hormone's colour token (design/tokens.css), carried as --hc on its line, dot and chip.
  const HC = { e2: 'estradiol', p4: 'progesterone', lh: 'lh', fsh: 'fsh', t: 'testosterone' };
  const hc = k => `--hc:var(--c-hormone-${HC[k]})`;
  // Typical 28-day shapes (0–1, each hormone on its own scale), after the
  // classic charts of a cycle with ovulation on day 14.
  const KEY = {
    e2:  [[1, .15], [5, .2], [9, .42], [12, .85], [13, 1], [14, .7], [16, .33], [19, .5], [22, .62], [25, .45], [28, .16]],
    p4:  [[1, .05], [13, .05], [14, .08], [16, .3], [19, .75], [21, 1], [23, .9], [26, .42], [28, .08]],
    lh:  [[1, .12], [11, .14], [12, .22], [13, .62], [14, 1], [15, .42], [16, .16], [20, .1], [28, .12]],
    fsh: [[1, .35], [3, .46], [6, .3], [10, .22], [13, .42], [14, .6], [15, .3], [18, .15], [25, .2], [28, .36]],
    t:   [[1, .22], [10, .26], [13, .4], [14, .46], [15, .34], [18, .24], [28, .22]]
  };
  const lerp = (pts, x) => {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], k = (x - x0) / (x1 - x0);
      return y0 + (y1 - y0) * (0.5 - Math.cos(Math.PI * k) / 2);   // eased, no corners
    }
    return pts[pts.length - 1][1];
  };
  // Her day → the 28-day chart's day. The luteal half stays ~14 days, so only
  // the first half stretches or shrinks with her cycle length.
  const ovuDay = len => Math.max(8, len - 14);
  const toCanon = (d, len) => { const o = ovuDay(len); return d <= o ? 1 + (d - 1) * 13 / (o - 1) : 14 + (d - o) * 14 / (len - o); };
  const fromCanon = (c, len) => { const o = ovuDay(len); return c <= 14 ? 1 + (c - 1) * (o - 1) / 13 : o + (c - 14) * (len - o) / 14; };
  const female = (k, d, len) => lerp(KEY[k], toCanon(d, len));
  // The Today chart reads follicular → ovulation → luteal → period: place 1 is the day after the
  // period ends, the last place is the period's last day. per = 0 keeps the plain day-1 order.
  const dayAt = (p, len, per = 0) => { const d = p + per; return d > len + .5 ? d - len : d; };
  const posOf = (d, len, per = 0) => ((d - 1 - per) % len + len) % len + 1;
  // Men: no monthly peak (sperm is made every day). Four lines are flat; testosterone keeps a small
  // daily rhythm (highest each morning, lowest at night), the same every day.
  const MALE = { e2: .12, p4: .05, lh: .3, fsh: .24, t: .58 };
  const male = (k, d = 1) => k === 't' ? MALE.t + .08 * Math.cos(2 * Math.PI * (d - 1)) : MALE[k];

  // One x-scale (her days) and one y-scale (0–1) for both charts; only the height differs.
  const W = 320, PH_F = 96, PH_M = 60, PAD = 6;
  const xOf = (d, len) => PAD + (d - 1) / (len - 1) * (W - 2 * PAD);
  const yOf = (v, ph) => PAD + (1 - v) * (ph - 2 * PAD);
  const pct = (v, of) => (v / of * 100).toFixed(2) + '%';
  // Catmull-Rom through the points, as cubic Béziers.
  function path(pts) {
    let s = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      s += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return s;
  }
  const herLines = (len, sel, per = 0) => H.map(([k]) => {
    const pts = []; for (let p = 1; p <= len + 1e-9; p += .25) pts.push([xOf(p, len), yOf(female(k, dayAt(p, len, per), len), PH_F)]);
    return `<path class="hc-line${k === sel ? ' on' : ''}" data-k="${k}" style="${hc(k)}" d="${path(pts)}"/>`;
  }).join('');
  const hisLines = (len, sel) => H.map(([k]) => {
    let d;
    if (k === 't') { const pts = []; for (let x = 1; x <= len + 1e-9; x += 1 / 12) pts.push([xOf(x, len), yOf(male(k, x), PH_M)]); d = path(pts); }
    else { const y = yOf(male(k), PH_M).toFixed(1); d = `M${xOf(1, len).toFixed(1)},${y}L${xOf(len, len).toFixed(1)},${y}`; }
    return `<path class="hc-line${k === sel ? ' on' : ''}" data-k="${k}" style="${hc(k)}" d="${d}"/>`;
  }).join('');

  // Phases and what's lit.
  function phaseFor(d, len, per) {
    const o = ovuDay(len);
    if (d <= per) return 'menstrual';
    if (d >= o - 1 && d <= o + 1) return 'ovulation';
    return d < o ? 'follicular' : 'luteal';
  }
  // Still: the hormone that matters most that day.
  const MAIN = { menstrual: 'e2', follicular: 'e2', ovulation: 'lh', luteal: 'p4' };
  // Playing: hands off along the cycle (on the 28-day scale).
  const handoff = (d, len) => { const c = Math.round(toCanon(d, len)); return c <= 6 ? 'fsh' : c <= 12 ? 'e2' : c <= 16 ? 'lh' : 'p4'; };

  // The text under her chart: a short name for the stretch she's in, and one sentence.
  // Only the key phrase is lit (--c-ink); the rest stays --c-ink-2.
  const key = t => `<span class="hc-key">${t}</span>`;
  function noteFor(d, len, per) {
    const ph = phaseFor(d, len, per), o = ovuDay(len);
    if (ph === 'menstrual') return { id: 'per', name: 'Period', text: `Estrogen and progesterone are at their lowest. ${key('Low energy is normal')}, so rest, keep warm and eat iron.` };
    if (ph === 'ovulation') return { id: 'ovu', name: 'LH surge', text: `LH surges to release an egg. Your ${key('most fertile days')}, and energy, confidence and libido peak.` };
    if (ph === 'follicular') return d >= o - 4
      ? { id: 'e2peak', name: 'Estrogen peak', text: `You may feel your ${key('most social and sharp')}. Great days for hard workouts.` }
      : { id: 'e2rise', name: 'Estrogen rising', text: `${key('Energy, focus and mood')} climb with it. A good week to start something new.` };
    if (len - d < 5) return { id: 'pms', name: 'PMS days', text: `Both hormones are falling fast. Mood dips, bloating and cravings are common. ${key('Be gentle with yourself')}.` };
    return d <= o + 6
      ? { id: 'p4rise', name: 'Progesterone rising', text: `You feel ${key('calmer and steadier')}, and a little hungrier than usual.` }
      : { id: 'p4peak', name: 'Progesterone peak', text: `${key('Appetite rises')}, so protein and slow carbs keep you full and steady.` };
  }

  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PLAY = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
  const INFO = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v5.5"/><circle cx="12" cy="7.6" r=".6" fill="currentColor"/></svg>';

  let played = false, uid = 0;   // plays by itself once per app session
  function html(today, len, periodLen, opts = {}) {   // opts.label false: the page's heading names the cycle
    len = Math.max(20, Math.min(45, Math.round(len || 28)));
    periodLen = Math.max(2, Math.min(10, Math.round(periodLen || 5)));
    today = Math.max(1, Math.min(len, today || 1));
    const o = ovuDay(len), id = 'hz' + (++uid), sel = MAIN[phaseFor(today, len, periodLen)], n = noteFor(today, len, periodLen);
    if (!played) setTimeout(() => { const c = document.querySelector(`[data-hz="${id}"]`); if (c) play(c); }, 60);
    played = true;
    const tp = posOf(today, len, periodLen), at = d => posOf(d, len, periodLen);
    // Day numbers under the chart: where follicular starts, ovulation, day 21, where the period starts, its last day.
    const marks = []; [periodLen + 1, o, 21, 1, periodLen].filter(d => d >= 1 && d <= len).sort((a, b) => at(a) - at(b))
      .forEach(d => { if (!marks.length || at(d) - at(marks[marks.length - 1]) >= 3) marks.push(d); });
    const perX = xOf(len - periodLen + 1, len), perW = xOf(len, len) - perX, ovX = xOf(at(o) - 1, len), ovW = xOf(at(o) + 1, len) - ovX;
    const scrub = ph => `<g class="hc-cursor" style="transform:translateX(${xOf(tp, len).toFixed(1)}px)"><line class="hc-scrub" x1="0" x2="0" y1="0" y2="${ph}"/></g>`;
    const dot = (fn, ph) => H.map(([k]) => `<i class="hc-dot${k === sel ? ' on' : ''}" data-k="${k}" style="${hc(k)};left:${pct(xOf(tp, len), W)};top:${pct(yOf(fn(k, today, len), ph), ph)}"></i>`).join('');
    return `<div class="app-card hz-card" data-hz="${id}" data-len="${len}" data-per="${periodLen}" data-today="${today}" data-day="${today}" data-pin="" data-sel="${sel}" data-note="${n.id}">
      <div class="hc-head">
  <div class="hc-chips" role="group" aria-label="Highlight hormones (pick one or more)">${H.map(([k, name]) =>
        `<button type="button" class="hc-chip${k === sel ? ' on' : ''}" data-hz-chip="${k}" style="${hc(k)}" aria-pressed="false"><i class="hc-chip-dot" aria-hidden="true"></i><span aria-hidden="true">${SHORT[k]}</span><span class="eb-sr">${name}</span></button>`).join('')}</div>
        <button type="button" class="hc-play" data-hz-play aria-label="Play the hormone animation">${PLAY}</button>
      </div>
      <div class="hc-block">
        ${opts.label === false ? '' : `<p class="hc-label">Women · ${len}-day cycle</p>`}
        <div class="hc-plot" data-hz-scrub style="aspect-ratio:${W} / ${PH_F}">
          <svg viewBox="0 0 ${W} ${PH_F}" preserveAspectRatio="none" aria-hidden="true">
            <rect class="hc-band" x="${perX - 3}" y="0" width="${perW + 6}" height="${PH_F}"/><rect class="hc-band" x="${ovX}" y="0" width="${ovW}" height="${PH_F}"/>
            ${herLines(len, sel, periodLen)}${scrub(PH_F)}</svg>
          <span class="hc-flag" style="left:${pct(perX - 3, W)}">Period</span><span class="hc-flag" style="left:${pct(ovX, W)}">Ovulation</span>
          ${dot(female, PH_F)}
        </div>
        <div class="hc-days" aria-hidden="true">${marks.map(d => `<span data-p="${at(d)}"${Math.abs(at(d) - tp) < 3.2 ? ' hidden' : ''} style="left:${pct(xOf(at(d), len), W)}">${d}</span>`).join('')}<b class="hc-today" style="left:${pct(xOf(tp, len), W)}">Today</b></div>
        <input type="range" class="hc-slider" min="1" max="${len}" step="1" value="${tp}" aria-label="Day of the cycle" aria-valuetext="Day ${today}" data-hz-slider>
        <div class="hc-read"><p class="hc-dayline"><span class="hc-dnum">Day ${today}</span> · <span class="hc-swap hc-dname">${n.name}</span></p>
        <p class="hc-desc hc-swap" aria-live="polite">${n.text}</p></div>
      </div>
      <button type="button" class="hc-disclaimer" data-hz-info>${INFO}<span>Typical patterns, not your own levels.</span></button>
    </div>`;
  }

  // Which hormones are lit: the chips she picked (one or more) win; otherwise one automatic
  // hormone, handing off while playing, or the day's main hormone when still.
  const pins = card => (card.dataset.pin || '').split(',').filter(Boolean);
  const selFor = (card, d) => { const p = pins(card); if (p.length) return p;
    return [card.classList.contains('hc-playing') ? handoff(d, +card.dataset.len) : MAIN[phaseFor(Math.round(d), +card.dataset.len, +card.dataset.per)]]; };
  function light(card, ks) {
    const key = ks.join(','); if (card.dataset.sel === key) return;
    card.dataset.sel = key;
    const p = pins(card);
    card.querySelectorAll('.hc-line, .hc-dot').forEach(l => l.classList.toggle('on', ks.includes(l.dataset.k)));
    // Lit lines draw on top of the dimmed ones (just under the scrubber).
    card.querySelectorAll('.hc-plot svg').forEach(svg => { const cur = svg.querySelector('.hc-cursor'); svg.querySelectorAll('.hc-line.on').forEach(l => svg.insertBefore(l, cur)); });
    card.querySelectorAll('.hc-chip').forEach(c => { c.classList.toggle('on', ks.includes(c.dataset.hzChip)); c.setAttribute('aria-pressed', String(p.includes(c.dataset.hzChip))); });
  }
  // Swap the phase name and sentence: fade out 200ms, swap, fade in (no fade with Reduce Motion).
  function swapNote(card, n) {
    if (card.dataset.note === n.id) return;
    card.dataset.note = n.id;
    const els = [card.querySelector('.hc-dname'), card.querySelector('.hc-desc')];
    const put = () => { els[0].textContent = n.name; els[1].innerHTML = n.text; };
    if (reduce()) return put();
    els.forEach(e => e.classList.add('out'));
    clearTimeout(card._swap);
    card._swap = setTimeout(() => { put(); els.forEach(e => e.classList.remove('out')); }, 200);
  }
  // Put the day (possibly fractional while playing): scrubber, dot on the lit line, axis, text.
  const posIn = (card, d) => posOf(d, +card.dataset.len, +card.dataset.per);
  function setDay(card, p) {
    const len = +card.dataset.len, per = +card.dataset.per, d = dayAt(p, len, per), x = xOf(p, len), day = Math.max(1, Math.min(len, Math.round(d)));
    light(card, selFor(card, d));
    card.querySelectorAll('.hc-cursor').forEach(c => { c.style.transform = `translateX(${x.toFixed(1)}px)`; });
    card.querySelectorAll('.hc-plot').forEach(pl => {
      const men = pl.classList.contains('hc-men'), ph = men ? PH_M : PH_F;
      pl.querySelectorAll('.hc-dot.on').forEach(dot => { const k = dot.dataset.k, v = men ? male(k, d) : female(k, d, len);
        dot.style.left = pct(x, W); dot.style.top = pct(yOf(v, ph), ph); });
    });
    const t = card.querySelector('.hc-today'); t.style.left = pct(x, W);
    const changed = String(day) !== card.dataset.day;
    if (changed) {
      card.dataset.day = day; t.textContent = day === +card.dataset.today ? 'Today' : day;
      card.querySelector('.hc-dnum').textContent = `Day ${day}`;
      const sl = card.querySelector('.hc-slider'); sl.value = Math.round(p); sl.setAttribute('aria-valuetext', `Day ${day}`);
      const gap = day === +card.dataset.today ? 3.2 : 1.6;   // "Today" is wider than a number
      card.querySelectorAll('.hc-days span').forEach(s => { s.hidden = Math.abs(+s.dataset.p - p) < gap; });
      swapNote(card, noteFor(day, len, per));
    }
    return changed;
  }

  // Play: day 1 → the last day at 250ms a day, then stop there.
  // Reduce Motion: four steps (one per hand-off stretch), 1.5s each.
  let run = 0;
  function stop(card) { run++; card.classList.remove('hc-playing'); }
  function play(card) {
    const me = ++run, len = +card.dataset.len, alive = () => me === run && card.isConnected;
    card.classList.add('hc-playing');
    if (reduce()) {
      const stops = [10, 14, 22, 3].map(c => posIn(card, Math.round(fromCanon(c, len))));
      let i = 0;
      const next = () => { if (!alive()) return; setDay(card, stops[i]); if (++i < stops.length) setTimeout(next, 1500); else setTimeout(() => { if (!alive()) return; card.classList.remove('hc-playing'); setDay(card, posIn(card, +card.dataset.today)); }, 1500); };
      return next();
    }
    const T = (len - 1) * 250, t0 = performance.now();
    const step = () => {
      if (!alive()) return;
      const k = Math.min(1, (performance.now() - t0) / T);
      setDay(card, 1 + k * (len - 1));
      if (k < 1) return setTimeout(step, 16);   // timers, not rAF, so it also runs while the page isn't painted
      card.classList.remove('hc-playing');
      setTimeout(() => { if (alive()) setDay(card, posIn(card, +card.dataset.today)); }, 700);   // back to "Today, you're here"
    };
    step();
  }
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const b = e.target.closest('[data-hz-play]');
    if (b) { if (window.EBNative && EBNative.haptic) EBNative.haptic('light'); return play(b.closest('[data-hz]')); }
    // Chips toggle: pick one or more hormones (no hand-off while any are picked); none picked = automatic.
    const c = e.target.closest('[data-hz-chip]'); if (!c) return;
    const card = c.closest('[data-hz]'), k = c.dataset.hzChip, p = pins(card);
    card.dataset.pin = (p.includes(k) ? p.filter(x => x !== k) : [...p, k]).join(',');
    card.dataset.sel = '';
    setDay(card, posIn(card, +card.dataset.day));
  });
  // Slider and dragging across her chart read any day; both stop a running play.
  document.addEventListener('input', e => {
    const s = e.target.closest && e.target.closest('[data-hz-slider]'); if (!s) return;
    const card = s.closest('[data-hz]'); stop(card); setDay(card, +s.value);
  });
  let drag = null;
  function pick(card, plot, clientX) {
    const len = +card.dataset.len, r = plot.getBoundingClientRect();
    const x = (clientX - r.left) / r.width * W;
    const d = Math.max(1, Math.min(len, Math.round((x - PAD) / (W - 2 * PAD) * (len - 1) + 1)));
    if (setDay(card, d) && window.EBNative && EBNative.haptic) EBNative.haptic('light');
  }
  document.addEventListener('pointerdown', e => {
    const plot = e.target.closest && e.target.closest('[data-hz-scrub]'); if (!plot) return;
    const card = plot.closest('[data-hz]'); stop(card);
    drag = { plot, card }; plot.setPointerCapture && plot.setPointerCapture(e.pointerId);
    pick(card, plot, e.clientX);
  });
  document.addEventListener('pointermove', e => { if (drag) pick(drag.card, drag.plot, e.clientX); });
  ['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => { drag = null; }));

  // ── "Hormones explained": a full page, one section per hormone ──
  const ABOUT = {
    e2: { what: 'The main form of estrogen.', where: ['Ovaries', 'Testes and body fat, in small amounts'],
      her: 'Builds the lining of the uterus after your period, then peaks just before ovulation and sets off the LH surge. Keeps bones strong, skin plump and mood bright.',
      him: 'Made in small amounts from testosterone. Men need it for strong bones, sex drive and healthy sperm.',
      feel: 'When it’s rising you tend to feel more energetic, social and sharp.' },
    p4: { what: 'The “calm and settle” hormone.', where: ['The empty follicle after ovulation (corpus luteum)', 'Adrenal glands and testes, in small amounts'],
      her: 'Takes over after ovulation to get the uterus ready for a possible pregnancy. Warms your body by about 0.3 °C and raises appetite. When it drops, your period starts.',
      him: 'Stays low and steady. Mostly a building block the body turns into other hormones, including testosterone.',
      feel: 'Calmer and sleepier when high. The fall before your period is a big part of PMS.' },
    lh: { what: 'Luteinizing hormone, a messenger from the brain.', where: ['Pituitary gland, at the base of the brain', 'Pituitary gland'],
      her: 'Low most of the month, then surges for about a day. That surge releases an egg 24–36 hours later. Ovulation tests look for it.',
      him: 'Sent out in small pulses all day. Each pulse tells the testes to make testosterone.',
      feel: 'You won’t feel LH itself, but some women notice a twinge on one side at ovulation.' },
    fsh: { what: 'Follicle-stimulating hormone, another brain messenger.', where: ['Pituitary gland', 'Pituitary gland'],
      her: 'Rises around your period to wake up a group of follicles in the ovaries. One of them grows into the egg that’s released.',
      him: 'Stays steady and keeps sperm production going.',
      feel: 'Works behind the scenes. Doctors measure it to check fertility and perimenopause.' },
    t: { what: 'The main “male” hormone, which women make too.', where: ['Ovaries and adrenal glands', 'Testes'],
      her: 'Made in small amounts. Supports sex drive, muscle and energy, and rises a little around ovulation.',
      him: 'The main sex hormone. Builds muscle and bone, drives libido and sperm. Highest in the morning, lowest at night, every day.',
      feel: 'In women, the small rise near ovulation is one reason libido often peaks then.' }
  };
  // Illustration: a 28-day sparkline of the hormone, hers over his.
  function spark(k, fn, step) {
    const w = 140, h = 44, pts = [];
    for (let d = 1; d <= 28 + 1e-9; d += step) pts.push([4 + (d - 1) / 27 * (w - 8), 4 + (1 - fn(k, d, 28)) * (h - 8)]);
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${path(pts)}" fill="none" style="stroke:var(--c)" stroke-width="2.2" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
  }
  const GLAND = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-4.4-7-10a7 7 0 0 1 14 0c0 5.6-7 10-7 10z"/><circle cx="12" cy="11" r="2.4"/></svg>';
  // The whole month at a glance: women's chart, then men's, every line lit.
  function chartsHTML() {
    const len = 28;
    const plot = (lines, ph, label) => `<p class="hc-label">${label}</p>
      <div class="hc-plot" style="aspect-ratio:${W} / ${ph}"><svg viewBox="0 0 ${W} ${ph}" preserveAspectRatio="none" aria-hidden="true">${lines}<g class="hzi-cursor" style="transform:translateX(${xOf(1, len).toFixed(1)}px)"><line class="hc-scrub" x1="0" x2="0" y1="0" y2="${ph}"/></g></svg></div>`;
    return `<div class="app-card hzi-charts">
      <div class="hzi-top"><div class="hzi-legend">${H.map(([k, n]) => `<span style="${hc(k)}"><i class="hc-chip-dot" aria-hidden="true"></i>${n}</span>`).join('')}</div>
        <button type="button" class="hc-play" data-hzi-play aria-label="Play the month">${PLAY}</button></div>
      ${plot(herLines(len, null), PH_F, 'Women · 28-day cycle')}
      ${plot(hisLines(len, null), PH_M, 'Men · the same 28 days')}
      <div class="hzi-axis" aria-hidden="true"><span>Day 1</span><span class="hzi-now">14</span><span>28</span></div>
    </div>`;
  }
  function infoHTML() {
    return `<div class="hzi-page" role="dialog" aria-modal="true" aria-label="Hormones explained">
      <header class="hzi-head"><button type="button" class="hzi-back" data-hz-info-close aria-label="Back"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button><b>Hormones explained</b></header>
      <div class="hzi-body">
        ${chartsHTML()}
        <p class="hzi-lead">Women and men make the <b>same five hormones</b>. In men they stay fairly steady. In women they rise and fall in a pattern that repeats every month, and that pattern shapes energy, mood, hunger and sleep.</p>
        ${H.map(([k, n]) => { const a = ABOUT[k]; return `<section class="hzi-sec" style="${hc(k)};--c:var(--hc)">
          <div class="hzi-title"><i></i><div><h3>${n}</h3><p>${a.what}</p></div></div>
          <div class="hzi-art">
            <div><span class="hzi-who her">Women</span>${spark(k, female, .25)}</div>
            <div><span class="hzi-who him">Men</span>${spark(k, (kk, dd) => male(kk, dd), 1 / 12)}</div>
            <small>One month · day 1 to 28</small>
          </div>
          <dl class="hzi-dl">
            <div><dt>${GLAND}Made in</dt><dd><b>Women:</b> ${a.where[0]}<br><b>Men:</b> ${a.where[1]}</dd></div>
            <div><dt class="her">In women</dt><dd>${a.her}</dd></div>
            <div><dt class="him">In men</dt><dd>${a.him}</dd></div>
            <div><dt>How you may feel it</dt><dd>${a.feel}</dd></div>
          </dl>
        </section>`; }).join('')}
        <p class="app-muted small hzi-foot">General information, not medical advice. If your cycle changes a lot, talk to a doctor.</p>
      </div>
    </div>`;
  }
  function openInfo() {
    if (document.getElementById('hzInfo')) return;
    const ov = document.createElement('div'); ov.id = 'hzInfo'; ov.className = 'hzi-overlay'; ov.innerHTML = infoHTML();
    document.body.appendChild(ov);
    setTimeout(() => ov.classList.add('in'), 10);
    if (window.EBAnalytics) EBAnalytics.track('hormones_info_opened');
  }
  function closeInfo() {
    const ov = document.getElementById('hzInfo'); if (!ov) return;
    ov.classList.remove('in'); setTimeout(() => ov.remove(), 280);
  }
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    if (e.target.closest('[data-hz-info]')) { if (window.EBNative && EBNative.haptic) EBNative.haptic('light'); return openInfo(); }
    if (e.target.closest('[data-hz-info-close]')) return closeInfo();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeInfo(); });
  // Explainer play: a day line sweeps both charts from day 1 to 28 (250ms a day), so you can watch
  // hers rise and fall while his stay flat. Reduce Motion: four steps, 1.5s each.
  let hziRun = 0;
  function playInfo(box) {
    const me = ++hziRun, len = 28, alive = () => me === hziRun && box.isConnected;
    const now = box.querySelector('.hzi-now');
    const put = d => { box.querySelectorAll('.hzi-cursor').forEach(g => { g.style.transform = `translateX(${xOf(d, len).toFixed(1)}px)`; }); if (now) now.textContent = `Day ${Math.round(d)}`; };
    const end = () => setTimeout(() => { if (!alive()) return; box.classList.remove('hzi-playing'); if (now) now.textContent = '14'; }, 700);
    box.classList.add('hzi-playing');
    if (reduce()) { const stops = [3, 10, 14, 22]; let i = 0;
      const next = () => { if (!alive()) return; put(stops[i]); if (++i < stops.length) setTimeout(next, 1500); else end(); }; return next(); }
    const T = (len - 1) * 250, t0 = performance.now();
    const step = () => { if (!alive()) return; const k = Math.min(1, (performance.now() - t0) / T); put(1 + k * (len - 1)); if (k < 1) setTimeout(step, 16); else end(); };
    step();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-hzi-play]'); if (!b) return;
    if (window.EBNative && EBNative.haptic) EBNative.haptic('light');
    playInfo(b.closest('.hzi-charts'));
  });

  // Where a day sits, by the same mapping as the chart: its phase, whether it's one of the
  // last 5 days (PMS days), and the chart's short name for it ("PMS days", "Estrogen rising"…).
  const stage = (d, len, per) => { const phase = phaseFor(d, len, per); return { phase, late: phase === 'luteal' && len - d < 5, name: noteFor(d, len, per).name }; };
  window.EBHormones = { html, stage };
})();
