// Hormones card on the Cycle tab: the same five hormones over the same days,
// hers (a monthly cycle) above, a man's (steady, with a daily testosterone
// rhythm) below. Typical shapes, not her measurements. Lines draw in once,
// then she can drag across her panel to read any day.
(function () {
  const H = [
    ['e2', 'Estradiol', '#ff6fae'],
    ['p4', 'Progesterone', '#b28dff'],
    ['lh', 'LH', '#4fc3f7'],
    ['fsh', 'FSH', '#ffd166'],
    ['t', 'Testosterone', '#7bd88f']
  ];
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
  const female = (k, d, len) => lerp(KEY[k], toCanon(d, len));
  const MALE = { e2: .12, p4: .05, lh: .3, fsh: .24 };
  const male = (k, d) => k === 't' ? .58 + .2 * Math.cos(2 * Math.PI * (d - 1)) : MALE[k];

  const W = 320, PH = 96, PAD = 6;
  const xOf = (d, len) => PAD + (d - 1) / (len - 1) * (W - 2 * PAD);
  const yOf = v => PAD + (1 - v) * (PH - 2 * PAD);
  // Catmull-Rom through the points, as cubic Béziers (smooth like Swift Charts' .catmullRom).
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
  function lines(fn, len, step) {
    return H.map(([k, , c]) => {
      const pts = []; for (let d = 1; d <= len + 1e-9; d += step) pts.push([xOf(d, len), yOf(fn(k, d, len))]);
      return `<path class="hz-line" d="${path(pts)}" stroke="${c}"/>`;
    }).join('');
  }

  // What's happening on a given day of her cycle, for the caption under her panel.
  // ctx: { day, len, ovu, periodLen, phase: 'menstrual'|'follicular'|'ovulation'|'luteal', top: [key, name] of the highest hormone that day }
  function hormoneNote(ctx) {
    const { day, len, ovu, phase } = ctx, d = `<b>Day ${day}</b> · `;
    if (phase === 'menstrual') return d + 'Estrogen and progesterone are at their lowest. <b>Low energy is normal</b>, so rest, keep warm and eat iron.';
    if (phase === 'ovulation') return d + 'LH surges to release an egg. Your <b>most fertile days</b>, and energy, confidence and libido peak.';
    if (phase === 'follicular') return day >= ovu - 4
      ? d + 'Estrogen is near its peak. You may feel your <b>most social and sharp</b>. Great days for hard workouts.'
      : d + 'Estrogen is rising, and <b>energy, focus and mood</b> climb with it. A good week to start something new.';
    if (len - day < 5) return d + 'Both hormones are falling fast. <b>PMS days</b>: mood dips, bloating and cravings are common. Be gentle with yourself.';
    return day <= ovu + 6
      ? d + 'Progesterone takes over. You feel <b>calmer and steadier</b>, and a little hungrier than usual.'
      : d + 'Progesterone peaks. <b>Appetite rises</b>, so protein and slow carbs keep you full and steady.';
  }

  // The same day for men, for the caption under his panel: his month stays flat, so each line contrasts with hers.
  function maleNote(ctx) {
    const { day, phase, len } = ctx, d = `<b>Day ${day}</b> · `;
    if (phase === 'menstrual') return d + 'In men, nothing changes. Testosterone <b>peaks every morning</b> and dips by night, the same as any other day.';
    if (phase === 'ovulation') return d + 'Men have no surge and no fertile window. Sperm is made <b>every single day</b>, so there is no monthly peak.';
    if (phase === 'follicular') return d + 'Male hormones follow a <b>24-hour loop</b>, not a monthly one. Each day looks much like the last.';
    if (len - day < 5) return d + 'Men have no pre-period drop. Mood and appetite stay <b>steady all month</b> because hormone levels barely move.';
    return d + 'Men have no progesterone rise. Appetite and calm stay <b>the same as week one</b>. Sleep, stress and training shift levels more than the calendar.';
  }

  function phaseFor(d, len, periodLen) {
    const o = ovuDay(len);
    if (d <= periodLen) return 'menstrual';
    if (d >= o - 1 && d <= o + 1) return 'ovulation';
    return d < o ? 'follicular' : 'luteal';
  }
  function ctxFor(d, len, periodLen) {
    const top = H.map(([k, n]) => [k, n, female(k, d, len)]).sort((a, b) => b[2] - a[2])[0];
    return { day: d, len, ovu: ovuDay(len), periodLen, phase: phaseFor(d, len, periodLen), top: [top[0], top[1]] };
  }

  const dots = (d, len, fn = female) => `<div class="hz-dots" data-sex="${fn === male ? 'm' : 'f'}" style="left:${(xOf(d, len) / W * 100).toFixed(2)}%">${H.map(([k, , c]) =>
    `<i data-k="${k}" style="background:${c};top:${(yOf(fn(k, d, len)) / PH * 100).toFixed(2)}%"></i>`).join('')}</div>`;
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PLAY = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';

  let played = false, uid = 0;   // the sweep plays by itself once per app session
  function html(today, len, periodLen) {
    len = Math.max(20, Math.min(45, Math.round(len || 28)));
    periodLen = Math.max(2, Math.min(10, Math.round(periodLen || 5)));
    today = Math.max(1, Math.min(len, today || 1));
    const o = ovuDay(len), id = 'hz' + (++uid);
    if (!played && !reduce()) setTimeout(() => { const c = document.querySelector(`[data-hz="${id}"]`); if (c) play(c); }, 60);
    played = true;
    const marks = [...new Set([1, 7, 14, 21, 28, len].filter(d => d <= len))];
    const bands = `<rect class="hz-band per" x="${xOf(1, len) - 3}" y="0" width="${xOf(periodLen, len) - xOf(1, len) + 6}" height="${PH}"/>
      <rect class="hz-band ovu" x="${xOf(o - 1, len)}" y="0" width="${xOf(o + 1, len) - xOf(o - 1, len)}" height="${PH}"/>`;
    const clip = n => `<clipPath id="${id}${n}"><rect class="hz-clip" x="-4" y="-8" width="${W + 8}" height="${PH + 16}"/></clipPath>`;
    return `<div class="app-card hz-card" data-hz="${id}" data-len="${len}" data-per="${periodLen}" data-today="${today}">
      <div class="hz-head"><p class="hz-title">Women require special attention. Be kind to yourself.</p>
        <button type="button" class="hz-play" data-hz-play aria-label="Play the hormone animation">${PLAY}</button></div>
      <div class="hz-panel">
        <div class="hz-tag her">Women</div>
        <div class="hz-plot" data-hz-scrub>
          <svg viewBox="0 0 ${W} ${PH}" preserveAspectRatio="none" aria-hidden="true">${clip('a')}${bands}<g clip-path="url(#${id}a)">${lines(female, len, .25)}</g>
            <g class="hz-cursor" style="transform:translateX(${xOf(today, len).toFixed(1)}px)"><line x1="0" x2="0" y1="0" y2="${PH}"/></g></svg>
          ${dots(today, len)}
          <span class="hz-flag per" style="left:${(xOf(1, len) / W * 100).toFixed(1)}%">Period</span>
          <span class="hz-flag ovu" style="left:${(xOf(o, len) / W * 100).toFixed(1)}%">Ovulation</span>
        </div>
        <div class="hz-days">${marks.map(d => `<span data-d="${d}"${Math.abs(d - today) <= 1 ? ' class="hide"' : ''} style="left:${(xOf(d, len) / W * 100).toFixed(1)}%">${d}</span>`).join('')}
          <b class="hz-badge" style="left:${(xOf(today, len) / W * 100).toFixed(2)}%">${today}</b></div>
        <p class="hz-note hz-note-f" aria-live="polite">${hormoneNote(ctxFor(today, len, periodLen))}</p>
      </div>
      <div class="hz-legend-row"><ul class="hz-legend">${H.map(([, n, c]) => `<li><i style="background:${c}"></i>${n}</li>`).join('')}</ul>
        <button type="button" class="hz-info-btn" data-hz-info aria-label="What these hormones do"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v5.5"/><circle cx="12" cy="7.6" r=".6" fill="currentColor"/></svg></button></div>
      <div class="hz-panel">
        <div class="hz-tag him">Men</div>
        <div class="hz-plot"><svg viewBox="0 0 ${W} ${PH}" preserveAspectRatio="none" aria-hidden="true">${clip('b')}<g clip-path="url(#${id}b)">${lines(male, len, 1 / 12)}</g>
          <g class="hz-cursor" style="transform:translateX(${xOf(today, len).toFixed(1)}px)"><line x1="0" x2="0" y1="0" y2="${PH}"/></g></svg>
          ${dots(today, len, male)}</div>
        <p class="hz-note hz-note-m" aria-live="polite">${maleNote(ctxFor(today, len, periodLen))}</p>
      </div>
      <p class="app-muted small">For information only: typical patterns, not your own levels. Not about one body being better, just different. Yours changes every week and deserves care that keeps up.</p>
    </div>`;
  }

  // Put the marker on a (possibly fractional) day: cursor, dots, badge, caption.
  function setDay(card, d) {
    const len = +card.dataset.len, per = +card.dataset.per, x = xOf(d, len), pct = (x / W * 100).toFixed(2) + '%', day = Math.round(d);
    card.querySelectorAll('.hz-cursor').forEach(c => { c.style.transform = `translateX(${x.toFixed(1)}px)`; });
    card.querySelectorAll('.hz-dots').forEach(dw => { const fn = dw.dataset.sex === 'm' ? male : female; dw.style.left = pct;
      dw.querySelectorAll('i').forEach(i => { i.style.top = (yOf(fn(i.dataset.k, d, len)) / PH * 100).toFixed(2) + '%'; }); });
    const badge = card.querySelector('.hz-badge'); badge.style.left = pct;
    if (badge.textContent !== String(day)) {
      badge.textContent = day;
      card.querySelectorAll('.hz-days span').forEach(s => s.classList.toggle('hide', Math.abs(+s.dataset.d - d) < 1.6));
      const ctx = ctxFor(day, len, per);
      card.querySelector('.hz-note-f').innerHTML = hormoneNote(ctx);
      card.querySelector('.hz-note-m').innerHTML = maleNote(ctx);
      return true;
    }
    return false;
  }
  // Reveal both graphs up to day d (the reel's "drawing as the days go by").
  function reveal(card, d) {
    const len = +card.dataset.len, w = xOf(d, len) + 4;
    card.querySelectorAll('.hz-clip').forEach(r => r.setAttribute('width', Math.max(0, w)));
  }

  // Play: sweep day 1 → last day, pause, then settle back on today.
  let run = 0;
  function play(card) {
    const me = ++run, len = +card.dataset.len, today = +card.dataset.today;
    card.classList.add('hz-playing');
    if (reduce()) { reveal(card, len + 1); setDay(card, today); card.classList.remove('hz-playing'); return; }
    const T = (len - 1) * 412, t0 = performance.now(), ease = k => k;   // steady, 0.8× the reel's pace: about 0.4 s per day
    card.classList.add('hz-sweep');
    const step = () => {
      if (me !== run || !card.isConnected) return;
      const k = Math.min(1, (performance.now() - t0) / T), d = 1 + ease(k) * (len - 1);
      reveal(card, d); setDay(card, d);
      if (k < 1) return setTimeout(step, 16);   // timers, not rAF, so it also runs while the page isn't painted
      card.classList.remove('hz-sweep');
      setTimeout(() => { if (me !== run || !card.isConnected) return; setDay(card, today); reveal(card, len + 1); card.classList.remove('hz-playing'); }, 700);
    };
    reveal(card, 1); step();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-hz-play]'); if (!b) return;
    if (window.EBNative && EBNative.haptic) EBNative.haptic('light');
    play(b.closest('[data-hz]'));
  });

  // Drag across her panel to read a day; a light tick on each new day. Stops a running sweep.
  let drag = null;
  function pick(card, plot, clientX) {
    const len = +card.dataset.len, r = plot.getBoundingClientRect();
    const x = (clientX - r.left) / r.width * W;
    const d = Math.max(1, Math.min(len, Math.round((x - PAD) / (W - 2 * PAD) * (len - 1) + 1)));
    if (setDay(card, d) && window.EBNative && EBNative.haptic) EBNative.haptic('light');
  }
  document.addEventListener('pointerdown', e => {
    const plot = e.target.closest && e.target.closest('[data-hz-scrub]'); if (!plot) return;
    const card = plot.closest('[data-hz]'); run++; card.classList.remove('hz-playing', 'hz-sweep'); reveal(card, +card.dataset.len + 1);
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
  function spark(k, fn, c, step) {
    const w = 140, h = 44, pts = [];
    for (let d = 1; d <= 28 + 1e-9; d += step) pts.push([4 + (d - 1) / 27 * (w - 8), 4 + (1 - fn(k, d, 28)) * (h - 8)]);
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${path(pts)}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
  }
  const GLAND = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-4.4-7-10a7 7 0 0 1 14 0c0 5.6-7 10-7 10z"/><circle cx="12" cy="11" r="2.4"/></svg>';
  function infoHTML() {
    return `<div class="hzi-page" role="dialog" aria-modal="true" aria-label="Hormones explained">
      <header class="hzi-head"><button type="button" class="hzi-back" data-hz-info-close aria-label="Back"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button><b>Hormones explained</b><span></span></header>
      <div class="hzi-body">
        <p class="hzi-lead">Women and men make the <b>same five hormones</b>. In men they stay fairly steady. In women they rise and fall in a pattern that repeats every month, and that pattern shapes energy, mood, hunger and sleep.</p>
        ${H.map(([k, n, c]) => { const a = ABOUT[k]; return `<section class="hzi-sec" style="--c:${c}">
          <div class="hzi-title"><i></i><div><h3>${n}</h3><p>${a.what}</p></div></div>
          <div class="hzi-art">
            <div><span class="hzi-who her">Women</span>${spark(k, female, c, .25)}</div>
            <div><span class="hzi-who him">Men</span>${spark(k, male, c, 1 / 12)}</div>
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

  window.EBHormones = { html };
})();
