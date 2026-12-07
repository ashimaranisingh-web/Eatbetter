// ── Food list for suggestions (the old Add-a-meal modal is gone; logging is foodlog.js) ──
// foods(): every known food, per serving. parseQuery(): reads amounts like "100g rice", "2 roti".
// Food data: the assistant's food table, the meal plan's own foods and any
// custom foods saved by the user (all per serving; grams where known).
(function () {
  // Cleaner names for the meal plan's own entries ("Carb — roti / paratha / rice (150 cal)").
  const tidy = n => n.replace(/^carb\s*[—–-]\s*/i, '').replace(/\s*\(\d+\s*cal\)\s*$/i, '').replace(/^\w/, c => c.toUpperCase());

  function foods() {
    const seen = new Set(), out = [];
    const add = (name, serving, g, cal, p, c, f, fib) => {
      const n = tidy(name), key = n.toLowerCase();
      if (seen.has(key) || !(cal >= 0)) return;
      seen.add(key);
      out.push({ n, serving: serving || '1 serving', g: g || null, cal: +cal || 0, p: +p || 0, c: +c || 0, f: +f || 0, fib: +fib || 0 });
    };
    try { getCustomIngredients().forEach(i => add(i.name, i.unit, null, i.cal, i.p, i.c, i.f, i.fib)); } catch {}
    try {
      [...INGREDIENTS, ...SNACK_INGREDIENTS, ...COFFEE_OPTIONS, ...PROTEIN_OPTIONS].forEach(i =>
        add(i.name, i.unit, /^(\d+)\s*g\b/.test(i.unit) ? parseInt(i.unit) : null, i.cal, i.p, i.c, i.f, i.fib));
    } catch {}
    try { (window.EBAssistant ? EBAssistant.foods() : []).forEach(f => add(f.n, f.serving, f.g, f.cal, f.p, f.c, f.f, f.fib)); } catch {}
    return out;
  }

  // "100g rice" → { q: 'rice', grams: 100 }; "2 roti" → { q: 'roti', servings: 2 }
  function parseQuery(raw) {
    let q = (raw || '').toLowerCase().trim(), grams = null, servings = null;
    const g = q.match(/(\d+(?:\.\d+)?)\s*(g|gm|gms|gram|grams|ml)\b/);
    if (g) { grams = parseFloat(g[1]); q = q.replace(g[0], ' '); }
    const n = !g && q.match(/^(\d+(?:\.\d+)?)\s+/);
    if (n) { servings = parseFloat(n[1]); q = q.slice(n[0].length); }
    q = q.replace(/\b(of|grams?)\b/g, ' ').replace(/\s+/g, ' ').trim();
    return { q, grams, servings };
  }

  window.EBMeals = { foods, parseQuery };
})();
