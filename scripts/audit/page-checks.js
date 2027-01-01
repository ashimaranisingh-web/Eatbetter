// Runs inside the test browser. window.__menufiAudit() measures what is on screen now and returns findings:
// { check, severity, where, detail }. "where" names the element the way a designer would find it.
(function () {
  const SCALE = new Set([0, 4, 8, 12, 16, 24, 32, 40]);
  const TAP = 44;

  const vis = e => {
    const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
    if (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true, contentVisibilityAuto: true })) return false;   // closed <details>, hidden, see-through
    const s = getComputedStyle(e);
    if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) return false;
    for (let p = e.parentElement; p && p !== document.documentElement; p = p.parentElement) {
      const ps = getComputedStyle(p); if (+ps.opacity === 0 || ps.visibility === 'hidden') return false;
      // Folded away: a box that clips its content (closed accordion, scroller) and this element lies outside it.
      if (ps.overflowX !== 'visible' || ps.overflowY !== 'visible') {
        const pr = p.getBoundingClientRect();
        const w = Math.min(r.right, pr.right) - Math.max(r.left, pr.left), h = Math.min(r.bottom, pr.bottom) - Math.max(r.top, pr.top);
        if (w < 1 || h < 1) return false;
      }
    }
    return true;
  };
  const label = e => {
    const cls = (e.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.');
    const id = e.id ? `#${e.id}` : '';
    const txt = (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 32);
    return `${e.tagName.toLowerCase()}${id}${cls ? '.' + cls : ''}${txt ? ` “${txt}”` : ''}`;
  };
  const px = v => parseFloat(v) || 0;
  const ownText = e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
  const inTabbar = e => !!e.closest('.eb-tabbar');

  // The layer the user is looking at: an open sheet or page on top, else the current tab.
  function scope() {
    // Whatever covers the middle of the screen, climbed up to the full-screen layer that holds it
    // (a sheet's backdrop, a page opened on top, setup). Falls back to the current tab.
    const vw = innerWidth, vh = innerHeight;
    for (let e = document.elementFromPoint(vw / 2, vh / 2); e && e !== document.body; e = e.parentElement) {
      const st = getComputedStyle(e).position, r = e.getBoundingClientRect();
      if ((st === 'fixed' || st === 'absolute') && r.width >= vw * 0.9 && r.height >= vh * 0.5 && !e.matches('.app-page')) return e;
    }
    return document.querySelector('.app-page:not([hidden])') || document.body;
  }

  // Phase colours, resolved to rgb so they can be compared with computed colours.
  function phaseColours() {
    const t = document.createElement('i'); document.body.appendChild(t);
    const out = {};
    for (const k of ['period', 'follicular', 'ovulation', 'pms']) { t.style.color = `var(--ph-${k})`; out[getComputedStyle(t).color] = k; }
    const allowed = new Set();
    // --ph-now-bright: tertiary text links, the app's accent (CLAUDE.md; Ash, 28 Dec)
    for (const k of ['--c-ink', '--c-ink-2', '--c-ink-3', '--c-advice', '--c-btn-primary-text', '--c-btn-primary', '--ph-now-bright']) { t.style.color = `var(${k})`; allowed.add(getComputedStyle(t).color); }
    t.remove();
    return { phase: out, allowed };
  }

  // A tap area can be bigger than the visible box through an invisible ::before/::after.
  function tapSize(e) {
    const r = e.getBoundingClientRect(); let w = r.width, h = r.height;
    for (const pe of ['::before', '::after']) {
      const s = getComputedStyle(e, pe);
      if (!s.content || s.content === 'none' || s.position !== 'absolute') continue;
      const pw = px(s.width), ph = px(s.height);
      const l = px(s.left), rr = px(s.right), t = px(s.top), b = px(s.bottom);
      const byInset = (s.left !== 'auto' && s.right !== 'auto') ? r.width - l - rr : 0;
      const byInsetH = (s.top !== 'auto' && s.bottom !== 'auto') ? r.height - t - b : 0;
      w = Math.max(w, pw, byInset); h = Math.max(h, ph, byInsetH);
    }
    return [Math.round(w), Math.round(h)];
  }

  // Contrast between a text colour and the first solid colour behind it (WCAG formula).
  // Any CSS colour (oklch, rgba…) to [r, g, b, a], by letting the browser paint it.
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgb = c => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const over = (top, under) => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3]));
  // The colour behind an element: see-through backgrounds layered on the first solid one (else the black page).
  function behind(e) {
    const layers = [];
    for (let p = e; p; p = p.parentElement) {
      const st = getComputedStyle(p); if (st.backgroundImage !== 'none') break;
      const c = rgb(st.backgroundColor); if (c[3] > 0) layers.push(c); if (c[3] >= 0.99) break;
    }
    let base = layers.length && layers[layers.length - 1][3] >= 0.99 ? layers.pop().slice(0, 3) : [0, 0, 0];
    for (let k = layers.length - 1; k >= 0; k--) base = over(layers[k], base);
    return base;
  }
  function contrast(e) { const bg = behind(e), t = rgb(getComputedStyle(e).color); const a = lum(over(t, bg)), b = lum(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }

  window.__menufiScope = scope;
  window.__menufiAudit = function () {
    const out = [], add = (check, severity, e, detail) => out.push({ check, severity, where: e ? label(e) : '', detail });
    const root = scope();
    const all = [root, ...root.querySelectorAll('*')].filter(vis);
    const vw = document.documentElement.clientWidth;
    const { phase, allowed } = phaseColours();

    // Sideways scroll / wider than the screen
    if (document.documentElement.scrollWidth > vw + 1) add('Wider than the screen', 'Blocks', null, `page is ${document.documentElement.scrollWidth}px wide on a ${vw}px screen`);
    for (const e of all) {
      const r = e.getBoundingClientRect();
      if (r.right > vw + 1 && !e.closest('[style*="overflow"], .cycle-calendar, .hc-plot') && getComputedStyle(e).position !== 'fixed') {
        let clipped = false; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o !== 'visible') { clipped = true; break; } }
        if (!clipped) add('Wider than the screen', 'Blocks', e, `right edge at ${Math.round(r.right)}px`);
      }
    }

    for (const e of all) {
      const s = getComputedStyle(e), r = e.getBoundingClientRect(), tag = e.tagName.toLowerCase();
      const text = ownText(e) ? [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim() : '';

      // Cut-off text
      if (text && e.scrollWidth > e.clientWidth + 1 && s.overflowX !== 'visible' && !e.matches('.eb-sr, .sr-only'))
        add('Text cut off', s.textOverflow === 'ellipsis' ? 'Polish' : 'Wrong', e, s.textOverflow === 'ellipsis' ? 'shortened with “…”' : 'text runs past its box');

      // Type
      if (text) {
        const w = +s.fontWeight, fs = px(s.fontSize);
        if (w > 500) add('Weight above 500', 'Wrong', e, `weight ${w}`);
        if (fs > 20 && !/^[\d.,\s%–\-+/:]+$/.test(text)) add('Text above 20px', 'Wrong', e, `${fs}px “${text.slice(0, 20)}”`);
        if (phase[s.color] && fs >= 12) add('Phase colour on text', 'Wrong', e, `text is the ${phase[s.color]} colour`);
        else if (!allowed.has(s.color) && !e.closest('.hc-chip, .hz-card svg, .eb-tabbar')) add('Off-palette text colour', 'Wrong', e, s.color);
        if (/\bundefined\b|\bNaN\b|\[object Object\]/.test(text)) add('Broken text', 'Blocks', e, text.slice(0, 40));
        const cr = e.matches('.eb-sr, .sr-only') ? 21 : contrast(e);
        if (cr < 1.5) add('Text you can’t see', 'Blocks', e, `contrast ${cr.toFixed(2)}:1, text is the same colour as what’s behind it`);
        else if (cr < 4.5 && !(e.disabled || e.closest('[disabled]'))) add('Contrast below 4.5:1', 'Wrong', e, `${cr.toFixed(2)}:1`);
      }

      // Phase colour as a fill on something bigger than a dot
      if (phase[s.backgroundColor] && r.width > 12 && r.height > 12) add('Phase colour as a fill', 'Wrong', e, `${phase[s.backgroundColor]} fill`);

      // Shadows used for depth (inset rings are borders and are fine)
      if (s.boxShadow && s.boxShadow !== 'none' && !/inset/.test(s.boxShadow)) {
        // "0 0 0 Npx" (no offset, no blur) draws an outline, not depth.
        const ring = s.boxShadow.split(/,(?![^(]*\))/).every(x => /\b0px 0px 0px [\d.]+px/.test(x));
        if (ring) add('Outline drawn as a shadow', 'Polish', e, s.boxShadow.slice(0, 50) + ' (use a border)');
        else add('Shadow for depth', 'Wrong', e, s.boxShadow.slice(0, 50));
      }

      // Spacing off the scale
      for (const p of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginBottom', 'rowGap', 'columnGap']) {
        const v = Math.round(Math.abs(px(s[p])));
        if (p.endsWith('Gap') && !/flex|grid/.test(s.display)) continue;
        // A scrolling page's bottom space is tab bar + safe area + spacing tokens, so it's never one scale step.
        if (p === 'paddingBottom' && /auto|scroll/.test(s.overflowY)) continue;
        if (!SCALE.has(v) && !(p.startsWith('margin') && s[p] === 'auto')) add('Spacing off the scale', 'Wrong', e, `${p.replace(/([A-Z])/g, '-$1').toLowerCase()}: ${v}px`);
      }

      // Outer margins on components (space should come from the parent)
      const component = /^(h[1-6]|p|button|li)$/.test(tag) || /(card|row)\b/.test(e.className || '');
      if (component && (px(s.marginTop) || px(s.marginBottom))) add('Margin on a component', 'Wrong', e, `margin ${s.marginTop} / ${s.marginBottom}`);

      // Double spacing: a margin stacked on the parent's padding or gap
      const par = e.parentElement;
      if (par && par !== document.body) {
        const ps = getComputedStyle(par), kids = [...par.children].filter(vis);
        const first = kids[0] === e, last = kids[kids.length - 1] === e, flow = /flex|grid/.test(ps.display);
        if (first && px(s.marginTop) > 0 && px(ps.paddingTop) > 0) add('Double spacing', 'Wrong', e, `margin-top ${s.marginTop} on top of the parent’s padding ${ps.paddingTop}`);
        if (last && px(s.marginBottom) > 0 && px(ps.paddingBottom) > 0) add('Double spacing', 'Wrong', e, `margin-bottom ${s.marginBottom} on top of the parent’s padding ${ps.paddingBottom}`);
        if (flow && !first && px(s.marginTop) > 0 && px(ps.rowGap) > 0) add('Double spacing', 'Wrong', e, `margin-top ${s.marginTop} on top of the parent’s gap ${ps.rowGap}`);
      }

      // Round or pill buttons (chips, the tab bar, radio buttons and dots may be round)
      const isBtn = tag === 'button' || e.getAttribute('role') === 'button' || /\b(eb-btn|app-opt-btn)\b/.test(e.className || '');
      const roundOk = /chip|status|tabbar|radio|dot|eb-seg|hc-play|unit|ml-hidden|switch/.test((e.className || '') + ' ' + (par && par.className || '')) || inTabbar(e) || e.getAttribute('role') === 'radio';
      if (isBtn && !roundOk && r.height > 16 && px(s.borderTopLeftRadius) >= r.height / 2 - 1 && (s.backgroundColor !== 'rgba(0, 0, 0, 0)' || px(s.borderTopWidth)))
        add('Round or pill button', 'Wrong', e, `corner ${s.borderTopLeftRadius} on a ${Math.round(r.height)}px button`);

      // Tap targets
      const tappable = tag === 'button' || tag === 'a' || tag === 'select' || (tag === 'input' && e.type !== 'hidden') || /^(button|checkbox|radio|tab|option|switch)$/.test(e.getAttribute('role') || '');
      if (tappable && !e.disabled && !inTabbar(e)) {
        const [w, h] = tapSize(e);
        if (w < TAP || h < TAP) add('Tap target under 44', 'Wrong', e, `${w} × ${h}`);
      }

      // An icon sitting in a filled or outlined circle/box
      if (tag === 'svg' && par && !inTabbar(par)) {
        const box = par.matches('button, span, i, div') ? par : null;
        if (box && !ownText(box) && box.children.length === 1) {
          const bs = getComputedStyle(box), br = box.getBoundingClientRect();
          const filled = bs.backgroundColor !== 'rgba(0, 0, 0, 0)' || px(bs.borderTopWidth) > 0;
          if (filled && br.width <= 64 && !/tick|check|eb-check/.test(box.className || '')) add('Icon inside a circle or box', 'Wrong', box, `${Math.round(br.width)} × ${Math.round(br.height)} with a ${bs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? 'fill' : 'border'}`);
        }
      }

      // Empty card
      if (/\b(app-card|app-list-outer|eb-card)\b/.test(e.className || '') && !e.innerText.trim() && !e.querySelector('svg, img, canvas, input')) add('Empty box', 'Wrong', e, 'a card with nothing in it');
    }

    // Box inside a box: a container with its own fill or outline, inside another one, at least half its width.
    // Small controls (checkbox, radio, switch, chip, button, dot, bar) aren't boxes; the page, a sheet and setup are surfaces.
    const SURFACE = '.app-page, .app-sheet, .eb-cal, .ob, .app-subpage, .hzi-page, .app-sheet-overlay, .eb-cal-overlay, body, html';
    const CONTROL = 'button, [role="button"], [role="checkbox"], [role="radio"], [role="switch"], input[type="checkbox"], input[type="radio"], input[type="range"], .eb-chip, [class*="chip"], [class*="pill"], [class*="dot"], [class*="tick"], [class*="check"], [class*="bar"], [class*="track"], svg, i';
    const isBox = el => {
      if (el.matches(SURFACE) || el.matches('input[type="range"]') || el.closest(CONTROL) && !el.matches('input, textarea, select')) return false;
      const st = getComputedStyle(el), r = el.getBoundingClientRect(); if (r.width < 48 || r.height < 28) return false;
      const lines = ['Top', 'Right', 'Bottom', 'Left'].filter(sd => px(st[`border${sd}Width`]) > 0 && st[`border${sd}Style`] !== 'none' && rgb(st[`border${sd}Color`])[3] > 0.05).length;
      const ring = /\b0px 0px 0px [\d.]+px/.test(st.boxShadow) && !/inset/.test(st.boxShadow);   // an outline drawn as a shadow
      const fill = rgb(st.backgroundColor); if (lines === 4 || ring) return true;
      if (fill[3] < 0.03) return false;
      const under = el.parentElement ? behind(el.parentElement) : [0, 0, 0], mine = over(fill, under);
      return Math.abs(mine[0] - under[0]) + Math.abs(mine[1] - under[1]) + Math.abs(mine[2] - under[2]) > 6;   // visibly different from what's behind
    };
    for (const e of all) {
      if (!isBox(e)) continue;
      for (let p = e.parentElement; p && !p.matches(SURFACE); p = p.parentElement) {
        if (!vis(p) || !isBox(p)) continue;
        if (e.getBoundingClientRect().width >= p.getBoundingClientRect().width * 0.5) add('Box inside a box', 'Wrong', e, `inside ${label(p).replace(/ “.*”$/, '')}`);
        break;
      }
    }

    // Overlapping text (two pieces of text drawn on top of each other)
    // Not an overlap when one is scrolled behind something solid (a sticky footer): at the overlap point,
    // the top element sits under an opaque fill that isn't shared by both.
    // Also not an overlap when, at that point, one of them is cut off by a scrolling box it sits in
    // (text scrolled up out of a page body, under that page's header).
    const clippedAt = (el, x, y) => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const st = getComputedStyle(p); if (st.overflowY === 'visible' && st.overflowX === 'visible') continue;
        const r = p.getBoundingClientRect(); if (x < r.left || x > r.right || y < r.top || y > r.bottom) return true;
      }
      return false;
    };
    const hiddenBehind = (a, b, x, y) => {
      if (clippedAt(a, x, y) || clippedAt(b, x, y)) return true;
      const top = document.elementFromPoint(x, y); if (!top) return false;
      const upper = a.contains(top) || top.contains(a) ? a : b.contains(top) || top.contains(b) ? b : null;
      if (!upper) return false;
      const lower = upper === a ? b : a;
      for (let p = top; p && !p.contains(lower); p = p.parentElement) if (rgb(getComputedStyle(p).backgroundColor)[3] >= 0.95) return true;
      return false;
    };
    const leaves = all.filter(e => ownText(e) && !inTabbar(e) && getComputedStyle(e).position !== 'fixed');
    for (let i = 0; i < leaves.length; i++) for (let j = i + 1; j < leaves.length; j++) {
      const a = leaves[i], b = leaves[j]; if (a.contains(b) || b.contains(a)) continue;
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (ox > 2 && oy > 2 && !hiddenBehind(a, b, (Math.max(ra.left, rb.left) + Math.min(ra.right, rb.right)) / 2, (Math.max(ra.top, rb.top) + Math.min(ra.bottom, rb.bottom)) / 2)) add('Overlapping', 'Blocks', a, `overlaps ${label(b)}`);
    }
    return out;
  };

  // After scrolling to the very end: is anything still hidden behind the floating tab bar?
  window.__menufiBehindTabbar = function () {
    const bar = document.querySelector('.eb-tabbar'); if (!bar || !vis(bar)) return [];
    if (document.elementFromPoint(innerWidth / 2, bar.getBoundingClientRect().top + 4)?.closest('.eb-tabbar') == null) return [];   // a sheet covers the tab bar
    const br = bar.getBoundingClientRect(), root = scope();
    return [...root.querySelectorAll('*')].filter(e => vis(e) && ownText(e) && !inTabbar(e)).filter(e => {
      const r = e.getBoundingClientRect(); return r.bottom > br.top + 2 && r.top < br.bottom;
    }).map(e => ({ check: 'Hidden behind the tab bar', severity: 'Blocks', where: label(e), detail: 'still under the tab bar when scrolled to the end' }));
  };
})();
