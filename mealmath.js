// ── Meal maths: one meal made of several foods ──────────────────────────
// A saved meal's nutrition is always the sum of its foods, so the day's and
// the week's totals are the same whether she logs foods one by one or as one
// meal. Plain functions, so they can be tested in Node:
//   node scripts/test-meal-totals.mjs
(function () {
  const KEYS = ['cal', 'p', 'c', 'f', 'fib'];
  const plain = s => String(s == null ? '' : s).replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
  // Sums keep one decimal (no extra rounding), so grouping never moves a total.
  const r1 = n => Math.round(n * 10) / 10;
  function sum(parts) {
    const t = {}; KEYS.forEach(k => { t[k] = r1((parts || []).reduce((s, m) => s + (+(m && m[k]) || 0), 0)); });
    return t;
  }
  // A meal's foods, flattened: a meal added inside another meal brings its own foods.
  const flatten = list => (list || []).reduce((a, m) => a.concat(m && Array.isArray(m.parts) && m.parts.length ? flatten(m.parts) : m ? [m] : []), []);
  // "Dal, rice" from the first two foods.
  function suggestName(parts) {
    const n = flatten(parts).map(m => plain(m.name)).filter(Boolean).slice(0, 2);
    return n.map((x, i) => i ? x.charAt(0).toLowerCase() + x.slice(1) : x).join(', ');
  }
  // One log entry that holds its foods. Totals come only from the foods.
  function combine(parts, name, extra) {
    const foods = flatten(parts).map(m => ({ ...m }));
    return { ...(extra || {}), name: String(name || '').trim() || suggestName(foods), qty: foods.map(m => plain(m.name)).join(', '),
      ...sum(foods), src: 'meal', est: true, parts: foods };
  }
  // Recalculate a meal after one of its foods changed or was removed.
  const refresh = meal => Object.assign(meal, sum(meal.parts), { qty: (meal.parts || []).map(m => plain(m.name)).join(', ') });
  // A day's total from its slot log ({ lunch: [entries], … }): what the tracker and the week add up.
  function dayTotals(log) {
    const t = { cal: 0, p: 0, c: 0, f: 0, fib: 0 };
    Object.values(log || {}).forEach(v => (Array.isArray(v) ? v : [v]).forEach(m => { if (m && m.cal) KEYS.forEach(k => { t[k] += +m[k] || 0; }); }));
    KEYS.forEach(k => { t[k] = r1(t[k]); });
    return t;
  }
  const core = { sum, flatten, suggestName, combine, refresh, dayTotals, plain };
  if (typeof window === 'undefined') { module.exports = core; return; }
  window.EBMealMath = core;
})();
