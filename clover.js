// ── The Menufi clover: a flat vector mark ────────────────────────────────
// Three leaves = menstruation, nutrition, fitness; the heart leaf on top = the app.
// Four identical heart-shaped leaves meeting at the centre, no texture. All white:
// the heart leaf is --c-brand (white for now), the other three --c-brand-leaf (85% white).
// The ring of phase dots around it (onboarding.js) carries the colour.
// The same shape is the app icon (white on black, scripts/make-icon.mjs).
(function () {
  const C = [256, 256];   // where the leaves meet (the splash animation turns each leaf around it)
  // One leaf, pointing up, its tip at the centre. The others are this leaf turned 90°, 180° and 270°.
  const LEAF = 'M256 248C226 222 160 178 160 118C160 78 188 52 220 52C238 52 251 62 256 76C261 62 274 52 292 52C324 52 352 78 352 118C352 178 286 222 256 248Z';
  const TURN = { top: 0, right: 90, bottom: 180, left: 270 };
  const piece = (k, cls = '') => `<g class="clv-piece clv-${k}${cls}"><path d="${LEAF}"${TURN[k] ? ` transform="rotate(${TURN[k]} 256 256)"` : ''}/></g>`;

  // svg({ lit: 'top' | 'left' | 'right' | 'bottom' | null, animate: true, size: 120 })
  function svg(o = {}) {
    const lit = o.lit || null, size = o.size || 120;
    const on = k => lit && k === lit ? ' on' : '';
    return `<svg class="clv${o.animate ? ' clv-anim' : ''}${lit ? ' clv-lit' : ''}" viewBox="0 0 512 512" width="${size}" height="${size}" aria-hidden="true">
      ${piece('bottom', on('bottom'))}${piece('left', on('left'))}${piece('right', on('right'))}${piece('top', on('top'))}</svg>`;
  }
  window.EBClover = { svg, CENTER: C, LEAF, TURN };
})();
