// ── The Menufi mark: the glossy white M ─────────────────────────────────
// The same object as the app icon (art/brand/m-glossy-source.png): a soft,
// bubbly M in white glass, every end stretching to the edges. On the splash it
// sits inside the ring of 28 phase beads (onboarding.js), which carries the colour.
// The image has a see-through background, so it sits on any black.
(function () {
  const SRC = 'design/brand/m-glossy.png';
  // html({ size: 96, animate: true })
  function html(o = {}) {
    const size = o.size || 96;
    return `<img class="mk${o.animate ? ' mk-anim' : ''}" src="${SRC}" width="${size}" height="${size}" alt="" aria-hidden="true" draggable="false">`;
  }
  // The lowercase "menufi" wordmark: one word, with a big phase-coloured dot on the i.
  // The i is a dotless ı (U+0131), so the dot is its own element we can size and colour.
  // Read aloud once as "menufi" (role img), never letter by letter.
  function wordmark(size) {
    return `<span class="mf-wordmark" role="img" aria-label="Menufi" style="--wm-size:${+size || 44}px">`
      + `<span aria-hidden="true">menuf</span><span class="mf-i" aria-hidden="true">\u0131<span class="mf-dot"></span></span></span>`;
  }
  window.EBMark = { html, SRC, wordmark };
})();
