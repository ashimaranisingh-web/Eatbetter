// ── How you eat today: Plan / Log / Guide, chosen per day ─────────────
// Plan  = the meal plan as it has always worked (slots, swaps, Log it).
// Log   = search any food and add it; entries go into the same per-day log
//         (slots_<date>) so totals, the weekly tracker and deficit maths
//         keep working without a second set of sums.
// Guide = targets for each meal, nothing to search. A ticked meal counts at
//         the middle of its range, marked as an estimate.
// The choice is stored per date (dayMode_<date>). New days start on the last
// mode used. Once a day has food logged or a meal ticked, its mode is locked:
// you can change it from the next day.
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  const MODES = [
    // t: the short name on Nutrition's small switch button. n: the full name, in her words (no subheading needed).
    { v: 'plan', t: 'Plan', n: 'Follow my meal plan', line: 'Follow your meal plan, one meal at a time.' },
    { v: 'log', t: 'Log', n: 'Log what I eat', line: 'Search any food and add it as you eat.' },
    { v: 'guide', t: 'Guide', n: 'Just guide me', line: 'Just targets for each meal. Nothing to log.' }
  ];
  const ds = () => { try { return selectedDateStr(); } catch { return ''; } };
  // Today (and later) follows her usual mode. Today's mode is saved the first time it's read, so food
  // she logs can never flip the day to Plan. Older days with food and no saved mode predate this feature: Plan.
  function modeFor(d) {
    const saved = get('dayMode_' + d, null); if (saved) return saved;
    const last = get('eb_lastDayMode', 'plan'), today = typeof todayStr === 'function' ? todayStr() : '';
    if (today && d >= today) { if (d === today) put('dayMode_' + d, last); return last; }
    let n = 0; try { n = rawCalories(d); } catch {}
    return n > 0 ? 'plan' : last;
  }

  // ── Guide data: number of meals, split (% of the day), ticked meals ──
  const SPLITS = {
    // Lunch heaviest, breakfast second, a small snack, a lighter dinner.
    3: [['Breakfast', 35], ['Lunch', 40], ['Dinner', 25]],
    4: [['Breakfast', 30], ['Lunch', 35], ['Snack', 10], ['Dinner', 25]],
    5: [['Breakfast', 25], ['Morning snack', 10], ['Lunch', 35], ['Evening snack', 10], ['Dinner', 20]]
  };
  function guideFor(d) {
    const g = get('guide_' + d, null);
    // One snack only (Ash, 2 Jan): a day saved with 5 meals shows as 4; its ticks move to the same meals.
    if (g && g.n === 5) return { n: 4, split: SPLITS[4].map(x => x[1]), done: [...new Set((g.done || []).map(i => [0, 2, 1, 2, 3][i]).filter(i => i != null))] };
    if (g && SPLITS[g.n]) return g;
    const n = Math.min(4, get('eb_guideMeals', 4));
    return { n, split: SPLITS[n].map(x => x[1]), done: [] };
  }
  const saveGuide = (d, g) => { put('guide_' + d, g); put('eb_guideMeals', g.n); };

  function dayTargets() {
    try { return (typeof isPMSMode === 'function' && isPMSMode()) ? PMS_TARGETS : TARGETS; } catch { return { cal: 1600, p: 90, c: 180, f: 50, fib: 25 }; }
  }
  // Each meal: a range of ±10% around its share, and macros for the share.
  function guideMeals(d) {
    const g = guideFor(d), T = dayTargets();
    return SPLITS[g.n].map(([name], i) => {
      const pct = g.split[i] / 100, mid = T.cal * pct, r10 = n => Math.round(n / 10) * 10;
      return { name, pct: g.split[i], lo: r10(mid * 0.9), hi: r10(mid * 1.1), mid: r10(mid),
        p: Math.round(T.p * pct), c: Math.round(T.c * pct), f: Math.round(T.f * pct), fib: Math.round(T.fib * pct), done: g.done.includes(i) };
    });
  }
  // Calories and macros the ticked Guide meals stand for (an estimate).
  function estimate(d) {
    const t = { cal: 0, p: 0, c: 0, f: 0, fib: 0 };
    if (get('dayMode_' + d, null) !== 'guide') return t;
    guideMeals(d).filter(m => m.done).forEach(m => { t.cal += m.mid; t.p += m.p; t.c += m.c; t.f += m.f; t.fib += m.fib; });
    return t;
  }

  // Locked once anything is logged (any mode) or a Guide meal is ticked.
  const rawCalories = typeof getDayCalories === 'function' ? getDayCalories : () => 0;
  function hasFood(d) {
    let n = 0; try { n = rawCalories(d); } catch {}
    return n > 0 || guideFor(d).done.length > 0 && get('dayMode_' + d, null) === 'guide';
  }

  // Every weekly sum reads getDayCalories, so ticked Guide meals count there.
  if (typeof getDayCalories === 'function') {
    window.getDayCalories = d => rawCalories(d) + estimate(d).cal;
  }

  // ── Views ──
  // A dropdown that shows each mode with its one-line explainer. The menu
  // opens inside the same card (no overlay), so nothing can cover it.
  let menuOpen = false;
  const CHEVRON = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;
  // Plan / Log / Guide for this day: a small switch beside the Nutrition headline (the default lives in Profile).
  // Its menu drops down in place with each mode's one-line explainer.
  function pickerHTML(d, mode, locked) {
    const m = MODES.find(x => x.v === mode);
    return `<div class="app-dm">
        <button type="button" class="app-dm-btn" data-dm-toggle aria-haspopup="dialog" aria-expanded="${menuOpen}" aria-label="How you eat today: ${m.t}. Change"><b>${m.t}</b>${CHEVRON}</button>
      </div>`;
  }
  // The three modes open in a sheet (a floating menu next to the headline would run off the screen).
  function sheetHTML(mode) {
    return `<div class="eb-cal app-sheet app-dm-sheet" role="dialog" aria-modal="true" aria-label="How you eat today">
        <div class="app-sheet-head"><b>How you eat today</b><button type="button" class="eb-icon-btn" data-dm-close aria-label="Close">${EB.ICONS.close}</button></div>
        <div class="app-food-rows" role="listbox" aria-label="How you eat today">${MODES.map(x => `
          <button type="button" class="app-food-row app-dm-opt${x.v === mode ? ' on' : ''}" role="option" aria-selected="${x.v === mode}" data-dm-pick="${x.v}">
            <span><b>${x.n}</b></span><i class="eb-radio" aria-hidden="true"></i></button>`).join('')}</div>
      </div>`;
  }
  function paintPicker(focus) {
    const box = $('dayModeBox'); if (!box) return;
    const d = ds();
    box.innerHTML = pickerHTML(d, modeFor(d), hasFood(d));
    let ov = document.querySelector('.app-dm-ov');
    if (!menuOpen) { if (ov) ov.remove(); }
    else {
      if (!ov) { ov = document.createElement('div'); ov.className = 'eb-cal-overlay app-sheet-overlay app-dm-ov'; document.body.appendChild(ov); }
      ov.innerHTML = sheetHTML(modeFor(d));
    }
    if (focus === 'menu') { const o = document.querySelector('.app-dm-ov .app-dm-opt.on'); if (o) o.focus(); }
    if (focus === 'btn') { const b = box.querySelector('[data-dm-toggle]'); if (b) b.focus(); }
  }

  // Plain words instead of percentages: which meal is big and which is light (used on each meal card, app.js).
  function guideSize(d) {
    const meals = guideMeals(d), order = meals.map((m, i) => [m.pct, i]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
    return (m, i) => /snack|mid-morning/i.test(m.name) ? 'A small snack'
      : i === order[0] ? 'My heaviest meal' : i === order[1] ? 'Second heaviest' : 'Keep it light';
  }
  // What each Guide meal is for, in plain words: why it matters, what to put on the plate, and a few ideas.
  // Ideas follow her diet (no eggs, fish or meat where she doesn't eat them).
  const NOTES = {
    breakfast: { why: 'Protein and fibre in the morning keep you full and your focus steady until lunch. A sugary or very light breakfast often brings a mid-morning crash, cravings and brain fog.',
      plate: 'Whole grains (oats, millets, whole-wheat) instead of white bread or sugary cereal, with a protein and some fruit or veg.',
      ideas: { all: ['Oats with nuts and seeds', 'Moong dal or besan chilla', 'Poha or upma with peanuts and veg', 'Curd or Greek yoghurt with fruit'], egg: ['Eggs with whole-wheat toast'] } },
    lunch: { why: 'Your main fuel for the afternoon. A balanced plate keeps energy even and helps you avoid the 3 pm slump and evening overeating.',
      plate: 'Half the plate vegetables, a quarter protein (dal, paneer, tofu, curd), a quarter whole grains (roti, brown rice, millets).',
      ideas: { all: ['Dal, roti and sabzi with salad', 'Rajma or chole with brown rice', 'Paneer or tofu bowl with veg and millets'], egg: ['Egg curry with roti'], fish: ['Fish curry with rice and veg'], meat: ['Chicken with roti and veg'] } },
    snack: { why: 'Bridges the long gap so you don’t reach the next meal starving. Pair protein or healthy fat with fibre to keep blood sugar steady.',
      plate: 'Something you can hold in one hand: fruit, nuts, roasted chana, curd.',
      ideas: { all: ['Roasted chana or makhana', 'An apple or banana with a few nuts', 'Sprouts chaat', 'Buttermilk or a small bowl of curd'], egg: ['A boiled egg'] } },
    dinner: { why: 'Lighter and earlier is easier on digestion and sleep. Protein helps your body repair overnight, and vegetable fibre keeps you regular.',
      plate: 'Mostly vegetables and protein, with a smaller portion of whole grains. Go easy on fried food and sweets late at night.',
      ideas: { all: ['Dal with sabzi and one roti', 'Vegetable khichdi with curd', 'Grilled paneer or tofu with sautéed veg'], egg: ['Egg bhurji with veg'], fish: ['Grilled fish with veg'], meat: ['Chicken soup or grilled chicken with veg'] } }
  };
  function guideNote(m) {
    const k = /breakfast/i.test(m.name) ? 'breakfast' : /lunch/i.test(m.name) ? 'lunch' : /dinner/i.test(m.name) ? 'dinner' : 'snack';
    const n = NOTES[k], diet = ((profile() || {}).food || {}).diet || '';
    const extra = [].concat(['egg', 'nonveg', 'pescatarian'].includes(diet) ? n.ideas.egg || [] : [], ['nonveg', 'pescatarian'].includes(diet) ? n.ideas.fish || [] : [], diet === 'nonveg' ? n.ideas.meat || [] : []);
    const ideas = n.ideas.all.slice(0, 3).concat(extra.slice(0, 1));
    return { why: n.why, plate: n.plate, ideas,
      aim: `About ${m.p} g protein, ${m.fib} g fibre and ${m.c} g carbs` };
  }
  // Guide's top card: how many meals today and the day's targets. Each meal is its own card below it (app.js mealList).
  function guideHTML(d) {
    const g = guideFor(d), T = dayTargets();
    let deficit = 0;
    try { const n = window.EBPlanner && EBPlanner.numbers(EB.getProfile()); if (n) deficit = n.deficit; } catch {}
    const pms = typeof isPMSMode === 'function' && isPMSMode();
    return `<div class="app-card app-guide">
      <div class="app-row"><p class="app-card-label">Meals today</p>
        <div class="eb-seg app-guide-n" role="radiogroup" aria-label="Meals today">${[3, 4].map(n =>
          `<button type="button" class="eb-seg-btn${g.n === n ? ' on' : ''}" data-guide-n="${n}" role="radio" aria-checked="${g.n === n}"${g.done.length && g.n !== n ? ' disabled' : ''}>${n}</button>`).join('')}</div></div>
      <p class="app-guide-why">You have <b>${T.cal.toLocaleString()} cal</b> a day${deficit > 0 ? `, with a ${deficit.toLocaleString()} cal deficit included` : ''}${pms ? ' (plus about 150 for PMS days)' : ''}. Aim for <b>${T.p} g protein</b>, ${T.c} g carbs and ${T.f} g fat.</p>
      <p class="app-muted small">Add what you eat to each meal. General guidance, not medical advice.</p>
    </div>`;
  }

  const SLOT_NAMES = { breakfast: 'Breakfast', lunch: 'Lunch', snack: 'Snack', dinner: 'Dinner' };
  function logHTML(d) {
    if (window.EBFoodLog) return EBFoodLog.html(d);
    let log = {}; try { log = getSlotLog(d); } catch {}
    const rows = [];
    Object.keys(SLOT_NAMES).concat(Object.keys(log).filter(k => !SLOT_NAMES[k])).forEach(slot => {
      (Array.isArray(log[slot]) ? log[slot] : log[slot] ? [log[slot]] : []).forEach((m, i) => {
        if (m && m.name) rows.push(`<li><span><b>${m.name}</b><small>${esc(SLOT_NAMES[slot] || slot)}${m.qty ? ` · ${m.qty}` : ''}</small></span>
          <em>${Math.round(m.cal || 0)} cal</em><button type="button" class="app-log-del" data-log-del="${esc(slot)}" data-i="${i}" aria-label="Remove ${m.name}">×</button></li>`);
      });
    });
    return `<button type="button" class="app-food-search app-log-search" data-food-search><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span>Search food to log</span></button>
      ${rows.length ? `<div class="app-card"><p class="app-card-label">Logged today</p><ul class="app-log-list">${rows.join('')}</ul></div>`
        : '<p class="app-log-empty">Nothing logged yet. Search a food above, for example “2 roti” or “100g rice”.</p>'}`;
  }

  // ── Pages inside the app (back button, tab bar stays) ──
  function subpage(title, onClose) {
    closeSubpages();
    const el = document.createElement('div');
    el.className = 'ob pf app-subpage';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', title);
    el.innerHTML = `<div class="ob-top"><button type="button" class="eb-icon-btn" data-sub-close aria-label="Back"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button><h1 class="pf-title">${esc(title)}</h1><span class="eb-icon-btn" aria-hidden="true"></span></div><div class="ob-body app-subpage-body"></div>`;
    el._close = () => { onClose && onClose(); el.remove(); document.documentElement.classList.remove('eb-locked'); };
    el.addEventListener('click', e => { if (e.target.closest('[data-sub-close]')) el._close(); });
    document.body.appendChild(el);
    document.documentElement.classList.add('eb-locked');
    return el.querySelector('.app-subpage-body');
  }
  function closeSubpages() { document.querySelectorAll('.app-subpage').forEach(p => p._close ? p._close() : p.remove()); }

  // ── Craving something? (its own page) ──
  function openCraving() {
    window.EBAnalytics && EBAnalytics.track('craving_opened');
    const crave = $('cravingWrap'); if (!crave) return;
    const home = crave.parentElement, next = crave.nextSibling;
    const body = subpage('Craving something?', () => { home.insertBefore(crave, next); crave.classList.remove('in-page'); });
    crave.classList.add('in-page');
    body.appendChild(crave);
    setTimeout(() => { const i = $('cravingInput'); if (i) i.focus(); }, 80);
  }

  // ── Your meal plan: diet, cuisines and usual foods → a week of meals ──
  const profile = () => { try { return EB.getProfile(); } catch { return null; } };
  function foodsHTML() {
    const p = profile(); if (!p || !p.food) return '';
    if (String(p.food.usual || '').trim()) return '';
    return `<div class="app-card app-foods">
      <p class="app-foods-t">Build your plan around food you like</p>
      <p class="app-foods-d">Tell us what you usually eat and we’ll plan a week around it, at your calories, with PMS days included.</p>
      <button type="button" class="eb-btn primary" data-foods-open>Prepare my meal plan</button>
    </div>`;
  }
  const chipRow = (name, list, sel, multi) => `<div class="eb-chips" role="group">${list.map(o => {
    const on = multi ? (sel || []).includes(o.v) : sel === o.v;
    return `<button type="button" class="eb-chip${on ? ' on' : ''}" data-mp="${name}" data-v="${o.v}" ${multi ? 'data-multi' : ''} aria-pressed="${on}">${esc(o.t)}</button>`; }).join('')}</div>`;
  function openMealPlan() {
    const p = profile(); if (!p) return;
    const draft = { diet: p.food.diet || '', cuisines: (p.food.cuisines || []).slice(), usual: p.food.usual || '' };
    const O = window.EBOnboarding || {};
    const body = subpage('My meal plan');
    const paintForm = () => {
      body.innerHTML = `
        <p class="app-mp-lead">We plan 7 days of meals at your daily calories, built around food you like, with warmer, comforting meals on PMS days.</p>
        <p class="eb-label">How do you eat?</p>${chipRow('diet', O.DIETS || [], draft.diet, false)}
        <p class="eb-label">Food you enjoy</p>${chipRow('cuisines', O.CUISINES || [], draft.cuisines, true)}
        <p class="eb-label">What do you eat on a usual day?</p>
        <textarea class="eb-input app-mp-usual" id="mpUsual" rows="6" placeholder="e.g. poha and chai for breakfast, dal rice and sabzi for lunch, makhana in the evening, paneer and roti at night">${esc(draft.usual)}</textarea>
        <p class="app-mp-err" id="mpErr" role="alert"></p>
        <button type="button" class="eb-btn primary app-mp-go" data-mp-go>Prepare my meal plan</button>`;
    };
    paintForm();
    body.addEventListener('input', e => { if (e.target.id === 'mpUsual') draft.usual = e.target.value; });
    body.addEventListener('click', e => {
      const c = e.target.closest('[data-mp]');
      if (c) {
        const k = c.dataset.mp, v = c.dataset.v;
        if (k === 'diet') draft.diet = draft.diet === v ? '' : v;
        else draft.cuisines = draft.cuisines.includes(v) ? draft.cuisines.filter(x => x !== v) : draft.cuisines.concat(v);
        draft.usual = ($('mpUsual') || {}).value || draft.usual;
        return paintForm();
      }
      if (e.target.closest('[data-mp-go]')) {
        if (!draft.diet) { $('mpErr').textContent = 'Pick how you eat first.'; return; }
        const fresh = profile();
        Object.assign(fresh.food, { diet: draft.diet, cuisines: draft.cuisines, usual: draft.usual.trim() });
        EB.saveProfile(fresh);
        return dishList(body, 'Build my plan', prepare);
      }
    });
    function prepare() {
        window.EBAnalytics && EBAnalytics.track('meal_plan_prepared', { diet: draft.diet, cuisines: (draft.cuisines || []).length });
        if (window.EBPlanner) EBPlanner.rebuild ? EBPlanner.rebuild() : EBPlanner.refresh();
        body.innerHTML = `<div class="ob-calc"><div class="ob-calc-load"><div class="ob-calc-spin"></div><p>Preparing your meal plan</p>
          <ul><li>Reading the foods you usually eat</li><li>Fitting them to your daily calories</li><li>Balancing protein, carbs and fibre</li><li>Adding comforting meals for PMS days</li></ul></div></div>`;
        setTimeout(() => {
          const plan = window.EBPlanner && EBPlanner.current(), t = plan && plan.targets;
          // Title, then three label-over-value facts (like the phase card), then one button.
          const fact = (k, v, sub) => `<div><span>${k}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
          body.innerHTML = `<div class="app-mp-done">
            <h2><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Your meal plan is ready</h2>
            <div class="app-mp-facts">
              ${t ? fact('Every day', `${t.normal.cal.toLocaleString()} cal`, `${t.normal.p} g protein`) : ''}
              ${t ? fact('PMS days', `${t.pms.cal.toLocaleString()} cal`, 'Warmer, more comforting meals') : ''}
              ${fact('My week', '7 days', '4 meals a day, from food you eat')}
            </div>
            <button type="button" class="eb-btn primary" data-sub-close>See my plan</button></div>`;
          refresh();
        }, 1800);
    }
  }

  // ── Dishes in your plan: everything her diet allows, ones that match her
  // usual foods first. Tap to cross out; crossed-out dishes never get planned.
  const MEAL_NAMES = { breakfast: 'Breakfast', lunch: 'Lunch', snack: 'Snack', dinner: 'Dinner' };
  const MIN_LEFT = 3;   // keep enough per meal for a varied week
  function dishList(body, cta, onDone) {
    const paint = () => {
      const p = profile(); if (!p || !window.EBPlanner || !EBPlanner.suggest) return onDone();
      const groups = EBPlanner.suggest(p);
      const matched = groups.reduce((n, g) => n + g.dishes.filter(d => d.hits.length).length, 0);
      body.innerHTML = `
        <p class="app-mp-lead">${matched ? `<b>${matched} dishes</b> use foods you mentioned, so they come up most. ` : ''}Cross out anything that doesn’t work for you and it won’t be planned.</p>
        ${groups.map(g => `
          <section class="eb-group"><p class="eb-group-label">${MEAL_NAMES[g.slot]}</p>
          <div class="eb-list dish-list">${g.dishes.map(d => `
            <button type="button" class="eb-list-row dish-row${d.out ? ' out' : ''}" data-dish="${esc(d.name)}" data-slot="${g.slot}" aria-pressed="${d.out}">
              <span class="eb-row-text"><span class="eb-list-label dish-name">${esc(d.name)}</span>
                <span class="eb-list-value">${esc(d.what)}</span></span>
              <span class="dish-x" aria-hidden="true">${d.out ? '↺' : '✕'}</span>
            </button>`).join('')}</div></section>`).join('')}
        <button type="button" class="eb-btn primary app-mp-go" data-dish-done>${esc(cta)}</button>`;
    };
    paint();
    body.onclick = e => {
      const row = e.target.closest('[data-dish]');
      if (row) {
        const p = profile(), name = row.dataset.dish;
        const skip = (p.food.skip || []).slice(), i = skip.indexOf(name);
        if (i >= 0) skip.splice(i, 1);
        else {
          const g = EBPlanner.suggest(p).find(x => x.slot === row.dataset.slot);
          const left = g ? g.dishes.filter(d => !d.out).length : 99;
          if (left <= MIN_LEFT) return EB.toast(`Keep at least ${MIN_LEFT} for ${MEAL_NAMES[row.dataset.slot].toLowerCase()}`);
          skip.push(name);
          window.EBAnalytics && EBAnalytics.track('dish_crossed_out', { slot: row.dataset.slot });
        }
        p.food.skip = skip; EB.saveProfile(p);
        const y = body.closest('.ob-body') ? body.closest('.ob-body').scrollTop : 0;
        paint(); if (body.closest('.ob-body')) body.closest('.ob-body').scrollTop = y;
        return;
      }
      if (e.target.closest('[data-dish-done]')) { body.onclick = null; onDone(); }
    };
  }
  // ── My meal plan, one page: what she eats at the top, the dishes in her plan below (cross out any).
  // Opens on top of whatever page she came from, so Back returns there.
  function openMyPlan() {
    const p = profile(); if (!p) return;
    if (!p.food.diet) return openMealPlan();   // no plan yet: the build flow
    const draft = { diet: p.food.diet || '', cuisines: (p.food.cuisines || []).slice(), usual: p.food.usual || '' };
    const O = window.EBOnboarding || {};
    const body = subpage('My meal plan');
    body.innerHTML = '<div class="app-mp-form"></div><div class="app-mp-dishes"></div>';
    const form = body.firstElementChild, dishes = body.lastElementChild;
    const paintForm = () => {
      form.innerHTML = `
        <p class="eb-label">How do you eat?</p>${chipRow('diet', O.DIETS || [], draft.diet, false)}
        <p class="eb-label">Food you enjoy</p>${chipRow('cuisines', O.CUISINES || [], draft.cuisines, true)}
        <p class="eb-label">What do you eat on a usual day?</p>
        <textarea class="eb-input app-mp-usual" id="mpUsual" rows="4">${esc(draft.usual)}</textarea>
        <button type="button" class="eb-btn secondary" data-mp-update>Update my plan</button>`;
    };
    paintForm();
    form.addEventListener('input', e => { if (e.target.id === 'mpUsual') draft.usual = e.target.value; });
    form.addEventListener('click', e => {
      const c = e.target.closest('[data-mp]');
      if (c) {
        const k = c.dataset.mp, v = c.dataset.v;
        if (k === 'diet') draft.diet = draft.diet === v ? draft.diet : v;
        else draft.cuisines = draft.cuisines.includes(v) ? draft.cuisines.filter(x => x !== v) : draft.cuisines.concat(v);
        draft.usual = ($('mpUsual') || {}).value || draft.usual;
        return paintForm();
      }
      if (e.target.closest('[data-mp-update]')) {
        const fresh = profile();
        Object.assign(fresh.food, { diet: draft.diet, cuisines: draft.cuisines, usual: draft.usual.trim() });
        EB.saveProfile(fresh);
        if (window.EBPlanner) EBPlanner.rebuild ? EBPlanner.rebuild() : EBPlanner.refresh();
        refresh(); showDishes(); EB.toast('Plan updated');
      }
    });
    const showDishes = () => dishList(dishes, 'Done', () => { if (window.EBPlanner) EBPlanner.refresh(); refresh(); closeSubpages(); });
    showDishes();
    // Change one day's meal for good (the same screen as in setup).
    if (window.EBProfile && EBProfile.edit) {
      const wk = document.createElement('div'); wk.className = 'eb-list';
      wk.innerHTML = `<button type="button" class="eb-list-row" data-mp-week><span class="eb-row-text"><span class="eb-list-label">My Week</span><span class="eb-list-value">Change a meal on one day, every week</span></span>${EB.ICONS.chevron}</button>`;
      body.insertBefore(wk, dishes);
      wk.addEventListener('click', () => EBProfile.edit('planWeek'));
    }
  }
  function openDishes() {
    const body = subpage('Planned Meals');
    dishList(body, 'Done', () => { if (window.EBPlanner) EBPlanner.refresh(); closeSubpages(); });
  }
  document.addEventListener('click', e => {
    const t = e.target; if (!t.closest) return;
    if (t.closest('[data-foods-open]')) return openMealPlan();
    if (t.closest('[data-crave-open]')) return openCraving();
    // Craving swap → log it: close the craving page and open it in food search, calories filled in.
    const cl = t.closest('[data-crave-log]');
    if (cl) {
      closeSubpages();
      window.EBAnalytics && EBAnalytics.track('craving_swap_logged');
      if (window.EBFoodLog) EBFoodLog.focusSearch(null, cl.dataset.craveLog, { cal: +cl.dataset.craveCal || null });
      return;
    }
    if (t.closest('[data-tools-search]')) { searchOpen = true; if (window.EBFoodLog && EBFoodLog.focus) EBFoodLog.focus(); paint(); const i = $('flSearch'); if (i) i.focus(); return; }
    if (t.closest('[data-tools-scan]')) { searchOpen = true; paint(); const b = document.querySelector('#foodLog [data-fl-scan]'); if (b) b.click(); return; }
    if (t.closest('[data-tools-close]')) { searchOpen = false; if (window.EBFoodLog && EBFoodLog.reset) EBFoodLog.reset(); return paint(); }
  });

  let searchOpen = false;   // Plan days: is the search row unfolded into a bar?
  let wasOpen = false, keepY = 0;   // where the day page was when search opened
  function openSearch() { searchOpen = true; if (window.EBFoodLog && EBFoodLog.focus) EBFoodLog.focus(); }
  function closeSearch() { searchOpen = false; if (window.EBFoodLog && EBFoodLog.reset) EBFoodLog.reset(); }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && searchOpen && !$('flSheet')) { closeSearch(); paint(); } });
  function paint() {
    const page = $('pageFood'); if (!page) return;
    paintPicker();   // Plan / Log / Guide for this day, in the Nutrition header
    if (!$('dayModeSearch')) {
      const body = document.createElement('div'); body.id = 'dayModeBody';
      const search = document.createElement('div'); search.id = 'dayModeSearch';
      page.appendChild(search); page.appendChild(body);
    }
    const d = ds(), mode = modeFor(d), locked = hasFood(d);
    page.dataset.dayview = mode;   // not "daymode": that name belongs to the picker buttons
    // Order: Normal / PMS → day numbers → search → "Craving something?" → Guide / Log → meals → "Change the foods your plan uses"
    // (Normal / PMS sits above the day numbers; app.js places it.)
    // Plan days: the meals are already listed, so search is folded into one quiet row under
    // the numbers: "Craving some junk?" on the left, search and scan icons on the right.
    // Everything below goes after the switch + numbers block (app.js), or the numbers alone.
    const tracker = $('tracker') && ($('tracker').closest('.app-modecard') || $('tracker')), search = $('dayModeSearch'), body = $('dayModeBody'), crave = $('cravingWrap');
    const plan = mode === 'plan';
    // Under the meals, every mode: two quiet rows. Craving swaps for the phase, then search and scan.
    let tools = $('dayModeTools');
    if (!tools) {
      // A card row under Kitchen, like the old "Ready to wrap up?" row.
      tools = document.createElement('div'); tools.id = 'dayModeTools'; tools.className = 'app-tools app-food-rows';
      tools.innerHTML = `<button type="button" class="app-food-row" data-crave-open><span><b>Find healthy alternates for your cravings</b></span><span class="cyc-chev">${EBIcons.chevron}</span></button>`;
    }
    // Search sits at the top of the page, above the day's numbers, in every mode.
    let top = $('dayModeTop');
    if (!top) {
      top = document.createElement('div'); top.id = 'dayModeTop'; top.className = 'app-top-search';
      top.innerHTML = `<div class="app-search-bar"><button type="button" class="app-search-main" data-tools-search><span class="app-top-search-ico" aria-hidden="true">${EBIcons.search}</span><span>Search food to log</span></button>
          <button type="button" class="app-tools-btn" data-tools-scan aria-label="Scan a barcode">${EBIcons.scan}</button></div>
        <button type="button" class="app-pms-toggle" data-pms-toggle role="switch" aria-checked="false" aria-label="PMS plan"><span>PMS</span><span class="pf-switch" aria-hidden="true"></span></button>`;
      top.querySelector('[data-pms-toggle]').addEventListener('click', () => { if (typeof choosePMS === 'function') choosePMS(!isPMSMode()); paint(); });
    }
    // PMS switch: previews the PMS plan for the date on screen (choosePMS); hidden if she doesn't track her cycle.
    const pt = top.querySelector('[data-pms-toggle]') || document.querySelector('#pageFood .app-head-row [data-pms-toggle]'), pmsOn = typeof isPMSMode === 'function' && isPMSMode();
    pt.setAttribute('aria-checked', pmsOn); pt.querySelector('.pf-switch').classList.toggle('on', pmsOn);
    const noCycle = !!(window.EB && EB.getProfile && (EB.getProfile().cycle || {}).tracks === false);
    const bar = $('modeToggleBar');
    pt.hidden = noCycle || !!bar;   // the Normal / PMS bar under the Eaten card does the same job, so the title switch steps aside
    if (bar) bar.hidden = noCycle;
    // The PMS switch sits beside the "Nutrition" title.
    const headRow = document.querySelector('#pageFood .app-head-row');
    if (headRow && pt.parentElement !== headRow) { const h = headRow.querySelector('h1'); h ? h.after(pt) : headRow.appendChild(pt); }
    // Search sits just above "Today's meals" (or right after the numbers if the heading isn't there yet).
    const mh = $('mealsBlock') || $('mealsHead');   // "Today's meals" and its cards
    // (The Eaten bar sits between search and "Today's meals", so search goes above the bar when it's there.)
    if (mh) { const above = tracker && tracker.nextElementSibling === mh ? tracker : mh; if (above.previousElementSibling !== top) above.before(top); }
    else if (tracker && tracker.nextElementSibling !== top) tracker.after(top);
    // Plan / Guide days: search is its own full-screen page (recent + frequent foods),
    // so the meal list underneath never gets mixed up with results.
    // Every mode searches on its own full-screen page (Log included); the day page keeps just a bar and the meal cards.
    const open = searchOpen || (window.EBFoodLog && EBFoodLog.isActive && EBFoodLog.isActive());
    page.classList.toggle('tools-open', !!open);
    document.body.classList.toggle('fl-page-open', !!open);
    // Back from search: the day page stays where she was (e.g. at Dinner), not at the top (Ash, 28 Dec).
    if (open && !wasOpen) keepY = window.scrollY;
    else if (!open && wasOpen) { const y = keepY; [0, 60, 250].forEach(ms => setTimeout(() => { if (!document.body.classList.contains('fl-page-open')) window.scrollTo(0, y); }, ms)); }
    wasOpen = !!open;
    // Order: numbers → Guide list / plan setup → meals (Eat next first) → the two rows → search page (when open)
    if (tracker && top.nextElementSibling !== body) top.after(body);
    // The finder itself waits, hidden, until the link opens it on its own page.
    if (crave && !crave.classList.contains('in-page') && crave.parentElement !== page) page.appendChild(crave);
    const ci = $('cravingInput');
    if (ci && ci.placeholder !== 'Sweet, salty, spicy, crunchy…') { ci.placeholder = 'Sweet, salty, spicy, crunchy…'; ci.setAttribute('aria-label', 'What are you craving?'); }
    // Plan days: the meal-plan editor sits at the bottom of the page.
    let foot = $('mealPlanFoot');
    if (!foot) { foot = document.createElement('div'); foot.id = 'mealPlanFoot'; }
    const slots = $('slotSection');
    const slotsAt = slots && (slots.closest('#mealsBlock') || slots);   // after the meals block, not inside it
    if (slotsAt && slotsAt.nextElementSibling !== foot) slotsAt.after(foot);
    // The cravings row sits first in the Kitchen list, above Groceries, Snacks and Meal prep.
    const kit = document.querySelector('#pageFood .app-kitchen');
    if (kit) {
      // The cravings row is the first row of the Kitchen list; its own holder stays empty and hidden.
      const kr = kit.querySelector('.app-kitchen-row'), cr = tools.querySelector('[data-crave-open]');
      if (kr && cr) kr.prepend(cr);
      if (tools.parentElement !== kit) kit.appendChild(tools);
      tools.hidden = !tools.querySelector('.app-food-row');
    } else if (foot.nextElementSibling !== tools) foot.after(tools);
    if (foot.nextElementSibling !== search && tools.parentElement === kit) foot.after(search);
    else if (tools.parentElement !== kit && tools.nextElementSibling !== search) tools.after(search);
    const p = profile();
    // "Change Plan" sits in the bottom buttons (app.js), on Plan days that have a plan.
    foot.innerHTML = '';
    const cp = document.querySelector('#dayCtas [data-foods-open]');
    if (cp) cp.hidden = !(mode === 'plan' && p && String(p.food && p.food.usual || '').trim());
    // Log mode's body has its own full search (with the logged list).
    search.classList.toggle('fl-page', !!open);
    if (open) search.setAttribute('role', 'dialog'); else search.removeAttribute('role');
    search.setAttribute('aria-label', 'Search food');
    search.innerHTML = !window.EBFoodLog ? ''
      : open ? `<div class="flp-head"><button type="button" class="flp-back" data-tools-close aria-label="Back"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><b>Add food</b></div>${EBFoodLog.html(d, { compact: true })}`
      : '';
    body.innerHTML = mode === 'guide' ? guideHTML(d) : mode === 'log' ? '' : foodsHTML();
    if (window.EBFoodLog) EBFoodLog.mounted();
  }

  function refresh() {
    ['renderSlotSection', 'renderTracker', 'renderWeeklyTracker'].forEach(fn => { try { window[fn](); } catch {} });
    paint();
  }

  // force: she confirmed a mid-day switch in the picker, so food already logged doesn't block it.
  function setMode(v, force) {
    const d = ds(); if ((!force && hasFood(d)) || !MODES.some(x => x.v === v)) return;
    put('dayMode_' + d, v); put('eb_lastDayMode', v);
    window.EBAnalytics && EBAnalytics.track('day_mode_set', { mode: v });
    refresh();
  }
  document.addEventListener('keydown', e => {
    if (!menuOpen || !e.target.closest || !e.target.closest('.app-dm, .app-dm-ov')) return;
    if (e.key === 'Escape') { menuOpen = false; return paintPicker('btn'); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const opts = [...document.querySelectorAll('.app-dm-opt:not([disabled])')], i = opts.indexOf(document.activeElement);
      e.preventDefault(); const n = opts[(i + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length]; if (n) n.focus();
    }
  });
  document.addEventListener('change', e => {
    if (e.target.matches && e.target.matches('[data-dayview-pick]')) setMode(e.target.value);
  });

  document.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-dm-toggle]')) { menuOpen = !menuOpen; return paintPicker(menuOpen && e.detail === 0 ? 'menu' : null); }   // keyboard opens (detail 0) move focus into the menu; taps don't, so no focus ring appears
    const pick = t.closest('[data-dm-pick]');
    if (pick) { if (pick.disabled) return; menuOpen = false; const same = pick.dataset.dmPick === modeFor(ds()); if (same) return paintPicker('btn'); const v = pick.dataset.dmPick; return confirmSwitch(v).then(yes => { if (!yes) return paintPicker(); guideToLog(ds()); setMode(v, true); }); }
    if (menuOpen && (t.closest('[data-dm-close]') || t.classList.contains('app-dm-ov') || !t.closest('.app-dm, .app-dm-ov'))) { menuOpen = false; return paintPicker('btn'); }
    const m = t.closest('[data-daymode]');
    if (m && !m.disabled) {
      const d = ds(); if (hasFood(d)) return;
      put('dayMode_' + d, m.dataset.daymode); put('eb_lastDayMode', m.dataset.daymode);
      window.EBAnalytics && EBAnalytics.track('day_mode_set', { mode: m.dataset.daymode });
      return refresh();
    }
    const n = t.closest('[data-guide-n]');
    if (n && !n.disabled) { const d = ds(), g = guideFor(d), k = +n.dataset.guideN; if (g.n === k || g.done.length) return;
      saveGuide(d, { n: k, split: SPLITS[k].map(x => x[1]), done: [] }); return refresh(); }
    const s = t.closest('[data-guide-split]');
    if (s) {
      // Bigger here means smaller in the largest other meal (never under 5%).
      const d = ds(), g = guideFor(d), i = +s.dataset.guideSplit, dl = +s.dataset.delta;
      const others = g.split.map((v, j) => [v, j]).filter(([, j]) => j !== i);
      const pick = dl > 0 ? others.filter(([v]) => v > 5).sort((a, b) => b[0] - a[0])[0]
                          : others.sort((a, b) => a[0] - b[0])[0];
      if (!pick || g.split[i] + dl < 5 || g.split[i] + dl > 70) return;
      g.split[i] += dl; g.split[pick[1]] -= dl; saveGuide(d, g); return refresh();
    }
    const dn = t.closest('[data-guide-done]');
    if (dn) {
      const d = ds(), g = guideFor(d), i = +dn.dataset.guideDone;
      g.done = g.done.includes(i) ? g.done.filter(x => x !== i) : g.done.concat(i);
      put('dayMode_' + d, 'guide'); saveGuide(d, g); return refresh();
    }
    const del = t.closest('[data-log-del]');
    if (del) {
      const d = ds(), log = getSlotLog(d), slot = del.dataset.logDel, i = +del.dataset.i;
      const arr = Array.isArray(log[slot]) ? log[slot] : log[slot] ? [log[slot]] : [];
      const gone = arr.splice(i, 1)[0];
      if (arr.length) log[slot] = arr; else delete log[slot];
      setSlotLog(d, log); refresh();
      EB.toast && EB.toast(`${(gone && gone.name || 'Item').replace(/<[^>]*>/g, '')} removed`);
    }
  });

  // Profile → How you track food. Applies from today on; past days keep theirs.
  // Today's food is cleared first (the caller confirms that with her).
  function clearDay(d) {
    ['slots_', 'guide_', 'wakeup_items_', 'wakeup_checked_'].forEach(k => { try { localStorage.removeItem(k + d); } catch {} });
    try { Object.keys(localStorage).filter(k => k.startsWith('slotEaten_' + d + '_')).forEach(k => localStorage.removeItem(k)); } catch {}
  }
  // Leaving Guide: each ticked meal becomes a logged estimate in its meal, so it still counts.
  const GUIDE_SLOT = { breakfast: 'breakfast', 'mid-morning': 'snack', 'morning snack': 'snack', lunch: 'lunch', snack: 'snack', 'evening snack': 'snack', dinner: 'dinner' };
  function guideToLog(d) {
    if (get('dayMode_' + d, null) !== 'guide') return;
    const done = guideMeals(d).filter(m => m.done); if (!done.length) return;
    let log = {}; try { log = getSlotLog(d); } catch {}
    done.forEach(m => {
      const slot = GUIDE_SLOT[m.name.toLowerCase()] || 'snack';
      if (!Array.isArray(log[slot])) log[slot] = log[slot] ? [log[slot]] : [];
      log[slot].push({ name: m.name.replace(/^(morning|evening) snack$/i, 'Snack'), qty: 'Guide estimate', cal: m.mid, p: m.p, c: m.c, f: m.f, fib: m.fib, src: 'guide', at: Date.now() });
    });
    try { setSlotLog(d, log); } catch {}
    const g = guideFor(d); g.done = []; saveGuide(d, g);
  }
  // Switching mid-day keeps everything she's logged; it shows as meal cards in the new mode.
  function confirmSwitch(v) {
    const name = (MODES.find(x => x.v === v) || {}).t || v, d = todayStr();
    // Plan builds meals from what she eats, so it can't start until we know that.
    const pf = profile();
    if (v === 'plan' && pf && pf.food && !String(pf.food.usual || '').trim() && window.EB && EB.ask) {
      return EB.ask({ title: 'Tell us what you eat first', ok: 'Add my food', cancel: 'Not now',
        body: 'Plan builds your meals around food you like. Add how you eat, the food you enjoy and a usual day, and we’ll plan your week from it.' })
        .then(yes => { if (yes) openMealPlan(); return false; });
    }
    if (!hasFood(d) || !window.EB || !EB.ask) return Promise.resolve(true);
    return EB.ask({ title: `Switch to ${name}?`, ok: `Switch to ${name}`, cancel: 'Keep as is',
      body: `What you’ve logged today stays and shows as meal cards.${get('dayMode_' + d, null) === 'guide' ? ' Meals you ticked in Guide become estimates in those meals.' : ''} Switching often makes your weeks harder to compare, so try to stick with one for a while.` });
  }
  function changeMode(v) {
    if (!MODES.some(x => x.v === v)) return;
    const d = todayStr();
    guideToLog(d);
    put('eb_lastDayMode', v); put('dayMode_' + d, v);
    window.EBAnalytics && EBAnalytics.track('day_mode_set', { mode: v });
    refresh();
  }
  const currentMode = () => modeFor(todayStr());

  window.EBDayMode = { confirmSwitch, openSearch, closeSearch, subpage, closeSubpages, openMealPlan, openMyPlan, openDishes, paint, refresh, modeFor, estimate, guideMeals, guideSize, guideNote, changeMode, currentMode, hasFood, MODES };
})();
