// Menufi cycle colour engine (v6: red → light purple → deep purple → pink)
// The only place cycle colours come from. Sets the --cy-* variables (design/tokens.css).
const ANCHORS = [ // ref day on a 28-day scale (ovulation = 13.5), OKLCH L, C, H (hue unwrapped)
  { d: 1,    L: 0.58,  C: 0.17,  H: 15  },  // Red (period starts)
  { d: 3.5,  L: 0.50,  C: 0.17,  H: 2   },  // Berry
  { d: 6,    L: 0.52,  C: 0.16,  H: -38 },  // Plum
  { d: 8.5,  L: 0.627, C: 0.165, H: -73 },  // Light purple (base #8474e5)
  { d: 11,   L: 0.64,  C: 0.16,  H: -72 },  // Light purple
  { d: 13.5, L: 0.47,  C: 0.21,  H: -74 },  // Deep purple (ovulation)
  { d: 16,   L: 0.55,  C: 0.19,  H: -45 },  // Orchid
  { d: 18.5, L: 0.60,  C: 0.175, H: -28 },  // Orchid pink
  { d: 21,   L: 0.627, C: 0.165, H: -15 },  // Pink
  { d: 23.5, L: 0.61,  C: 0.165, H: -6  },  // Pink
  { d: 26,   L: 0.58,  C: 0.165, H: 6   },  // Rose red
];
function refDay(day, cycleLen, ovuDay) {
  if (day <= ovuDay) return 1 + (day - 1) * (12.5 / Math.max(1, ovuDay - 1));
  return 13.5 + (day - ovuDay) * (15.5 / Math.max(1, cycleLen + 1 - ovuDay));
}
function cycleColourAt(r) { // periodic Catmull-Rom spline, r in [1, 29)
  const n = ANCHORS.length;
  r = ((r - 1) % 28 + 28) % 28 + 1;
  let i = n - 1;
  for (let k = 0; k < n; k++) {
    const d0 = ANCHORS[k].d, d1 = k === n - 1 ? ANCHORS[0].d + 28 : ANCHORS[k + 1].d;
    const rr = r >= d0 ? r : r + 28;
    if (rr >= d0 && rr <= d1) { i = k; break; }
  }
  const d0 = ANCHORS[i].d, d1 = i === n - 1 ? ANCHORS[0].d + 28 : ANCHORS[i + 1].d;
  const t = ((r >= d0 ? r : r + 28) - d0) / (d1 - d0);
  const p = k => { const j = i + k, a = ANCHORS[((j % n) + n) % n]; return [a.L, a.C, a.H + 360 * Math.floor(j / n)]; };
  const [p0, p1, p2, p3] = [p(-1), p(0), p(1), p(2)];
  const out = [0, 1, 2].map(c => {
    let a0 = p0[c], a1 = p1[c], a2 = p2[c], a3 = p3[c];
    if (c === 2) { a0 += 360 * Math.round((a1 - a0) / 360); a2 += 360 * Math.round((a1 - a2) / 360); a3 += 360 * Math.round((a2 - a3) / 360); }
    return 0.5 * (2 * a1 + (-a0 + a2) * t + (2 * a0 - 5 * a1 + 4 * a2 - a3) * t * t + (-a0 + 3 * a1 - 3 * a2 + a3) * t ** 3);
  });
  return { L: out[0], C: Math.max(0.05, out[1]), H: ((out[2] % 360) + 360) % 360 };
}
function cycleTheme(day, cycleLen, ovuDay) {
  const { L, C, H } = cycleColourAt(refDay(day, cycleLen, ovuDay));
  const ok = (l, c, h, a) => `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${(((h % 360) + 360) % 360).toFixed(1)}${a != null ? ` / ${a}` : ''})`;
  return {
    '--cy-top':    ok(L, C, H),
    '--cy-mid':    ok(L * 0.75, Math.min(0.20, C * 1.1), H - 5),
    '--cy-deep':   ok(Math.min(0.387, 0.387 * L / 0.627), 0.18, H - 11),
    '--cy-abyss':  ok(0.17, 0.075, H - 14),   // the dark water the gradient sinks into
    '--cy-tint':   ok(0.88, 0.09, H),
    '--cy-accent': ok(0.82, 0.12, H),
    '--cy-glass':  ok(L, C, H, 0.16),
    '--cy-glass-strong': ok(L, C, H, 0.22),
  };
}
function applyCycleTheme(el, day, cycleLen, ovuDay) {
  const t = cycleTheme(day, cycleLen, ovuDay);
  for (const k in t) el.style.setProperty(k, t[k]);
}
