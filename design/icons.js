// Menufi icon set (Phase 2): 24px grid, 1.5px stroke, round ends, a soft inner fill for depth.
// Every screen takes its icons from here. EBIcons.tab.* are outline-only (tab bar).
// Line icons only: stroke = currentColor, no fill inside.
(function () {
  const svg = (body, fill) => `<svg class="eb-ico" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${fill ? body.replace(/data-f/g, 'style="fill:var(--c-icon-fill)"') : body.replace(/ data-f/g, '')}</svg>`;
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
    // Cross: remove a logged food
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    more: '<path d="M5.5 12h.01M12 12h.01M18.5 12h.01" stroke-width="2.5"/>',
    info: '<circle data-f cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><path d="M12 7.6v.1"/>',
    chevron: '<path d="M9.5 6l6 6-6 6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    heart: '<path d="M12 19.5s-7-4.4-7-9.7A3.9 3.9 0 0 1 12 7.4a3.9 3.9 0 0 1 7 2.4c0 5.3-7 9.7-7 9.7z"/>',
    play: '<path d="M8 5.5v13l10-6.5z"/>',
    calendar: '<rect x="4" y="5.5" width="16" height="14" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5"/>',
    refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4"/>',
    share: '<path d="M12 15V4M8 8l4-4 4 4M7 11H5.5v9h13v-9H17"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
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
    // Meal types (Home plan rows): no data-f parts, so no inner fill. Drawn for a 1px stroke (design/system.css).
    mealBreakfast: '<path d="M10.2 4.3c2.4-.2 4 1.2 5.3 2.5 2.5.3 4.5 2.3 4.5 4.9 0 2-1.2 3.4-2.3 4.3-.8 2.3-3 3.6-5.4 3.6-1.9 0-3.3-.7-4.4-1.7C5.6 17.4 3.9 15.6 4 13c0-1.9.9-3.1 1.9-4 .5-2.5 2-4.5 4.3-4.7z"/><circle cx="11.6" cy="11.8" r="2.5" fill="currentColor"/>',
    // Profile rows (bare, on the left)
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    scale: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 10a5 5 0 0 1 7 0"/><path d="M12 10.5l1.5-1.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
    chat: '<path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-4 3v-3H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/>',
    shield: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/>',
    chart: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',   // Manage
    mealWakeup: '<path d="M13.5 3 6 13.2h5.6L10.5 21 18 10.8h-5.6z"/>',   // (replaced by the sun below)
    mealCoffee: '<path d="M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8.5 3.5c-.8 1 .8 2 0 3"/><path d="M12 3.5c-.8 1 .8 2 0 3"/>',
    mealLunch: '<circle cx="12" cy="12" r="5.4"/><circle cx="12" cy="12" r="2.9"/><path d="M2.8 5v4.2a1.1 1.1 0 0 0 2.2 0V5M3.9 9.4V19"/><ellipse cx="20.3" cy="7.4" rx="1.5" ry="2.4"/><path d="M20.3 9.8V19"/>',
    mealSnack: '<path d="M12 7.6c-2.2-1.4-6.5-.9-6.5 4 0 4.6 3.3 8.7 6.5 7.2 3.2 1.5 6.5-2.6 6.5-7.2 0-4.9-4.3-5.4-6.5-4z"/><path d="M12 7.6c0-1.8.7-3.2 1.8-4"/><path d="M13.7 5.4c1.1-1.3 2.8-1.6 3.9-1.3-.4 1.5-1.9 2.4-3.4 2.2"/>',
    mealDinner: '<path d="M3.5 12h17a8.5 8.5 0 0 1-17 0z"/><path d="M9 20.5h6"/><path d="M14.5 12 19 4.5"/><path d="M7.5 4.5c-.8 1 .8 2 0 3"/><path d="M11 4.5c-.8 1 .8 2 0 3"/>',
  };
  D.mealWakeup = D.sun;   // Morning routine reuses the sun
  D.mealAmsnack = D.mealSnack;   // Morning snack: the same as Snack
  const out = {}, tab = {};
  for (const k in D) { out[k] = svg(D[k], false); tab[k] = svg(D[k], false); }   // line icons only: no inner fill
  out.tab = tab;
  // The checkbox tick: one thin stroke, about 11px wide, centred in the 20px box.
  // pathLength=1 lets CSS draw it in with stroke-dashoffset 1 → 0 (design/system.css).
  out.tick = '<svg class="eb-tickmark" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path pathLength="1" d="M4.6 10.4l3.6 3.5 7.2-7.6"/></svg>';
  // Spotting: a light splatter of three red dots, each a different size. It takes a dot's space and spills past it.
  out.spotting = '<svg class="eb-spots" viewBox="0 3 12 6" aria-hidden="true" focusable="false"><circle cx="3.6" cy="5.4" r="2.3"/><circle cx="9.2" cy="3.4" r="1.5"/><circle cx="7.9" cy="9.3" r="1.1"/></svg>';
  window.EBIcons = out;
})();
