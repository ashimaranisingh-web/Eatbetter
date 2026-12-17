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
    // Profile
    person: '<circle data-f cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1-3.6 4-5.5 7.5-5.5s6.5 1.9 7.5 5.5"/>',
  };
  const out = {}, tab = {};
  for (const k in D) { out[k] = svg(D[k], true); tab[k] = svg(D[k], false); }
  out.tab = tab;
  window.EBIcons = out;
})();
