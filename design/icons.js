// Menufi icon set (Phase 2): 24px grid, 1.5px stroke, round ends, a soft inner fill for depth.
// Every screen takes its icons from here. EBIcons.tab.* are outline-only (tab bar).
// Colours come from tokens: stroke = currentColor, inner fill = --c-icon-fill.
(function () {
  const svg = (body, fill) => `<svg class="eb-ico" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${fill ? body.replace(/data-f/g, 'style="fill:var(--c-icon-fill)"') : body.replace(/ data-f/g, '')}</svg>`;
  const D = {
    // House with a little window
    home: '<path data-f d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z"/><path d="M15.5 6.8V4.5h2v3.9"/>',
    // Drop with a small shine line
    cycle: '<path data-f d="M12 3.5c3 3.6 5.5 6.9 5.5 10a5.5 5.5 0 0 1-11 0c0-3.1 2.5-6.4 5.5-10z"/><path d="M9.6 14.2a2.6 2.6 0 0 0 2 2.4"/>',
    // Bowl with a leaf and a little steam
    bowl: '<path data-f d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0z"/><path d="M9 20h6"/><path d="M14 11.5c0-2.6 1.6-4.4 4-4.8-.2 2.6-1.8 4.4-4 4.8"/><path d="M8.5 8.5c-.8-1 .8-2 0-3"/>',
    // Dumbbell with real plates
    move: '<rect data-f x="2.5" y="8.5" width="3" height="7" rx="1"/><rect data-f x="5.5" y="6.5" width="3" height="11" rx="1"/><rect data-f x="15.5" y="6.5" width="3" height="11" rx="1"/><rect data-f x="18.5" y="8.5" width="3" height="7" rx="1"/><path d="M8.5 12h7"/>',
    // Cookie with dots (snacks)
    cookie: '<path data-f d="M20.5 12.5A8.5 8.5 0 1 1 11.5 3.5a3 3 0 0 0 3.5 3.5 3 3 0 0 0 3.5 3.5 3 3 0 0 0 2 2z"/><circle cx="9" cy="10" r=".6"/><circle cx="8.5" cy="15" r=".6"/><circle cx="13.5" cy="16" r=".6"/>',
    // Magnifier with a soft lens
    search: '<circle data-f cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/><path d="M8.6 9a2.8 2.8 0 0 1 2.2-1.6"/>',
    // Barcode in a frame
    scan: '<path d="M3.5 8V6a2.5 2.5 0 0 1 2.5-2.5h2M16 3.5h2A2.5 2.5 0 0 1 20.5 6v2M20.5 16v2a2.5 2.5 0 0 1-2.5 2.5h-2M8 20.5H6A2.5 2.5 0 0 1 3.5 18v-2"/><path d="M8 8.5v7M11 8.5v7M13.5 8.5v7M16 8.5v7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    more: '<path d="M5.5 12h.01M12 12h.01M18.5 12h.01" stroke-width="2.5"/>',
    info: '<circle data-f cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><path d="M12 7.6v.1"/>',
    chevron: '<path d="M9.5 6l6 6-6 6"/>',
    chevronDown: '<path d="M6 9.5l6 6 6-6"/>',
    // Pencil with an eraser band
    pencil: '<path data-f d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    // Basket on wheels (groceries)
    cart: '<path data-f d="M6.2 8h14.3l-1.7 6.8a2 2 0 0 1-1.9 1.5H9.3a2 2 0 0 1-2-1.6z"/><path d="M3 4h2.2l2.1 10.7"/><circle cx="10" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/>',
    // Bedside drawer with handles
    drawer: '<rect data-f x="4" y="4" width="16" height="16" rx="2.5"/><path d="M4 12h16M10 8h4M10 16h4"/>',
    // Jar with a lid (meal prep)
    jar: '<rect x="8" y="3" width="8" height="3" rx="1"/><path data-f d="M7 6h10a1 1 0 0 1 1 1v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7a1 1 0 0 1 1-1z"/><path d="M6 11h12"/>',
    // Profile
    person: '<circle data-f cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1-3.6 4-5.5 7.5-5.5s6.5 1.9 7.5 5.5"/>',
  };
  const out = {}, tab = {};
  for (const k in D) { out[k] = svg(D[k], true); tab[k] = svg(D[k], false); }
  out.tab = tab;
  // The checkbox tick: one thin stroke, about 11px wide, centred in the 20px box.
  // pathLength=1 lets CSS draw it in with stroke-dashoffset 1 → 0 (design/system.css).
  out.tick = '<svg class="eb-tickmark" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path pathLength="1" d="M4.6 10.4l3.6 3.5 7.2-7.6"/></svg>';
  window.EBIcons = out;
})();
