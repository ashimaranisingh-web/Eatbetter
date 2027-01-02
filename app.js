// ── App shell ─────────────────────────────────────────────────────────
// Tabs at the bottom: Home, Menstruation, Nutrition (food), Fitness, plus a
// round Luna (chat) button. Profile opens from the avatar on Home.
// Food is the original meal-plan page. Fitness gets the energy check-in,
// workout options, Apple Health, the activity log and weekly goals.
// The cycle calendar and Mon–Sun day tabs are shared by Food and Fitness
// and move to whichever of the two is open.
(function () {
  const { esc, ICONS } = EB;
  const $ = id => document.getElementById(id);

  const TAB_ICONS = {
    home: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/></svg>',
    food: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11h18a9 9 0 01-18 0zM7 7c0-2 2-2 2-4M12 7c0-2 2-2 2-4M17 7c0-2 2-2 2-4"/></svg>',
    fitness: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/></svg>',
    chat: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>',
    profile: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'
  };
  TAB_ICONS.cycle = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c3.5 4.2 6 7.6 6 11a6 6 0 01-12 0c0-3.4 2.5-6.8 6-11z"/></svg>';
  // Tab bar icons come from the shared set (design/icons.js), outline only.
  if (window.EBIcons) Object.assign(TAB_ICONS, { home: EBIcons.tab.home, cycle: EBIcons.tab.cycle, food: EBIcons.tab.bowl, fitness: EBIcons.tab.move, profile: EBIcons.tab.person });
  // Plain labels: the Me·Nu·Fi letter play lives on the splash screen only.
  const TABS = [['home', 'Home'], ['food', 'Nutrition'], ['fitness', 'Fitness'], ['cycle', 'Menstruation'], ['profile', 'Profile']];   // Profile opens on top of the page you're on
  const PAGES = ['home', 'cycle', 'food', 'fitness'];
  const pageEl = t => $('page' + t[0].toUpperCase() + t.slice(1));
  // Luna (chat) sits apart from the tabs as a round button, like an assistant key.
  const MIRA_ICON = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"/><path d="M19 15l.8 1.9 1.9.8-1.9.8L19 20.4l-.8-1.9-1.9-.8 1.9-.8z"/></svg>';

  // ── Energy check-in ──
  // Three levels now. Older check-ins saved 4 ("High"); they read as High.
  const ENERGY = [{ v: 1, t: 'Low' }, { v: 2, t: 'Medium' }, { v: 3, t: 'High' }];
  const lvlOf = v => (v >= 3 ? 3 : v || 0);
  const EKEY = 'eb_energy';
  function energyLog() { try { return JSON.parse(localStorage.getItem(EKEY) || '{}'); } catch { return {}; } }
  function energyFor(ds) { return energyLog()[ds] || 0; }
  function setEnergy(ds, v) {
    const log = energyLog(); if (v) log[ds] = v; else delete log[ds];
    try { localStorage.setItem(EKEY, JSON.stringify(log)); } catch {}
  }
  // ── Time today: how long she has to cook / eat ──
  // Energy can be high while time is short, so meal ideas use both.
  const TIME = [{ v: 1, t: '< 10 min' }, { v: 2, t: '10–30 min' }, { v: 3, t: '30+ min' }];
  const TKEY = 'eb_time';
  function timeLog() { try { return JSON.parse(localStorage.getItem(TKEY) || '{}'); } catch { return {}; } }
  function timeFor(ds) { return timeLog()[ds] || 0; }
  function setTime(ds, v) {
    const log = timeLog(); if (v) log[ds] = v; else delete log[ds];
    try { localStorage.setItem(TKEY, JSON.stringify(log)); } catch {}
  }
  // ── Workout options: energy + cycle phase + what she likes doing ──
  const KCAL_PER_MIN = { walking: 4, yoga: 3, pilates: 4, strength: 6, hiit: 9, running: 10, dance: 7, sports: 7, cycling: 7, swimming: 8, stretching: 2.5 };
  const NAMES = { walking: 'Walk', yoga: 'Yoga', pilates: 'Pilates', strength: 'Strength training', hiit: 'HIIT', running: 'Run',
    dance: 'Dance workout', sports: 'Sport', cycling: 'Cycling', swimming: 'Swim', stretching: 'Stretching' };
  const MINS = { hiit: 25, stretching: 15, running: 30 };
  // The shortest session that's still worth doing, per workout.
  const MIN_MINS = { strength: 30, sports: 30, running: 20, swimming: 20, cycling: 20, pilates: 20, dance: 15, yoga: 10, walking: 10, hiit: 10, stretching: 5 };
  function phaseOf(ds) {
    try { const cs = getCycleStart(); return cs ? getPhaseForDate(ds, cs) : null; } catch { return null; }
  }
  // Energy follows the phase (Low · Rising · High · Dipping); nothing to ask.
  const PHASE_ENERGY = { menstrual: [1, 'Low'], follicular: [3, 'Rising'], ovulation: [3, 'High'], luteal: [2, 'Dipping'] };
  function phaseEnergy(ds) { const i = phaseOf(ds); return i && PHASE_ENERGY[i.phase] ? PHASE_ENERGY[i.phase][0] : 0; }
  // phaseOnly: ignore the energy she picked (Home's Today list and Today's workout follow the phase,
  // so picking energy only changes the ideas inside the "How are we feeling" card).
  // A day's burn goal: the workout Menufi suggests for it (Home's Move row). Nutrition's Burned bar reads it.
  window.EBBurnGoal = ds => { try { const sg = suggest(ds, 2, true), o = sg && sg.options[0]; return o ? +o.kcal || 0 : 0; } catch { return 0; } };
  function suggest(ds, assumed, phaseOnly) {
    const energy = (phaseOnly ? 0 : energyFor(ds)) || phaseEnergy(ds) || assumed;   // from the phase; days she rated before keep her answer
    if (!energy) return null;
    const info = phaseOf(ds), phase = info && info.phase;
    let kinds, mins, why;
    if (energy === 1 || (phase === 'menstrual' && info.dayNum <= 2)) {
      kinds = ['yoga', 'walking', 'stretching', 'pilates', 'swimming']; mins = 25;
      why = phase === 'menstrual' ? 'Low energy and early in your period. Keep it gentle.' : 'Low energy today. Gentle movement still counts.';
    } else if (phase === 'luteal' || (typeof isPMSMode === 'function' && isPMSMode())) {
      kinds = energy >= 3 ? ['strength', 'pilates', 'cycling', 'swimming', 'walking'] : ['pilates', 'walking', 'yoga', 'swimming', 'stretching'];
      mins = energy >= 3 ? 35 : 30;
      why = 'Luteal phase: moderate effort, lighter weights, more rest.';
    } else if ((phase === 'follicular' || phase === 'ovulation') && energy >= 3) {
      kinds = ['strength', 'hiit', 'running', 'dance', 'sports']; mins = energy === 4 ? 50 : 45;
      why = phase === 'ovulation' ? 'Peak-energy days. A good time to push harder.' : 'Energy is rising in this phase. Build strength.';
    } else {
      kinds = energy >= 3 ? ['strength', 'dance', 'cycling', 'running', 'swimming'] : ['walking', 'pilates', 'yoga', 'cycling', 'dance'];
      mins = energy >= 3 ? 40 : 30;
      why = energy >= 3 ? 'Good energy. A solid session.' : 'A steady day. Something moderate.';
    }
    // Activities she picked in onboarding come first.
    const likes = EB.getProfile().activity.types || [];
    kinds = [...kinds.filter(k => likes.includes(k)), ...kinds.filter(k => !likes.includes(k))].slice(0, 5);
    // Time she has: a cap on the session, and only workouts that make sense in that time
    // (nobody does strength training in 10 minutes). The phase plan ignores it, like energy.
    const tm = phaseOnly ? 0 : timeFor(ds), cap = tm === 1 ? 10 : tm === 2 ? 30 : 0;
    const fit = k => !cap || (MIN_MINS[k] || 10) <= cap;
    let ok = kinds.filter(fit);
    if (!ok.length) ok = ['walking'];   // always one real option: a short walk fits any time
    const options = ok.map(k => {
      let m = MINS[k] && MINS[k] < mins ? MINS[k] : mins;
      if (cap) m = Math.max(MIN_MINS[k] || 10, Math.min(m, cap));
      return { kind: k, name: NAMES[k], mins: m, kcal: Math.round(KCAL_PER_MIN[k] * m) };
    });
    return { why, options };
  }

  // ── Food picks: three easy foods to lift or hold energy, by energy + phase + diet ──
  function foodIdeas(ds) {
    const energy = energyFor(ds);
    if (!energy) return [];
    const info = phaseOf(ds), phase = info && info.phase;
    const diet = EB.getProfile().food.diet || 'veg';
    const protein = { vegan: ['Tofu', 'Protein from soya, keeps you full'], jain: ['Paneer', 'Protein that keeps energy steady'],
      egg: ['Boiled egg', 'Protein that keeps energy steady'], pescatarian: ['Boiled egg', 'Protein that keeps energy steady'],
      nonveg: ['Chicken', 'Lean protein for recovery'] }[diet] || ['Paneer', 'Protein that keeps energy steady'];
    let picks;
    if (phase === 'menstrual') picks = [['Dates', 'Quick energy and a little iron'], ['Banana', 'Easy carbs and potassium for cramps'], ['Khichdi', 'Warm and easy to digest'], ['Palak', 'Iron to replace what you lose'], ['Ginger tea', 'Warm, settles the stomach']];
    else if (phase === 'luteal' || (typeof isPMSMode === 'function' && isPMSMode())) picks = [['Oats', 'Slow carbs, fewer sugar crashes'], ['Almonds', 'Magnesium can ease cramps and mood'], ['Banana', 'B6 and easy energy'], ['Roasted chana', 'Protein and fibre for cravings'], ['Curd', 'Calcium may ease PMS']];
    else if (energy <= 2) picks = [['Banana', 'Fast, easy energy'], ['Dates', 'A natural sugar lift'], ['Coconut water', 'Tiredness is often thirst'], ['Peanuts', 'Protein and fat that last'], ['Poha', 'Light carbs that don’t weigh you down']];
    else picks = [protein, ['Sprouts', 'Fibre and protein, slow release'], ['Coconut water', 'Fluids and electrolytes for training'], ['Curd', 'Protein and gut-friendly'], ['Apple', 'Fibre for steady energy']];
    // Short on time: swap anything that needs cooking for a grab-and-go pick.
    const COOK = /^(khichdi|poha|oats|palak|ginger tea|sprouts)$/i;
    const QUICK = [['Curd', 'Ready in the fridge, protein in a minute'], ['Roasted chana', 'No cooking, protein and fibre'], ['Banana', 'Grab and go'], ['Almonds', 'A handful, nothing to make'], ['Dates', 'Quick energy, no prep']];
    if (timeFor(ds) === 1) {
      const have = new Set(picks.map(p => p[0]));
      picks = picks.map(p => COOK.test(p[0]) ? (QUICK.find(q => !have.has(q[0]) && have.add(q[0])) || p) : p);
    } else if (timeFor(ds) === 3 && energy >= 2 && !picks.some(p => COOK.test(p[0]))) {
      picks = [['Sprouts', 'Time to make something fresh: protein and fibre'], ...picks.slice(0, 4)];
    }
    const all = window.EBMeals ? EBMeals.foods() : [];
    return picks.map(([n, why]) => {
      const f = all.find(x => x.n.toLowerCase().startsWith(n.toLowerCase())) || all.find(x => x.n.toLowerCase().includes(n.toLowerCase()));
      return { n, why, cal: f ? f.cal : null };
    });
  }

  // A workout option by its kind, from the phase plan or from the energy she picked.
  function optByKind(ds, kind) {
    const all = [suggest(ds, 2, true), suggest(ds), suggest(ds, 2)].filter(Boolean).flatMap(x => x.options);
    return all.find(x => x.kind === kind) || null;
  }
  // "How are we feeling today?": energy and time, its own card with the phase's glowing edge.
  // Once she picks either, the card opens up with workouts and meal ideas for that answer.
  // Rows: one tap picks, a double tap logs (or unticks a logged workout). Tapping a picked option clears it.
  let enPicked = '', enLast = { id: '', t: 0 };
  const enRow = (id, ico, title, sub, done) => `<div class="app-plan-row en-row${enPicked === id ? ' is-picked' : ''}${done ? ' is-done' : ''}" data-en="${esc(id)}" role="button" tabindex="0" aria-pressed="${enPicked === id}" aria-label="${title}${done ? ', logged' : ''}. Double tap to ${done ? 'untick' : 'log'}">
      <span class="app-plan-ico" aria-hidden="true">${ico}</span>
      <span class="app-plan-text"><b>${title}</b><small>${sub}</small></span>${done ? `<span class="en-done" aria-hidden="true">${EBIcons.check}</span>` : ''}</div>`;
  function energyHTML(ds, fitness) {   // fitness: Energy only, workout ideas only
    const lv = lvlOf(energyFor(ds)), tm = timeFor(ds), info = phaseOf(ds);
    const seg = (label, list, cur, attr) => `<div class="en-group"><p class="en-label">${label}</p>
      <div class="eb-seg" role="radiogroup" aria-label="${label}">${list.map(x => `<button type="button" class="eb-seg-btn${cur === x.v ? ' on' : ''}" ${attr}="${x.v}" role="radio" aria-checked="${cur === x.v}">${x.t}</button>`).join('')}</div></div>`;
    const isToday = ds === dateToStr(new Date());
    const title = isToday ? 'How are we feeling today?' : `How are we feeling on ${new Date(ds + 'T00:00').toLocaleDateString(undefined, { weekday: 'long' })}?`;
    let ideas = '';
    if (!fitness && (lv || tm)) {   // Fitness: the control only; it shapes the suggestion in Today
      const s = suggest(ds), foods = foodIdeas(ds), logged = getActivities(ds).filter(a => a.suggested === ds);
      ideas = `${s ? `<div class="en-group"><p class="en-label">Workouts for you</p><div class="en-list">${s.options.slice(0, 2).map(o => {
          const done = logged.find(a => a.name === o.name);
          return enRow(`w:${o.kind}`, EBIcons.move, esc(o.name), `${o.mins} min · about ${done ? done.cal : o.kcal} cal`, !!done); }).join('')}</div></div>` : ''}
        ${foods.length && !fitness ? `<div class="en-group"><p class="en-label">Meal ideas for you</p><div class="en-list">${foods.slice(0, 2).map(f =>
          enRow(`f:${f.n}`, EBIcons.bowl, esc(f.n), `${esc(f.why)}${f.cal != null ? ` · ${f.cal} cal` : ''}`, false)).join('')}</div></div>` : ''}
        ${s || (foods.length && !fitness) ? '<p class="en-note">Tap to pick, double tap to log.</p>' : ''}`;
    }
    return `<section class="app-listcard en-sec">
      <div class="app-list-head"><h2 class="app-list-title">${title}</h2></div>
      <div class="app-card app-glow-edge en-card"${info ? ` style="${phVars(info.phase)}"` : ''}>
        ${seg('Energy', ENERGY, lv, 'data-energy')}
        ${fitness ? '' : seg('Time to cook and eat', TIME, tm, 'data-time')}
        ${ideas || (fitness ? '' : '<p class="en-note">Pick one and we’ll suggest workouts and meals that fit.</p>')}
      </div>
    </section>`;
  }
  document.addEventListener('click', e => {
    const r = e.target.closest('[data-en]'); if (!r) return;
    e.stopPropagation();
    const id = r.dataset.en, now = Date.now(), twice = enLast.id === id && now - enLast.t < 400;
    enLast = { id, t: twice ? 0 : now };
    if (!twice) { enPicked = id; document.querySelectorAll('[data-en]').forEach(x => { const on = x.dataset.en === id; x.classList.toggle('is-picked', on); x.setAttribute('aria-pressed', on); }); return; }
    enPicked = '';
    const ds = selectedDateStr(), kind = id.slice(0, 1), val = id.slice(2);
    if (kind === 'f') { if (window.EBFoodLog) { go('food'); EBFoodLog.focusSearch(null, val); } return; }
    const o = optByKind(ds, val); if (!o) return;
    if (getActivities(ds).some(a => a.suggested === ds && a.name === o.name)) return unlogWorkout(ds, o);
    logWorkout(ds, o); repaint();
  });

  // Coloured rounded-square icons (Fuse style)
  const GLYPH = {
    eat: '<path d="M4 11h16a8 8 0 01-16 0zM8 7c0-1.5 1.5-1.5 1.5-3M12 7c0-1.5 1.5-1.5 1.5-3M16 7c0-1.5 1.5-1.5 1.5-3"/>',
    burn: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 01-10 0c0-2.5 1.5-3.8 2.5-5 .3 1.6 1.1 2.6 2 3 0-3-.2-5.2.5-8z"/>',
    drop: '<path d="M12 3c3.5 4.2 6 7.6 6 11a6 6 0 01-12 0c0-3.4 2.5-6.8 6-11z"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    spark: '<path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"/>',
    run: '<circle cx="14" cy="4.5" r="2"/><path d="M7 21l3-6 3 2v5M10 15l1.5-5 3.5 2 3 0M6.5 11l3-2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>'
  };
  const icon = (k, cls) => `<span class="app-ico ${cls}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${GLYPH[k]}</svg></span>`;
  // "1,690" → big digits; units / decimals dimmed, like $8.98
  const big = (n, unit = '') => { const [i, d] = String(n).split('.'); return `<b class="app-big">${i}${d ? `<span>.${d}</span>` : ''}${unit ? `<span> ${unit}</span>` : ''}</b>`; };

  // ── Home ──
  function todayKey() { return ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date().getDay()]; }
  function greeting(name) {
    const h = new Date().getHours();
    const part = h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening';
    return name ? `${part}, ${esc(name.split(' ')[0])}` : part;
  }
  function mealSlots() {
    return (isPMSMode() ? PMS_MEAL_SLOTS : MEAL_SLOTS).filter(s => ['breakfast', 'lunch', 'snack', 'dinner'].includes(s.id));
  }
  // "9–10am" → { start: 9, end: 10 }, "1–3pm" → { start: 13, end: 15 }, in hours.
  function slotWindow(time) {
    const m = String(time).match(/(\d+)\s*[–-]\s*(\d+)\s*(am|pm)/i);
    if (!m) return null;
    const pm = m[3].toLowerCase() === 'pm';
    let end = +m[2] % 12 + (pm ? 12 : 0), start = +m[1] % 12 + (pm ? 12 : 0);
    if (start > end) start -= 12;                       // "11–1pm" starts at 11am
    return { start, end };
  }

  // Which meal Home shows as "Up next", given the clock.
  //   slots: [{ id, name, time, window: { start, end }, logged }] in day order
  //   hour:  current hour as a decimal, e.g. 19.5 for 7:30pm
  // Returns one of the slots, or null to show "All of today’s meals are logged".
  function pickNextSlot(slots, hour) {
    const open = slots.filter(s => !s.logged);
    if (!open.length) return null;
    // The first meal whose time hasn't passed; late at night, the last one left.
    return open.find(s => !s.window || s.window.end > hour) || open[open.length - 1];
  }

  function nextMeal() {
    const ds = selectedDateStr(), log = getSlotLog(ds);
    const now = new Date(), hour = now.getHours() + now.getMinutes() / 60;
    const slots = mealSlots().map(sl => ({ ...sl, window: slotWindow(sl.time), logged: !!(log[sl.id] || getSlotEaten(ds, sl.id)) }));
    const s = pickNextSlot(slots, hour) || slots.find(sl => !sl.logged);
    if (!s) return null;
    const m = getEffectiveDefaultMeal(s, currentDay, isPMSMode());
    // Earlier meals left unlogged become a quiet link, not the headline.
    const missed = slots.filter(sl => !sl.logged && sl !== s && sl.window && sl.window.end <= hour).length;
    const isNow = !!(s.window && s.window.start <= hour && hour < s.window.end);
    return m && { slotId: s.id, slot: s.name, time: s.time, name: m.name, cal: m.cal, p: m.p, missed, now: isNow };
  }
  const PHASE_LINE = {
    menstrual: 'Energy often dips. Warm, iron-rich food and gentle movement help.',
    follicular: 'Energy is usually rising. A good time for harder workouts.',
    ovulation: 'Often your strongest days. Push a little harder if you feel like it.',
    luteal: 'Cravings and bloating are common. Steady meals keep them in check.',
  };
  // ── Each phase's look ──
  // deep: a darker shade of the phase colour that white text reads on (WCAG AA).
  // It tints the header of every tab, the widget and the weekly poster.
  // word: the big word on Home. The pattern lives in shell.css (body[data-phase]).
  const PHASE_STYLE = {
    menstrual:  { get deep() { return phaseAccent('menstrual', 'page'); }, word: 'Period' },
    follicular: { get deep() { return phaseAccent('follicular', 'page'); }, word: 'Follicular' },
    ovulation:  { get deep() { return phaseAccent('ovulation', 'page'); }, word: 'Ovulation' },
    luteal:     { get deep() { return phaseAccent('luteal', 'page'); }, word: 'Luteal' },
  };
  function applyTint() {
    const info = phaseOf(todayStr()), st = info && PHASE_STYLE[info.phase];
    document.body.dataset.phase = st ? info.phase : '';
    // Cycle colours (design/cycle-theme.js) for the day this tab is showing:
    // the date picked on the strip, else today. Dev preview: ?cycleday=N.
    const seen = viewedDate();
    let c = (seen === todayStr() && devCycleDay()) || cycleDayInfo(seen);   // the preview only stands in for today
    // On Nutrition with the PMS plan on, the page wears the PMS colour even on a non-PMS date
    if (active === 'food' && typeof isPMSMode === 'function' && isPMSMode()) {
      const vi = phaseOf(seen);
      if (!vi || vi.phase !== 'luteal') { const p = typeof firstPMSDay === 'function' && firstPMSDay(seen); if (p) c = cycleDayInfo(p) || c; }
    }
    // On <html>, not <body>: --c-ink and --c-ink-2 are defined on :root from the --cy-* values,
    // so the day's colours must be set at that same level for the roles to follow them.
    const root = document.documentElement;
    if (c && typeof applyCycleTheme === 'function') applyCycleTheme(root, c.day, c.len, c.ovu);
    else ['--ph-now', '--ph-now-rgb', '--ph-now-core'].forEach(k => root.style.removeProperty(k));
    root.classList.toggle('ph-none', !c);   // no phase known yet: no glow, plain black (design/system.css)
  }
  // Dev only (served from localhost over http, never in the app): ?cycleday=N previews day N
  function devCycleDay() {
    if (!/^https?:$/.test(location.protocol) || !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return null;
    const n = +new URLSearchParams(location.search).get('cycleday'); if (!n) return null;
    let len = 28, period = 5; try { const s = cycleSettings(); len = s.len || 28; period = s.period || 5; } catch {}
    return { day: n, len, ovu: Math.max(period + 2, len - 14) };
  }
  function viewedDate() {
    try {
      if (active === 'home' && homeDs) return homeDs;
      if (active === 'cycle' && cycleDate) return cycleDate;
      if (active === 'food' || active === 'fitness') return selectedDateStr();
    } catch {}
    return todayStr();
  }
  const firstName = () => ((EB.getProfile().name || '').trim().split(/\s+/)[0] || '');
  const sentence = s => s.charAt(0) + s.slice(1).toLowerCase();   // "Good Afternoon" → "Good afternoon"

  // The eaten number counts up to its new value instead of jumping.
  let shownEaten = null;
  function rollUp(el, to) {
    const from = shownEaten; shownEaten = to;
    if (!el || from === null || from === to || (window.EBNative && EBNative.reduce())) return;
    const node = el.firstChild; if (!node || node.nodeType !== 3) return;
    const t0 = performance.now(), dur = 600;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      node.data = Math.round(from + (to - from) * e).toLocaleString();
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ── Coach: the Menufi character with a motivating line ──
  // Motivation only (her numbers and next meal live in the cards below).
  // A different line each day; tapping the bubble shows the next one.
  let coachTap = 0;
  const COACH_QUOTES = [
    'Small steps every day. That’s the whole secret.',
    'You don’t have to be perfect. You just have to keep going.',
    'Progress, not perfection.',
    'Every meal is a fresh start.',
    'Choose the version of today you’ll be glad about tonight.',
    'One good choice makes the next one easier.',
    'Your body hears everything your mind says. Be kind.',
    'Consistency beats intensity, every single time.',
    'Rest is part of the plan, not a step back.',
    'Strong is built one ordinary day at a time.',
    'You’ve done hard things before. This is one more.',
    'Show up for yourself today. Even a little counts.',
    'Start where you are. Today is enough.',
    'Fuel your body like you love it, because you do.',
    'A slow day is still a step forward.',
    'You’re not starting over. You’re starting stronger.',
    'Look how far you’ve already come.',
    'Make today count. Tomorrow will thank you.',
    'Believe in the woman you’re becoming.',
    'Tiny habits, big change.',
  ];
  // Her line matches where she is in her cycle: each phase has its own lines,
  // and the cycle day picks which one leads, so it changes every day.
  const COACH_BY_PHASE = {
    menstrual: [
      'Rest is part of the plan, not a step back.',
      'Go gently today. Warm food, slow walks, early night.',
      'Your body is doing a lot right now. Be kind to it.',
      'A slow day is still a step forward.',
      'Listen in today. Your body knows what it needs.',
    ],
    follicular: [
      'Energy is coming back. Try something new today.',
      'Start where you are. Today is enough, and it’s a good one.',
      'This is your building week. Small steps add up fast.',
      'Fresh start energy. Use it on one thing you’ve put off.',
      'Strong is built one ordinary day at a time.',
    ],
    ovulation: [
      'Often your strongest days. Push a little harder if you feel like it.',
      'You’re at your peak. Go for the harder workout.',
      'Confidence is high this week. Say yes to the challenge.',
      'Your body is ready for more. Make today count.',
      'Believe in the woman you’re becoming.',
    ],
    luteal: [
      'Cravings are normal. Steady meals keep them in check.',
      'Slower is fine. Consistency beats intensity, every time.',
      'Fuel your body like you love it, because you do.',
      'Be patient with yourself this week. You’re doing great.',
      'One good choice makes the next one easier.',
    ],
  };
  function coachLines(ctx) {
    const pool = (ctx && COACH_BY_PHASE[ctx.phase]) || COACH_QUOTES;
    // The cycle day picks the first line (or the day of the year, with no cycle set).
    const now = new Date(), yday = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 864e5);
    const k = ((ctx && ctx.dayNum) || yday) % pool.length;
    return pool.slice(k).concat(pool.slice(0, k));
  }
  // Motion: she rises from behind the card once per session, breathes and
  // sways while idle, catches a glint now and then, and hops when tapped while
  // her new line appears word by word. All off with Reduce Motion (noir.css).
  let coachEntered = false, coachSaid = false;
  function coachHTML(ctx) {
    const lines = coachLines(ctx);
    const line = lines[coachTap % lines.length];
    const dayLabel = ctx.dayNum ? `Day ${ctx.dayNum} · ${esc(ctx.phaseWord)}` : '';
    const enter = !coachEntered; coachEntered = true;
    const say = coachSaid; coachSaid = false;
    const words = esc(line).split(' ').map((w, i) => `<span style="--i:${i}">${w}</span>`).join(' ');
    return `<div class="app-card app-coach${enter ? ' coach-enter' : ''}${say ? ' coach-say' : ''}" data-coach-next role="button" tabindex="0" aria-label="${dayLabel ? `${dayLabel} of your cycle. ` : ''}Coach says: ${esc(line)}. Tap for another.">
        <span class="coach-fig" aria-hidden="true"><img class="coach-img" src="img/coach-bust.png" alt=""><i class="coach-glint"></i></span>
        <div class="coach-bubble">${dayLabel ? `<span class="coach-day" aria-hidden="true">${dayLabel}</span>` : ''}<p>${words}</p></div>
      </div>`;
  }

  // One line under the calendar (and current weight): eaten · burned · left,
  // a thin bar. Going over shows in orange, the same as the week bars and Nutrition.
  // Is "Current weight" on screen above Home's cards? (switched on and a weight saved)
  const weightShown = () => { try { return !!EB.getProfile().showWeight && +getWeight().current > 0; } catch { return false; } };

  // ── Home: phase card, heads-up, today's plan ──
  // One line of advice per phase (Home's phase card).
  const PHASE_ADVICE = {
    menstrual: 'Rest counts as training. Walk, stretch, and keep meals warm and iron-rich.',
    follicular: 'Energy is building. A good week to start something new or lift a little heavier.',
    ovulation: 'Your strongest days this month. Lift heavy or go for that run.',
    luteal: 'Energy dips and cravings creep up. Steady meals and gentler workouts help.',
  };
  // A card's phase signal: its dot, status pill and glowing edge read these (design/system.css).
  const PH_TOKEN = { menstrual: 'period', follicular: 'follicular', ovulation: 'ovulation', luteal: 'pms' };
  const phVars = ph => { const t = PH_TOKEN[ph] || 'pms'; return `--ph-card:var(--ph-${t});--ph-card-rgb:var(--ph-${t}-rgb)`; };
  const daysBetween = (a, b) => Math.round((new Date(b + 'T00:00') - new Date(a + 'T00:00')) / 86400000);
  function phaseCardHTML(ds, info) {
    const runs = phaseRuns(ds), cur = runs[0], next = runs[1];
    if (!cur) return '';
    const k = daysBetween(cur.start, ds) + 1, n = daysBetween(cur.start, cur.end) + 1;
    // "PMS · Day 19" (cycle day) on the left, "3 of 13" (day of this phase) on the right, then the advice.
    const status = `${k} of ${n}`;
    return `<div class="app-card app-phasecard app-glow-edge" style="${phVars(info.phase)}">${ds >= dateToStr(new Date()) ? periodSoonHTML(ds) : ''}
        <div class="app-row"><p class="app-phase-name"><span class="cycle-dot" aria-hidden="true"></span>${PHASE_STYLE[info.phase].word} · Day ${info.dayNum}${(dayLog()[ds] || {}).pms ? ' · PMS' : ''}</p><span class="app-status" aria-label="Day ${k} of ${n} of ${PHASE_STYLE[info.phase].word}">${status}</span></div>
        <p class="app-phase-advice">${PHASE_ADVICE[info.phase]}</p>
      </div>`;
  }
  // Heads-up: what's coming and how to prepare. Shows 1–3 days before a phase change, never on the day.
  // Phase 2: a character delivers this card (the .app-headsup slot).
  const HEADS_UP = {
    menstrual: { title: 'Your period', body: 'Energy drops and cramps may start. Plan lighter workouts and keep warm, iron-rich food ready.' },
    follicular: { title: 'Follicular phase', body: 'Energy starts climbing again. Line up a workout you’ve been putting off.' },
    ovulation: { title: 'Ovulation', body: 'Your strongest days are close. Save your hardest workout for then.' },
    luteal: { title: 'Luteal phase', body: 'Energy dips and cravings creep up. Use today’s energy, and keep dark chocolate and roasted chana ready.' },
  };
  function headsUpHTML(ds) {
    const next = phaseRuns(ds)[1]; if (!next) return '';
    const inN = daysBetween(ds, next.start); if (inN < 1 || inN > 3 || next.phase === 'menstrual') return '';   // a period gets the one-liner at the top instead
    const h = HEADS_UP[next.phase]; if (!h) return '';
    const when = inN === 1 ? 'tomorrow' : `in ${inN} days`;
    return `<div class="app-card app-headsup app-glow-edge" role="note" style="${phVars(next.phase)}">
        <p class="app-headsup-title"><span class="cycle-dot" aria-hidden="true"></span>${esc(h.title)} starts ${when}</p>
        <p class="app-headsup-body">${esc(h.body)}</p>
      </div>`;
  }
  // Top of Home's phase card, above a divider, 5 days or less before a period (it's what comes next).
  function periodSoonHTML(ds) {
    const next = phaseRuns(ds)[1]; if (!next || next.phase !== 'menstrual') return '';
    const n = daysBetween(ds, next.start); if (n < 1 || n > 5) return '';
    return `<p class="app-phase-name app-period-soon" style="${phVars('menstrual')}"><span class="cycle-dot" aria-hidden="true"></span><span>${n === 1 ? 'Period tomorrow' : `Period in ${n} days`}</span></p>`;
  }
  // Looking around without an account: a normal card at the top of Home, with a close button.
  function exploreCardHTML() {
    if (!window.EBExplore || !EBExplore.bannerOn || !EBExplore.bannerOn()) return '';
    return `<section class="app-card app-explore" role="note" aria-label="You’re looking around">
        <div class="app-explore-top"><p class="app-explore-title">You’re looking around</p>
          <button type="button" class="eb-icon-btn" data-explore-close aria-label="Close">${EB.ICONS.close}</button></div>
        <p class="app-explore-body">Finish setup to save your progress.</p>
        <button type="button" class="app-link-btn" data-explore-setup>Finish setup${EBIcons.chevron}</button>
      </section>`;
  }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-explore-close]')) { EBExplore.hideBanner(); e.target.closest('.app-explore')?.remove(); return; }
    if (e.target.closest('[data-explore-setup]')) EBExplore.startSetup();
  });
  // No cycle data yet: one card on Home only. The row opens the app's own date sheet; Start saves it.
  let setupPick = '';
  function cycleSetupHTML() {
    const shown = setupPick ? EB.fmtDate(setupPick, { weekday: 'short', day: 'numeric', month: 'long' }) : 'Choose a date';
    return `<section class="app-card app-cycle-setup" aria-labelledby="cycSetupT">
        <h2 class="app-cycle-setup-title" id="cycSetupT">When did your last period start?</h2>
        <button type="button" class="app-date-row${setupPick ? '' : ' empty'}" data-period-pick aria-haspopup="dialog"><span>${shown}</span>${EBIcons.chevron}</button>
        <button type="button" class="eb-btn primary" data-period-start ${setupPick ? '' : 'disabled'}>Start</button>
      </section>`;
  }
  // The same sheet from Home's card and from "Add date" in the other tabs' headlines.
  const ADD_DATE = ' <button type="button" class="app-link-btn app-add-date" data-add-period aria-haspopup="dialog">Add date</button>';
  document.addEventListener('click', e => {
    const cal = window.EBOnboarding && EBOnboarding.openCalendar;
    if (e.target.closest('[data-period-pick]')) { if (cal) cal(setupPick, iso => { setupPick = iso; renderHome(); }); return; }
    if (e.target.closest('[data-period-start]') && setupPick) { const iso = setupPick; setupPick = ''; logPeriodStart(iso); return repaint(); }
    if (e.target.closest('[data-add-period]') && cal) cal('', iso => { logPeriodStart(iso); repaint(); });
  });
  // Today's plan: the workout for her phase and the next meals, each with a tick.
  // Today's plan: the workout for her phase and the next meals, each with a tick (list card, design/system.css).
  const planRow = ({ ico, title, sub, tick, go: to, key = '' }) => `<div class="app-plan-row${/ on"/.test(tick) ? ' is-done' : ''}" data-go="${to}" data-key="${key || to}" role="button" tabindex="0">
      <span class="app-plan-ico" aria-hidden="true">${ico}</span>
      <span class="app-plan-text">${sub ? `<small>${sub}</small>` : ''}<b>${title}</b></span>${tick}</div>`;   // the label sits above, as on Nutrition's meal cards
  let showDone = false;   // Home's Today card: "Show completed" reveals ticked meals and movement
  let tickToday = true;   // ticks only on the active day: past and future rows are read-only
  const tickBtn = (attr, label, on) => !tickToday ? '' : `<button type="button" class="app-tick${on ? ' on' : ''}" ${attr} role="checkbox" aria-checked="${!!on}" aria-label="${label}">${EBIcons.tick}</button>`;
  function todayPlanHTML(ds, isToday, target) {
    tickToday = isToday;
    const d = new Date(ds + 'T00:00');
    const label = isToday ? 'Today' : `What your ${d.toLocaleDateString(undefined, { weekday: 'long' })} looks like`;
    const acts = getActivities(ds), past = ds < dateToStr(new Date());
    let rows = '', done = acts.length ? 1 : 0, total = 1;
    // Move
    if (acts.length) {
      const cal = acts.reduce((a, x) => a + (parseInt(x.cal) || 0), 0);
      rows += planRow({ ico: EBIcons.move, title: esc(acts.map(a => String(a.name || '').replace(/<[^>]*>/g, '')).join(', ')), sub: 'Move', tick: acts.some(a => a.suggested === ds) ? tickBtn(`data-unlog-day="${ds}"`, 'Untick workout', true) : tickBtn('data-go="fitness"', 'Workout done', true), go: 'fitness' });
    } else if (past) {
      rows += planRow({ ico: EBIcons.move, title: 'No workout logged', sub: 'Move', tick: '', go: 'fitness' });
    } else {
      const sg = suggest(ds, 2, true), o = sg && sg.options[0];
      if (o) rows += planRow({ ico: EBIcons.move, title: `${o.mins} min ${esc(o.name.toLowerCase())}`, sub: 'Move', tick: tickBtn(`data-log-opt="${o.kind}"`, `Log ${o.mins} min ${esc(o.name.toLowerCase())}`), go: 'fitness' });
    }
    // Meals: the next two still to eat (today), or the day's food (other days)
    if (isToday) {
      const log = getSlotLog(ds), slots = mealSlots();
      const isDone = sl => !!(log[sl.id] || getSlotEaten(ds, sl.id));
      done += slots.filter(isDone).length; total += slots.length;
      const nm = nextMeal(), open = slots.filter(sl => !isDone(sl));
      const i = nm ? open.findIndex(sl => sl.id === nm.slotId) : -1;
      rows += (i < 0 ? [] : open.slice(i, i + 2)).map(sl => {
        const m = getEffectiveDefaultMeal(sl, currentDay, isPMSMode()); if (!m) return '';
        return planRow({ ico: EBIcons['meal' + sl.id.charAt(0).toUpperCase() + sl.id.slice(1)] || EBIcons.bowl, title: esc(m.name), sub: esc(sl.name), tick: tickBtn(`data-log-next="${sl.id}"`, `Mark ${esc(sl.name)} eaten`), go: 'food', key: sl.id });
      }).join('');
      // Meals already eaten: hidden until she taps "Show completed" (their tick unticks them).
      rows += slots.filter(isDone).map(sl => {
        const m = getEffectiveDefaultMeal(sl, currentDay, isPMSMode());
        return planRow({ ico: EBIcons['meal' + sl.id.charAt(0).toUpperCase() + sl.id.slice(1)] || EBIcons.bowl, title: esc(m ? m.name : sl.name), sub: esc(sl.name), tick: tickBtn(`data-log-next="${sl.id}"`, `Untick ${esc(sl.name)}`, true), go: 'food', key: sl.id });
      }).join('');
    } else {
      const cal = dayCal(ds);
      rows += planRow({ ico: EBIcons.bowl, title: past ? (cal ? `${cal.toLocaleString()} of ${target.toLocaleString()} cal` : 'Nothing logged') : 'My meal plan', sub: 'Food', tick: '', go: 'food' });
    }
    // Done rows (ticked) sink to the bottom. Today they're hidden behind "Show completed";
    // with nothing left to do, one line says she's all set.
    const t = document.createElement('div'); t.innerHTML = rows;
    const all = [...t.children].sort((a, b) => a.classList.contains('is-done') - b.classList.contains('is-done'));
    const doneN = all.filter(x => x.classList.contains('is-done')).length, openN = all.length - doneN;
    const shown = isToday && !showDone ? all.filter(x => !x.classList.contains('is-done')) : all;
    let sorted = shown.map(x => x.outerHTML).join('');
    const allSet = isToday && !openN && !showDone;   // plain words, no card around them
    const toggle = isToday && doneN ? `<button type="button" class="app-link-btn app-done-toggle" data-show-done aria-expanded="${showDone}">${showDone ? 'Hide completed' : 'Show completed'}${EBIcons.chevronDown.replace('class="eb-ico"', 'class="eb-ico cta-ico"')}</button>` : '';
    if (allSet) return `<section class="app-listcard">
        <div class="app-list-head"><p class="app-list-title">${label}</p>${toggle}</div>
        <p class="app-all-set">Congratulations, you’re all set for today.</p>
      </section>`;
    return `<section class="app-listcard">
        <div class="app-list-head"><p class="app-list-title">${label}</p>${toggle}</div>
        <div class="app-list-outer">
          <div class="app-list-inner">${sorted}</div>
        </div>
      </section>`;
  }
  // Usage stats: asked in onboarding. If she said "Not now", ask once more, as a small dialog
  // (no card on Home), after she has used the app for a while: 5 days with food logged since
  // she declined, and at least 7 days later. Never again after that; the switch stays in Profile.
  const REASK = 'eb_stats_reask';
  function maybeReaskStats() {
    const A = window.EBAnalytics; if (!A || !A.enabled() || !EB.ask) return;
    const c = A.consent(); if (!c || c.analytics || !c.at) return;
    try { if (localStorage.getItem(REASK)) return; } catch { return; }
    const since = String(c.at).slice(0, 10), now = dateToStr(new Date());
    if (daysBetween(since, now) < 7) return;
    let days = 0; try { days = Object.keys(localStorage).filter(k => k.startsWith('slots_') && k.slice(6) > since).length; } catch {}
    if (days < 5) return;
    try { localStorage.setItem(REASK, now); } catch {}
    EB.ask({ title: 'Help shape Menufi?', ok: 'Share stats', cancel: 'Not now',
      body: 'Menufi is new, so it can record which features you use, linked to your sign-in email, and screen replays with every word hidden. Never your period dates, symptoms, weight, food or Apple Health data. You can switch it off any time in Profile.' })
      .then(yes => { if (yes) A.acceptTesterNotice(); });
  }
  function renderHome() {
    const page = $('pageHome'); if (!page) return;
    // Home shows today, or the day picked on its strip (homeDs). Days in this
    // week also move the meal log there, so food numbers are that day's.
    const todayDs = dateToStr(new Date());
    if (homeDs === todayDs) homeDs = null;
    const wantKey = homeDs ? dayKeyFor(homeDs) || todayKey() : todayKey();
    if (currentDay !== wantKey) { currentDay = wantKey; try { renderTabs(); } catch {} }
    const ds = homeDs || selectedDateStr();
    const isToday = !homeDs, dayDate = new Date(ds + 'T00:00');
    const C = calorieDay(currentDay);   // same numbers as Nutrition
    const eaten = C.eaten, target = C.target;
    const info = phaseOf(ds);
    const first = firstName();
    const st = info && PHASE_STYLE[info.phase];
    const homeHead = page.querySelector('.app-home-head');
    // "Hey Ash" on the left; month and today on the right. Profile is in the tab bar.
    if (!homeHead.querySelector('h1')) {
      homeHead.innerHTML = '<div class="app-head-row"><div class="app-head-me"><h1></h1></div><span class="app-head-tools"></span></div>';
      try { hoistCycleControls(); } catch {}
    }
    homeHead.querySelector('h1').textContent = first ? `Hey ${first}` : 'Hey there';
    // No headline line under "Hey Ash": the phase card below already says where she is.
    const past = ds < todayDs;
    page.querySelector('.app-home-headline')?.remove();
    // The week card is a live element (Nutrition's code keeps it up to date):
    // lift it out before Home is redrawn, then put it back in its slot.
    const weekSec = $('weeklyTrackerSection'), homeBody = page.querySelector('.app-home-body');
    if (weekSec && homeBody.contains(weekSec)) homeBody.after(weekSec);
    // Order: phase → today's plan → the week → heads-up (only 1–3 days before a change).
    page.querySelector('.app-home-body').innerHTML = `
      ${exploreCardHTML()}
      ${info ? phaseCardHTML(ds, info) : cycleSetupHTML()}
      ${todayPlanHTML(ds, isToday, target)}
      ${energyHTML(ds)}
      ${weekCardHTML(eaten, target)}
      ${info && !past ? headsUpHTML(ds) : ''}
`;
    if (weekSec && $('appParking') && weekSec.parentElement !== $('appParking')) $('appParking').appendChild(weekSec);
    paintHomeWeek();
    maybeWeekSheet();
    if (isToday) maybeReaskStats();
  }

  // ── Menstruation ──
  // Ordered so short and long words share rows (three rows on a phone, no gaps).
  const SYMPTOMS = [['cramps', 'Cramps'], ['bloating', 'Bloating'], ['cravings', 'Cravings'], ['acne', 'Acne'],
    ['mood', 'Mood swings'], ['fatigue', 'Fatigue'], ['headache', 'Headache'], ['back', 'Back pain'],
    ['tender', 'Breast tenderness'], ['none', 'Feeling fine']];
  const SKEY = 'eb_symptoms';
  function symLog() { try { return JSON.parse(localStorage.getItem(SKEY) || '{}'); } catch { return {}; } }
  function toggleSym(ds, v) {
    window.EBAnalytics && EBAnalytics.track('cycle_log_used', { section: 'symptoms' });
    const log = symLog(); let a = log[ds] || [];
    if (a.includes(v)) a = a.filter(x => x !== v);
    else a = v === 'none' ? ['none'] : a.filter(x => x !== 'none').concat(v);
    if (a.length) log[ds] = a; else delete log[ds];
    try { localStorage.setItem(SKEY, JSON.stringify(log)); } catch {}
  }
  const fmtDay = d => d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

  // Gentle, everyday suggestions per symptom (eat / do / ease off).
  // General wellness guidance; nothing here replaces a doctor.
  const SYM_TIPS = {
    cramps: [['Eat', 'Magnesium-rich food: pumpkin seeds, banana, 2 squares of dark chocolate'], ['Do', 'Heat pad on your lower belly; child’s pose or cat-cow for 5 minutes'], ['Sip', 'Warm ginger or ajwain water'], ['Ease off', 'Extra coffee and very salty food']],
    bloating: [['Eat', 'Cucumber, curd, papaya; smaller meals'], ['Sip', 'Jeera or saunf water after meals'], ['Do', 'A 10-minute walk after eating'], ['Ease off', 'Fizzy drinks, chips and pickles']],
    cravings: [['Eat', 'Protein + fibre snacks: roasted chana, makhana, a hung curd bowl'], ['Do', 'Don’t skip meals; plan one comfort treat and enjoy it'], ['Sip', 'Water first, cravings often fade'], ['Ease off', 'Sugary drinks that spike and crash']],
    mood: [['Eat', 'Slow carbs (oats, sweet potato) and omega-3 (walnuts, flax seeds)'], ['Do', '10 minutes outdoors, light movement, an early night'], ['Ease off', 'Late caffeine and doom-scrolling']],
    fatigue: [['Eat', 'Iron-rich food with vitamin C: squeeze lemon or have amla'], ['Do', 'Swap a hard workout for a walk or yoga; nap 20 minutes'], ['Sip', 'Water with electrolytes']],
    headache: [['Sip', 'A big glass of water with electrolytes'], ['Do', 'Eat on time, dim screens, rest in a dark room'], ['Note', 'If headaches are severe or new, check with a doctor']],
    acne: [['Eat', 'Zinc-rich food: pumpkin seeds, chana, cashews; plenty of veg'], ['Do', 'Gentle cleanser; don’t pick'], ['Ease off', 'Sugary and deep-fried food']],
    back: [['Do', 'Heat on the lower back; knees-to-chest and cat-cow stretches'], ['Ease off', 'Heavy lifting today'], ['Eat', 'Anti-inflammatory food: turmeric milk, ginger, leafy greens']],
    tender: [['Ease off', 'Salt and caffeine for a few days'], ['Do', 'A supportive, comfortable bra; gentle movement'], ['Eat', 'Flax seeds and leafy greens']]
  };
  // Why she might feel this. Every sentence (and its source) lives in reasons.js; this only
  // gathers what the lines need: the day (hormones.js mapping, same as the chart), today's food,
  // and her own past logs.
  function reasonStage(ds) {
    const info = phaseOf(ds); if (!info || !window.EBHormones || !EBHormones.stage) return null;
    const cyc = (EB.getProfile() || {}).cycle || {}, per = +cyc.periodLength || 5, len = info.cycleLength || cycleSettings().len;
    return { day: info.dayNum, ...EBHormones.stage(Math.min(info.dayNum, len), len, per), likely: window.EBReasons ? EBReasons.isLikely(cyc) : false };
  }
  // Today only: eaten well under what she'd usually have had by this hour (8 a.m. to 9 p.m.).
  function foodSoFar(ds) {
    if (ds !== dateToStr(new Date())) return null;
    const info = phaseOf(ds), target = Math.round(info && info.phase === 'luteal' ? PMS_TARGETS.cal : TARGETS.cal);
    const now = new Date(), h = now.getHours() + now.getMinutes() / 60, byNow = target * Math.min(1, Math.max(0, (h - 8) / 13));
    let eaten = 0; try { eaten = Math.round(dayTotals(ds).cal); } catch { return null; }
    return byNow >= 400 && eaten < byNow * 0.6 ? { eaten, target } : null;
  }
  // "Days 22–25 in your last two cycles": the same craving in her two most recent past cycles.
  function cravePattern(key, ds) {
    const me = cyclePos(ds), log = dayLog(), byCycle = {};
    Object.keys(log).forEach(x => {
      if (!(log[x].cravings || []).includes(key)) return;
      const p = cyclePos(x); if (!p || (me && p.start >= me.start)) return;
      (byCycle[p.start] = byCycle[p.start] || []).push(p.day);
    });
    const last = Object.keys(byCycle).sort().slice(-2); if (last.length < 2) return null;
    const days = last.flatMap(k => byCycle[k]);
    return { label: (CRAVINGS.find(c => c[0] === key) || [, key])[1].toLowerCase(), from: Math.min(...days), to: Math.max(...days) };
  }
  // The reason block: "Day 24 · PMS days", then one to three plain sentences. Not a box: it sits on the page.
  function reasonHTML(key, ds) {
    const R = window.EBReasons, st = reasonStage(ds); if (!R || !st) return '';
    const crave = CRAVINGS.some(c => c[0] === key);
    const lines = R.lines(key, { day: st.day, phase: st.phase, late: st.late, food: foodSoFar(ds), pattern: crave ? cravePattern(key, ds) : null });
    if (!lines.length) return '';
    const head = R.DAY_LINE(st.day, st.name, st.likely);
    return `<div class="cl-reason" role="group" aria-label="Why: ${esc(head)}"><p class="cl-reason-day">${esc(head)}</p>${lines.map(t => `<p>${esc(t)}</p>`).join('')}</div>`;
  }
  // The cycle sentence alone (the craving finder on Nutrition).
  function whyFor(key, ds) {
    const st = reasonStage(ds); return st && window.EBReasons ? EBReasons.cycleLine(key, st.phase, st.late) || (EBReasons.CYCLE[key] || {}).any || '' : '';
  }
  // The craving finder on Nutrition: match what she typed to a craving, and say why on this day.
  window.EBCycleWhy = function (query) {
    const q = String(query || '').toLowerCase();
    const m = window.EBReasons ? EBReasons.matchCraving(q) : 'sweet', key = m === 'other' ? 'sweet' : m;
    const ds = (typeof window.sharedViewDate === 'function' && window.sharedViewDate()) || dateToStr(new Date());
    const info = phaseOf(ds), w = whyFor(key, ds); if (!info || !w) return '';
    return `<p class="craving-why"><b>Why now · Day ${info.dayNum}, ${({ menstrual: 'your period', follicular: 'follicular phase', ovulation: 'ovulation', luteal: 'luteal phase' })[info.phase]}</b>${w}</p>`;
  };
  // What's happening, what to eat (diet-aware), how to move.
  function phaseGuide(diet) {
    const by = m => m[diet] || m.veg;
    const iron = by({ vegan: 'palak, rajma, tofu, dates, jaggery', veg: 'palak, rajma, chana, dates, jaggery', jain: 'chana, moong, sesame, dates',
      egg: 'eggs, palak, rajma, dates', pescatarian: 'fish, eggs, palak, rajma', nonveg: 'chicken, eggs, palak, rajma' });
    const protein = by({ vegan: 'tofu, soya, dal, peanuts', veg: 'paneer, curd, dal, chana', jain: 'paneer, curd, moong',
      egg: 'eggs, paneer, curd, dal', pescatarian: 'fish, eggs, paneer', nonveg: 'chicken, eggs, paneer, curd' });
    return [
      { k: 'menstrual', n: 'Period', d: 'Days 1–5', body: 'Hormones are at their lowest. Energy can dip and cramps are common.',
        eat: `Iron-rich food (${iron}), warm khichdi, soups, ginger tea`, move: 'Rest days are fine. Yoga, walking or stretching for 20–30 min.', tip: 'Hydrate well and use heat for cramps.' },
      { k: 'follicular', n: 'Follicular', d: 'Days 6–13', body: 'Oestrogen rises. Energy, mood and motivation usually lift.',
        eat: `Protein (${protein}), fresh fruit and veg, whole grains, curd and idli`, move: 'Strength training, HIIT, new classes: your body recovers faster now.', tip: 'A good week to start a new habit.' },
      { k: 'ovulation', n: 'Ovulation', d: 'Days 14–16', body: 'Oestrogen peaks. Often your strongest, most social days.',
        eat: 'Fibre and colour: leafy greens, berries, salads; plenty of water', move: 'Your hardest sessions: heavy lifts, runs, sprints, dance.', tip: 'Warm up properly before going heavy.' },
      { k: 'luteal', n: 'Luteal', d: 'Day 17 to your period', body: 'Progesterone rises. Appetite and cravings go up; you may feel bloated or tired near the end.',
        eat: 'Slow carbs (oats, sweet potato, brown rice), banana, nuts, chana; less salt. PMS mode adds 150 cal of comfort food.', move: 'Moderate strength, pilates, swimming, long walks. Go lighter in the last few days.', tip: 'Keep comfort snacks you’re happy with on hand.' }
    ];
  }
  // ── Daily cycle log (Flo / Clue style) ──
  // Flow, mood, cravings and water per date; symptoms stay in eb_symptoms.
  const FLOW = [['spotting', 'Spotting'], ['light', 'Light'], ['medium', 'Medium'], ['heavy', 'Heavy']];
  const MOODS = [['calm', 'Calm'], ['happy', 'Happy'], ['sensitive', 'Sensitive'], ['irritable', 'Irritable'], ['anxious', 'Anxious'], ['low', 'Low']];
  // Same ids as before (saved logs keep working); 'other' comes with her own words (craveNote).
  const CRAVINGS = [['chocolate', 'Chocolate'], ['sweet', 'Sweets'], ['salty', 'Salty'], ['fried', 'Chips or fried'], ['carbs', 'Bread or rice'], ['spicy', 'Spicy'], ['other', 'Something else']];
  const CRAVE_SWAP = {
    sweet: ['Dates with peanut butter', 'Banana with curd'], salty: ['Roasted chana', 'Makhana with chaat masala'],
    carbs: ['Poha', 'Sweet potato chaat'], chocolate: ['Dark chocolate 70%', 'Almonds'],
    spicy: ['Sprouts chaat', 'Masala chana'], fried: ['Roasted makhana', 'Air-fried sweet potato']
  };
  const DKEY = 'eb_cycle_daily';
  const dayLog = () => { try { return JSON.parse(localStorage.getItem(DKEY) || '{}'); } catch { return {}; } };
  function setDayField(ds, k, v) {
    const log = dayLog(), d = log[ds] || {};
    if (v == null || v === '' || (Array.isArray(v) && !v.length)) delete d[k]; else d[k] = v;
    if (Object.keys(d).length) log[ds] = d; else delete log[ds];
    try { localStorage.setItem(DKEY, JSON.stringify(log)); } catch {}
  }
  const toggleIn = (arr, v) => (arr || []).includes(v) ? arr.filter(x => x !== v) : [...(arr || []), v];
  const addDays = (ds, n) => { const d = new Date(ds + 'T00:00'); d.setDate(d.getDate() + n); return dateToStr(d); };

  // Flow on a day with no period start in the 10 days before it starts a new period.
  function onFlow(ds, v) {
    window.EBAnalytics && EBAnalytics.track('cycle_log_used', { section: 'flow' });
    const cur = (dayLog()[ds] || {}).flow;
    setDayField(ds, 'flow', cur === v ? null : v);
    if (cur !== v && v !== 'spotting' && !periodHistory().some(st => st <= ds && near(st, ds))) {
      logPeriodStart(ds, 'Period started. Your cycle is updated');
    } else learnPeriodLength();
  }
  function setFlow(ds, v) {
    const cur = (dayLog()[ds] || {}).flow;
    if (cur === v) return;
    setDayField(ds, 'flow', v || null);
    if (v && v !== 'spotting' && !periodHistory().some(st => st <= ds && near(st, ds))) logPeriodStart(ds, 'Period started. Your cycle is updated');
    else learnPeriodLength();
  }
  // Period length = consecutive flow days from each logged start, averaged.
  function learnPeriodLength() {
    const log = dayLog(), lens = [];
    periodHistory().forEach(st => {
      let n = 0; while (n < 12 && log[addDays(st, n)] && log[addDays(st, n)].flow && log[addDays(st, n)].flow !== 'spotting') n++;
      if (n >= 2 && log[addDays(st, n - 1)] && addDays(st, n) <= dateToStr(new Date())) lens.push(n);
    });
    if (!lens.length) return;
    const avg = Math.round(lens.slice(-6).reduce((a, b) => a + b, 0) / Math.min(6, lens.length));
    const pr = EB.getProfile();
    if (+pr.cycle.periodLength !== avg) { pr.cycle.periodLength = avg; EB.saveProfile(pr); try { renderCycleCalendar(); } catch {} }
  }
  const flowDays = st => { const log = dayLog(); let n = 0;
    while (n < 12 && log[addDays(st, n)] && log[addDays(st, n)].flow) n++; return n; };

  const chipRow = (list, sel, attr) => `<div class="app-syms">${list.map(([v, t]) =>
    `<button type="button" class="eb-chip${(Array.isArray(sel) ? sel.includes(v) : sel === v) ? ' on' : ''}" ${attr}="${v}">${t}</button>`).join('')}</div>`;

  // ── The day's log: opened from a button, edited as a draft, kept on Save ──
  let cycleDate = null, logDraft = null;   // cycleDate: the day picked on the strip (null = today)
  // One date for Home, Menstruation, Nutrition and Fitness: picking a day on any of them
  // picks it on all four (null = today).
  let sharedDs = null, homeDs = null;   // homeDs: Home's view of the shared date
  function applySharedDate() {
    const today = dateToStr(new Date()), ds = sharedDs || today;
    cycleDate = sharedDs; homeDs = sharedDs;
    const d = new Date(ds + 'T00:00');
    const monday = x => { const m = new Date(x); m.setHours(0, 0, 0, 0); m.setDate(m.getDate() - (m.getDay() + 6) % 7); return m; };
    viewWeekOffset = Math.round((monday(d) - monday(new Date())) / (7 * 86400000));
    const key = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'][(d.getDay() + 6) % 7];
    if (currentDay !== key || selectedDateStr() !== ds) { currentDay = key; try { renderTabs(); } catch {} }
  }
  window.sharedViewDate = () => sharedDs || dateToStr(new Date());
  // Every call to action gets a small icon that matches what it does: on the left,
  // except an arrow pointing right, which goes after the words (it points where you're going).
  const CTA_ICO = [[/^(save|done|update|keep|confirm|yes|got it|ok\b|mark)/i, 'check'], [/^(\+\s*)?(add|log\b|new|start|create|prepare|build)/i, 'plus'],
    [/^(search|find)/i, 'search'], [/^scan/i, 'scan'], [/^(edit|change|fix)/i, 'pencil'], [/^(cancel|close|not now|skip|no\b)/i, 'close'],
    [/^(delete|remove|reset|clear)/i, 'trash'], [/^(sync|connect|refresh|try again|retry)/i, 'refresh'], [/^(next|continue|get started|go\b|open|see|view|show|switch)/i, 'arrow']];
  function ctaIcons(root) {
    root.querySelectorAll('.eb-btn:not(.eb-icon-btn), .app-opt-btn, .app-link-btn').forEach(b => {
      if (b.dataset.ctaIco != null || b.querySelector('svg')) return;
      const txt = b.textContent.trim(), hit = CTA_ICO.find(([re]) => re.test(txt));
      b.dataset.ctaIco = hit ? hit[1] : '';
      if (!hit || !EBIcons[hit[1]]) return;
      const first = [...b.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
      if (first) first.textContent = first.textContent.replace(/^\s*\+\s*/, '');   // "+ New" → icon + "New"
      b.insertAdjacentHTML(hit[1] === 'arrow' ? 'beforeend' : 'afterbegin', EBIcons[hit[1]].replace('class="eb-ico"', 'class="eb-ico cta-ico"'));
    });
  }
  let ctaQueued = false;
  new MutationObserver(() => { if (ctaQueued) return; ctaQueued = true; requestAnimationFrame(() => { ctaQueued = false; ctaIcons(document.body); }); })
    .observe(document.documentElement, { childList: true, subtree: true });
  // One line above the first card on every tab: which phase the picked day is in, and what it brings.
  // The dot uses that phase's colour, so the colours on the strip explain themselves.
  // One short line per tab, same phase, different angle: what to expect in her body (Menstruation),
  // how to eat (Nutrition) and how to train (Fitness). The dot's colour already says which phase it is.
  const PH_NAME = { menstrual: 'Period', follicular: 'Follicular phase', ovulation: 'Ovulation', luteal: 'Luteal phase' };
  const PH_LINE = {
    menstrual:  { cycle: 'Cramps and low energy are normal. Rest counts.', food: 'Iron and warm food: dal, greens, soups.', fitness: 'Go gentle: walks, yoga and stretching.' },
    follicular: { cycle: 'Estrogen is rising, so energy and mood lift.', food: 'Fresh veg, lean protein and whole grains.', fitness: 'Energy is back: try something harder.' },
    ovulation:  { cycle: 'Peak energy and confidence. Most fertile days.', food: 'Fibre and veg help clear extra estrogen.', fitness: 'Peak strength: go for intervals or a PB.' },
    luteal:     { cycle: 'Energy dips; bloating and cravings are common.', food: 'Hungrier is normal: protein and slow carbs.', fitness: 'Keep it steady; ease off as your period nears.' }
  };
  function paintPhaseLine() {
    document.querySelectorAll('.app-phase-line, .app-wk-sofar, .fit-burn').forEach(x => x.remove());
    const page = pageEl(active), band = page && page.querySelector(':scope > .app-band'); if (!band) return;
    // Home: this week's calories sit right under the calendar, then the phase line.
    let anchor = band;
    if (active === 'home') { const t = document.createElement('div'); t.innerHTML = weekSoFarHTML(sharedDs || dateToStr(new Date())); if (t.firstElementChild) band.after(t.firstElementChild); return; }   // Home: the week's bar, no phase line
    // Fitness: the day's Burned bar sits under the calendar (same bar as Nutrition). No phase line here.
    if (active === 'fitness') {
      const burned = getActivities(sharedDs || dateToStr(new Date())).reduce((a, x) => a + (parseInt(x.cal) || 0), 0), of = window.EBBurnGoal ? EBBurnGoal(sharedDs || dateToStr(new Date())) : 0;
      const fb = document.createElement('div'); fb.className = 'cal-day-bars fit-burn';
      fb.innerHTML = `<p><span>Burned</span><span><b>${burned.toLocaleString()}</b>${of ? ` of ${of.toLocaleString()}` : ''} cal</span></p>
        <span class="app-wk-sofar-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${of || burned}" aria-valuenow="${burned}" aria-label="Burned ${burned} ${of ? `of ${of} ` : ''}calories"><i style="width:${of ? Math.min(100, Math.round(burned / of * 100)) : 0}%"></i></span>`;
      band.after(fb); return;   // Fitness: the Burned bar only, no phase line under it
    }
    if (active === 'food') { try { trackerFold(); } catch {} return; }   // Nutrition: no phase line under the Eaten bar
    if (active === 'cycle') return;   // Menstruation: the Today card says it
    const ds = sharedDs || dateToStr(new Date()), info = phaseOf(ds); if (!info || !PH_LINE[info.phase]) return;
    const name = PH_NAME[info.phase];
    // Fitness: the line is today's workout guidance ("Moderate effort, lighter weights, more rest."), not a general one.
    let feel = PH_LINE[info.phase][active];
    // Fitness: why today's workout looks the way it does, spoken to her.
    if (active === 'fitness') feel = FIT_WHY[info.phase] || feel;
    if (!feel) return;
    const p = document.createElement('p'); p.className = 'app-phase-line' + (active === 'fitness' ? ' is-wrap' : ''); p.setAttribute('style', phVars(info.phase));
    p.innerHTML = `<span class="cycle-dot" aria-hidden="true"></span><span><span class="eb-sr">${name}: </span>${feel}</span>`;
    // Nutrition: the line sits under the Eaten / Burned bars, where Home has its note (Macros follows it).
    const bars = active === 'food' && $('calDayBars');
    if (bars) { const g = $('trackerGrid'); (g && g.previousElementSibling === bars ? g : bars).after(p); try { trackerFold(); } catch {} return; }
    anchor.after(p);
  }
  function setSharedDate(ds) {
    sharedDs = !ds || ds === dateToStr(new Date()) ? null : ds;
    applySharedDate();
    setTimeout(() => { try { paintPhaseLine(); } catch {} }, 0);
    setTimeout(() => { try { updateCycleMonth(); } catch {} }, 0);   // show or hide "Jump to today"
  }
  const viewDs = () => cycleDate || dateToStr(new Date());
  function draftFor(ds) {
    const d = dayLog()[ds] || {};
    return { ds, start: periodHistory().includes(ds), flow: d.flow || null, syms: (symLog()[ds] || []).slice(), mood: (d.mood || []).slice(), cravings: (d.cravings || []).slice(), craveNote: d.craveNote || '', water: +d.water || 0, pms: !!d.pms };
  }
  function logSummary(ds) {
    const d = dayLog()[ds] || {}, syms = (symLog()[ds] || []).filter(v => v !== 'none');
    const nm = (list, k) => (list.find(x => x[0] === k) || [, k])[1];
    const bits = [];
    if (d.pms) bits.push('PMS');
    if (d.flow) bits.push(nm(FLOW, d.flow) + ' flow');
    if (syms.length) bits.push(syms.map(v => nm(SYMPTOMS, v)).join(', '));
    if ((d.mood || []).length) bits.push(d.mood.map(v => nm(MOODS, v)).join(', '));
    if ((d.cravings || []).length) bits.push('craving ' + d.cravings.map(v => nm(CRAVINGS, v).toLowerCase()).join(', '));
    if (+d.water) bits.push(`${d.water} glass${+d.water === 1 ? '' : 'es'} of water`);
    return bits.join(' · ');
  }
  // Where a day sits in its cycle, so days from different cycles line up:
  // late days count back from the next period (PMS follows the period), early days count forward.
  function cyclePos(ds) {
    const info = phaseOf(ds); if (!info) return null;
    const len = info.cycleLength || cycleSettings().len, back = len - info.dayNum + 1;
    return { day: info.dayNum, len, back, late: back <= 10, start: addDays(ds, -(info.dayNum - 1)) };
  }
  // What she usually logs at this point of her cycle: anything logged within a day of
  // here in at least half of her past cycles that have logs nearby.
  function predictFor(ds) {
    const me = cyclePos(ds); if (!me) return null;
    const log = dayLog(), sl = symLog();
    const days = new Set([...Object.keys(log), ...Object.keys(sl)]);
    const cycles = new Set(), hits = {};
    days.forEach(d => {
      if (d >= me.start) return;                       // only earlier cycles
      const p = cyclePos(d); if (!p) return;
      const near = me.late ? Math.abs(p.back - me.back) <= 1 : Math.abs(p.day - me.day) <= 1;
      if (!near) return;
      cycles.add(p.start);
      const v = log[d] || {}, add = (k, x) => ((hits[k + ':' + x] = hits[k + ':' + x] || new Set()).add(p.start));
      (sl[d] || []).filter(x => x !== 'none').forEach(x => add('sym', x));
      (v.mood || []).forEach(x => add('mood', x));
      (v.cravings || []).forEach(x => add('crave', x));
      if (v.flow) add('flow', v.flow);
    });
    const n = cycles.size; if (!n) return { n: 0, sym: [], mood: [], crave: [], flow: [] };
    const out = { n, sym: [], mood: [], crave: [], flow: [] };
    Object.entries(hits).forEach(([k, set]) => { if (set.size / n >= 0.5) { const [kind, v] = k.split(':'); out[kind].push(v); } });
    return out;
  }
  function logCardHTML(ds, phase) {
    const isToday = ds === dateToStr(new Date());
    const when = isToday ? 'Today' : fmtDay(new Date(ds + 'T00:00'));
    // A full-width button like "+ New challenge"; the drawer shows what's logged and likely.
    const label = 'Log';
    return `<button type="button" class="app-link-btn app-logbtn" data-cyclog-open aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>${label}</button>`;
  }
  // The log itself, in a bottom drawer: predicted items dotted, past logs underneath.
  function logSheetHTML() {
    const d = logDraft, ds = d.ds, isToday = ds === dateToStr(new Date());
    const pos = cyclePos(ds), pr = predictFor(ds) || { n: 0, sym: [], mood: [], crave: [], flow: [] };
    const tips = d.syms.filter(v => SYM_TIPS[v]);
    const symName = v => (SYMPTOMS.find(x => x[0] === v) || [, v])[1];
    const moodName = v => (MOODS.find(x => x[0] === v) || [, v])[1].toLowerCase();
    const craveName = v => (CRAVINGS.find(x => x[0] === v) || [, v])[1].toLowerCase();
    // One card per mood or craving she picked, like the symptom cards: "For calm", its reason, then any swaps.
    const cards = list => { list = list.filter(([, why, more]) => why || more);
      return list.length ? `<div class="app-tips">${list.map(([name, why, more]) => `<details class="app-tip" open><summary>For ${esc(name)}</summary>${why}${more}</details>`).join('')}</div>` : ''; };
    const row = (list, sel, attr, likely) => `<div class="app-syms">${list.map(([v, t]) => {
      const on = Array.isArray(sel) ? sel.includes(v) : sel === v;
      return `<button type="button" class="eb-chip${on ? ' on' : likely.includes(v) ? ' likely' : ''}" ${attr}="${v}">${t}</button>`; }).join('')}</div>`;
    const any = pr.sym.length + pr.mood.length + pr.crave.length + pr.flow.length;
    const hint = !pos ? '' : any
      ? `<p class="cl-hint"><i></i>Dotted: what you usually log around ${pos.late ? `${pos.back} day${pos.back === 1 ? '' : 's'} before your period` : `day ${pos.day}`}, from ${pr.n} past cycle${pr.n === 1 ? '' : 's'}. Tap to add.</p>`
      : `<p class="cl-hint">Log a few days each cycle and Menufi will start predicting what this day usually brings.</p>`;
    // Every logged day, newest first.
    const log = dayLog(), sl = symLog();
    const past = [...new Set([...Object.keys(log), ...Object.keys(sl)])].filter(x => x !== ds && logSummary(x)).sort().reverse().slice(0, 30);
    const hist = past.length ? `<details class="cl-history"><summary>My logs <span>${past.length}</span></summary><ul>${past.map(x => {
      const p = cyclePos(x);
      return `<li><button type="button" data-cyclog-day="${x}"><span><b>${fmtDay(new Date(x + 'T00:00'))}</b>${p ? `<em>Day ${p.day}</em>` : ''}</span><small>${esc(logSummary(x))}</small></button></li>`; }).join('')}</ul></details>` : '';
    return `<div class="eb-cal app-lsheet ch-sheet cl-sheet" role="dialog" aria-modal="true" aria-label="Cycle log">
      <div class="ch-sheet-head"><b>${isToday ? 'Today’s log' : `Log for ${fmtDay(new Date(ds + 'T00:00'))}`}${pos ? ` <em class="cl-day">Day ${pos.day}</em>` : ''}</b>
        <button type="button" class="eb-icon-btn" data-cyclog-cancel aria-label="Close"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>
      <div class="ch-sheet-body cl-body">
        <div class="app-daylog-sec cl-period"><p>Period</p>
          ${ds <= dateToStr(new Date()) ? `<div class="app-syms"><button type="button" class="eb-chip${d.start ? ' on' : ''}" data-cyclog-start aria-pressed="${d.start}">Period started ${isToday ? 'today' : 'this day'}</button></div>` : ''}
          <button type="button" class="cl-past" data-period-log>Add a past period</button>
          ${cycleCheck() ? `<p class="cl-check">${cycleCheck()}</p>` : ''}
        </div>
        ${hint}
        <div class="app-daylog-sec"><p>PMS</p><div class="app-syms"><button type="button" class="eb-chip${d.pms ? ' on' : ''}" data-cyclog-pms aria-pressed="${d.pms}">PMSing ${isToday ? 'today' : 'this day'}</button></div></div>
        <div class="app-daylog-sec"><p>Flow</p>${row(FLOW, d.flow, 'data-flow', pr.flow)}</div>
        <div class="app-daylog-sec"><p>Symptoms</p>${row(SYMPTOMS.filter(([v]) => v !== 'cravings'), d.syms, 'data-sym', pr.sym)}
          ${tips.length ? `<div class="app-tips">${tips.map((v, i) => `<details class="app-tip"${i === 0 ? ' open' : ''}>
              <summary>For ${symName(v).toLowerCase()}</summary>
              ${reasonHTML(v, ds)}
              <div class="app-tip-rows">${SYM_TIPS[v].map(([tag, t]) => `<p><span class="app-tag ${tag === 'Ease off' || tag === 'Note' ? 'off' : ''}">${tag}</span><span>${t}</span></p>`).join('')}</div>
            </details>`).join('')}</div>` : ''}</div>
        <div class="app-daylog-sec"><p>Mood</p>${row(MOODS, d.mood, 'data-mood', pr.mood)}
          ${cards([].concat(d.mood || []).map(v => [moodName(v), reasonHTML(v, ds), '']))}</div>
        <div class="app-daylog-sec"><p>Craving what?</p>${row(CRAVINGS, d.cravings, 'data-crave', pr.crave)}
          ${d.cravings.includes('other') ? `<input class="eb-input cl-crave-note" type="text" data-crave-note value="${esc(d.craveNote || '')}" placeholder="What are you craving?" aria-label="What are you craving?" autocomplete="off" enterkeyhint="done">` : ''}
          ${cards([].concat(d.cravings || []).map(c => [
            c === 'other' ? (String(d.craveNote || '').trim() || 'something else') : craveName(c),
            reasonHTML(c === 'other' && window.EBReasons ? EBReasons.matchCraving(d.craveNote) : c, ds),
            CRAVE_SWAP[c] ? `<div class="app-swap"><span>Try</span>${CRAVE_SWAP[c].map(f => `<button type="button" class="app-opt-btn" data-food-idea="${esc(f)}">${f}</button>`).join('')}<button type="button" class="app-swap-more" data-crave-more="${c}">More ideas</button></div>` : '']))}</div>
        ${hist}
      </div>
      <div class="cl-actions"><button type="button" class="eb-btn secondary" data-cyclog-cancel>Cancel</button><button type="button" class="eb-btn primary" data-cyclog-save>Save</button></div>
    </div>`;
  }
  // Open, refresh or close the drawer to match logDraft. Keeps her scroll place on each tap.
  function syncLogSheet() {
    let ov = document.getElementById('cycLogSheet');
    if (!logDraft) { if (ov) ov.remove(); return; }
    const fresh = !ov;
    if (fresh) {
      ov = document.createElement('div'); ov.id = 'cycLogSheet'; ov.className = 'eb-cal-overlay app-sheet-overlay';
      ov.addEventListener('click', e => { if (e.target === ov) { logDraft = null; renderCyclePage(); } });
      // "Something else": keep her words as she types; the reason updates when she's done.
      ov.addEventListener('input', e => { if (logDraft && e.target.matches('[data-crave-note]')) logDraft.craveNote = e.target.value; });
      ov.addEventListener('change', e => { if (logDraft && e.target.matches('[data-crave-note]')) syncLogSheet(); });
      document.body.appendChild(ov);
    }
    if (fresh) { ov.innerHTML = logSheetHTML(); return; }
    // Already open: swap only the contents, so the drawer doesn't slide in again on every tap.
    const body = ov.querySelector('.cl-body'), top = body.scrollTop;
    const histOpen = !!ov.querySelector('.cl-history[open]');
    const tmp = document.createElement('div'); tmp.innerHTML = logSheetHTML();
    body.innerHTML = tmp.querySelector('.cl-body').innerHTML;
    ov.querySelector('.ch-sheet-head b').innerHTML = tmp.querySelector('.ch-sheet-head b').innerHTML;   // a past day picked from "Your logs" gets its own title
    if (histOpen) body.querySelector('.cl-history')?.setAttribute('open', '');
    body.scrollTop = top;
  }
  function saveLog() {
    const d = logDraft; if (!d) return;
    window.EBAnalytics && EBAnalytics.track('cycle_log_used', { section: 'save' });
    const was = periodHistory().includes(d.ds);
    if (d.start && !was) logPeriodStart(d.ds, '');
    else if (!d.start && was) savePeriods(periodHistory().filter(x => x !== d.ds), '');
    setFlow(d.ds, d.flow);
    const started = d.start && !was;
    const sl = symLog(); if (d.syms.length) sl[d.ds] = d.syms; else delete sl[d.ds];
    try { localStorage.setItem(SKEY, JSON.stringify(sl)); } catch {}
    setDayField(d.ds, 'mood', d.mood); setDayField(d.ds, 'cravings', d.cravings); setDayField(d.ds, 'craveNote', d.cravings.includes('other') ? String(d.craveNote || '').trim() : null); setDayField(d.ds, 'water', d.water || null); setDayField(d.ds, 'pms', d.pms || null);
    const when = d.ds === dateToStr(new Date()) ? 'today' : fmtDay(new Date(d.ds + 'T00:00'));
    logDraft = null;
    EB.toast(started ? (cycleCheck(true) || `Period logged for ${when}`) : `Saved for ${when}`);
    try { renderCycleCalendar(); } catch {}
  }

  // What to eat for today's phase: the nutrient that matters and foods to log.
  function phaseFoods(phase, diet) {
    const by = m => m[diet] || m.veg;
    return {
      menstrual: { focus: 'Iron + vitamin C', why: 'You lose iron with every period. Vitamin C helps your body absorb it.',
        foods: by({ vegan: ['Palak dal', 'Rajma', 'Dates', 'Amla'], veg: ['Palak paneer', 'Rajma', 'Dates', 'Amla'], jain: ['Moong dal', 'Chana', 'Dates', 'Amla'],
          egg: ['Eggs', 'Palak dal', 'Dates', 'Amla'], pescatarian: ['Fish curry', 'Eggs', 'Palak dal', 'Amla'], nonveg: ['Chicken curry', 'Eggs', 'Palak dal', 'Amla'] }) },
      follicular: { focus: 'Protein', why: 'Energy is rising and muscles recover faster, so this is the time to build.',
        foods: by({ vegan: ['Tofu', 'Soya chunks', 'Chana', 'Peanuts'], veg: ['Paneer', 'Curd', 'Moong dal chilla', 'Chana'], jain: ['Paneer', 'Curd', 'Moong dal chilla', 'Peanuts'],
          egg: ['Eggs', 'Paneer', 'Curd', 'Chana'], pescatarian: ['Fish', 'Eggs', 'Paneer', 'Curd'], nonveg: ['Chicken', 'Eggs', 'Paneer', 'Curd'] }) },
      ovulation: { focus: 'Fibre + antioxidants', why: 'Oestrogen peaks. Fibre helps your body clear the extra, and colourful food fights inflammation.',
        foods: ['Salad', 'Berries', 'Sprouts', 'Flax seeds'] },
      luteal: { focus: 'Magnesium + slow carbs', why: 'Magnesium eases cramps and mood dips. Slow carbs keep cravings steady. Go easy on salt.',
        foods: ['Pumpkin seeds', 'Banana', 'Oats', 'Sweet potato'] }
    }[phase];
  }
  // What to eat more of in each phase, and why. General guidance only.
  const PHASE_NUTRIENTS = {
    menstrual: [['Iron', 'Replaces what your period takes', 'palak, rajma, dates'], ['Vitamin C', 'Helps your body absorb that iron', 'amla, lemon, guava'], ['Omega-3 fats', 'Can ease cramps', 'walnuts, flax seeds']],
    follicular: [['Protein', 'Muscles build fastest now', 'paneer, eggs, dal'], ['Complex carbs', 'Fuel for rising energy', 'oats, millets, brown rice'], ['Probiotics', 'Support your gut and hormones', 'curd, idli, buttermilk']],
    ovulation: [['Fibre', 'Helps clear the oestrogen peak', 'salads, sprouts, whole grains'], ['Antioxidants', 'Colourful food fights inflammation', 'berries, carrots, tomatoes'], ['Protein', 'For your strongest workouts', 'chana, paneer, eggs']],
    luteal: [['Magnesium', 'Eases cramps and mood dips', 'pumpkin seeds, dark chocolate'], ['Slow carbs', 'Keep cravings steady', 'sweet potato, oats, brown rice'], ['Healthy fats', 'Keep you full for longer', 'nuts, seeds, a little ghee']]
  };
  // Full meals per phase. The protein follows your diet.
  function phaseMeals(phase, diet) {
    const by = m => m[diet] || m.veg;
    return {
      menstrual: [['Breakfast', 'Ragi dosa with peanut chutney', 350],
        ['Lunch', by({ veg: 'Palak dal, brown rice and salad', vegan: 'Palak dal, brown rice and salad', jain: 'Moong dal, brown rice and salad', egg: 'Egg curry, brown rice and palak', pescatarian: 'Fish curry, rice and palak', nonveg: 'Chicken palak with rice' }), 520],
        ['Dinner', 'Moong dal khichdi with veggies', 420]],
      follicular: [['Breakfast', by({ veg: 'Moong dal chilla with curd', vegan: 'Moong dal chilla with mint chutney', jain: 'Moong dal chilla with curd', egg: 'Masala omelette with toast', pescatarian: 'Masala omelette with toast', nonveg: 'Masala omelette with toast' }), 380],
        ['Lunch', by({ veg: 'Paneer bhurji, 2 roti and salad', vegan: 'Tofu bhurji, 2 roti and salad', jain: 'Paneer bhurji, 2 roti and salad', egg: 'Egg bhurji, 2 roti and salad', pescatarian: 'Grilled fish, 2 roti and salad', nonveg: 'Grilled chicken, 2 roti and salad' }), 550],
        ['Dinner', 'Idli with sambar', 400]],
      ovulation: [['Breakfast', 'Sprouts poha', 330],
        ['Lunch', 'Chana and quinoa salad bowl', 480],
        ['Dinner', by({ veg: 'Grilled paneer with sautéed veg', vegan: 'Grilled tofu with sautéed veg', jain: 'Grilled paneer with sautéed veg', egg: 'Egg and veg stir-fry', pescatarian: 'Grilled fish with sautéed veg', nonveg: 'Grilled chicken with sautéed veg' }), 450]],
      luteal: [['Breakfast', 'Oats with banana and pumpkin seeds', 380],
        ['Lunch', by({ veg: 'Rajma, brown rice and raita', vegan: 'Rajma, brown rice and salad', jain: 'Chana, brown rice and raita', egg: 'Rajma, brown rice and raita', pescatarian: 'Rajma, brown rice and raita', nonveg: 'Rajma, brown rice and raita' }), 560],
        ['Dinner', 'Sweet potato and chana curry with roti', 480]]
    }[phase] || [];
  }
  function phaseFoodHTML(phase, diet) {
    const F = phaseFoods(phase, diet);
    if (!F) return '';
    const row = (name, sub) => `<li><span><b>${esc(name)}</b>${sub ? `<small>${sub}</small>` : ''}</span>
        <button type="button" class="app-opt-btn" data-food-idea="${esc(name)}">Add</button></li>`;
    return `<div class="app-card app-phasefood">
      <div class="app-row"><p class="app-card-label">Foods for you today</p><span class="app-phase"><i style="background:${PHASE_META[phase].color}"></i>${PHASE_META[phase].label}</span></div>
      <div class="app-nutrients">${(PHASE_NUTRIENTS[phase] || []).map(([n, why, ex]) =>
        `<p><span class="app-tag">${n}</span><span>${why}<small>${ex}</small></span></p>`).join('')}</div>
      <p class="app-rail-label">Meals</p>
      <ul class="app-food-list">${phaseMeals(phase, diet).map(([slot, m, cal]) => row(m, `${slot} · about ${cal} cal`)).join('')}</ul>
      <p class="app-rail-label">Quick adds</p>
      <ul class="app-food-list">${F.foods.map(f => row(f)).join('')}</ul>
    </div>`;
  }

  // Patterns from the logs: when symptoms, moods and cravings show up in the
  // cycle, and how eating changes by phase. Needs a few logs to say anything.
  function patternsHTML(p) {
    const s = cycleSettings(), out = [];
    const where = days => {
      const sorted = days.slice().sort((a, b) => a.day - b.day);
      const before = sorted.filter(x => x.len - x.day < 10);   // late in the cycle → count back from the period
      if (before.length > sorted.length / 2) {
        const b = before.map(x => x.len - x.day + 1).sort((a, c) => a - c);
        const lo = b[Math.floor(b.length * .25)], hi = b[Math.ceil(b.length * .75) - 1];
        return lo === hi ? `about ${lo} day${lo === 1 ? '' : 's'} before your period` : `${lo}–${hi} days before your period`;
      }
      const lo = sorted[Math.floor(sorted.length * .25)].day, hi = sorted[Math.ceil(sorted.length * .75) - 1].day;
      return lo === hi ? `on day ${lo}` : `on days ${lo}–${hi}`;
    };
    const collect = (src, pick) => {
      const by = {};
      Object.entries(src).forEach(([ds, v]) => {
        const info = phaseOf(ds); if (!info) return;
        (pick(v) || []).forEach(k => (by[k] = by[k] || []).push({ day: info.dayNum, len: info.cycleLength || s.len }));
      });
      return by;
    };
    const syms = collect(symLog(), v => v.filter(x => x !== 'none'));
    const log = dayLog();
    const moods = collect(log, v => v.mood), craves = collect(log, v => v.cravings);
    const name = (list, k) => (list.find(x => x[0] === k) || [, k])[1];
    Object.entries(syms).filter(([, d]) => d.length >= 2).sort((a, b) => b[1].length - a[1].length).slice(0, 3)
      .forEach(([k, d]) => out.push(`<b>${name(SYMPTOMS, k)}</b> usually ${where(d)}`));
    Object.entries(craves).filter(([, d]) => d.length >= 2).sort((a, b) => b[1].length - a[1].length).slice(0, 2)
      .forEach(([k, d]) => out.push(`<b>${name(CRAVINGS, k)} cravings</b> ${where(d)}`));
    Object.entries(moods).filter(([k, d]) => d.length >= 2 && !['calm', 'happy'].includes(k)).slice(0, 1)
      .forEach(([k, d]) => out.push(`Feeling <b>${name(MOODS, k).toLowerCase()}</b> ${where(d)}`));
    // Eating by phase, from what was logged in the last 90 days.
    const cal = {};
    for (let i = 1; i <= 90; i++) {
      const ds = addDays(dateToStr(new Date()), -i), info = phaseOf(ds);
      let c = 0; try { c = getDayCalories(ds); } catch {}
      if (info && c > 300) (cal[info.phase] = cal[info.phase] || []).push(c);
    }
    const avg = a => a && a.length >= 3 ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null;
    const lut = avg(cal.luteal), fol = avg(cal.follicular);
    if (lut && fol && Math.abs(lut - fol) >= 80) out.push(`You eat about <b>${Math.abs(lut - fol).toLocaleString()} cal ${lut > fol ? 'more' : 'less'}</b> on luteal days than in your follicular phase${lut > fol ? '. PMS mode plans for this.' : '.'}`);
    // Cycle and period length from the logs.
    const hist = periodHistory(), gaps = periodGaps(hist).filter(g => g >= 15 && g <= 60);
    const stats = [
      ['Average cycle', gaps.length ? `${Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length)} days` : `${s.len} days`, gaps.length ? `${gaps.length} logged` : 'estimate'],
      ['Average period', `${s.period} days`, hist.some(st => flowDays(st) >= 2) ? 'logged' : 'estimate'],
      ['Varies by', gaps.length >= 2 ? `${Math.max(...gaps) - Math.min(...gaps)} days` : '—', gaps.length >= 2 ? (Math.max(...gaps) - Math.min(...gaps) <= 7 ? 'regular' : 'irregular') : 'after 3 logs']
    ];
    return { stats, insights: out.length ? `<ul class="app-insights">${out.map(x => `<li>${x}</li>`).join('')}</ul>` : '' };
  }

  // A bar of the whole cycle, coloured by phase, with today marked.
  function cycleBar(info) {
    const st = { ...cycleSettings(), len: info.cycleLength };
    const segs = [];
    for (let d = 1; d <= st.len; d++) {
      const ph = getCyclePhase(d, st), last = segs[segs.length - 1];
      if (last && last.ph === ph) last.n++; else segs.push({ ph, n: 1 });
    }
    const pct = ((info.dayNum - 0.5) / st.len) * 100;
    return `<div class="app-cycle-bar" role="img" aria-label="Day ${info.dayNum} of a ${st.len}-day cycle">
        ${segs.map(g => `<i style="flex:${g.n};background:${PHASE_META[g.ph].color}"></i>`).join('')}
        <b style="left:${pct}%"></b>
      </div>
      <div class="app-cycle-bar-ends"><span>Day ${info.dayNum} of ${st.len}</span><span>${st.len - info.dayNum + 1} days to next period</span></div>`;
  }

  // Logged period starts, the real gap between each, and how that compares
  // with the cycle length typed at onboarding.
  // My cycles: every logged period, newest first (start, how long it lasted, the cycle it began). Tap a row to edit it.
  function pastPeriodsHTML(p) {
    const hist = periodHistory(); if (!hist.length) return '';
    const today = dateToStr(new Date()), days = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
    const rows = hist.slice().reverse().map((d, i, arr) => {
      const next = i ? arr[i - 1] : null, fd = flowDays(d), per = fd > 1 ? fd : +p.cycle.periodLength || 5;   // only the start marked: her usual length
      const cyc = next ? (days(d, next) > 60 ? `${days(d, next)}-day gap` : `${days(d, next)}-day cycle`) : `this cycle, day ${days(d, today) + 1}`;
      const label = fmtDay(new Date(d + 'T00:00'));
      return `<li><button type="button" class="cyc-past-row" data-cyclog-day="${d}" aria-label="Edit the period that started ${label}"><span><b>${label}</b><small>${per} day${per === 1 ? '' : 's'} · ${cyc}</small></span>${CHEV}</button></li>`;
    }).join('');
    return `<section class="cyc-past"><p class="cyc-past-label">Past periods</p><ul class="cyc-past-list">${rows}</ul></section>`;
  }
  function periodLogHTML(p, patterns, list = true) {   // list false: just the check, no Past periods (the calendar shows them)
    const hist = periodHistory();
    const gaps = periodGaps(hist);
    const real = gaps.filter(g => g >= 15 && g <= 60);
    const claimed = p.cycle.claimedLength != null ? +p.cycle.claimedLength : +p.cycle.cycleLength || 28;
    const avg = real.length ? Math.round(real.reduce((a, b) => a + b, 0) / real.length) : null;
    const lo = real.length ? Math.min(...real) : 0, hi = real.length ? Math.max(...real) : 0;
    const verdict = !avg
      ? `Log ${hist.length ? 'one more period' : 'your last two periods'} to check your ${claimed}-day cycle.`
      : Math.abs(avg - claimed) <= 1
        ? `You said ${claimed} days and your logs agree: ${avg} days on average.`
        : `You said ${claimed} days. Your logs say ${avg} on average, so I’m using ${avg}.`;
    const spread = real.length >= 2 ? (hi - lo > 7
      ? ` Your cycles vary by ${hi - lo} days (${lo}–${hi}). A spread over 7 days is worth mentioning to a doctor.`
      : ` Range ${lo}–${hi} days, which is regular.`) : '';
    // Newest first: each cycle as a bar (red = period days), length on the right.
    const today = dateToStr(new Date());
    const rows = hist.slice().reverse().map((d, i, arr) => {
      const nextStart = i === 0 ? null : arr[i - 1];
      const len = nextStart ? Math.round((new Date(nextStart) - new Date(d)) / 86400000)
                            : Math.round((new Date(today) - new Date(d)) / 86400000) + 1;
      const per = flowDays(d) || +p.cycle.periodLength || 5;
      const missed = len > 60;
      return `<li>
        <div class="app-hist-top"><span><b>${fmtDay(new Date(d + 'T00:00'))}</b><small>${nextStart ? `${missed ? `${len}-day gap` : `${len}-day cycle`} · ${per}-day period` : `This cycle · day ${len}`}</small></span>
          <button type="button" class="app-x" data-period-remove="${d}" aria-label="Remove the period that started ${fmtDay(new Date(d + 'T00:00'))}">${EBIcons.close}</button></div>
      </li>`;
    }).join('');
    // Part of the one "Your cycle" card: averages, then past periods folded away.
    return `${patterns || ''}
      ${avg ? `<p class="app-muted">${verdict}${spread}</p>` : ''}
      ${rows && list ? `<details class="cyc-history"${historyOpen ? ' open' : ''} data-cyc-history>
        <summary>Past periods <span>${hist.length} logged</span>${CHEV_DOWN}</summary>
        <div class="cyc-history-body"><ul class="app-period-list">${rows}</ul></div>
      </details>` : ''}`;
  }

  // What to expect in each phase: mood, energy, body.
  const EXPECT = {
    menstrual: 'Tired or low at first, and cramps are common. Mood usually lifts as bleeding eases.',
    follicular: 'Energy, focus and confidence climb. Skin is often at its clearest.',
    ovulation: 'Your most confident, social days. Some feel a twinge on one side. This is your most fertile window.',
    luteal: 'Calm and steady at first. In the last week, irritability, low mood, bloating, sore breasts and cravings are common.'
  };
  // How she may feel, one word each: Energy, Mood, Appetite (the fourth word is no longer shown).
  const FEEL = { menstrual: ['Low', 'Tender', 'Steady', 'Low'], follicular: ['Rising', 'Upbeat', 'Lighter', 'Rising'],
    ovulation: ['High', 'Confident', 'Lower', 'High'], luteal: ['Dipping', 'Sensitive', 'Bigger', 'Lower'] };
  // The phase in plain words, and what changes when it starts.
  const PLAIN = { menstrual: 'Your period. Hormones are at their lowest, so rest counts as training.',
    follicular: 'Estrogen is climbing. Energy, focus and mood build day by day.',
    ovulation: 'Estrogen and LH peak. These are your strongest, most social days.',
    luteal: 'Progesterone rises. Energy dips and cravings creep up, especially near the end.' };
  const COMING = { menstrual: 'rest days, iron-rich food', follicular: 'energy builds, lift heavier', ovulation: 'strongest days, extra protein', luteal: 'a little more food, gentler workouts' };
  const CHEV = `<span class="cyc-chev">${EBIcons.chevron}</span>`, CHEV_DOWN = `<span class="cyc-chev">${EBIcons.chevronDown}</span>`;
  const HL_NAME = { menstrual: 'My period', follicular: 'Follicular', ovulation: 'Ovulation', luteal: 'Luteal' };   // headline words
  const PHASE_NAME = { menstrual: 'Period', follicular: 'Follicular', ovulation: 'Ovulation', luteal: 'Luteal' };
  // Runs of the same phase from a date: the one it's in, then the next three.
  function phaseRuns(ds) {
    const runs = []; let d = ds, info = phaseOf(d); if (!info) return runs;
    let start = d; while (phaseOf(addDays(start, -1)) && phaseOf(addDays(start, -1)).phase === info.phase && runs.length === 0 && addDays(start, -1) >= addDays(ds, -40)) start = addDays(start, -1);
    for (let guard = 0; guard < 120 && runs.length < 4; guard++) {
      const ph = phaseOf(d); if (!ph) break;
      let end = d; while (phaseOf(addDays(end, 1)) && phaseOf(addDays(end, 1)).phase === ph.phase) end = addDays(end, 1);
      runs.push({ phase: ph.phase, start: runs.length ? d : start, end });
      d = addDays(end, 1);
    }
    return runs;
  }
  function phaseDetail(k, diet, open) {
    const g = phaseGuide(diet).find(x => x.k === k); if (!g) return '';
    const eat = (PHASE_NUTRIENTS[k] || []).map(([n, , ex]) => `<b>${n}</b> (${ex})`).join(', ');
    return `<p class="cyc-body">${g.body}</p>
      <dl class="cyc-guide">
        <div><dt>Expect</dt><dd>${EXPECT[k]}</dd></div>
        <div><dt>Eat</dt><dd>${eat}</dd></div>
        <div><dt>Move</dt><dd>${g.move}</dd></div>
      </dl>
      ${open ? `<p class="cyc-sub">Meals for this phase</p>
      <ul class="app-food-list">${phaseMeals(k, diet).map(([slot, m, cal]) => `<li><span><b>${esc(m)}</b><small>${slot} · about ${cal} cal</small></span>
        <button type="button" class="app-opt-btn" data-food-idea="${esc(m)}" data-idea-cal="${cal}" data-idea-slot="${slot.toLowerCase()}">Add</button></li>`).join('')}</ul>` : ''}`;
  }

  let nowOpen = false;  // the current-phase section, folded until she opens it
  let historyOpen = true;   // "Previous cycles" opens by default; stays as she leaves it
  document.addEventListener('toggle', e => { if (e.target.matches && e.target.matches('[data-cyc-history]')) historyOpen = e.target.open; }, true);
  document.addEventListener('toggle', e => { if (e.target.matches && e.target.matches('[data-cyc-now]')) nowOpen = e.target.open; }, true);
  function renderCyclePage() {
    const page = $('pageCycle'); if (!page) return;
    const p = EB.getProfile(), diet = p.food.diet || 'veg';
    const ds = viewDs(), isToday = ds === dateToStr(new Date());
    const info = phaseOf(ds), meta = info && PHASE_META[info.phase];
    const sub = page.querySelector('.app-cycle-sub');
    const body = page.querySelector('.app-cycle-body');
    const runs = info ? phaseRuns(ds) : [];
    const cur = runs[0], short = d => fmtDay(new Date(d + 'T00:00'));
    const left = cur ? Math.round((new Date(cur.end) - new Date(ds)) / 86400000) + 1 : 0;
    if (sub) sub.innerHTML = meta
      ? `<span class="app-hero-line"><b>Day ${info.dayNum}</b> · ${PHASE_NAME[info.phase]}${isToday ? '' : ` · ${short(ds)}`}</span>`
      : '';   // no cycle yet: the hint sits under the date input instead
    // "13–15 Nov", or "29 Nov – 3 Dec" across months.
    const span = r => { const a = new Date(r.start + 'T00:00'), z = new Date(r.end + 'T00:00'), m = { month: 'short' };
      return a.getMonth() === z.getMonth() ? `${a.getDate()}–${z.getDate()} ${z.toLocaleDateString(undefined, m)}`
        : `${a.getDate()} ${a.toLocaleDateString(undefined, m)} – ${z.getDate()} ${z.toLocaleDateString(undefined, m)}`; };
    const hz = info && window.EBHormones ? `<section class="app-listcard cyc-hz">
        <div class="app-list-head"><h2 class="app-list-title">My hormones</h2><button type="button" class="eb-icon-btn app-head-icon" data-hz-info aria-label="How your hormones work">${EBIcons.info}</button></div>
        ${EBHormones.html(info.dayNum, info.cycleLength, +p.cycle.periodLength || 5)}</section>` : '';
    // Order: headline → strip → Now → Coming up → Log today → Your cycles → hormones.
    const page2 = $('pageCycle');
    let hl = page2.querySelector('.cyc-headline');
    if (!hl) { hl = document.createElement('p'); hl.className = 'app-home-headline cyc-headline'; page2.querySelector('.app-head').after(hl); }
    const nxt = runs[1], when = r => { const n = Math.round((new Date(r.start) - new Date(ds)) / 86400000); return n === 1 ? 'tomorrow' : `on ${new Date(r.start + 'T00:00').toLocaleDateString(undefined, { weekday: 'long' })}${n > 6 ? ` ${short(r.start).replace(/^\w+ /, '')}` : ''}`; };
    hl.innerHTML = !cur ? 'Add your last period date and I’ll show you where you are.' + ADD_DATE
      : `${HL_NAME[cur.phase]} ${left <= 1 ? 'ends today' : `has ${left} days to go`}.${nxt ? ` ${HL_NAME[nxt.phase]} starts ${when(nxt)}.` : ''}`;
    const feel = info && FEEL[info.phase];
    // 1. Coming up: only when a period or PMS days are next (follicular and ovulation aren't shown).
    const inDays = r => Math.round((new Date(r.start) - new Date(ds)) / 86400000);
    const comingTitle = nxt && nxt.phase === 'menstrual' ? 'Your period' : nxt && nxt.phase === 'luteal' ? 'PMS days' : '';
    const coming = comingTitle ? `<p class="app-headsup-title" role="note" style="${phVars(nxt.phase)}"><span class="cycle-dot" aria-hidden="true"></span>${comingTitle} ${nxt.phase === 'luteal' ? 'start' : 'starts'} ${inDays(nxt) <= 1 ? 'tomorrow' : `in ${inDays(nxt)} days`}</p>` : '';   // just the line: no card, no dates
    // 2. Today: where you are (phase, day of it) and, when it's next, your period or PMS days.
    const dayOf = cur ? Math.round((new Date(ds) - new Date(cur.start)) / 86400000) + 1 : 0, lenOf = cur ? Math.round((new Date(cur.end) - new Date(cur.start)) / 86400000) + 1 : 0;
    const todayCard = cur ? `<section class="app-listcard cyc-where">
        <div class="app-list-head"><h2 class="app-list-title">${isToday ? 'Today' : esc(short(ds))}</h2></div>
        <div class="app-card app-glow-edge cyc-now-card" style="${phVars(cur.phase)}">
          <div class="app-row"><p class="app-phase-name"><span class="cycle-dot" aria-hidden="true"></span>${PHASE_NAME[cur.phase]}</p><span class="app-status">${left <= 1 ? 'Ends today' : `Day ${dayOf} of ${lenOf}`}</span></div>
          ${coming}
        </div>
      </section>` : `<div class="app-card"><p class="app-muted">Add the first day of your last period and I’ll map your cycle.</p></div>`;
    // 3. Your cycle's hormones: its own heading (ⓘ opens Hormones explained), then the graph card.
    const hzLen = Math.max(20, Math.min(45, Math.round(info ? info.cycleLength : 28)));
    const hzCard = info && window.EBHormones ? `<section class="app-listcard cyc-hz">
        <div class="app-list-head"><h2 class="app-list-title">Women · ${hzLen}-day cycle</h2><button type="button" class="eb-icon-btn app-head-icon" data-hz-info aria-label="How your hormones work">${EBIcons.info}</button></div>
        ${EBHormones.html(info.dayNum, info.cycleLength, +p.cycle.periodLength || 5, { label: false })}
      </section>` : '';
    // 3. Log sits in the My cycles heading; the logged periods list sits inside the card.
    const logBtn = `<button type="button" class="app-link-btn" data-cyclog-open aria-haspopup="dialog">${EBIcons.plus.replace('class="eb-ico"', 'class="eb-ico cta-ico"')}Log</button>`;
    // 4. My cycles: averages, then every logged period (the cravings and calorie notes are gone).
    const pat = patternsHTML(p);
    const avgCycle = pat.stats[0][1], rest = pat.stats.slice(1);
    const cycles = `<section class="app-listcard cyc-yours">
        <div class="app-list-head"><h2 class="app-list-title">My cycles</h2>${logBtn}</div>
        <div class="app-card app-cycle-card">
          ${periodHistory().length >= 2 ? `<div class="app-stats3 cyc-stats">${[['Average cycle', avgCycle], ...rest].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>`   /* Next period: the Coming up card says it */
          : `<p class="app-muted cyc-avg-wait">Your averages appear after two periods.</p>`}
          ${periodLogHTML(p, '', false)}
          ${pastPeriodsHTML(p)}
        </div>
      </section>`;
    body.innerHTML = `${suggestHTML()}${todayCard}${cycles}${hzCard}
      <p class="app-muted small cyc-note">General guidance, not medical advice.</p>`;
    syncLogSheet();
    // The strip shows which day this page is about.
    document.querySelectorAll('#cycleSection .cycle-day-cell').forEach(c => c.classList.toggle('picked', active === 'cycle' && c.dataset.date === ds));
  }
  // On Menstruation, tapping a date shows (and logs) that day.
  document.addEventListener('click', e => {
    if (active !== 'cycle') return;
    const cell = e.target.closest('#cycleSection .cycle-day-cell'); if (!cell || !cell.dataset.date) return;
    e.stopPropagation(); e.preventDefault();
    const ds = cell.dataset.date;
    setSharedDate(ds);
    if (logDraft && logDraft.ds !== ds) logDraft = null;
    renderCyclePage(); applyTint();
  }, true);

  // ── Fitness ──
  // Apple Health has synced before if any day holds a Health row (steps or a workout), e.g. synced on the phone, seen on the web.
  function healthSynced() {
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('mealPlan_activities_') && /"hk":/.test(localStorage.getItem(k) || '')) return true; } } catch {}
    return false;
  }
  // Apple Health's last 4 weeks against the activity level she picked. Asks, never changes it by itself.
  // "Keep" remembers the level she turned down, so it only asks again when Health's level changes.
  const LEVEL_NAME = { sedentary: 'Mostly sitting', light: 'Lightly active', moderate: 'Moderately active', very: 'Very active' };
  function activitySuggestion() {
    const a = window.EBHealth && EBHealth.activityFromHealth && EBHealth.activityFromHealth();
    const p = EB.getProfile(), mine = p.activity && p.activity.level;
    if (!a || !mine || !LEVEL_NAME[a.level] || a.level === mine || p.activity.levelKept === a.level) return null;
    return { ...a, mine };
  }
  function activitySuggestHTML() {
    const s = activitySuggestion(); if (!s) return '';
    const bits = [s.perWeek >= 0.5 ? `about ${s.perWeek % 1 ? s.perWeek.toFixed(1) : s.perWeek} workout${s.perWeek === 1 ? '' : 's'} a week` : 'almost no workouts',
      s.steps ? `${s.steps.toLocaleString()} steps a day` : ''].filter(Boolean).join(' and ');
    return `<div class="app-card cyc-suggest" role="note">
        <p class="cyc-suggest-title">You look ${LEVEL_NAME[s.level].toLowerCase()}</p>
        <p class="cyc-suggest-body">Apple Health shows ${bits} over the last 4 weeks, but you picked ${LEVEL_NAME[s.mine].toLowerCase()}. Update it so your calories match how much you move.</p>
        <button type="button" class="eb-btn primary" data-act-level="${s.level}">Update to ${LEVEL_NAME[s.level].toLowerCase()}</button>
        <button type="button" class="app-link-btn" data-act-keep="${s.level}">Keep ${LEVEL_NAME[s.mine].toLowerCase()}</button>
      </div>`;
  }
  document.addEventListener('click', e => {
    const up = e.target.closest('[data-act-level]'), keep = e.target.closest('[data-act-keep]');
    if (!up && !keep) return;
    const pr = EB.getProfile();
    if (up) { pr.activity.level = up.dataset.actLevel; delete pr.activity.levelKept; }
    else pr.activity.levelKept = keep.dataset.actKeep;
    EB.saveProfile(pr);
    window.EBAnalytics && EBAnalytics.track(up ? 'activity_level_updated' : 'activity_level_kept');
    renderFitnessPage();
    if (up) EB.toast(`Activity set to ${LEVEL_NAME[pr.activity.level].toLowerCase()}`);
  });
  document.addEventListener('eb-health-synced', () => { if (active === 'fitness') try { renderFitnessPage(); } catch {} });
  function healthHTML() {
    return activitySuggestHTML() + healthRowHTML();
  }
  function healthRowHTML() {
    const H = window.EBHealth;
    if (healthSynced() && !(H && H.native && !H.isConnected())) return '';   // already synced: Resync sits on the Health row
    const row = (sub, btn) => `<div class="app-card app-health"><div class="app-health-row"><span class="app-plan-ico" aria-hidden="true">${EBIcons.heart}</span>
      <div class="app-health-text"><b>Sync Apple Health</b>${sub ? `<span>${sub}</span>` : ''}</div>${btn}</div></div>`;
    if (H && H.native) {
      // Connected: nothing here. Its steps row in "Log a workout" has Resync.
      return H.isConnected() ? ''
        : row('Bring in workouts, weight and period days', '<button type="button" class="app-link-btn" data-health="connect">Connect</button>');
    }
    return row('Bring in workouts, weight and period days', '<button type="button" class="app-link-btn" data-health="web">Connect</button>');
  }
  // Fitness phase line: why the workouts look the way they do, in "you" language.
  const FIT_WHY = {   // one and a half lines at most
    menstrual: 'Your energy is lower on your period. Yoga or a walk can ease cramps.',
    follicular: 'Your energy is building. A good time to lift heavier.',
    ovulation: 'You’re at your strongest. Go for heavier weights or a faster run.',
    luteal: 'You may tire sooner before your period. Go lighter: pilates or a walk.' };
  // Fitness opens with guidance: the phase as advice, then one workout for today.
  const FIT_HEAD = { menstrual: 'Period: rest counts. Gentle movement helps cramps.', follicular: 'Follicular: energy is building. A good week to lift heavier.',
    ovulation: 'Ovulation: your strongest days. Push harder today.', luteal: 'Luteal: go gentle today. Moving still helps.' };
  const FIT_NEXT = { luteal: 'The next few days shift to pilates and walks. Do your heavy session today.', menstrual: 'Plan lighter sessions and a rest day or two.',
    follicular: 'Energy comes back. Start building strength again.', ovulation: 'Your strongest days are close. Save a heavy session for them.' };
  const GOAL_WORD = { strength: 'strength', cardio: 'cardio', steps10k: '10k steps', pilates: 'pilates' };
  // "Today’s workout", "Tomorrow’s workout", "Wednesday’s workout", or "Workout on 18 Nov" further out.
  function dayTitle(ds, what) {
    const n = daysBetween(dateToStr(new Date()), ds), d = new Date(ds + 'T00:00');
    if (n === 0) return `Today’s ${what}`;
    if (n === 1) return `Tomorrow’s ${what}`;
    if (n === -1) return `Yesterday’s ${what}`;
    if (Math.abs(n) < 7) return `${d.toLocaleDateString(undefined, { weekday: 'long' })}’s ${what}`;
    return `${what.replace(/^./, c => c.toUpperCase())} on ${d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`;
  }
  let fitPick = { ds: '', i: 0 };   // "Lighter option" / "Different workout" for the shown day
  // Logged workouts as rows (Fitness Today and the Log a workout page): a ticked box on the right (tap to untick);
  // Apple Health rows get Sync on the right instead, with steps last.
  function loggedRowsHTML(ds, acts) {
    acts = acts || getActivities(ds);
    const H = window.EBHealth, sync = `<button type="button" class="app-link-btn" data-health="${H && H.native ? 'sync' : 'web'}">${EBIcons.refresh.replace('class="eb-ico"', 'class="eb-ico cta-ico"')}Sync</button>`;
    const doneRow = ([a, i]) => `<div class="fit-main is-done"><span class="app-plan-ico" aria-hidden="true">${EBIcons.move}</span>
          <span class="app-plan-text"><b>${esc(String(a.name || 'Activity').replace(/<[^>]*>/g, ''))}</b><small>${!(parseInt(a.cal) > 0) && a.mins ? `${a.mins} min` : `${(parseInt(a.cal) || 0).toLocaleString()} cal`}${a.hk ? ' · Apple Health' : ''}</small></span>
          ${a.hk ? sync : `<button type="button" class="app-tick on" data-fit-untick="${i}" role="checkbox" aria-checked="true" aria-label="Untick ${esc(String(a.name || 'workout').toLowerCase())}">${EBIcons.tick}</button>`}</div>`;
    const idx = acts.map((a, i) => [a, i]);
    return [...idx.filter(([a]) => a.hk !== 'daily'), ...idx.filter(([a]) => a.hk === 'daily')].map(doneRow).join('');
  }
  // "Find workouts for your energy levels": Low / Medium / High tabs, then two suggestions for that energy
  // (new ones on top), then what's done, with Apple Health steps last. The Burned goal stays on the phase plan (EBBurnGoal).
  function fitTodayHTML() {
    let ds = ''; try { ds = selectedDateStr(); } catch { return ''; }
    const info = phaseOf(ds), sg = suggest(ds, 2); if (!sg || !sg.options.length) return '';
    const acts = getActivities(ds), isToday = ds === dateToStr(new Date());
    const doneNames = new Set(acts.map(a => a.name));
    const picks = sg.options.filter(o => !doneNames.has(o.name)).slice(0, 2);
    const lv = lvlOf(energyFor(ds)) || lvlOf(phaseEnergy(ds));   // her pick, or what the phase suggests
    const tabs = `<div class="eb-seg fit-energy" role="radiogroup" aria-label="Energy">${ENERGY.map(x => `<button type="button" class="eb-seg-btn${lv === x.v ? ' on' : ''}" data-energy="${x.v}" role="radio" aria-checked="${lv === x.v}">${x.t}</button>`).join('')}</div>`;
    const sugRow = o => `<div class="fit-main"><span class="app-plan-ico" aria-hidden="true">${EBIcons.move}</span>
          <span class="app-plan-text"><b>${esc(o.name)}, ${o.mins} min</b><small>About ${o.kcal} cal</small></span>
          ${isToday ? `<button type="button" class="app-tick" data-log-opt="${o.kind}" role="checkbox" aria-checked="false" aria-label="Mark ${esc(o.name.toLowerCase())} done">${EBIcons.tick}</button>` : ''}</div>`;
    // Done rows: logged workouts, then Apple Health steps (they come in on their own) with Resync on the right.
    const done = loggedRowsHTML(ds, acts);
    const logBtn = `<button type="button" class="app-link-btn" data-fit-log aria-label="Log a workout">${EBIcons.plus.replace('class="eb-ico"', 'class="eb-ico cta-ico"')}Log</button>`;
    return `<section class="app-listcard fit-today">
      <div class="app-list-head"><h2 class="app-list-title">Find workouts for your energy levels</h2>${logBtn}</div>
      ${tabs}
      <div class="app-card app-glow-edge fit-card"${info ? ` style="${phVars(info.phase)}"` : ''}>
        ${picks.map(sugRow).join('')}${done}
      </div>
    </section>`;
  }
  // Heads-up when a new phase starts within 3 days: its own card, right under the Burned bar.
  function fitHeadsHTML() {
    let ds = ''; try { ds = selectedDateStr(); } catch { return ''; }
    const next = phaseRuns(ds)[1], inN = next ? daysBetween(ds, next.start) : 0;
    return next && inN >= 1 && inN <= 3 ? `<div class="app-card app-headsup app-glow-edge" role="note" style="${phVars(next.phase)}">
        <p class="app-headsup-title"><span class="cycle-dot" aria-hidden="true"></span>${esc(HEADS_UP[next.phase].title)} starts ${inN === 1 ? 'tomorrow' : `in ${inN} days`}</p>
        <p class="app-headsup-body">${esc(FIT_NEXT[next.phase])}</p></div>` : '';
  }

  // Fitness: unticking a logged workout removes it for the day, with Undo.
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-fit-untick]'); if (!b) return;
    let ds = ''; try { ds = selectedDateStr(); } catch { return; }
    const before = getActivities(ds), i = +b.dataset.fitUntick, a = before[i]; if (!a) return;
    setActivities(ds, before.filter((_, k) => k !== i));
    try { renderActivity(); } catch {} renderFitnessPage();
    undoToast(`${String(a.name || 'Workout').replace(/<[^>]*>/g, '')} unticked`, () => { setActivities(ds, before); try { renderActivity(); } catch {} renderFitnessPage(); });
  });
  // "Log a workout": a full page with the name/cal fields, the activity chips and what's logged so far.
  // Log as many as you like, then Done. The card moves into the page and back, so all its handlers keep working.
  // Three sections, built from the app's own parts: Quick add (the chips), Something else (name, calories, plus)
  // and Logged today (the same rows as Fitness). Back closes it; there's no Done. The chips and fields move in and back,
  // so their handlers (index.html) keep working.
  function paintLogDone() {
    const box = document.querySelector('.fit-log-page .fit-log-done'); if (!box) return;
    let ds = ''; try { ds = selectedDateStr(); } catch { return; }
    const rows = loggedRowsHTML(ds);
    box.innerHTML = rows || '<p class="fit-log-empty">Nothing logged yet.</p>';
    box.classList.toggle('app-card', !!rows); box.classList.toggle('fit-card', !!rows);
  }
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-fit-log]')) return;
    const presets = document.getElementById('activityPresets'), custom = document.querySelector('.activity-custom'); if (!presets || !custom) return;
    const list = document.getElementById('activityList');   // the old list; index.html keeps it next to the chips, so it comes along and goes home too (hidden here)
    const homes = [presets, custom, list].filter(Boolean).map(el => [el, el.parentNode, el.nextSibling]);
    if (!window.__ebLogWrap && typeof window.renderActivity === 'function') {   // repaint the page's list whenever workouts change
      const orig = window.renderActivity; window.renderActivity = function () { const r = orig.apply(this, arguments); paintLogDone(); return r; }; window.__ebLogWrap = true;
    }
    const pg = document.createElement('div'); pg.className = 'ob pf app-subpage fit-log-page';
    pg.setAttribute('role', 'dialog'); pg.setAttribute('aria-modal', 'true'); pg.setAttribute('aria-label', 'Log a workout');
    const sec = (t, inner) => `<section class="app-listcard"><div class="app-list-head"><h2 class="app-list-title">${t}</h2></div>${inner}</section>`;
    pg.innerHTML = `<div class="ob-top"><button type="button" class="eb-icon-btn" data-fit-log-x aria-label="Back"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button><h1 class="pf-title">Log a workout</h1><span class="eb-icon-btn" aria-hidden="true"></span></div>
      <div class="ob-body app-subpage-body">${sec('Quick add', '<div data-slot="presets"></div>')}${sec('Something else', '<div data-slot="custom"></div>')}${sec('Logged today', '<div class="fit-log-done"></div>')}</div>`;
    pg.querySelector('[data-slot="presets"]').replaceWith(presets);
    pg.querySelector('[data-slot="custom"]').replaceWith(custom);
    document.body.appendChild(pg); document.documentElement.classList.add('eb-locked');
    try { renderActivity(); } catch {}
    paintLogDone();
    // _close: also used when another page closes this one (daymode.js closeSubpages), so the chips and fields always go home.
    pg._close = () => { homes.forEach(([el, par, next]) => par.insertBefore(el, next && next.parentNode === par ? next : null)); pg.remove(); document.documentElement.classList.remove('eb-locked'); try { renderFitnessPage(); } catch {} };
    pg.addEventListener('click', ev => { if (ev.target.closest('[data-fit-log-x]')) pg._close(); });
  });
  // PMS and period weeks: strength and cardio targets drop by one, on purpose.
  function goalMin(g, ds) {
    const ph = (phaseOf(ds || dateToStr(new Date())) || {}).phase;
    return (ph === 'luteal' || ph === 'menstrual') && (g.key === 'strength' || g.key === 'cardio') ? Math.max(1, g.min - 1) : g.min;
  }
  window.EBGoalMin = goalMin;
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-fit-alt]'); if (!b) return;
    let ds = ''; try { ds = selectedDateStr(); } catch { return; }
    const sg = suggest(ds, 2, true); if (!sg) return;
    const opts = sg.options.slice(0, 3), cur = opts[fitPick.i % opts.length];
    if (b.dataset.fitAlt === 'lighter') {
      const lighter = opts.map((x, i) => ({ x, i })).filter(({ x }) => x.mins < cur.mins || x.kcal < cur.kcal).sort((a, z) => a.x.kcal - z.x.kcal)[0];
      if (lighter) fitPick = { ds, i: lighter.i };
    } else fitPick = { ds, i: (fitPick.i + 1) % opts.length };
    renderFitnessPage();
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-fit-other]'); if (!b) return;
    const log = document.querySelector('#pageFitness .fit-log'); if (!log) return;
    log.hidden = !log.hidden; b.setAttribute('aria-expanded', String(!log.hidden));
    b.closest('.fit-other').classList.toggle('open', !log.hidden);
  });
  function renderFitnessPage() {
    const page = $('pageFitness'); if (!page) return;
    let ds = ''; try { ds = selectedDateStr(); } catch {}
    let hl = page.querySelector('.fit-headline');
    if (!hl) { hl = document.createElement('p'); hl.className = 'app-home-headline fit-headline'; page.querySelector('.app-head').after(hl); }
    const info = ds && phaseOf(ds);
    if (info) hl.textContent = FIT_HEAD[info.phase]; else hl.innerHTML = 'Add your last period date and workouts follow your cycle.' + ADD_DATE;
    const td = page.querySelector('.app-fit-today'); if (td) td.innerHTML = fitTodayHTML();
    const en = page.querySelector('.app-fit-energy'); if (en) en.innerHTML = fitHeadsHTML();   // the heads-up card, right under Burned
    // A challenge shows only while one is running; starting one lives under "Did something else?".
    const chs = page.querySelector('.app-fit-challenges');
    if (chs && window.EBChallenges) chs.innerHTML = EBChallenges.cardHTML();
    const h = page.querySelector('.app-fit-health'); if (h) h.innerHTML = healthHTML();
    const bn = page.querySelector('.app-fit-burned'); if (bn) bn.innerHTML = '';   // the Burned bar at the top and the log list cover it
    if (typeof renderFitness === 'function') renderFitness();
    if (active === 'fitness') paintPhaseLine();   // the Burned bar at the top counts what's just been logged
  }
  // Fitness: what was burned on the picked day, and where each number came from.
  function burnedHTML() {
    let ds = ''; try { ds = selectedDateStr(); } catch {}
    const acts = getActivities(ds); if (!acts.length) return '';
    const total = acts.reduce((a, x) => a + (parseInt(x.cal) || 0), 0);
    const src = a => a.hk === 'daily' ? 'Apple Health · steps and movement' : a.hk ? 'Apple Health · workout' : a.suggested ? 'Logged from a suggestion' : 'Logged by you';
    const isToday = ds === dateToStr(new Date());
    return `<section class="app-listcard"><div class="app-list-head"><h2 class="app-list-title">Burned ${isToday ? 'today' : 'this day'}</h2><span>${total.toLocaleString()} cal</span></div>
      <div class="app-card app-burned" id="burnedCard">
      <ul class="app-burned-list">${acts.map(a => `<li><span><b>${esc(String(a.name || 'Activity').replace(/<[^>]*>/g, ''))}</b><small>${src(a)}</small></span><em>${(parseInt(a.cal) || 0).toLocaleString()} cal</em></li>`).join('')}</ul>
    </div></section>`;
  }
  // Nutrition day card ⋯: a small sheet with "Clear day" (which then asks to confirm).
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-day-more]')) return;
    const ov = document.createElement('div'); ov.className = 'eb-cal-overlay app-sheet-overlay';
    ov.innerHTML = `<div class="eb-cal app-sheet app-actions-sheet" role="dialog" aria-modal="true" aria-label="This day">
      <div class="app-sheet-head"><b>This day</b><button type="button" class="eb-icon-btn" data-sheet-close aria-label="Close">${ICONS.close}</button></div>
      <div class="app-food-rows"><button type="button" class="app-food-row" data-clear-day data-danger><span><b>Clear day</b><small>Remove everything logged for this day</small></span></button></div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', ev => {
      if (ev.target === ov || ev.target.closest('[data-sheet-close]')) return ov.remove();
      if (ev.target.closest('[data-clear-day]')) { ov.remove(); window.clearDay && window.clearDay(); }
    });
  });
  // Nutrition: tapping "Burned" opens Fitness at that list.
  document.addEventListener('click', e => {
    const t = e.target.closest('#calEquation .cal-term'); if (!t || !t.querySelector('.burned')) return;
    go('fitness');
    setTimeout(() => { const c = $('burnedCard'); if (!c) return; c.scrollIntoView({ block: 'center', behavior: 'smooth' }); c.classList.add('flash'); setTimeout(() => c.classList.remove('flash'), 1200); }, 80);
  });
  // Nutrition day card: just eaten − burned = net; the arrow opens the deficit line and macros.
  let macrosOpen = false;
  function trackerFold() {
    const tr = $('tracker'), bars = $('calDayBars'), grid = $('trackerGrid'); if (!tr || !bars) return;
    // The macro bars sit right under the Eaten bar; the old Macros link row is gone (the Eaten row opens them).
    if (grid && bars.nextElementSibling !== grid) bars.after(grid);
    const old = $('calFoot'); if (old) old.remove();
    tr.classList.toggle('macros-open', macrosOpen);
    const b = bars.querySelector('[data-macros-toggle]');
    if (b) b.setAttribute('aria-expanded', macrosOpen);
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-macros-toggle]')) { macrosOpen = !macrosOpen; trackerFold(); } });

  // Dev only: ?spacing=1 outlines every box so doubled padding is easy to spot. Off for everyone else.
  try { if (new URLSearchParams(location.search).get('spacing') === '1') document.documentElement.classList.add('eb-spacing-debug'); } catch {}

  // ── Show PMS plan: what it is, what it adds, why, and when it's on ──
  function pmsPlanPage() {
    if (!window.EBDayMode) return;
    const body = EBDayMode.subpage('PMS plan'); if (!body) return;
    const p = EB.getProfile(), ds = dateToStr(new Date());
    const N = (typeof TARGETS !== 'undefined') ? TARGETS : null, P = (typeof PMS_TARGETS !== 'undefined') ? PMS_TARGETS : null;
    const diff = (k) => N && P ? P[k] - N[k] : 0;
    const signed = (v, u) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toLocaleString()}${u}`;
    const runs = phaseRuns(ds), run = runs.find(r => r.phase === 'luteal');
    const on = runs[0] && runs[0].phase === 'luteal';
    const when = !run ? 'Add your last period in Menstruation and we’ll work out your PMS days.'
      : on ? `It’s on now, until ${fmtShort(run.end)}. Your period should start after that.`
      : `It switches on by itself on ${fmtShort(run.start)} and runs until ${fmtShort(run.end)}.`;
    const said = [];
    if ((p.goals || []).includes('pms') || p.goal === 'pms') said.push('you want to ease PMS symptoms');
    const SYM = { cramps: 'cramps', bloating: 'bloating', cravings: 'cravings', mood: 'mood swings', fatigue: 'fatigue', headache: 'headaches', acne: 'acne', breast: 'breast tenderness', back: 'back pain', heavy: 'heavy flow', nausea: 'nausea', sleep: 'poor sleep' };
    const sym = (p.cycle.symptoms || []).map(v => SYM[v]).filter(Boolean);
    if (sym.length) said.push(`you get ${sym.slice(0, 3).join(', ')}${sym.length > 3 ? ' and more' : ''}`);
    const START = { '1-3': '1–3 days before your period', '4-7': '4–7 days before your period', '7+': 'over a week before your period' };
    if (START[p.cycle.pmsStart]) said.push(`it usually starts ${START[p.cycle.pmsStart]}`);
    const row = (t, v, d) => `<div class="app-plan-row pms-row"><span class="app-plan-text"><b>${t}</b>${d ? `<small>${d}</small>` : ''}</span><em>${v}</em></div>`;
    const list = (title, rows, detail) => `<section class="app-listcard"><div class="app-list-head"><h2 class="app-list-title">${title}</h2>${detail ? `<span>${detail}</span>` : ''}</div>
      <div class="app-list-outer"><div class="app-list-inner">${rows.join('')}</div></div></section>`;

    // The meals on a PMS day: today if the plan is on, otherwise its first day.
    const mealDs = on ? ds : run ? run.start : null;
    const KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const dayKey = mealDs ? KEYS[new Date(mealDs + 'T00:00').getDay()] : null;
    let meals = [];
    try {
      meals = (PMS_MEAL_SLOTS || []).filter(sl => ['breakfast', 'lunch', 'snack', 'dinner'].includes(sl.id)).map(sl => {
        const m = (dayKey && window.getEffectiveDefaultMeal && getEffectiveDefaultMeal(sl, dayKey, true)) || sl.defaultMeal || sl.meal;
        return m ? row(esc(m.name || m.title || ''), `${Math.round(m.cal || 0)} cal`, sl.name) : '';
      }).filter(Boolean);
    } catch {}
    // Sweet tooth before a period is real: swaps that still feel like dessert.
    let sweets = [];
    try { const sw = CRAVING_MAP.find(c => c.tags.includes('sweet')); sweets = sw ? sw.options.slice(0, 5).map(o => row(esc(o.food), esc(o.cal), esc(o.why))) : []; } catch {}

    body.innerHTML = `
      <p class="pms-when">${when}</p>
      ${list('What changes', [
        row('Calories', signed(diff('cal'), ' cal'), 'A little more food each day'),
        row('Carbs', signed(diff('c'), ' g'), 'Mostly slow carbs: oats, rice, fruit'),
        row('Fat', signed(diff('f'), ' g')),
        row('Protein', signed(diff('p'), ' g')),
        row('Meals', 'Comfort first', 'Your favourite comfort meals come up first')])}
      ${meals.length ? list('My PMS meals', meals, mealDs ? fmtShort(mealDs) : '') : ''}
      ${sweets.length ? list('When you crave something sweet', sweets) : ''}
      <div class="app-food-rows">
        <button type="button" class="app-food-row" data-pms-sheet="why"><span><b>Why more food?</b><small>What your body is doing</small></span><span class="cyc-chev">${EBIcons.chevron}</span></button>
        <button type="button" class="app-food-row" data-pms-sheet="when"><span><b>When is it on?</b><small>${run ? `${fmtShort(run.start)} – ${fmtShort(run.end)}` : 'Once your cycle is set'}</small></span><span class="cyc-chev">${EBIcons.chevron}</span></button>
      </div>
      <p class="app-muted small">General guidance, not medical advice.</p>`;
    body._pms = {
      why: { title: 'Why more food?', html: `<p>In the days before your period your body burns a little more, and hunger and cravings go up. Eating a bit more, mostly slow carbs, keeps your energy and mood steadier than fighting it.</p>${said.length ? `<p class="app-muted">You told us ${said.join(', and ')}.</p>` : ''}` },
      when: { title: 'When is it on?', html: `<p>Every PMS day: the days after ovulation, up to your period.${run ? ` Next: ${fmtShort(run.start)} – ${fmtShort(run.end)}.` : ''}</p><p class="app-muted">You don’t need to switch anything. On those days Nutrition uses this plan by itself, and goes back after.</p>` }
    };
  }
  // A small drawer from the bottom of the screen, for short explanations.
  function infoDrawer(title, html) {
    const ov = document.createElement('div');
    ov.className = 'eb-cal-overlay app-sheet-overlay';
    ov.innerHTML = `<div class="eb-cal app-sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="app-sheet-head"><b>${esc(title)}</b><button type="button" class="eb-icon-btn" data-sheet-close aria-label="Close">${ICONS.close}</button></div>
      <div class="app-sheet-body app-info-drawer">${html}</div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-sheet-close]')) ov.remove(); });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-pms-sheet]'); if (!b) return;
    const host = b.closest('.app-subpage-body'), info = host && host._pms && host._pms[b.dataset.pmsSheet];
    if (info) infoDrawer(info.title, info.html);
  });
  function fmtShort(ds) { return new Date(ds + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); }
  document.addEventListener('click', e => { if (e.target.closest('[data-pms-plan]')) pmsPlanPage(); });

  // ── Food: a line that reacts to how the day is going ──
  const JUNK = /pizza|burger|chips|fries|ice ?cream|chocolate bar|maggi|samosa|momo|cake|pastry|brownie|gulab jamun|jalebi|sweet|mithai|ladoo|cola|soda|kachori|pakora|vada pav|pav bhaji|biscuit|cookie|donut|nachos|junk/i;
  function dayJunk(ds) {
    let cal = 0;
    Object.values(getSlotLog(ds)).forEach(ms => (Array.isArray(ms) ? ms : [ms]).forEach(m => {
      if (m && JUNK.test(m.name || '')) cal += +m.cal || 0;
    }));
    return cal;
  }
  function pickLine(lines, ds) { let h = 0; for (const c of ds) h = (h * 31 + c.charCodeAt(0)) >>> 0; return lines[h % lines.length]; }
  function foodHero() {
    const eaten = Math.round(computeConsumed(currentDay).cal);
    const target = isPMSMode() ? PMS_TARGETS.cal : TARGETS.cal;
    return `<b>${eaten.toLocaleString()}</b><span>of ${target.toLocaleString()} cal eaten · ${DAY_NAMES[currentDay]}</span>`;
  }
  function paintFoodHead() {
    const m = $('foodMotto'); if (m) m.textContent = motto();
    // The day card right below already shows eaten / burned / left, so the header keeps just the line.
    const h = $('foodHero'); if (h) h.hidden = true;
  }
  function motto() {
    const ds = selectedDateStr();
    const eaten = computeConsumed(currentDay).cal;
    const target = isPMSMode() ? PMS_TARGETS.cal : TARGETS.cal;
    const junk = dayJunk(ds);
    if (!eaten) {
      const h = new Date().getHours(), today = ds === dateToStr(new Date());
      if (!today || h < 11) return pickLine(['New day, fresh plate. Start with a good breakfast.', 'Your meals are planned. Just follow along today.', 'Small, steady choices add up. Let’s start.'], ds);
      if (h < 17) return 'Nothing logged yet today. Add what you’ve had so far, it only takes a tap.';
      return 'Nothing logged today. Add what you remember, then enjoy a good dinner.';
    }
    if (junk >= 350 || eaten > target * 1.1)
      return pickLine(['You’re drifting off track today. Pause, drink some water, keep the next meal light.', 'A heavier day. Take a breath and make the next meal a simple one.'], ds);
    if (junk > 0) return pickLine(['A little treat is part of enjoying food. You’re still on track.', 'Enjoyed something fun? That’s allowed. Back to plan for the next meal.'], ds);
    if (eaten > target) return 'Just over today. A short walk or a lighter dinner evens it out.';
    return pickLine(['You’re on track today. Keep it going.', 'Nicely done. Today’s plate looks balanced.', 'Right on plan. Your body will thank you.'], ds);
  }

  // ── PMS survival badge: one line + what she did that week ──
  function survivalBadge() {
    const el = $('survivalBadgeSection'); if (!el) return;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const info = phaseOf(dateToStr(today));
    if (!info || info.phase !== 'menstrual' || info.dayNum > 3) { el.innerHTML = ''; return; }
    const start = new Date(today); start.setDate(start.getDate() - (info.dayNum - 1));
    const key = dateToStr(start);
    if (getPMSSurvivalData().lastBadgeCycle === key) { el.innerHTML = ''; return; }
    let logged = 0, total = 0, workouts = 0;
    for (let i = 7; i >= 1; i--) {
      const d = new Date(start); d.setDate(d.getDate() - i);
      const ds = dateToStr(d), c = getDayCalories(ds);
      if (c > 0) { logged++; total += c; }
      workouts += getActivities(ds).length;
    }
    const facts = [`${logged} of 7 days logged`, logged ? `avg ${Math.round(total / logged).toLocaleString()} cal` : '', workouts ? `${workouts} workout${workouts > 1 ? 's' : ''}` : '']
      .filter(Boolean);
    el.innerHTML = `<div class="survival-badge app-badge" id="survivalBadge">
      <span class="survival-badge-trophy">🏆</span>
      <div class="survival-badge-body">
        <div class="survival-badge-title">PMS week done. You made it through.</div>
        <div class="app-badge-facts">${facts.map(f => `<span>${f}</span>`).join('')}</div>
      </div>
      <button class="survival-badge-dismiss" onclick="dismissSurvivalBadge('${key}')" aria-label="Dismiss">✕</button>
    </div>`;
  }

  // ── Bottom sheet (snack drawer, meal-prep jars) ──
  function openSheet(title, body) {
    const home = body.parentNode;
    const ov = document.createElement('div');
    ov.className = 'eb-cal-overlay app-sheet-overlay';
    ov.innerHTML = `<div class="eb-cal app-sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="app-sheet-head"><b>${esc(title)}</b><button type="button" class="eb-icon-btn" data-sheet-close aria-label="Close">${ICONS.close}</button></div>
      <div class="app-sheet-body"></div></div>`;
    ov.querySelector('.app-sheet-body').appendChild(body);
    document.body.appendChild(ov);
    const close = () => { home.appendChild(body); ov.remove(); };
    ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-sheet-close]')) close(); });
  }

  // Full page (Kitchen: snack drawer, meal-prep jars): back arrow, title, the section's own content moved in.
  function openPage(title, body) {
    const home = body.parentNode;
    const pg = document.createElement('div'); pg.className = 'ob pf app-subpage';
    pg.setAttribute('role', 'dialog'); pg.setAttribute('aria-modal', 'true'); pg.setAttribute('aria-label', title);
    pg.innerHTML = `<div class="ob-top"><button type="button" class="eb-icon-btn" data-page-x aria-label="Back"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button><h1 class="pf-title">${esc(title)}</h1><span class="eb-icon-btn" aria-hidden="true"></span></div><div class="ob-body app-subpage-body"></div>`;
    pg.querySelector('.app-subpage-body').appendChild(body);
    document.body.appendChild(pg); document.documentElement.classList.add('eb-locked');
    pg._close = () => { home.appendChild(body); pg.remove(); document.documentElement.classList.remove('eb-locked'); };   // also used by closeSubpages
    pg.addEventListener('click', e => { if (e.target.closest('[data-page-x]')) pg._close(); });
  }

  // Frequent workout: pick how long it was; the minutes set the calories.
  // Same layout as editing a food (live number, − / + stepper, one main button).
  window.openPresetSheet = p => {
    const logged = getActivities(currentDay).find(a => presetOf(a) === p);
    let mins = logged && logged.mins ? +logged.mins : p.mins;
    const ov = document.createElement('div'); ov.className = 'eb-cal-overlay app-sheet-overlay';
    ov.innerHTML = `<div class="eb-cal app-sheet ml-edit" role="dialog" aria-modal="true" aria-label="${esc(p.name)}">
      <div class="app-sheet-head"><b>${esc(p.name)}</b><button type="button" class="eb-icon-btn" data-sheet-close aria-label="Close">${ICONS.close}</button></div>
      <div class="ml-edit-live" aria-live="polite"><b data-ps-cal>${presetCal(p, mins)}</b><span>kcal burned</span></div>
      <p class="ml-edit-label">How long</p>
      <div class="ml-edit-qty">
        <button type="button" class="ml-step" data-ps-step="-1" aria-label="15 minutes less">−</button>
        <input class="eb-input" type="number" inputmode="numeric" min="1" step="1" value="${mins}" data-ps-mins aria-label="Minutes">
        <button type="button" class="ml-step" data-ps-step="1" aria-label="15 minutes more">+</button>
      </div>
      <p class="ml-edit-unit">minutes</p>
      <div class="ml-edit-acts">
        ${logged ? '<button type="button" class="eb-link del" data-ps-del>Remove workout</button>' : ''}
        <button type="button" class="eb-btn primary" data-ps-save>${logged ? 'Save' : 'Log workout'}</button>
      </div></div>`;
    document.body.appendChild(ov);
    const live = () => { ov.querySelector('[data-ps-cal]').textContent = presetCal(p, mins); };
    ov.addEventListener('input', e => { if (e.target.matches('[data-ps-mins]')) { mins = Math.max(0, Math.round(+e.target.value || 0)); live(); } });
    ov.addEventListener('click', e => {
      const at = q => e.target.closest(q); let n;
      if (e.target === ov || at('[data-sheet-close]')) return ov.remove();
      if ((n = at('[data-ps-step]'))) {
        mins = Math.max(5, (Math.round(mins / 15) + +n.dataset.psStep) * 15 || 5);
        ov.querySelector('[data-ps-mins]').value = mins; return live();
      }
      if (at('[data-ps-save]')) {
        if (mins < 1) return;
        window.EBAnalytics && EBAnalytics.track('workout_logged', { source: 'preset', kind: p.name });
        savePresetActivity(p, mins); ov.remove(); renderFitnessPage();
        window.EBNative && EBNative.haptic('success');
        return;
      }
      if (at('[data-ps-del]')) {
        window.EBAnalytics && EBAnalytics.track('workout_removed', { source: 'preset' });
        removePresetActivity(p); ov.remove(); renderFitnessPage();
      }
    });
  };

  // Every logged start is kept (any past date can be added), and the cycle
  // length becomes the average of the recent gaps, ignoring missed months
  // over 60 days, so predictions follow real cycles, not the onboarding guess.
  // claimedLength keeps what was typed at onboarding, to compare against.
  function periodGaps(hist) {
    return hist.slice(1).map((d, i) => Math.round((new Date(d) - new Date(hist[i])) / 86400000));
  }
  function savePeriods(hist, toast) {
    const pr = EB.getProfile(), c = pr.cycle;
    hist = [...new Set(hist.filter(Boolean))].sort().slice(-200);   // room for Apple Health history back to 2020
    if (c.claimedLength == null) c.claimedLength = +c.cycleLength || 28;
    const gaps = periodGaps(hist).filter(g => g >= 15 && g <= 60).slice(-6);
    // Her cycle length stays what she set; if her logs say otherwise, the Menstruation tab suggests an update.
    Object.assign(c, { history: hist, lastStart: hist[hist.length - 1] || '', tracks: hist.length ? true : c.tracks });
    EB.saveProfile(pr);
    if (c.lastStart) setCycleStart(c.lastStart); else clearCycleStart();
    try { renderCycleCalendar(); } catch {}
    try { renderCyclePage(); } catch {}
    if (toast) EB.toast(toast);
  }
  window.EBSavePeriods = hist => savePeriods(hist);   // health.js: Apple Health period history
  // Her last full cycle against the length she gave at sign-up. mismatchOnly: '' unless it's off by 3+ days.
  function cycleCheck(mismatchOnly) {
    const gaps = periodGaps(periodHistory()).filter(g => g >= 15 && g <= 60);
    if (!gaps.length) return '';
    const set = +EB.getProfile().cycle.cycleLength || 28;
    const last = gaps[gaps.length - 1], off = Math.abs(last - set) >= 3;
    if (!off) return mismatchOnly ? '' : `Your last cycle was ${last} days, in line with your ${set}-day setting.`;
    return `Your last cycle was ${last} days, but your cycle is set to ${set}.`;
  }
  // Three or more logged cycles (about 3 months) whose average is 2+ days off her setting: suggest the average.
  // "Keep" remembers the average she turned down, so it only asks again when the average moves.
  function cycleSuggestion() {
    const gaps = periodGaps(periodHistory()).filter(g => g >= 15 && g <= 60).slice(-6);
    if (gaps.length < 3) return null;
    const c = EB.getProfile().cycle, set = +c.cycleLength || 28;
    const avg = Math.round(gaps.reduce((x, y) => x + y, 0) / gaps.length);
    if (Math.abs(avg - set) < 2 || +c.lengthKept === avg) return null;
    return { avg, set, n: gaps.length };
  }
  function suggestHTML() {
    const s = cycleSuggestion(); if (!s) return '';
    return `<div class="app-card cyc-suggest" role="note">
        <p class="cyc-suggest-title">Your cycle looks like ${s.avg} days</p>
        <p class="cyc-suggest-body">${(EB.getProfile().cycle.hkStarts || []).length ? 'Apple Health shows your' : 'Your'} last ${s.n} cycles averaged ${s.avg} days, but your cycle is set to ${s.set}. Update it so your predictions follow your real cycle.</p>
        <button type="button" class="eb-btn primary" data-cyc-len="${s.avg}">Update to ${s.avg} days</button>
        <button type="button" class="app-link-btn" data-cyc-keep="${s.avg}">Keep ${s.set} days</button>
      </div>`;
  }
  document.addEventListener('click', e => {
    const up = e.target.closest('[data-cyc-len]'), keep = e.target.closest('[data-cyc-keep]');
    if (!up && !keep) return;
    const pr = EB.getProfile(), c = pr.cycle;
    if (up) { c.cycleLength = +up.dataset.cycLen; c.lengthSet = true; delete c.lengthKept; }
    else c.lengthKept = +keep.dataset.cycKeep;
    EB.saveProfile(pr);
    try { renderCycleCalendar(); } catch {}
    renderCyclePage();
    if (up) EB.toast(`Cycle set to ${c.cycleLength} days`);
  });

  // ── Period calendar: every month stacked, scrolling up and down ──
  // Logged period days get a filled dot; predicted ones an outlined dot. Tap a day to open it.
  window.openPeriodCalendar = function () {
    if (!window.EBDayMode || !EBDayMode.subpage) return;
    const s = cycleSettings(), hist = periodHistory(), today = dateToStr(new Date());
    const add = (d, n) => { const x = new Date(d + 'T00:00'); x.setDate(x.getDate() + n); return dateToStr(x); };
    const logged = new Set(), due = new Set();
    hist.forEach(st => { const n = flowDays(st) > 1 ? flowDays(st) : s.period; for (let i = 0; i < n; i++) { const d = add(st, i); (d <= today ? logged : due).add(d); } });   // her logged days when she has them
    // Predicted: the next three periods from the latest start, at her cycle length.
    const lastStart = hist[hist.length - 1];
    // Every predicted period since the latest logged one, past ones she hasn't logged included (so December
    // still shows its expected days), up to three ahead of today.
    if (lastStart) for (let k = 1, ahead = 0; ahead < 3 && k < 40; k++) {
      const st = add(lastStart, k * s.len); if (st > today) ahead++;
      for (let i = 0; i < s.period; i++) { const d = add(st, i); if (!logged.has(d)) due.add(d); }
    }
    const first = new Date((hist[0] || today) + 'T00:00'), now = new Date();
    // January 2020 (or her first logged period, if earlier) to December 2030. Opens on this month.
    const from = Math.min(first.getFullYear() * 12 + first.getMonth(), 2020 * 12);
    let m = new Date(Math.floor(from / 12), from % 12, 1);
    const end = new Date(Math.max(2030, now.getFullYear() + 1), 11, 1);
    const WD = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const spotLegend = Object.values(dayLog()).some(x => x && x.flow === 'spotting');
    let months = '';
    for (; m <= end; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
      const key = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`, days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
      const lead = (m.getDay() + 6) % 7;
      let cells = WD.map(w => `<span class="pcal-wd" aria-hidden="true">${w}</span>`).join('') + '<span></span>'.repeat(lead);
      for (let d = 1; d <= days; d++) {
        const ds = `${key}-${String(d).padStart(2, '0')}`, on = logged.has(ds), soon = !on && due.has(ds);
        const spot = !on && (dayLog()[ds] || {}).flow === 'spotting';   // spotting: a small red splatter
        const label = new Date(ds + 'T00:00').toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) + (on ? ', period' : spot ? ', spotting' : soon ? ', predicted period' : '') + (logSummary(ds) ? ', logged' : '');
        const hasLog = !on && !spot && !!logSummary(ds);   // something logged that day: a smaller dot in that day's phase colour
        const mark = spot ? `<span class="pcal-spots" aria-hidden="true">${EBIcons.spotting}</span>`
          : hasLog ? `<i class="is-logged" aria-hidden="true" style="--dot-c:${cycleAccentFor(ds) || 'var(--c-ink-3)'}"></i>` : '<i aria-hidden="true"></i>';
        cells += `<button type="button" class="pcal-day${on ? ' is-period' : ''}${soon && !spot ? ' is-due' : ''}${ds === today ? ' is-today' : ''}" data-pcal-day="${ds}" aria-label="${label}"><b>${d}</b>${mark}</button>`;
      }
      const title = m.toLocaleDateString(undefined, m.getFullYear() === now.getFullYear() ? { month: 'long' } : { month: 'long', year: 'numeric' });
      months += `<section class="pcal-month" data-pcal-month="${key}"><h2 class="pcal-title">${title}</h2><div class="pcal-grid">${cells}</div></section>`;
    }
    const body = EBDayMode.subpage('My periods');
    // Top right: "Log period" (any date, any month) in place of the empty spacer.
    const spacer = body.closest('.app-subpage') && body.closest('.app-subpage').querySelector('.ob-top > span.eb-icon-btn');
    if (spacer) spacer.outerHTML = '<button type="button" class="app-link-btn pcal-log" data-pcal-log>Log period</button>';
    body.innerHTML = `<div class="pcal">
        <p class="pcal-legend"><span><i class="pcal-dot is-period"></i>Period</span><span><i class="pcal-dot is-due"></i>Predicted</span>${spotLegend ? `<span><span class="pcal-spots" aria-hidden="true">${EBIcons.spotting}</span>Spotting</span>` : ''}<span><i class="pcal-dot is-logged"></i>Logged</span></p>
        ${months}</div>`;
    const cur = body.querySelector(`[data-pcal-month="${today.slice(0, 7)}"]`);
    if (cur) requestAnimationFrame(() => cur.scrollIntoView({ block: 'start' }));
    const pg = body.closest('.app-subpage');
    if (pg) pg.addEventListener('click', e => {
      if (!e.target.closest('[data-pcal-log]')) return;
      if (!window.EBOnboarding || !EBOnboarding.openCalendar) return;
      EBDayMode.closeSubpages();   // the date picker opens over the page, then this page comes back with the new period
      EBOnboarding.openCalendar(today, iso => { logPeriodStart(iso); renderCyclePage(); openPeriodCalendar(); });
    });
    body.addEventListener('click', e => {
      const b = e.target.closest('[data-pcal-day]'); if (!b) return;
      const ds = b.dataset.pcalDay;
      EBDayMode.closeSubpages();
      const cell = document.querySelector(`#cycleSection .cycle-day-cell[data-date="${ds}"]`);
      if (cell) { try { scrollCycleTo(cell); } catch {} cell.click(); }
      // A logged day opens straight to its log, with everything she noted (Nutrition and Fitness stay on this date until Today).
      if (logSummary(ds)) { setSharedDate(ds); logDraft = draftFor(ds); renderCyclePage(); }
    });
  };
  const periodHistory = () => { const c = EB.getProfile().cycle; return [...new Set([...(c.history || []), c.lastStart].filter(Boolean))].sort(); };
  // The link under the calendar used to wipe the cycle; now it adds a start date
  // (a wrong one can be removed from "Your periods").
  window.resetCycle = () => pickPeriodDate();
  // A start within 10 days of one already logged is the same period: the new
  // date replaces it (e.g. predicted 1 Nov, actually started 2 Nov).
  const near = (a, b, days = 10) => Math.abs(new Date(a) - new Date(b)) / 86400000 <= days;
  function logPeriodStart(iso, toast = 'Period logged') {
    window.EBAnalytics && EBAnalytics.track('cycle_log_used', { section: 'period_date' });
    savePeriods([...periodHistory().filter(d => !near(d, iso)), iso], toast);
    window.EBNative && EBNative.haptic('success');
    learnPeriodLength();
  }
  function removePeriodStart(iso) { savePeriods(periodHistory().filter(d => d !== iso), 'Removed'); }
  function pickPeriodDate() {
    if (!window.EBOnboarding || !EBOnboarding.openCalendar) return logPeriodStart(dateToStr(new Date()));
    EBOnboarding.openCalendar(dateToStr(new Date()), iso => { logPeriodStart(iso); renderCyclePage(); });
  }

  // ── Building the pages from the existing single page ──
  let active = 'home';
  function build() {
    applyGoalEdits(); try { renderFitness(); } catch {}   // your own weekly goal ranges, if you edited them
    const container = document.querySelector('.container');
    if (!container || $('pageFood')) return;
    document.body.classList.add('has-tabs');
    const header = container.querySelector(':scope > header');
    const mk = id => { const d = document.createElement('section'); d.id = id; d.className = 'app-page'; return d; };
    const park = document.createElement('div'); park.id = 'appParking'; park.hidden = true;

    // Home: greeting, PMS badge, week, today, next meal, energy
    const home = mk('pageHome');
    home.innerHTML = '<header class="app-head app-home-head"></header>';
    const homeCal = document.createElement('div'); homeCal.className = 'app-shared app-home-cal';
    const homeBody = document.createElement('div'); homeBody.className = 'app-home-body';
    home.append(homeCal, homeBody);

    // Menstruation
    const cyc = mk('pageCycle');
    cyc.innerHTML = `<header class="app-head"><div class="app-head-row"><h1>Menstruation</h1></div></header>
      <div class="app-shared"></div><div class="app-cycle-body"></div>`;
    // "PMS week done" badge and the weekly insight are off for now (user's decision, Phase 1).
    // Parked, not deleted, so they can come back.
    park.appendChild($('survivalBadgeSection')); park.appendChild($('insightSection'));

    // Nutrition (food)
    const food = mk('pageFood');
    const foodHead = document.createElement('header'); foodHead.className = 'app-head';
    foodHead.innerHTML = '<div class="app-head-row"><h1>Nutrition</h1></div>';
    park.appendChild($('modeSubtitle'));            // targets now live in the day card
    food.appendChild(foodHead);
    if ($('modeNote')) food.appendChild($('modeNote'));   // the headline: why today's plan is what it is
    const calSlotFood = document.createElement('div'); calSlotFood.className = 'app-shared';
    food.appendChild(calSlotFood);
    // Normal / PMS is the page's main control: right under the dates, full width,
    // with the line explaining why it's on. Everything below follows it.
    // The switch and the day's numbers share one grey block: the mode, and what it does to the day.
    const modeCard = document.createElement('div'); modeCard.className = 'app-modecard';
    modeCard.appendChild($('tracker'));
    food.appendChild(modeCard);
    // Normal / PMS is back between the Eaten card and search, for the portfolio (Ash, 2 Jan). It previews the other plan (choosePMS).
    food.appendChild($('modeToggleBar'));
    const dmBox = document.createElement('div'); dmBox.id = 'dayModeBox'; dmBox.className = 'app-dm-box';

    home.appendChild($('weeklyTrackerSection'));   // the week card lives on Home only
    food.appendChild($('cravingWrap'));
    // The craving finder reads as its own thing, not a second search bar.
    const cw = $('cravingWrap'), ci = $('cravingInput');
    if (cw && !cw.querySelector('.craving-label')) {
      const lb = document.createElement('p'); lb.className = 'craving-label'; lb.textContent = 'Craving something?';
      cw.prepend(lb);
      if (ci) { ci.placeholder = 'Sweet, salty, spicy, crunchy…'; ci.setAttribute('aria-label', 'What are you craving?'); }
    }
    food.appendChild($('slotSection'));
    const drawers = [...container.querySelectorAll(':scope > .drawer-group')];
    const activityGroup = drawers.find(g => g.querySelector('#activityBlock'));
    // Snack drawer + meal-prep jars: two tiles side by side, each opens a sheet.
    const extras = drawers.find(g => g.querySelector('#bedsideBlock'));
    if (extras) {
      park.appendChild(extras);
      const tiles = document.createElement('div'); tiles.className = 'app-tiles';
      tiles.innerHTML = `

        <button type="button" class="app-food-row" data-sheet="bedside"><span><b>Snacks</b><small>What’s stocked</small></span><span class="cyc-chev">${EBIcons.chevron}</span></button>
        <button type="button" class="app-food-row" data-sheet="prep"><span><b>Meal prep</b><small>3 jars</small></span><span class="cyc-chev">${EBIcons.chevron}</span></button>`;
      food.appendChild(tiles);
    }
    // Groceries: To buy + Stocked. Shown on every kind of day, so it sits apart from the tiles.
    const groc = document.createElement('button');
    groc.type = 'button'; groc.className = 'app-food-row'; groc.dataset.grocery = '';
    const paintGroc = () => {
      const c = window.EBGrocery ? EBGrocery.counts() : { buy: 0, stock: 0 };
      groc.innerHTML = `<span><b>Groceries</b><small>${c.buy ? `${c.buy} to buy` : `${c.stock} stocked`}</small></span><span class="cyc-chev">${EBIcons.chevron}</span>`;
    };
    paintGroc(); setTimeout(paintGroc, 0); window.addEventListener('eb:grocery', paintGroc); window.addEventListener('eb:synced', paintGroc);
    groc.addEventListener('click', () => window.EBGrocery && EBGrocery.open());
    const kitchen = document.createElement('section'); kitchen.className = 'app-listcard app-kitchen';
    kitchen.innerHTML = '<div class="app-list-head"><h2 class="app-list-title">Kitchen</h2></div>';
    const kRow = food.querySelector('.app-tiles') || document.createElement('div'); kRow.className = 'app-kitchen-row app-kitchen-stack';   // stacked cards: cravings (daymode.js), Groceries, Snacks, Meal prep
    kRow.prepend(groc);
    // Groceries, Snacks and Meal prep share one box with dividers; the cravings card sits above it on its own (Ash, 28 Dec).
    const kGroup = document.createElement('div'); kGroup.className = 'app-kitchen-group'; kGroup.append(...kRow.children); kRow.appendChild(kGroup);
    kitchen.appendChild(kRow); food.appendChild(kitchen);
    // Plan / Log / Guide is set in Profile, not on this page, so dmBox isn't mounted.
    const searchBar = document.createElement('button');
    searchBar.type = 'button'; searchBar.className = 'app-food-search'; searchBar.dataset.foodSearch = '';
    searchBar.innerHTML = `${TAB_ICONS.search}<span>Search food to log</span>`;
    food.appendChild(searchBar);
    // Last on the page: Reset Day | Wrap up | Share, side by side (Ash, 2 Jan). Each shows only once it's useful (paintWrapBtn).
    const wrapBtn = document.createElement('button');
    wrapBtn.type = 'button'; wrapBtn.id = 'wrapBtn'; wrapBtn.className = 'app-link-btn'; wrapBtn.dataset.wrapup = ''; wrapBtn.dataset.ctaIco = '';
    wrapBtn.textContent = 'Wrap up';
    // Last on the page: Change Plan | Reset Day, side by side. Change Plan opens the meal-plan editor
    // (daymode.js shows it only on Plan days with a plan); Reset Day clears the day behind a confirmation (window.clearDay).
    const dayCtas = document.createElement('div'); dayCtas.id = 'dayCtas'; dayCtas.className = 'app-day-ctas';
    dayCtas.innerHTML = `<button type="button" class="app-link-btn" data-clear-day>${EBIcons.refresh.replace('class="eb-ico"', 'class="eb-ico cta-ico"')}Reset Day</button>`;   // "Change plan" lives in Profile
    dayCtas.appendChild(wrapBtn);
    // Share: the day so far as the wrap-up picture, any time (e.g. to ask Claude about breakfast). It doesn't wrap the day.
    dayCtas.insertAdjacentHTML('beforeend', `<button type="button" class="app-link-btn" id="shareDayBtn" data-share-day>${EBIcons.share.replace('class="eb-ico"', 'class="eb-ico cta-ico"')}Share</button>`);
    dayCtas.querySelector('[data-clear-day]').addEventListener('click', () => window.clearDay && window.clearDay());
    food.appendChild(dayCtas);

    // Fitness
    const fit = mk('pageFitness');
    fit.innerHTML = `<header class="app-head"><div class="app-head-row"><h1>Fitness</h1></div></header>
      <div class="app-shared"></div>`;
    if (activityGroup) {
      fit.appendChild(activityGroup);
      const det = activityGroup.querySelector('#activityBlock');
      if (det) {
        det.open = true;
        activityGroup.classList.add('app-log-card');
        // No title inside the card: it opens as the Log a workout page, which has the title.
        const body = det.querySelector('.activity-body');
        // Name + calories first, then the preset chips, then what's logged.
        // (not in the document yet, so look inside the card rather than by id)
        const custom = body.querySelector('.activity-custom'), presets = body.querySelector('#activityPresets');
        if (custom && presets) body.insertBefore(custom, presets);
        // What's logged today (incl. Apple Health) sits above Common workouts.
        const logged = body.querySelector('#activityList');
        if (custom && logged) custom.after(logged);
        // Weekly goals get their own card.
        // Title above the card, like every other section.
        const goalsSec = document.createElement('section'); goalsSec.className = 'app-listcard fit-goals';
        goalsSec.innerHTML = `<div class="app-list-head"><h2 class="app-list-title">Goals this week</h2><button type="button" class="app-link-btn" data-goals-manage${FITNESS_GOALS.some(g => !g.hidden) ? '' : ' hidden'}>${EBIcons.sliders.replace('class="eb-ico"', 'class="eb-ico cta-ico"')}Manage</button></div>`;
        const goals = document.createElement('div'); goals.className = 'app-card app-goals'; goalsSec.appendChild(goals);
        const divider = body.querySelector('.fitness-divider'), list = body.querySelector('#fitnessList');
        if (divider) goals.appendChild(divider);
        if (list) goals.appendChild(list);
        activityGroup.after(goalsSec);
        const ch = document.createElement('div'); ch.className = 'app-fit-challenges';
        const hl = document.createElement('div'); hl.className = 'app-fit-health';
        const bn = document.createElement('div'); bn.className = 'app-fit-burned';
        const td = document.createElement('div'); td.className = 'app-fit-today';
        // Today's workout (+ heads-up) → this week's goals → challenge (if running) → "Did something else?" → burned → Apple Health.
        const other = document.createElement('div'); other.className = 'app-food-rows fit-other';
        other.hidden = true;   // "Start a challenge" now lives in the goals card, next to "Add a goal"
        const en = document.createElement('div'); en.className = 'app-fit-energy';
        // Status → energy → today (to do + done) → today's challenges → goals this week → Apple Health (only to connect).
        // "Log a workout" is a full page: its card waits in a hidden holder (still in the document, so its ids work).
        const holder = document.createElement('div'); holder.className = 'fit-log-holder'; holder.hidden = true;
        activityGroup.before(en); en.after(td); td.after(ch); ch.after(goalsSec); goalsSec.after(holder); holder.appendChild(activityGroup); holder.after(other);
        activityGroup.classList.add('fit-log');
        other.after(bn); bn.after(hl);
      }
    }

    // Coloured band at the top of each page (title, hero, week / dates);
    // everything after it sits on a light sheet that overlaps the band.
    const band = (page, els) => { const b = document.createElement('div'); b.className = 'app-band';
      els = els.filter(Boolean); els[0].before(b); els.forEach(e => b.appendChild(e)); };
    // Header, then the page's headline (Nutrition's reason line), then the week strip.
    [home, cyc, food, fit].forEach(pg => band(pg, [pg.querySelector('.app-head'), pg.querySelector(':scope > #modeNote'), pg.querySelector('.app-shared')]));

    if (header) header.style.display = 'none';
    container.append(home, cyc, food, fit, park);

    // Tab bar
    const bar = document.createElement('nav');
    bar.className = 'eb-tabbar';
    bar.setAttribute('aria-label', 'Main');
    // Four pages and Profile: adding food, workouts and periods happens on each page.
    bar.innerHTML = `<div class="eb-tabbar-pill">${TABS.map(([id, t]) => `<button type="button" data-tab="${id}">${TAB_ICONS[id]}<span>${t}</span></button>`).join('')}</div>`;
    document.body.appendChild(bar);
    bar.addEventListener('click', e => {
      const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab);
    });

    document.addEventListener('click', onPageClick);
    new MutationObserver(markActive).observe(document.body, { childList: true });

    // Keep Home/Fitness/Food header in step with the rest of the app
    const wrap = name => { const orig = window[name]; if (typeof orig !== 'function') return;
      window[name] = function () { const r = orig.apply(this, arguments); repaint(); return r; }; };
    ['switchDay', 'renderTracker', 'renderActivity', 'setMode', 'renderWeeklyTracker'].forEach(wrap);
    // Meals as a timeline: a check per meal in a left gutter, joined by a dashed line.
    const origSlots = window.renderSlotSection;
    if (typeof origSlots === 'function') window.renderSlotSection = function () { const r = origSlots.apply(this, arguments); mealList(); return r; };
    window.checkAndRenderSurvivalBadge = survivalBadge;
    // Replace / Add and the old "Add a meal" sheet now open the page's own search.
    const origReplace = window.enterReplaceMode, origAdd = window.openAddMeal;
    window.enterReplaceMode = slotId => window.EBFoodLog ? EBFoodLog.focusSearch(slotId, '', { replace: true }) : origReplace && origReplace(slotId);
    window.openAddMeal = () => window.EBFoodLog ? EBFoodLog.focusSearch() : origAdd && origAdd();
    document.addEventListener('eb:profile', repaint);

    buildMini();
    buildWeekMini();
    stripEmoji(document.body);
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
      if (n.nodeType === 1) stripEmoji(n); else if (n.nodeType === 3 && EMOJI.test(n.data)) { EMOJI.lastIndex = 0; n.data = n.data.replace(EMOJI, ''); }
      EMOJI.lastIndex = 0;
    }))).observe(document.body, { childList: true, subtree: true });
    survivalBadge();
    go(location.hash.replace('#', '') || 'home', true);
  }

  // Tapping a done mark unticks it straight away; a toast offers Undo.
  function undoToast(msg, undo, ms = 5000) {
    let el = $('appUndo');
    if (!el) { el = document.createElement('div'); el.id = 'appUndo'; el.className = 'app-undo'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.innerHTML = `<span>${esc(msg)}</span><button type="button">Undo</button>`;
    el.classList.add('show');
    clearTimeout(undoToast.t); undoToast.t = setTimeout(() => el.classList.remove('show'), ms);
    el.querySelector('button').onclick = () => { el.classList.remove('show'); undo(); };
  }
  const repaintMeals = () => { ['renderSlotSection', 'renderTracker', 'renderWeeklyTracker'].forEach(fn => { try { window[fn](); } catch {} }); window.EBDayMode && EBDayMode.paint(); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-slot-unmark]'); if (!b) return;
    const card = b.closest('.slot-card'), slot = b.dataset.slotUnmark, ds = selectedDateStr();
    const name = slot ? slot.charAt(0).toUpperCase() + slot.slice(1) : 'Meal';
    if (card && card.querySelector('.wake-row')) {
      const before = (() => { try { return getWakeupItems(ds); } catch { return []; } })();
      try { setWakeupItems(ds, []); localStorage.removeItem('wakeup_checked_' + ds); } catch {}
      repaintMeals();
      return undoToast('Morning routine unticked', () => { try { setWakeupItems(ds, before); } catch {} repaintMeals(); });
    }
    const log = getSlotLog(ds), before = log[slot], wasEaten = (() => { try { return getSlotEaten(ds, slot); } catch { return false; } })();
    delete log[slot]; setSlotLog(ds, log);
    try { setSlotEaten(ds, slot, false); } catch {}
    repaintMeals();
    undoToast(`${name} unticked`, () => {
      const l = getSlotLog(ds); if (before !== undefined) l[slot] = before; setSlotLog(ds, l);
      try { if (wasEaten) setSlotEaten(ds, slot, true); } catch {}
      repaintMeals();
    });
  });

  // ⋯ menus on meal cards close when she taps anywhere else.
  document.addEventListener('click', e => {
    document.querySelectorAll('#slotSection .slot-more[open]').forEach(d => { if (!d.contains(e.target)) d.removeAttribute('open'); });
  });

  // ── Meals as one grouped list (Apple Reminders / Health "Today") ──
  // Each meal is a small section header with its rows: a circle to tick, the food,
  // calories and protein. Tap a row for details and actions; swipe left for quick ones.
  const r1n = v => Math.round((+v || 0) * 10) / 10;
  const plainName = t => String(t || '').replace(/<[^>]*>/g, '');
  const GROUP_AT = 4;   // 4 or more separate foods in a meal: offer "Group these into a meal"
  const TAGS = { worth: 'Worth it', skip: 'Skip' };
  const WHYS = { hungry: 'Hungry', craving: 'Craving', bored: 'Bored / stressed', social: 'Social', notime: 'No time' };
  // A row shows the name (two lines at most) and calories only; servings show when she opens it (Ash, 2 Jan).
  function mlRow({ done, name, lines, cal, p, sub, tick, open, swipe, x }) {
    return `<div class="ml-row-wrap">${swipe ? `<div class="ml-swipe">${swipe}</div>` : ''}
      <div class="ml-row${done && !x ? ' done' : ''}">
        <button type="button" class="ml-main" ${open || ''}><span class="ml-name">${esc(name)}</span>${(lines || []).map(l => `<span class="ml-name">${esc(l)}</span>`).join('')}</button>
        ${cal === null ? '' : `<span class="ml-cal">${Math.round(+cal || 0)} cal</span>`}
        ${x ? `<button type="button" class="ml-x" ${tick} aria-label="Remove ${esc(name)}">${EBIcons.close}</button>`
          : `<button type="button" class="ml-tick${done ? ' on' : ''}" ${tick} role="checkbox" aria-checked="${!!done}" aria-label="${done ? 'Eaten. Tap to undo' : 'Mark eaten'}">${EBIcons.tick}</button>`}
      </div></div>`;
  }
  // Regulars (Wake up, Coffee, Protein) can be hidden from her day and added back later.
  const HIDE_KEY = 'eb_hidden_slots', HIDEABLE = ['wakeup', 'coffee', 'amsnack', 'protein'];
  const hiddenSlots = () => { try { return JSON.parse(localStorage.getItem(HIDE_KEY)) || []; } catch { return []; } };
  const setHidden = a => { try { localStorage.setItem(HIDE_KEY, JSON.stringify(a)); } catch {} };
  const mlOpen = new Set();   // 'date:slot' planned meals she's opened (tap the name; not stored)
  let manageState = [];   // set by mealList: every card, and whether it's on the day (for the Manage page)
  const openPersonal = {};   // { date: [slot ids] } personal slots she opened for that day (not stored)
  // Extra cards she switched on (Coffee / chai, Protein…) carry forward to every day until she switches them off (Ash, 29 Dec).
  const CARDS_ON = 'eb_cards_on';
  const cardsOn = () => { try { const v = JSON.parse(localStorage.getItem(CARDS_ON) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  const setCardOn = (id, on) => { try { const v = new Set(cardsOn()); on ? v.add(id) : v.delete(id); localStorage.setItem(CARDS_ON, JSON.stringify([...v])); } catch {} };
  // Pre-brekkie: its own page to delete items, add her own, or hide the card.
  function preBrekkiePage() {
    const pg = document.createElement('div'); pg.className = 'fl-page pb-page'; pg.setAttribute('role', 'dialog'); pg.setAttribute('aria-modal', 'true'); pg.setAttribute('aria-label', 'Morning routine');
    document.body.appendChild(pg); document.body.classList.add('fl-page-open');
    const close = () => { pg.remove(); document.body.classList.remove('fl-page-open'); mealList(); try { renderTracker(); } catch {} };
    let q = '';
    const FL = window.EBFoodLog;
    // Search results: the same foods as Add food, each added at its usual serving.
    const resultsHTML = () => {
      if (!q.trim() || !FL || !FL.search) return '';
      const list = (FL.search(q) || []).slice(0, 8);
      if (!list.length) return `<p class="pb-empty">Nothing found for “${esc(q.trim())}”. Add it yourself below.</p>`;
      return `<ul class="pb-list pb-results">${list.map(f => { const u = FL.defaultUnit(f), a = FL.defaultAmt(u), t = FL.totals(f, a, u);
        return `<li><span><b>${esc(f.n)}</b><small>${esc(FL.qtyLabel(f, a, u))} · ${t.cal} cal</small></span><button type="button" class="pb-addbtn" data-pb-pick="${esc(f.id)}" aria-label="Add ${esc(f.n)}">+ Add</button></li>`; }).join('')}</ul>`;
    };
    const paint = (err = '') => {
      const live = WAKEUP_ITEMS;   // every usual item, ticked when it's part of my morning routine (unticked ones stay, to tick back)
      pg.innerHTML = `<div class="flp-head"><button type="button" class="flp-back" data-pb="back" aria-label="Back"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><b>Morning routine</b></div>
        <label class="fl-search pb-search"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
          <input type="search" data-pb-q placeholder="Search food, e.g. soaked almonds" value="${esc(q)}" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Search food"></label>
        <div data-pb-results>${resultsHTML()}</div>
        <button type="button" class="eb-link pb-own-link" data-pb="new">Can’t find it? Add a new food</button>
        <p class="app-card-label pb-add-label">My morning routine</p>
        ${live.length ? `<ul class="pb-list">${live.map(it => `<li><span><b>${esc(it.name)}</b><small>${esc(it.unit || '')}${it.unit ? ' · ' : ''}${Math.round(it.cal)} cal</small></span><button type="button" class="app-tick${it.off ? '' : ' on'}" data-pb-del="${esc(it.id)}" role="checkbox" aria-checked="${!it.off}" aria-label="${esc(it.name)} in my morning routine">${EBIcons.tick}</button></li>`).join('')}</ul>`
          : `<p class="pb-empty">Nothing here yet. Search above or add your own.</p>`}
        <button type="button" class="eb-link pb-hide" data-pb="hide">Hide Morning routine from my day</button>`;
    };
    // Step 2 for Pre-brekkie: the same amount drawer as everywhere, then it joins her list.
    const askAmount = f => FL.pickAmount(f, { meal: false, cta: 'Add to Morning routine', onDone: (f, amt, unit, t) => {
      WAKEUP_ITEMS.push({ id: 'pb-' + Date.now(), name: f.n, unit: FL.qtyLabel(f, amt, unit), cal: t.cal, p: t.p || 0, c: t.c || 0, f: t.f || 0, fib: t.fib || 0 });
      saveWakeupList(); q = ''; if (pg.isConnected) paint();
      undoToast(`${f.n} added`, () => { WAKEUP_ITEMS.pop(); saveWakeupList(); if (pg.isConnected) paint(); else mealList(); });
    } });
    pg.addEventListener('input', e => {
      if (!e.target.matches('[data-pb-q]')) return;
      q = e.target.value; const r = pg.querySelector('[data-pb-results]'); if (r) r.innerHTML = resultsHTML();
    });
    pg.addEventListener('click', e => {
      const pick = e.target.closest('[data-pb-pick]');
      if (pick && FL) { const f = FL.food(pick.dataset.pbPick); if (f) askAmount(f); return; }
      if (e.target.closest('[data-pb="new"]') && FL) return FL.newFood({ name: q.trim() }, askAmount);
      const del = e.target.closest('[data-pb-del]');
      if (del) {
        const it = WAKEUP_ITEMS.find(x => x.id === del.dataset.pbDel); if (!it) return;
        it.off = !it.off; saveWakeupList(); paint();   // tick on / off: off items leave the card but stay here
        return;
      }
      const b = e.target.closest('[data-pb]'); if (!b) return;
      if (b.dataset.pb === 'back') return close();
      if (b.dataset.pb === 'hide') { close(); setHidden([...new Set([...hiddenSlots(), 'wakeup'])]); mealList(); return undoToast('Morning routine hidden', () => { setHidden(hiddenSlots().filter(x => x !== 'wakeup')); mealList(); }); }
      if (b.dataset.pb === 'add') {
        const v = k => (pg.querySelector(`[data-pb-f="${k}"]`).value || '').trim();
        const name = v('name'), cal = parseFloat(v('cal'));
        if (!name) return paint('Give it a name.');
        if (!(cal >= 0)) return paint('Add the calories, or your best guess.');
        WAKEUP_ITEMS.push({ id: 'pb-' + Date.now(), name, unit: v('unit'), cal: Math.round(cal), p: parseFloat(v('p')) || 0, c: 0, f: 0, fib: 0 });
        saveWakeupList(); paint();
      }
    });
    paint();
  }
  function slotEdit(slotId) {
    if (slotId === 'wakeup') return preBrekkiePage();
    let ds; try { ds = selectedDateStr(); } catch { return; }
    const slot = (isPMSMode() ? PMS_MEAL_SLOTS : MEAL_SLOTS).find(s => s.id === slotId); if (!slot) return;
    const ov = document.createElement('div'); ov.className = 'eb-cal-overlay app-sheet-overlay';
    ov.innerHTML = `<div class="eb-cal app-sheet ml-info" role="dialog" aria-modal="true" aria-label="${esc(slot.name)}">
      <div class="app-sheet-head"><b>${esc(slot.name)}</b><button type="button" class="eb-icon-btn" data-sheet-close aria-label="Close">${ICONS.close}</button></div>
      <p class="app-muted">${BUILDERS[slotId] ? 'Change what you usually have, or hide it if it isn’t part of your day.' : 'Hide it if it isn’t part of your day.'} You can add it back at the bottom of your meals.</p>
      <div class="ml-info-acts">${BUILDERS[slotId] ? `<button type="button" data-se="edit">Change what I usually have</button>` : ''}<button type="button" class="del" data-se="hide">Hide ${esc(slot.name)}</button></div></div>`;
    document.body.appendChild(ov);
    const close = () => ov.remove();
    ov.addEventListener('click', e => {
      if (e.target === ov || e.target.closest('[data-sheet-close]')) return close();
      const a = e.target.closest('[data-se]'); if (!a) return; close();
      if (a.dataset.se === 'edit') return openBuilder(slotId, ds);
      setHidden([...new Set([...hiddenSlots(), slotId])]); mealList();
      undoToast(`${slot.name} hidden`, () => { setHidden(hiddenSlots().filter(x => x !== slotId)); mealList(); });
    });
  }
  // Meals: each meal is its own card (design/system.css, DESIGN_SYSTEM §5), one row with a bare icon,
  // the dish, a grey line ("Lunch · 1–2pm · 267 cal") and a checkbox on the right.
  // Tapping a row opens its sheet: "Ate part of this", "Replace / Add", each food, Repeat / Build.
  const slotWhen = sl => sl.time && sl.time !== 'Anytime' ? ` · ${esc(sl.time)}` : '';
  const slotIco = sl => sl.id === 'snack' ? EBIcons.cookie : EBIcons.bowl;
  function mlPlanRow({ slot, title, cal, about, done, tick, open, extra = '' }) {
    const calTxt = cal == null ? '' : ` · ${about ? 'about ' : ''}${Math.round(+cal || 0).toLocaleString()} cal`;
    return `<div class="app-plan-row ml-prow${done ? ' is-done' : ''}" data-slot="${slot.id}">
        <button type="button" class="ml-open" ${open}><span class="app-plan-ico" aria-hidden="true">${slotIco(slot)}</span>
          <span class="app-plan-text"><b>${title}</b><small>${esc(slot.name)}${slotWhen(slot)}${calTxt}</small></span></button>${tick}</div>${extra}`;
  }
  let mlToday = true;   // Nutrition: ticks only on today
  const mlTick = (attr, on, label) => !mlToday ? '' : `<button type="button" class="app-tick${on ? ' on' : ''}" ${attr} role="checkbox" aria-checked="${!!on}" aria-label="${label}">${EBIcons.tick}</button>`;
  const mlChev = (attr, label) => `<button type="button" class="eb-icon-btn ml-go" ${attr} aria-label="${label}">${EBIcons.chevron}</button>`;
  function mealList() {
    const el = $('slotSection'); if (!el) return;
    let ds; try { ds = selectedDateStr(); } catch { return; }
    mlToday = ds === dateToStr(new Date());
    // Section heading above the meal cards ("Meals" on any day that isn't today).
    let mh = $('mealsHead');
    if (!mh) { mh = document.createElement('div'); mh.id = 'mealsHead'; mh.className = 'app-list-head'; mh.innerHTML = '<h2 class="app-list-title"></h2>';
      mh.addEventListener('click', e => { if (e.target.closest('[data-ml-addslot]')) managePage(); }); }
    // Order (Ash, 28 Dec): calendar → the Eaten bar (like Home and Fitness) → search → "Today's meals" + Manage → the meal cards.
    // The heading and the cards share one block, 12px apart, so the heading reads as theirs.
    let blk = $('mealsBlock');
    if (!blk) { blk = document.createElement('div'); blk.id = 'mealsBlock'; el.before(blk); }
    if (blk.firstElementChild !== mh) blk.prepend(mh);
    if (el.parentElement !== blk) blk.appendChild(el);
    const trk = $('tracker') && ($('tracker').closest('.app-modecard') || $('tracker'));
    const st = $('dayModeTop'), prev = blk.previousElementSibling;
    if (st && prev !== st && !(prev && prev.id === 'dayModeBody' && prev.previousElementSibling === st)) blk.before(st);
    const tb = $('modeToggleBar'), tbOn = tb && tb.parentElement && tb.parentElement.id === 'pageFood';
    const beforeSt = st && (tbOn && st.previousElementSibling === tb ? tb.previousElementSibling : st.previousElementSibling);
    if (trk && st && beforeSt !== trk) st.before(trk);
    if (tbOn && st && st.previousElementSibling !== tb) st.before(tb);   // Eaten card → Normal / PMS → search
    // "Today's meals" (or "Meals" on another day).
    mh.hidden = false;
    const mhT = mh.querySelector('.app-list-title'), mhText = mlToday ? 'Today’s meals' : 'Meals';
    if (mhT && mhT.textContent !== mhText) mhT.textContent = mhText;
    const log = getSlotLog(ds), pms = isPMSMode(), all = pms ? PMS_MEAL_SLOTS : MEAL_SLOTS;
    const hidden = hiddenSlots();
    // Log and Guide days: only the meals she's logged something in, as the same cards (no planned meals).
    const view = window.EBDayMode ? EBDayMode.modeFor(ds) : 'plan', onlyLogged = view !== 'plan';
    const logged = id => Array.isArray(log[id]) ? log[id] : log[id] ? [log[id]] : [];
    const hasItems = s => s.fixed ? getWakeupItems(ds).length > 0 || logged(s.id).length > 0 : logged(s.id).length > 0;
    // Personal slots (Pre-brekkie, Coffee, Protein shake) only show on a day they hold something,
    // or after she taps "+ Coffee" etc. for that day. Breakfast, Lunch, Snack and Dinner always show.
    const personalOn = s => s.id === 'amsnack' ? hasItems(s) : !HIDEABLE.includes(s.id) || hasItems(s) || (openPersonal[ds] || []).includes(s.id) || cardsOn().includes(s.id)
      || (!onlyLogged && !!s.defaultMeal && !!getEffectiveDefaultMeal(s, currentDay, pms));   // a plan meal for it (Ash's own plan: Wake up, Workout)
    const guide = view === 'guide';
    const opened = s => (openPersonal[ds] || []).includes(s.id) || cardsOn().includes(s.id);
    // Guide days: Breakfast, Lunch, Snack and Dinner are the Guide meal cards (below), so only the extras she adds show here.
    const GUIDE_MAIN = ['breakfast', 'lunch', 'snack', 'dinner'];
    const slots = all.filter(s => !hidden.includes(s.id) && (!onlyLogged || hasItems(s) || (guide && opened(s))) && personalOn(s) && !(guide && GUIDE_MAIN.includes(s.id)));
    // "Eat next": the first main meal she hasn't ticked, shown on its own above the rest of the day.
    const isMain = s => !s.fixed && !BUILDERS[s.id] && s.defaultMeal;
    const nextSlot = ds >= dateToStr(new Date()) ? all.find(s => isMain(s) && !hidden.includes(s.id) && !logged(s.id).length) : null;
    const secs = slots.map(slot => {
      const edit = '';   // no pencil on the cards (Ash, 28 Dec): Manage, and "Edit my morning routine" in it, do its job
      // Chip shows the meal name only (no time). The regulars show Edit instead of a calorie number.
      const mIco = EBIcons['meal' + slot.id.charAt(0).toUpperCase() + slot.id.slice(1)];
      // A plan meal's own numbers (Ash's plan, e.g. Morning routine) show like the other plan cards, with the pencil after them.
      let numsFirst = false;
      const head = (right, withEdit) => `<p class="ml-head"><span>${mIco ? `<i class="ml-head-ico" aria-hidden="true">${mIco}</i>` : ''}${esc(slot.name)}</span>${withEdit === 'noEdit' ? (right ? `<em>${right}</em>` : '') : numsFirst && right ? `<em>${right}</em>${edit}` : `${right && !edit ? `<em>${right}</em>` : ''}${edit}`}</p>`;   // Pre-brekkie: its total, no pencil (Ash, 27 Dec)
      // Wake up: tick each item
      const prePlanned = slot.fixed && slot.defaultMeal && !getWakeupItems(ds).length && !onlyLogged && getEffectiveDefaultMeal(slot, currentDay, pms);
      if (slot.fixed && !prePlanned) {
        const picked = getWakeupItems(ds);
        // Total for Pre-brekkie: the ticked usual items plus anything added from search, shown beside Edit.
        const wakeCal = Math.round((wakeupTotals(ds).cal || 0) + logged(slot.id).reduce((a, m) => a + (+m.cal || 0), 0));
        return `<section class="ml-sec" data-slot="${slot.id}">${head(`<b>${wakeCal.toLocaleString()} cal</b>`, 'noEdit')}<div class="ml-group">${WAKEUP_ITEMS.filter(it => !it.off && (!onlyLogged || guide || getWakeupItems(ds).includes(it.id))).map(it =>
          mlRow({ done: picked.includes(it.id), name: it.name, cal: it.cal, p: it.p, sub: esc(it.unit), tick: `data-ml-wake="${it.id}"` })).join('')}${
          // Food logged into Pre-brekkie from search sits under the usual items.
          logged(slot.id).map((m, i) => mlRow({ done: true, x: view === 'log', name: plainName(m.name), cal: m.cal, p: m.p, sub: m.qty ? esc(plainName(m.qty)) : '',
            tick: `data-ml-del="${slot.id}:${i}"`, open: `data-ml-edit="${slot.id}:${i}" aria-haspopup="dialog"`,
            swipe: `<button type="button" class="del" data-ml-del="${slot.id}:${i}">Delete</button>` })).join('')}<div class="ml-acts ml-acts-one"><button type="button" data-ml-add="${slot.id}">+ Add food</button></div></div></section>`;
      }
      let items = log[slot.id]; items = !items ? [] : Array.isArray(items) ? items : [items];
      // Ash's own plan (myplan.js): the header shows that meal's own calories and protein, not the app's per-meal target.
      const own = window.EBOwnPlan && EBOwnPlan.isOn() && slot.defaultMeal ? getEffectiveDefaultMeal(slot, currentDay, pms) : null;
      numsFirst = !!(own && own.ownPlan && own.cal > 0);
      // Heading: calories only, like the Eaten bar; the protein is in the open details (Ash, 28 Dec).
      const target = own && own.ownPlan ? (own.cal > 0 ? `~${Math.round(own.cal)} cal` : '')
        : slot.targetCal ? `~${Math.round(slot.targetCal)} cal` : '';
      const protein = own && own.ownPlan ? (own.cal > 0 ? Math.round(own.p) : 0) : Math.round(slot.targetP || 0);
      // What's in a planned meal, its macros and "Rich in": shown in the card when it's open, before and after it's ticked (Ash, 28 Dec).
      const planMore = d => {
        const what = d.qty ? String(d.qty).replace(/<br\s*\/?>/g, ' · ') : (d.items ? d.items.map(it => it.n).join(' · ') : '');
        if (what) return `<div class="ml-more">${what ? `<p class="ml-more-what">${esc(plainName(what)).split(' · ').join('<br>')}</p>` : ''}${(() => {   // all the macros, one line, below what's in it (Ash, 28 Dec)
          const n = v => v == null || v === '' ? null : Math.round(+v);
          const m = [[n(d.p) ?? (protein || null), 'protein'], [n(d.c), 'carbs'], [n(d.f), 'fat'], [n(d.fib), 'fibre']].filter(([v]) => v != null);
          return m.length ? `<p class="ml-more-what">~${m.map(([v, k]) => `${v} g ${k}`).join(' · ')}</p>` : '';
        })()}${(() => {   // "Rich in …" from the ingredients (richin.js, sourced)
          const rich = window.EBRichIn ? EBRichIn([d.name, what].join(' ')) : [];
          return rich.length ? `<p class="ml-more-what">Rich in ${rich.join(', ')}</p>` : '';
        })()}
          <div class="ml-more-acts">${d.items && d.items.length > 1 ? `<button type="button" class="app-link-btn" data-ml-part="${slot.id}">Ate part of this</button>` : ''}<button type="button" class="app-link-btn" data-ml-replace="${slot.id}">Replace / Add</button></div></div>`;
        return '';
      };
      const rows = [];
      const planned = !onlyLogged && !items.length && slot.defaultMeal && !replaceModeSlots.has(slot.id);
      if (planned) {
        const d = getEffectiveDefaultMeal(slot, currentDay, pms);
        // Ash's own plan: the card heading already shows this meal's calories, so the row shows the portions instead.
        // Morning routine from her plan: each line (water, before, during) shown in full, in white; nothing hidden.
        const preLines = slot.id === 'wakeup' && d && d.ownPlan && d.items && d.items.length ? [plainName(d.name)] : null;   // one line: the meal's name
        if (d && preLines) rows.push(mlRow({ done: false, name: preLines[0], lines: preLines.slice(1), cal: null, sub: '', tick: `data-ml-accept="${slot.id}"`,
          swipe: `${d.items.length > 1 ? `<button type="button" data-ml-part="${slot.id}">Ate part</button>` : ''}<button type="button" class="alt" data-ml-replace="${slot.id}">Replace</button>` }));
        else if (d) rows.push(mlRow({ done: false, name: plainName(d.name), cal: d.ownPlan ? null : d.cal, p: d.p, sub: '', tick: `data-ml-accept="${slot.id}"`, open: `data-ml-info="${slot.id}:plan"${d.qty || (d.items && d.items.length) ? ` aria-expanded="${mlOpen.has(ds + ':' + slot.id)}"` : ''}`,
          swipe: `${d.items ? `<button type="button" data-ml-part="${slot.id}">Ate part</button>` : ''}<button type="button" class="alt" data-ml-replace="${slot.id}">Replace</button>` }));
        // Open: what's in it and the meal's actions, right in the card (no sheet). A meal that's only its name has nothing to open.
        if (d && !preLines && mlOpen.has(ds + ':' + slot.id)) rows.push(planMore(d));
        // Same placement as the original cards: quiet actions along the bottom
        // No action links on the card: tapping the meal opens its sheet (Ate part of this, Replace / Add).
        if (d && d.items && partialMode.has(slot.id)) {
          const skipped = partialSkips[slot.id] || [], kept = d.items.filter((_, i) => !skipped.includes(i));
          const eff = kept.reduce((a, it) => a + (it.cal || 0), 0);
          rows.push(`<div class="ml-partial"><p>Tap what you skipped</p><div class="ml-partial-items">${d.items.map((it, i) =>
            `<button type="button" class="${skipped.includes(i) ? 'skipped' : ''}" onclick="togglePartialItem('${slot.id}', ${i})">${esc(String(it.n).replace(/\s*\([^)]*\)\s*$/, ''))} <small>${it.cal} cal</small></button>`).join('')}</div>
            <div class="ml-partial-acts"><button type="button" class="eb-link" onclick="togglePartialMode('${slot.id}')">Cancel</button>
            <button type="button" class="eb-btn primary" onclick="logPartial('${slot.id}', '${ds}')">${kept.length ? `Log ${Math.round(eff)} cal` : 'Skipped it all'}</button></div></div>`);
        }
      }
      const plannedOnly = items.length && slot.defaultMeal && isPlannedOnly(slot, ds);
      // Ticked planned meal keeps its chevron and details, so the card looks the same before and after (Ash, 28 Dec).
      const pd = plannedOnly ? getEffectiveDefaultMeal(slot, currentDay, pms) : null;
      const pdOpens = !!(pd && (pd.qty || (pd.items && pd.items.length)) && !(slot.id === 'wakeup' && pd.ownPlan));
      // A saved meal is one row (its foods open in a sheet); long lists of separate foods offer to group.
      const isMeal = m => !!(m && Array.isArray(m.parts) && m.parts.length);
      // Coffee / Protein: the chip already says what it is, so what's in it becomes the name (wraps to 2 lines).
      const built = m => BUILDERS[slot.id] && m.qty;
      items.forEach((m, i) => rows.push(mlRow({ done: true, x: view === 'log' && !plannedOnly, name: plainName(built(m) ? m.qty : m.name), cal: m.cal, p: m.p,
        sub: plannedOnly ? '' : isMeal(m) ? `${m.parts.length} foods · ${Math.round(+m.p || 0)} g protein`
          : `${m.qty && !built(m) ? esc(plainName(m.qty)) : ''}${m.tag && TAGS[m.tag] ? ` <em class="ml-tag ml-tag-${m.tag}">${TAGS[m.tag]}</em>` : ''}`,
        tick: plannedOnly ? `data-ml-unplan="${slot.id}"` : `data-ml-del="${slot.id}:${i}"`,
        open: plannedOnly && pdOpens ? `data-ml-info="${slot.id}:plan" aria-expanded="${mlOpen.has(ds + ':' + slot.id)}"` : isMeal(m) && !plannedOnly ? `data-ml-meal="${slot.id}:${i}" aria-haspopup="dialog"` : `data-ml-edit="${slot.id}:${i}" aria-haspopup="dialog"`, swipe: `<button type="button" class="alt" data-ml-replace="${slot.id}">Replace</button><button type="button" class="del" ${plannedOnly ? `data-ml-unplan="${slot.id}"` : `data-ml-del="${slot.id}:${i}"`}>${plannedOnly ? 'Undo' : 'Delete'}</button>` })));
      if (plannedOnly && pdOpens && mlOpen.has(ds + ':' + slot.id)) rows.push(planMore(pd));
      if (!plannedOnly && !BUILDERS[slot.id] && items.filter(m => !isMeal(m)).length >= GROUP_AT)
        rows.push(`<button type="button" class="ml-group-btn" data-ml-group="${slot.id}">Group these into a meal</button>`);
      // Coffee / protein: build from parts
      if (BUILDERS[slot.id]) {
        const lastT = typeof lastBuildCal === 'function' ? lastBuildCal(slot.id) : 0;
        // Repeat on the left, Build on the right: one row, easy to reach
        rows.push(`<div class="ml-acts${lastT > 0 ? '' : ' ml-acts-one'}">${lastT > 0 ? `<button type="button" class="ml-repeat" onclick="repeatLastBuild('${slot.id}', '${ds}')">↻ Repeat · ${lastT} cal</button>` : ''}<button type="button" class="ml-build" onclick="openBuilder('${slot.id}', '${ds}')">+ ${slot.id === 'protein' ? 'Build shake' : 'Make your coffee'}</button></div>`);
      } else if (planned) {
        /* planned card already offers "Replace / Add" along the bottom */
      } else if (plannedOnly) {
        // Ticked planned meal: the same buttons as before it was ticked.
        const d = getEffectiveDefaultMeal(slot, currentDay, pms);
        // No action links here either: the meal's sheet has them.
        if (d && d.items && partialMode.has(slot.id)) {
          const skipped = partialSkips[slot.id] || [], kept = d.items.filter((_, i) => !skipped.includes(i));
          const eff = kept.reduce((a, it) => a + (it.cal || 0), 0);
          rows.push(`<div class="ml-partial"><p>Tap what you skipped</p><div class="ml-partial-items">${d.items.map((it, i) =>
            `<button type="button" class="${skipped.includes(i) ? 'skipped' : ''}" onclick="togglePartialItem('${slot.id}', ${i})">${esc(String(it.n).replace(/\s*\([^)]*\)\s*$/, ''))} <small>${it.cal} cal</small></button>`).join('')}</div>
            <div class="ml-partial-acts"><button type="button" class="eb-link" onclick="togglePartialMode('${slot.id}')">Cancel</button>
            <button type="button" class="eb-btn primary" onclick="logPartial('${slot.id}', '${ds}')">${kept.length ? `Log ${Math.round(eff)} cal` : 'Skipped it all'}</button></div></div>`);
        }
      } else if (!onlyLogged && items.length && slot.defaultMeal && !plannedOnly) {
        // Swapped for something else: go back to the plan on the left, add more on the right
        rows.push(`<div class="ml-acts"><button type="button" data-ml-restore="${slot.id}" aria-label="Back to planned meal">↺ Reset</button><button type="button" data-ml-add="${slot.id}">+ Add food</button></div>`);
      } else rows.push(`<div class="ml-acts ml-acts-one"><button type="button" data-ml-add="${slot.id}">+ Add food</button></div>`);
      // Header: what this meal adds up to (kcal and protein), or its target before anything's logged.
      const eaten = items.reduce((a, m) => a + (+m.cal || 0), 0), prot = items.reduce((a, m) => a + (+m.p || 0), 0);
      const isNext = !onlyLogged && nextSlot && slot.id === nextSlot.id;
      // Log days: a logged meal is just logged, so no card is greyed out as finished.
      const fin = items.length && view !== 'log';
      // A chevron at the end of the heading on cards that open, the same spot on every card (Ash, 28 Dec).
      const openRow = rows.join('').match(/data-ml-info="([^"]+:plan)"[^>]*aria-expanded="(true|false)"/);
      const chev = openRow ? `<button type="button" class="ml-chev" data-ml-info="${openRow[1]}" aria-expanded="${openRow[2]}" aria-label="${openRow[2] === 'true' ? 'Hide' : 'Show'} details">${EBIcons.chevronDown}</button>` : '';
      return `<section class="ml-sec${fin && !plannedOnly ? ' done' : ''}${fin ? ' is-finished' : ''}${isNext ? ' ml-next' : ''}" data-slot="${slot.id}">${(h => chev ? h.replace(/<\/p>$/, chev + '</p>') : h)(head(items.length && !plannedOnly ? `<b>${Math.round(eaten).toLocaleString()} kcal</b> · ${Math.round(prot)} g protein` : target))}<div class="ml-group">${rows.join('')}</div></section>`;
    });
    // Log days: no planned dish, so "Eat next" is the meal's target and a way to add what she ate.
    const logNext = view === 'log' && nextSlot ? `<section class="ml-sec ml-next" data-slot="${nextSlot.id}">
        <div class="ml-group"><div class="ml-target"><b>${esc(nextSlot.name)} · about ${Math.round(nextSlot.targetCal || 0).toLocaleString()} cal${nextSlot.targetP ? `, ${Math.round(nextSlot.targetP)} g protein` : ''}</b></div>
        <div class="ml-acts ml-acts-one"><button type="button" data-ml-add="${nextSlot.id}">+ Add what you ate</button></div></div></section>` : '';
    // Cards keep their order (Breakfast → Dinner) when one is finished; nothing moves to the top.
    // Log days show only what's logged: no "eat next" card.
    const lead = view === 'log' ? '' : logNext;
    // A quiet note between Lunch and Snack on plan days, so the details aren't a hidden feature (Ash, 28 Dec).
    const html = secs.join('');
    const back = all.filter(s => (hidden.includes(s.id) || !personalOn(s)) && !(guide && !HIDEABLE.includes(s.id)));
    // Guide days: one card per meal (3 = breakfast, lunch, dinner; 4 adds a snack; 5 adds two), each with its
    // calorie range and a tick. Food logged into that meal from search sits on the same card.
    const guideSecs = !guide || !window.EBDayMode ? '' : (() => {
      const meals = EBDayMode.guideMeals(ds), size = EBDayMode.guideSize(ds), five = meals.length === 5;
      const slotOf = n => /breakfast/i.test(n) ? 'breakfast' : /lunch/i.test(n) ? 'lunch' : /dinner/i.test(n) ? 'dinner' : 'snack';
      return meals.map((m, i) => {
        const sid = slotOf(m.name), am = /morning snack/i.test(m.name);
        // Five meals: both snacks log into Snack; foods added from "Morning snack" carry part: 'am'.
        const items = logged(sid).map((it, k) => [it, k]).filter(([it]) => sid !== 'snack' || !five || (am ? it.part === 'am' : it.part !== 'am'));
        const ico = EBIcons['meal' + sid.charAt(0).toUpperCase() + sid.slice(1)];
        const n = EBDayMode.guideNote(m);
        const eaten = items.reduce((a, [it]) => a + (+it.cal || 0), 0);
        // Once she's added food: just what she's eaten here. Before that: the meal's range.
        const right = items.length ? `<b>${Math.round(eaten).toLocaleString()} cal</b>` : `${m.lo}–${m.hi} cal`;
        const note = `<div class="ml-guide"><b>${esc(size(m, i))} · ${esc(n.aim)}</b><p>${esc(n.why)}</p><p>${esc(n.plate)}</p><p>Try: ${esc(n.ideas.map((t, j) => j ? t.charAt(0).toLowerCase() + t.slice(1) : t).join(', '))}.</p></div>`;
        const rows = items.map(([it, k]) => mlRow({ done: true, x: true, name: plainName(it.name), cal: it.cal, p: it.p, sub: it.qty ? esc(plainName(it.qty)) : '',
          tick: `data-ml-del="${sid}:${k}"`, open: `data-ml-edit="${sid}:${k}" aria-haspopup="dialog"` }));
        return `<section class="ml-sec" data-slot="${sid}"><p class="ml-head"><span>${ico ? `<i class="ml-head-ico" aria-hidden="true">${ico}</i>` : ''}${esc((n => String(n || '').replace(/^(morning|evening) snack$/i, 'Snack'))(m.name))}</span><em>${right}</em></p><div class="ml-group">${items.length ? '' : note}${rows.join('')}<div class="ml-acts ml-acts-one"><button type="button" data-ml-add="${sid}"${am && five ? ' data-guide-part="am"' : ''}>+ Add food</button></div></div></section>`;
      }).join('');
    })();
    // "Manage" beside "Today's meals" (no row of chips): it lists Morning routine, Coffee / chai, Morning snack, Protein, and any she hid.
    // soft: an extra that's only on because she switched it on for this day (nothing in it, no plan meal): unticking just takes it off this day.
    // One snack only (Ash, 2 Jan): the old second snack is never offered in Manage.
    manageState = all.filter(s => s.id !== 'amsnack').map(s => ({ id: s.id, name: s.name, time: s.time, on: !hidden.includes(s.id) && personalOn(s),
      soft: HIDEABLE.includes(s.id) && opened(s) && !hasItems(s) && !(!onlyLogged && s.defaultMeal && getEffectiveDefaultMeal(s, currentDay, pms)) }));
    let addBtn = mh.querySelector('[data-ml-addslot]');
    if (!addBtn) { addBtn = document.createElement('button'); addBtn.type = 'button'; addBtn.className = 'app-link-btn'; addBtn.dataset.mlAddslot = ''; addBtn.setAttribute('aria-haspopup', 'dialog');
      addBtn.innerHTML = `${EBIcons.sliders.replace('class="eb-ico"', 'class="eb-ico cta-ico"')}Manage`; mh.appendChild(addBtn); }
    addBtn.hidden = onlyLogged && !guide;
    // Log days with nothing logged: one button to start. Craving and wrap-up wait until a meal is logged.
    const empty = '';   // no empty state: the search bar right above says how to log
    const pf = $('pageFood'); if (pf) pf.toggleAttribute('data-log-empty', !!empty);
    el.innerHTML = `<div class="ml">${lead}${lead ? '' : empty}${guide ? html + guideSecs : html}${reviewHTML(ds)}</div>`;
  }
  // A meal's sheet: each food (tap to edit), and what she can do with the meal.
  let openSheetSlot = null;
  function slotSheet(slotId) {
    let ds; try { ds = selectedDateStr(); } catch { return; }
    const slot = (isPMSMode() ? PMS_MEAL_SLOTS : MEAL_SLOTS).find(s => s.id === slotId); if (!slot) return;
    const log = getSlotLog(ds), items = Array.isArray(log[slotId]) ? log[slotId] : log[slotId] ? [log[slotId]] : [];
    const view = window.EBDayMode ? EBDayMode.modeFor(ds) : 'plan';
    const plannedOnly = items.length && slot.defaultMeal && isPlannedOnly(slot, ds);
    const row = (attr, title, sub, right = `<span class="cyc-chev">${EBIcons.chevron}</span>`) => `<button type="button" class="app-food-row" ${attr}><span><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${right}</button>`;
    let list = '';
    if (slot.fixed) {
      const picked = getWakeupItems(ds);
      list += WAKEUP_ITEMS.filter(it => !it.off).map(it => `<div class="app-food-row ml-sheet-item"><span><b>${esc(it.name)}</b><small>${esc(it.unit || '')}${it.unit ? ' · ' : ''}${Math.round(it.cal)} cal</small></span>${mlTick(`data-ml-wake="${it.id}"`, picked.includes(it.id), `${esc(it.name)}${picked.includes(it.id) ? ' eaten. Tap to undo' : ''}`)}</div>`).join('');
    }
    list += items.map((m, i) => row(`data-ml-edit="${slotId}:${i}" aria-haspopup="dialog"`, esc(plainName(BUILDERS[slotId] && m.qty ? m.qty : m.name)), `${m.qty && !BUILDERS[slotId] ? esc(plainName(m.qty)) + ' · ' : ''}${Math.round(+m.cal || 0)} cal`)).join('');
    const lastT = BUILDERS[slotId] && typeof lastBuildCal === 'function' ? lastBuildCal(slotId) : 0;
    const acts = [
      lastT > 0 && row(`data-ml-repeat="${slotId}"`, 'Repeat last one', `${lastT} cal`, ''),
      BUILDERS[slotId] && row(`data-ml-build="${slotId}"`, slotId === 'coffee' ? 'Make your coffee' : `Build your ${esc(slot.name.toLowerCase())}`, ''),
      !BUILDERS[slotId] && row(`data-ml-add="${slotId}"`, 'Add food', 'Search and add what you ate'),
      view === 'plan' && items.length && slot.defaultMeal && !plannedOnly && row(`data-ml-restore="${slotId}"`, 'Back to planned meal', '', ''),
      HIDEABLE.includes(slotId) && row(`data-ml-slotedit="${slotId}"`, `Edit ${esc(slot.name)}`, slot.fixed ? 'Your usual items, or hide it' : 'Hide it from your day')
    ].filter(Boolean).join('');
    document.querySelector('.ml-sheet-ov')?.remove();
    openSheetSlot = slotId;
    const ov = document.createElement('div'); ov.className = 'eb-cal-overlay app-sheet-overlay ml-sheet-ov';
    ov.innerHTML = `<div class="eb-cal app-sheet ml-sheet" role="dialog" aria-modal="true" aria-label="${esc(slot.name)}">
      <div class="app-sheet-head"><b>${esc(slot.name)}</b><button type="button" class="eb-icon-btn" data-sheet-close aria-label="Close">${ICONS.close}</button></div>
      ${list ? `<div class="app-food-rows">${list}</div>` : ''}<div class="app-food-rows">${acts}</div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-sheet-close]')) closeSlotSheet(); });
  }
  function closeSlotSheet() { openSheetSlot = null; document.querySelector('.ml-sheet-ov')?.remove(); }
  // "Manage": a full page listing every meal card, each with a checkbox for whether it's on her day (Ash, 28 Dec).
  // Ticking an extra (Coffee / chai, Protein…) adds it to this day; unticking any card hides it until she ticks it again.
  function managePage() {
    let ds; try { ds = selectedDateStr(); } catch { return; }
    const pg = document.createElement('div'); pg.className = 'fl-page pb-page'; pg.setAttribute('role', 'dialog'); pg.setAttribute('aria-modal', 'true'); pg.setAttribute('aria-label', 'Manage meals');
    document.body.appendChild(pg); document.body.classList.add('fl-page-open');
    const close = () => { pg.remove(); document.body.classList.remove('fl-page-open'); mealList(); };
    const paint = () => {
      pg.innerHTML = `<div class="flp-head"><button type="button" class="flp-back" data-mg="back" aria-label="Back"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><b>Manage meals</b></div>
        <ul class="pb-list">${manageState.map(c => `<li><span><b>${esc(c.name)}</b>${c.time ? `<small>${esc(c.time)}</small>` : ''}</span><div class="mg-acts">${c.id === 'wakeup' ? `<button type="button" class="app-link-btn" data-mg="routine" aria-label="Edit morning routine">Edit</button>` : ''}<button type="button" class="app-tick${c.on ? ' on' : ''}" data-mg-tick="${c.id}" role="checkbox" aria-checked="${c.on}" aria-label="Show ${esc(c.name)} on my day">${EBIcons.tick}</button></div></li>`).join('')}</ul>`;
    };
    pg.addEventListener('click', e => {
      const t = e.target.closest('[data-mg-tick]');
      if (t) {
        const id = t.dataset.mgTick, c = manageState.find(x => x.id === id); if (!c) return;
        if (c.on) { if (!c.soft) setHidden([...new Set([...hiddenSlots(), id])]); openPersonal[ds] = (openPersonal[ds] || []).filter(x => x !== id); setCardOn(id, false); }
        else { setHidden(hiddenSlots().filter(x => x !== id)); if (HIDEABLE.includes(id)) { openPersonal[ds] = [...new Set([...(openPersonal[ds] || []), id])]; setCardOn(id, true); } }
        mealList(); return paint();   // mealList refreshes manageState
      }
      const b = e.target.closest('[data-mg]'); if (!b) return;
      if (b.dataset.mg === 'back') return close();
      if (b.dataset.mg === 'routine') { close(); return preBrekkiePage(); }   // Morning routine's usual items
    });
    paint();
  }
  // Details sheet for a meal row (what's in it + actions)
  function mealInfo(key) {
    const [slotId, which] = key.split(':'); let ds; try { ds = selectedDateStr(); } catch { return; }
    const pms = isPMSMode(), slot = (pms ? PMS_MEAL_SLOTS : MEAL_SLOTS).find(s => s.id === slotId); if (!slot) return;
    const log = getSlotLog(ds); let items = log[slotId]; items = !items ? [] : Array.isArray(items) ? items : [items];
    const isPlan = which === 'plan', m = isPlan ? getEffectiveDefaultMeal(slot, currentDay, pms) : items[+which]; if (!m) return;
    const plannedOnly = !isPlan && slot.defaultMeal && isPlannedOnly(slot, ds);
    const what = m.qty ? String(m.qty).replace(/<br\s*\/?>/g, '\n') : (m.items ? m.items.map(it => `${it.n} · ${it.cal} cal`).join('\n') : '');
    const acts = [
      isPlan && `<button type="button" data-mi="accept">Mark eaten</button>`,
      isPlan && m.items && `<button type="button" data-mi="part">Ate part of this</button>`,
      `<button type="button" data-mi="replace">Replace / Add</button>`,
      !isPlan && slot.defaultMeal && !plannedOnly && `<button type="button" data-mi="restore">Back to planned meal</button>`,
      !isPlan && `<button type="button" class="del" data-mi="${plannedOnly ? 'unplan' : 'del'}">${plannedOnly ? 'Mark not eaten' : 'Remove'}</button>`
    ].filter(Boolean).join('');
    const ov = document.createElement('div'); ov.className = 'eb-cal-overlay app-sheet-overlay';
    ov.innerHTML = `<div class="eb-cal app-sheet ml-info" role="dialog" aria-modal="true" aria-label="${esc(plainName(m.name))}">
      <div class="app-sheet-head"><b>${esc(plainName(m.name))}</b><button type="button" class="eb-icon-btn" data-sheet-close aria-label="Close">${ICONS.close}</button></div>
      <div class="ml-info-num"><b>${Math.round(+m.cal || 0)}</b><span>cal · ${r1n(m.p)} g protein${m.c != null ? ` · ${r1n(m.c)} g carbs · ${r1n(m.f)} g fat` : ''}</span></div>
      ${what ? `<div class="ml-info-what"><p>What’s in it</p><span>${esc(what).replace(/\n/g, '<br>')}</span></div>` : ''}
      <div class="ml-info-acts">${acts}</div></div>`;
    document.body.appendChild(ov);
    const close = () => ov.remove();
    ov.addEventListener('click', e => {
      if (e.target === ov || e.target.closest('[data-sheet-close]')) return close();
      const a = e.target.closest('[data-mi]'); if (!a) return; close();
      const k = a.dataset.mi;
      if (k === 'accept') acceptDefault(slotId, ds);
      if (k === 'part') togglePartialMode(slotId);
      if (k === 'replace') window.enterReplaceMode(slotId);
      if (k === 'restore') restoreDefault(slotId, ds);
      if (k === 'unplan') restoreDefault(slotId, ds);
      if (k === 'del') delItem(slotId, +which, ds);
    });
  }
  window.EBDelItem = (slotId, i, ds) => delItem(slotId, i, ds);   // the coffee / shake builder's Remove, with the same undo
  function delItem(slotId, i, ds) {
    const before = JSON.parse(JSON.stringify(getSlotLog(ds)[slotId] || null));
    const nm = (Array.isArray(before) ? before[i] : before) || {};
    removeSlotMeal(slotId, i, ds);
    undoToast(`${plainName(nm.name || 'Item')} removed`, () => { const l = getSlotLog(ds); l[slotId] = before; setSlotLog(ds, l); repaintMeals(); });
  }
  // ── Edit a logged food (bottom sheet) ──
  // Quantity (− / + or type it), unit, live kcal + protein, a tag and why,
  // then Save, Remove or Move to another meal. Totals update straight away.
  const UNIT_NAMES = { g: 'grams', piece: 'pieces', katori: 'katori / bowl', cup: 'cup', serving: 'serving', ml: 'ml', spoon: 'spoon', pack: 'pack' };
  function editSheet(slotId, i) {
    let ds; try { ds = selectedDateStr(); } catch { return; }
    const slots = (isPMSMode() ? PMS_MEAL_SLOTS : MEAL_SLOTS).filter(x => ['breakfast', 'lunch', 'snack', 'dinner'].includes(x.id) || x.id === slotId && ['wakeup', 'coffee', 'amsnack'].includes(x.id));   // one snack: the old second snack only shows for food already in it
    const log = getSlotLog(ds), arr = Array.isArray(log[slotId]) ? log[slotId] : log[slotId] ? [log[slotId]] : [];
    const m = arr[i]; if (!m) return;
    const FL = window.EBFoodLog;
    // Foods from the food list scale by amount and unit; anything else (plan
    // meals, the assistant, typed numbers) scales by servings of what was logged.
    const food = FL && FL.food && m.ref && m.src !== 'you' && m.amt != null ? FL.food(m.ref) : null;
    const byAmount = !!(food && food.units[m.unit]);
    const base = m.base || { cal: +m.cal || 0, p: +m.p || 0, c: +m.c || 0, f: +m.f || 0, fib: +m.fib || 0 };
    const e = { amt: byAmount ? +m.amt : (+m.mult || 1), unit: byAmount ? m.unit : 'serving', slot: slotId, tag: m.tag || '', why: m.why === 'stressed' ? 'bored' : (m.why || ''), name: plainName(m.name) };
    const units = byAmount ? [...new Set(['g', 'piece', 'katori', 'cup', e.unit])].filter(u => food.units[u]) : ['serving'];
    const calc = () => byAmount ? FL.totals(food, e.amt, e.unit)
      : { cal: Math.round(base.cal * e.amt), p: r1n(base.p * e.amt), c: r1n(base.c * e.amt), f: r1n(base.f * e.amt), fib: r1n(base.fib * e.amt) };
    const step = dir => byAmount ? FL.stepOf(e.unit, e.amt, dir) : Math.max(0.5, Math.round((e.amt + dir * 0.5) * 2) / 2);
    // Radio buttons in two columns, like the meal picker when adding a food.
    const radios = (list, sel, attr, label) => `<div class="fl-radio" role="radiogroup" aria-label="${label}">${list.map(([k, t]) =>
      `<button type="button" class="fl-radio-opt${sel === k ? ' on' : ''}" ${attr}="${k}" role="radio" aria-checked="${sel === k}"><i aria-hidden="true"></i>${esc(t)}</button>`).join('')}</div>`;
    // The same look as the Add food sheet: one number, then the macros with dots.
    const macros = t => `<div class="fl-hero"><b class="fl-hero-n">${Math.round(t.cal)}</b><span class="fl-hero-u">cal</span></div>
      <p class="fl-mac"><span><i></i>Protein ${r1n(t.p)} g</span><span><i></i>Carbs ${r1n(t.c)} g</span><span><i></i>Fat ${r1n(t.f)} g</span><span><i></i>Fibre ${r1n(t.fib)} g</span></p>`;
    const unitLabel = byAmount ? esc(UNIT_NAMES[e.unit] || e.unit) : m.qty ? esc(plainName(m.qty)) : 'serving';   // e.g. "1 pack", as logged
    const ov = document.createElement('div'); ov.className = 'eb-cal-overlay app-sheet-overlay';
    const paint = () => {
      const t = calc();
      ov.innerHTML = `<div class="eb-cal app-sheet ml-edit" role="dialog" aria-modal="true" aria-labelledby="mlEditT">
        <div class="app-sheet-head"><b class="sr-only" id="mlEditT">Edit ${esc(e.name)}</b><input class="ml-edit-name" type="text" value="${esc(e.name)}" data-me-name aria-label="Food name" autocomplete="off" enterkeyhint="done"><button type="button" class="eb-icon-btn" data-sheet-close aria-label="Close">${ICONS.close}</button></div>
        <div class="fl-group">
          <div class="fl-grow"><span>Amount</span>
            <div class="fl-step">
              <button type="button" data-me-step="-1" aria-label="Less">−</button>
              <input class="fl-amt-in" type="number" inputmode="decimal" min="0" step="any" value="${e.amt}" data-me-amt aria-label="Amount">
              <button type="button" data-me-step="1" aria-label="More">+</button>
            </div></div>
          <label class="fl-grow"><span>Unit</span>
            ${units.length > 1 ? `<span class="fl-menu"><select data-me-unit aria-label="Unit">${units.map(u => `<option value="${u}"${u === e.unit ? ' selected' : ''}>${esc(UNIT_NAMES[u] || u)}</option>`).join('')}</select></span>`
              : `<span class="fl-menu-one">${unitLabel}</span>`}</label>
        </div>
        <div class="fl-live ml-edit-live" aria-live="polite">${macros(t)}</div>
        <div class="fl-group">
          <div class="fl-grow fl-grow-meal"><div class="fl-radio fl-meal-radio" role="radiogroup" aria-label="Meal">${slots.map(x => `<button type="button" class="fl-radio-opt${e.slot === x.id ? ' on' : ''}" data-me-slot="${x.id}" role="radio" aria-checked="${e.slot === x.id}"><i aria-hidden="true"></i>${esc(x.name)}</button>`).join('')}</div></div>
          <div class="fl-grow"><span id="mlSkipL">I could have skipped it</span><button type="button" class="app-tick${e.tag === 'skip' ? ' on' : ''}" data-me-skip role="checkbox" aria-checked="${e.tag === 'skip'}" aria-labelledby="mlSkipL">${EBIcons.tick}</button></div>
        </div>
        <div class="ml-edit-acts">
          <button type="button" class="eb-link del" data-me-del>Remove item</button>
          <button type="button" class="eb-btn primary" data-me-save>Save</button>
        </div></div>`;
    };
    // Only the live numbers change while typing, so the keyboard stays open.
    const live = () => { const l = ov.querySelector('.ml-edit-live'); if (l) l.innerHTML = macros(calc()); };
    paint(); document.body.appendChild(ov);
    const close = () => ov.remove();
    ov.addEventListener('change', ev => {
      if (!ev.target.matches('[data-me-unit]')) return;
      // Keep roughly the same portion when switching (200 g → 1.5 katori).
      const grams = e.amt * (food.units[e.unit] || 1); e.unit = ev.target.value;
      const v = grams / (food.units[e.unit] || 1);
      e.amt = e.unit === 'g' || e.unit === 'ml' ? Math.round(v) : Math.max(0.5, Math.round(v * 2) / 2);
      paint();
    });
    ov.addEventListener('input', ev => {
      if (ev.target.matches('[data-me-amt]')) { e.amt = Math.max(0, +ev.target.value || 0); live(); }
      if (ev.target.matches('[data-me-name]')) e.name = ev.target.value;   // e.g. "All India" → "Mother Dairy Paneer"
    });
    ov.addEventListener('click', ev => {
      const at = sel => ev.target.closest(sel); let n;
      if (ev.target === ov || at('[data-sheet-close]')) return close();
      if ((n = at('[data-me-step]'))) { e.amt = step(+n.dataset.meStep); ov.querySelector('[data-me-amt]').value = e.amt; return live(); }
      if (at('[data-me-skip]')) { e.tag = e.tag === 'skip' ? '' : 'skip'; return paint(); }   // "Worth it" is gone: not ticking it says that
      if ((n = at('[data-me-slot]'))) { e.slot = n.dataset.meSlot; return paint(); }
      if (at('[data-me-del]')) { close(); return delItem(slotId, i, ds); }
      if (at('[data-me-save]')) {
        if (!(e.amt > 0)) { const inp = ov.querySelector('[data-me-amt]'); inp.focus(); return; }
        const l = getSlotLog(ds), list = Array.isArray(l[slotId]) ? l[slotId] : l[slotId] ? [l[slotId]] : [];
        const cur = list[i]; if (!cur) return close();
        const tagged = (cur.tag || '') !== e.tag;
        if (e.name.trim() && e.name.trim() !== plainName(cur.name)) cur.name = esc(e.name.trim());
        Object.assign(cur, calc());
        if (byAmount) Object.assign(cur, { qty: FL.qtyLabel(food, e.amt, e.unit), amt: e.amt, unit: e.unit });
        else { cur.base = base; cur.mult = e.amt; }
        if (e.tag) cur.tag = e.tag; else delete cur.tag;
        if (e.why) cur.why = e.why; else delete cur.why;
        if (e.slot !== slotId) {
          list.splice(i, 1); if (list.length) l[slotId] = list; else delete l[slotId];
          if (!Array.isArray(l[e.slot])) l[e.slot] = l[e.slot] ? [l[e.slot]] : [];
          l[e.slot].push(cur);
        } else l[slotId] = list;
        setSlotLog(ds, l);
        window.EBAnalytics && EBAnalytics.track('food_edited');
        if (tagged && e.tag) window.EBAnalytics && EBAnalytics.track('food_tagged');
        close(); repaintMeals();
        EB.toast && EB.toast(e.slot !== slotId ? `Moved to ${(slots.find(x => x.id === e.slot) || {}).name || 'another meal'}` : 'Saved');
      }
    });
    setTimeout(() => { const b = ov.querySelector('[data-sheet-close]'); if (b) b.focus(); }, 50);
  }

  // ── A saved meal's foods (bottom sheet) ──
  // Name, live totals, and each food with − / + and remove. The meal's totals are always the
  // sum of its foods (EBMealMath), so grouping never changes the day's numbers.
  function stepPart(m, dir) {
    const FL = window.EBFoodLog, f = FL && FL.food && m.ref && m.amt != null ? FL.food(m.ref) : null;
    if (f && f.units && f.units[m.unit]) {
      const amt = FL.stepOf(m.unit, +m.amt || 0, dir); if (!(amt > 0)) return;
      Object.assign(m, FL.totals(f, amt, m.unit), { amt, qty: FL.qtyLabel(f, amt, m.unit) });
    } else {
      const base = m.base || { cal: +m.cal || 0, p: +m.p || 0, c: +m.c || 0, f: +m.f || 0, fib: +m.fib || 0 };
      const mult = Math.max(0.5, Math.round(((+m.mult || 1) + dir * 0.5) * 2) / 2);
      Object.assign(m, { base, mult, cal: Math.round(base.cal * mult), p: r1n(base.p * mult), c: r1n(base.c * mult), f: r1n(base.f * mult), fib: r1n(base.fib * mult) });
    }
  }
  function mealSheet(slotId, i) {
    let ds; try { ds = selectedDateStr(); } catch { return; }
    const log = getSlotLog(ds), arr = Array.isArray(log[slotId]) ? log[slotId] : log[slotId] ? [log[slotId]] : [];
    const m = arr[i]; if (!m || !Array.isArray(m.parts)) return editSheet(slotId, i);
    const draft = { name: plainName(m.name), parts: m.parts.map(x => ({ ...x })) };
    const ov = document.createElement('div'); ov.className = 'eb-cal-overlay app-sheet-overlay';
    const paint = () => {
      const t = EBMealMath.sum(draft.parts);
      ov.innerHTML = `<div class="eb-cal app-sheet ml-edit ml-meal-sheet" role="dialog" aria-modal="true" aria-labelledby="mlMealT">
        <div class="app-sheet-head"><b class="sr-only" id="mlMealT">Edit ${esc(draft.name)}</b><input class="ml-edit-name" type="text" value="${esc(draft.name)}" data-mm-name aria-label="Meal name" autocomplete="off" enterkeyhint="done"><button type="button" class="eb-icon-btn" data-sheet-close aria-label="Close">${ICONS.close}</button></div>
        <div class="ml-edit-live" aria-live="polite"><b>${Math.round(t.cal)}</b><span>kcal</span><ul class="ml-edit-macros"><li><b>${r1n(t.p)} g</b>protein</li><li><b>${r1n(t.c)} g</b>carbs</li><li><b>${r1n(t.f)} g</b>fat</li><li><b>${r1n(t.fib)} g</b>fibre</li></ul></div>
        <p class="ml-edit-label">${draft.parts.length} food${draft.parts.length === 1 ? '' : 's'}</p>
        <ul class="fl-tray-list ml-meal-parts">${draft.parts.map((x, k) => `<li><span><b>${esc(plainName(x.name))}</b>${x.qty ? `<small>${esc(plainName(x.qty))}</small>` : ''}<small>${Math.round(+x.cal || 0)} cal · ${Math.round(+x.p || 0)} g protein</small></span>
          <span class="fl-tray-step"><button type="button" class="ml-step" data-mm-step="${k}:-1" aria-label="Less ${esc(plainName(x.name))}">−</button><button type="button" class="ml-step" data-mm-step="${k}:1" aria-label="More ${esc(plainName(x.name))}">+</button></span>
          <button type="button" class="ml-x" data-mm-x="${k}" aria-label="Remove ${esc(plainName(x.name))}">${EBIcons.close}</button></li>`).join('')}</ul>
        <div class="ml-edit-acts">
          <button type="button" class="eb-link del" data-mm-del>Remove meal</button>
          <button type="button" class="eb-btn primary" data-mm-save>Save</button>
        </div></div>`;
    };
    paint(); document.body.appendChild(ov);
    const close = () => ov.remove();
    ov.addEventListener('input', ev => { if (ev.target.matches('[data-mm-name]')) draft.name = ev.target.value; });
    ov.addEventListener('click', ev => {
      const at = sel => ev.target.closest(sel); let n;
      if (ev.target === ov || at('[data-sheet-close]')) return close();
      if ((n = at('[data-mm-step]'))) { const [k, dir] = n.dataset.mmStep.split(':'); stepPart(draft.parts[+k], +dir); return paint(); }
      if ((n = at('[data-mm-x]'))) { draft.parts.splice(+n.dataset.mmX, 1); if (draft.parts.length) return paint(); close(); return delItem(slotId, i, ds); }
      if (at('[data-mm-del]')) { close(); return delItem(slotId, i, ds); }
      if (at('[data-mm-save]')) {
        const l = getSlotLog(ds), list = Array.isArray(l[slotId]) ? l[slotId] : l[slotId] ? [l[slotId]] : [], cur = list[i]; if (!cur) return close();
        cur.parts = draft.parts; EBMealMath.refresh(cur);
        if (draft.name.trim()) cur.name = esc(draft.name.trim());
        l[slotId] = list; setSlotLog(ds, l);
        close(); repaintMeals(); EB.toast && EB.toast('Saved');
      }
    });
    setTimeout(() => { const b = ov.querySelector('[data-sheet-close]'); if (b) b.focus(); }, 50);
  }
  // "Group these into a meal": the slot's separate foods become one meal (saved for next time), then it opens to rename.
  function groupLater(slotId, ds) {
    const l = getSlotLog(ds), list = Array.isArray(l[slotId]) ? l[slotId] : l[slotId] ? [l[slotId]] : [];
    const sep = list.filter(m => m && !(Array.isArray(m.parts) && m.parts.length)); if (sep.length < 2) return;
    const name = EBMealMath.suggestName(sep);
    const saved = window.EBFoodLog && EBFoodLog.saveMeal ? EBFoodLog.saveMeal(name, sep) : null;
    const meal = EBMealMath.combine(sep, esc(name), { at: Date.now(), ...(saved ? { mealId: saved.id } : {}) });
    const first = list.indexOf(sep[0]), out = list.filter(m => !sep.includes(m)); out.splice(Math.min(first, out.length), 0, meal);
    l[slotId] = out; setSlotLog(ds, l);
    window.EBAnalytics && EBAnalytics.track('meal_grouped_later');
    repaintMeals();
    mealSheet(slotId, out.indexOf(meal));
  }

  // ── End-of-day review (under the meals) ──
  // Built from the tags: could-skip foods and their kcal, what to have more of
  // tomorrow, and one pattern from the last 7 days.
  function reviewHTML(ds, inWrap) {
    const slots = isPMSMode() ? PMS_MEAL_SLOTS : MEAL_SLOTS;
    const items = d => { const l = getSlotLog(d), out = [];
      Object.keys(l).forEach(k => (Array.isArray(l[k]) ? l[k] : l[k] ? [l[k]] : []).forEach(m => m && m.name && out.push({ slot: k, m }))); return out; };
    const today = items(ds);
    const tagged = today.filter(x => x.m.tag);
    const evening = ds !== dateToStr(new Date()) || new Date().getHours() >= 18;
    if (!tagged.length) {
      if (inWrap) return '';
      return '';   // shows once at least one food is marked Worth it or Skip
    }
    const skip = tagged.filter(x => x.m.tag === 'skip');
    const skipCal = Math.round(skip.reduce((a, x) => a + (+x.m.cal || 0), 0));
    const lines = [];
    if (skip.length) lines.push(['Skip next time', `${skip.map(x => esc(plainName(x.m.name))).join(', ')} · <b>${skipCal.toLocaleString()} kcal</b>`]);
    // Tomorrow: protein gap first, then the foods she wants more of.
    let p = 0; try { p = computeConsumed(currentDay).p; } catch {}
    const pT = isPMSMode() ? PMS_TARGETS.p : TARGETS.p, gap = Math.round(pT - p);
    const tmr = [];
    if (gap >= 10) tmr.push(`Protein was <b>${gap} g short</b>. Add curd, eggs, paneer or dal to a meal.`);
    if (tmr.length) lines.push(['Tomorrow', tmr.join(' ')]);
    // Pattern: the last 7 days of "could skip" foods.
    const week = [];
    for (let k = 0; k < 7; k++) { const d = new Date(ds + 'T00:00'); d.setDate(d.getDate() - k); items(dateToStr(d)).forEach(x => x.m.tag === 'skip' && week.push(x)); }
    const hourOf = x => x.m.at ? new Date(x.m.at).getHours() : ((slotWindow((slots.find(s => s.id === x.slot) || {}).time) || {}).start ?? 12);
    let pattern = '';
    if (week.length >= 3) {
      const late = week.filter(x => hourOf(x) >= 19).length;
      const whys = {}; week.forEach(x => { const w = x.m.why === 'stressed' ? 'bored' : x.m.why; if (w) whys[w] = (whys[w] || 0) + 1; });
      const topWhy = Object.entries(whys).sort((a, b) => b[1] - a[1])[0];
      if (late / week.length >= 0.5) pattern = `Most foods you’d skip this week were after 7 p.m.`;
      else if (topWhy && topWhy[1] / week.length >= 0.5) pattern = `Most foods you’d skip this week were ${topWhy[0] === 'notime' ? 'when you were short on time' : topWhy[0] === 'social' ? 'with other people' : `when you felt ${(WHYS[topWhy[0]] || '').toLowerCase().replace(' / ', ' or ')}`}.`;
      else { const bySlot = {}; week.forEach(x => bySlot[x.slot] = (bySlot[x.slot] || 0) + 1);
        const top = Object.entries(bySlot).sort((a, b) => b[1] - a[1])[0], nm = (slots.find(s => s.id === top[0]) || {}).name;
        if (nm && top[1] / week.length >= 0.5) pattern = `Most foods you’d skip this week were at ${esc(nm.toLowerCase())}.`; }
    }
    if (pattern) lines.push(['Pattern', pattern]);
    if (!lines.length) lines.push(['Nice', 'Everything you tagged today was worth it.']);
    if (inWrap) return `<section class="wrap-sec"><p class="wrap-label">Review</p><dl class="wrap-review">${lines.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></section>`;
    return `<div class="ml-review"><p class="ml-head"><span>Today’s review</span></p>
      <dl>${lines.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>`;
  }

  document.addEventListener('click', e => {
    const t = e.target.closest(':is(#slotSection, .ml-sheet) :is([data-ml-wake], [data-ml-wakeall], [data-ml-accept], [data-ml-unplan], [data-ml-del], [data-ml-info], [data-ml-add], [data-ml-replace], [data-ml-part], [data-ml-restore], [data-ml-edit], [data-ml-meal], [data-ml-group], [data-ml-slotedit], [data-ml-unhide], [data-ml-sheet], [data-ml-addslot], [data-ml-repeat], [data-ml-build])');
    if (!t) return;
    let ds; try { ds = selectedDateStr(); } catch { return; }
    const d = t.dataset;
    try { window.EBNative && EBNative.haptic && EBNative.haptic('light'); } catch {}
    if (d.mlSheet) return slotSheet(d.mlSheet);
    if ('mlAddslot' in d) return managePage();
    if (d.mlWake) return toggleWakeupItem(ds, d.mlWake);   // inside the Pre-brekkie sheet: it stays open (mealList repaints it)
    // Everything else leaves the meal's sheet.
    const inSheet = !!t.closest('.ml-sheet'); if (inSheet) { closeSlotSheet(); document.querySelector('.ml-sheet-ov')?.remove(); }
    if (d.mlWakeall) {
      const before = getWakeupItems(ds);
      if (d.mlWakeall === '1') { setWakeupItems(ds, WAKEUP_ITEMS.filter(it => !it.off).map(it => it.id)); repaintMeals(); return undoToast('Morning routine marked eaten', () => { setWakeupItems(ds, before); repaintMeals(); }); }
      setWakeupItems(ds, []); repaintMeals(); return undoToast('Morning routine unticked', () => { setWakeupItems(ds, before); repaintMeals(); });
    }
    if (d.mlRepeat) return repeatLastBuild(d.mlRepeat, ds);
    if (d.mlBuild) return openBuilder(d.mlBuild, ds);
    if (d.mlAccept) return acceptDefault(d.mlAccept, ds);
    if (d.mlUnplan) { const sid = d.mlUnplan; return undoToast('Marked not eaten', () => acceptDefault(sid, ds)), restoreDefault(sid, ds); }
    if (d.mlDel) { const [sid, i] = d.mlDel.split(':'); return delItem(sid, +i, ds); }
    if (d.mlInfo) {   // planned meal: open or close the card in place
      const [sid, which] = d.mlInfo.split(':'); if (which !== 'plan') return mealInfo(d.mlInfo);
      const k = ds + ':' + sid; mlOpen.has(k) ? mlOpen.delete(k) : mlOpen.add(k); return mealList();
    }
    // A coffee or shake opens in its builder (what's in it and how much), not the food sheet: no meal, tag or why (Ash, 1 Jan).
    if (d.mlEdit) { const [sid, i] = d.mlEdit.split(':'); return BUILDERS[sid] ? openBuilder(sid, ds, +i) : editSheet(sid, +i); }
    if (d.mlSlotedit) return slotEdit(d.mlSlotedit);
    if (d.mlUnhide) {
      setHidden(hiddenSlots().filter(x => x !== d.mlUnhide));
      let ds2; try { ds2 = selectedDateStr(); } catch {}
      if (ds2) openPersonal[ds2] = [...new Set([...(openPersonal[ds2] || []), d.mlUnhide])];
      if (HIDEABLE.includes(d.mlUnhide)) setCardOn(d.mlUnhide, true);   // and every day after, until switched off
      document.querySelector('.ml-sheet-ov')?.remove();   // picked from the "+ Add" sheet: close it
      return mealList();
    }
    if (d.mlMeal) { const [sid, i] = d.mlMeal.split(':'); return mealSheet(sid, +i); }
    if (d.mlGroup) return groupLater(d.mlGroup, ds);
    if (d.mlRestore) return restoreDefault(d.mlRestore, ds);
    if (d.mlAdd) return window.EBFoodLog ? EBFoodLog.focusSearch(d.mlAdd, '', d.guidePart ? { part: d.guidePart } : undefined) : null;
    if (d.mlReplace) return window.enterReplaceMode(d.mlReplace);
    if (d.mlPart) return togglePartialMode(d.mlPart);
  });
  // Swipe a row left to reveal its quick actions
  let sw = null;
  document.addEventListener('touchstart', e => {
    const row = e.target.closest && e.target.closest('#slotSection .ml-row'); if (!row || !row.parentElement.querySelector('.ml-swipe')) return;
    document.querySelectorAll('#slotSection .ml-row.open').forEach(r => { if (r !== row) { r.classList.remove('open'); r.style.transform = ''; } });
    sw = { row, x: e.touches[0].clientX, y: e.touches[0].clientY, dx: 0, w: row.parentElement.querySelector('.ml-swipe').offsetWidth, open: row.classList.contains('open') };
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!sw) return; const dx = e.touches[0].clientX - sw.x, dy = e.touches[0].clientY - sw.y;
    if (Math.abs(dy) > Math.abs(dx) && !sw.moving) { sw = null; return; }
    sw.moving = true; sw.dx = Math.max(-sw.w, Math.min(0, dx + (sw.open ? -sw.w : 0)));
    sw.row.style.transition = 'none'; sw.row.style.transform = `translateX(${sw.dx}px)`;
  }, { passive: true });
  document.addEventListener('touchend', () => {
    if (!sw) return; const open = sw.dx < -sw.w / 2;
    sw.row.style.transition = ''; sw.row.style.transform = open ? `translateX(${-sw.w}px)` : '';
    sw.row.classList.toggle('open', open); sw = null;
  });

  function timeline() {
    let log = {}; try { log = getSlotLog(selectedDateStr()) || {}; } catch {}
    document.querySelectorAll('#slotSection .slot-card').forEach(card => {
      if (card.querySelector(':scope > .slot-gutter')) return;
      const gutter = document.createElement('span'); gutter.className = 'slot-gutter';
      const check = card.querySelector(':scope > .slot-header > .slot-check');
      // Cards that tick each item (Wake up) get no card-level tick: one tick per thing.
      if (!check && card.querySelector('.wake-row')) return;
      if (check) gutter.appendChild(check);
      else {
        const v = log[card.dataset.slot];
        const done = (Array.isArray(v) ? v.length : v) || card.querySelector('.wake-row.on');
        gutter.innerHTML = done
          ? `<button type="button" class="slot-mark done" data-slot-unmark="${esc(card.dataset.slot || '')}" aria-label="Eaten. Tap to undo"></button>`
          : `<span class="slot-mark" aria-label="Not eaten yet"></span>`;
      }
      card.prepend(gutter);
    });
  }

  // ── Pinned day summary ──
  // When the day card's middle row (eaten − burned = net) scrolls off the
  // top, a slim copy with the weekday slides in and stays pinned.
  function buildMini() {
    // Nutrition: once the Eaten bar scrolls off the top, a pinned copy stays at the top (Ash, 28 Dec).
    const bars = $('calDayBars'); if (!bars || $('trackerMini')) return;
    const mini = document.createElement('div');
    mini.id = 'trackerMini'; mini.className = 'tracker-mini'; mini.setAttribute('aria-hidden', 'true');
    document.body.appendChild(mini);
    const safeTop = () => parseFloat(getComputedStyle(mini).paddingTop) || 0;
    const check = () => { const b = $('calDayBars'); mini.classList.toggle('show', !!b && active === 'food' && b.getBoundingClientRect().bottom < safeTop()); };
    window.addEventListener('scroll', check, { passive: true });
    updateMini(); check();
  }
  // Home: once the week row scrolls off, a slim copy (week, total, bar) stays pinned at the top.
  function buildWeekMini() {
    return;   // no sticky headers for now (decision 18 Dec)
    const sec = $('weeklyTrackerSection'); if (!sec || $('weekMini')) return;
    const mini = document.createElement('div');
    mini.id = 'weekMini'; mini.className = 'week-mini'; mini.setAttribute('aria-hidden', 'true');
    document.body.appendChild(mini);
    new IntersectionObserver(([e]) => {
      mini.classList.toggle('show', !e.isIntersecting && e.boundingClientRect.top < 0 && active === 'home');
    }, { threshold: 0 }).observe(sec);
    updateWeekMini();
  }
  function updateWeekMini() {
    const mini = $('weekMini'), sec = $('weeklyTrackerSection'); if (!mini || !sec) return;
    const q = s => { const el = sec.querySelector(s); return el ? el.textContent.trim() : ''; };
    const fill = sec.querySelector('.week-bar-fill');
    mini.innerHTML = `<div class="week-mini-row"><b>${esc(q('.week-nav-label'))}</b><span><b>${esc(q('.week-card-val'))}</b> ${esc(q('.week-card-sub'))}</span></div>
      <div class="week-mini-bar"><i style="width:${fill ? fill.style.width : '0%'}"></i></div>`;
  }
  // Home: this week's calories (copied from the Nutrition tab's week card), tap to open it.
  // This week at a glance on the Home food card: calories (from the weekly
  // tracker) and workouts (count + calories burned), each opening its tab.
  // Today, this week and workouts as three equal stats. "This week" opens the
  // week card (‹ Week 3 of 6 ›, bar, Details) inside the same card.
  let homeWeekOpen = false;
  // 7,700 cal of deficit ≈ 1 kg of body fat, however long that takes.
  let howOpen = false;   // "How is this worked out?" under the projection
  function fatLine() {
    return `1 kg of fat is about ${CAL_PER_KG.toLocaleString()} cal of deficit. The days left are what’s still needed, divided by your average deficit on the finished days this week.`;
  }
  // The week in up to three short rows, most useful first, then what next week brings.
  const NEXT_WEEK = {
    menstrual: d => `Your period starts ${d}. The plan shifts to lighter workouts and iron-rich food.`,
    follicular: d => `Your follicular phase starts ${d}. Energy builds, so it’s a good week to lift a little heavier.`,
    ovulation: d => `Ovulation starts ${d}: your strongest days this month.`,
    luteal: d => `Luteal phase starts ${d}. A little more food and gentler workouts, on purpose.`,
  };
  function weekReviewHTML(d) {
    const today = dateToStr(new Date()), wd = ds => new Date(ds + 'T00:00').toLocaleDateString(undefined, { weekday: 'long' });
    const done = d.filter(x => x.ds <= today), rows = [];
    // Worth it vs Skip, only if she marked some
    let skipN = 0, skipCal = 0;
    done.forEach(x => Object.values(getSlotLog(x.ds) || {}).flat().forEach(m => { if (m && m.tag === 'skip') { skipN++; skipCal += +m.cal || 0; } }));
    // Each row: an icon, the line, and what tapping it opens (a drawer, or the page it's about).
    if (skipN) rows.push({ ico: EBIcons.cookie, t: `You marked ${skipN} thing${skipN === 1 ? '' : 's'} as Skip: ${Math.round(skipCal).toLocaleString()} cal.`, a: 'data-wkr="skip"' });
    // A phase change this week (the target moved on purpose)
    const change = [...done].reverse().find((x, i, r) => i < r.length - 1 && x.info && r[i + 1].info && x.info.phase !== r[i + 1].info.phase);
    if (change && change.info.phase === 'luteal') rows.push({ ico: EBIcons.cycle, t: `PMS started ${wd(change.ds)}, so your target rose ${(PMS_TARGETS.cal - TARGETS.cal).toLocaleString()} a day, on purpose.`, a: 'data-go="cycle"' });
    else if (change) rows.push({ ico: EBIcons.cycle, t: `${PHASE_NAME[change.info.phase]} started ${wd(change.ds)}.`, a: 'data-go="cycle"' });
    // Protein on finished, logged days
    const fin = done.filter(x => x.ds < today && x.eat.cal > 0);
    const short = fin.filter(x => (x.eat.p || 0) < TARGETS.p * 0.8).length;
    if (short >= 2) rows.push({ ico: EBIcons.bowl, t: `Protein was short on ${short} days.`, a: 'data-wkr="protein"' });
    // Movement
    const moved = done.filter(x => x.workouts > 0).length;
    if (moved) rows.push({ ico: EBIcons.move, t: `You moved on ${moved} day${moved === 1 ? '' : 's'}, ${done.reduce((a, x) => a + x.burned, 0).toLocaleString()} cal burned.`, a: 'data-go="fitness"' });
    // Best day: within target and a workout
    const best = fin.filter(x => { const t = x.info && x.info.phase === 'luteal' ? PMS_TARGETS.cal : TARGETS.cal; return x.eat.cal >= t * 0.8 && x.eat.cal <= t * 1.05 && x.workouts > 0; }).pop();
    if (best) rows.push({ ico: EBIcons.bowl, t: `${wd(best.ds)}: on plan and a workout done.`, a: `data-wkr-day="${best.ds}"` });
    // Next week: the first phase change in the 7 days after this week
    let next = '';
    for (let i = 1; i <= 7; i++) {
      const ds = addDays(d[6].ds, i), a = phaseOf(ds), b = phaseOf(addDays(ds, -1));
      if (a && b && a.phase !== b.phase) { next = NEXT_WEEK[a.phase](wd(ds)); break; }
    }
    if (!next) { const a = phaseOf(addDays(d[6].ds, 1)); if (a) next = `${PHASE_NAME[a.phase]} carries on all week.`; }
    if (!rows.length && !next) return '';
    const row = r => `<li><button type="button" class="app-review-row" ${r.a}><span class="app-review-ico" aria-hidden="true">${r.ico}</span><span class="app-review-t">${r.sub ? `<small>${r.sub}</small>` : ''}${esc(r.t)}</span><span class="cyc-chev" aria-hidden="true">${EBIcons.chevron}</span></button></li>`;
    return `<ul class="app-review">${rows.slice(0, 3).map(row).join('')}
      ${next ? row({ ico: EBIcons.cycle, sub: 'Next week', t: next, a: 'data-go="cycle"' }) : ''}</ul>`;
  }
  // Today's workout in the quick card: what she logged, or the day's suggestion.
  // ── Home on another day (picked on the strip) ──
  const dayCal = ds => { try { if (typeof getDayCalories === 'function') return Math.round(getDayCalories(ds)); } catch {}
    const log = getSlotLog(ds) || {}; return Math.round(Object.values(log).flat().reduce((a, m) => a + (+(m && m.cal) || 0), 0)); };
  // Tapping a day on Home's strip shows that day on Home (no popup).
  document.addEventListener('click', e => {
    if (active !== 'home') return;
    const cell = e.target.closest('#cycleSection .cycle-day-cell'); if (!cell || !cell.dataset.date) return;
    e.stopPropagation(); e.preventDefault();
    setSharedDate(cell.dataset.date);
    renderHome(); markHomePicked(); applyTint();
  }, true);
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-home-today]')) return;
    setSharedDate(null); renderHome(); markHomePicked(); applyTint();
  });
  function markHomePicked() {
    if (active !== 'home') return;
    const ds = homeDs || dateToStr(new Date());
    document.querySelectorAll('#cycleSection .cycle-day-cell').forEach(c => c.classList.toggle('picked', c.dataset.date === ds));
  }

  // Home, under the calendar: the picked day's week (Mon–Sun) as one slim line and a thin bar.
  // This week: eaten vs where she'd be by now. A past week: eaten vs the whole week. A week ahead: what's planned.
  function weekSoFarHTML(ds) {
    try {
      const T = (isPMSMode() ? PMS_TARGETS : TARGETS).cal, today = dateToStr(new Date()), now = new Date();
      const pick = new Date((ds || today) + 'T00:00'), mon = new Date(pick); mon.setDate(pick.getDate() - (pick.getDay() + 6) % 7);
      const days = Array.from({ length: 7 }, (_, k) => { const x = new Date(mon); x.setDate(mon.getDate() + k); return dateToStr(x); });
      // Up to and including the picked day: day 1 = one day's target, day 2 = two, and so on.
      // Burning more never raises it. Eaten counts the same days.
      const upto = days.slice(0, days.indexOf(dateToStr(pick)) + 1);
      const burnedWk = upto.reduce((a, d) => a + getActivities(d).reduce((b, x) => b + (parseInt(x.cal) || 0), 0), 0);
      const ate = Math.round(upto.reduce((a, d) => a + (dayTotals(d).cal || 0), 0));
      const a = new Date(days[0] + 'T00:00'), z = new Date(days[6] + 'T00:00'), mo = x => x.toLocaleDateString(undefined, { month: 'short' });
      const range = a.getMonth() === z.getMonth() ? `${a.getDate()}–${z.getDate()} ${mo(z)}` : `${a.getDate()} ${mo(a)} – ${z.getDate()} ${mo(z)}`;
      const goal = Math.round(T * upto.length);
      if (!goal) return '';
      // Burned: against the workouts Menufi suggests for those days (Move on Home and Fitness).
      const burnGoal = upto.reduce((a, d) => { const sg = suggest(d, 2, true), o = sg && sg.options[0]; return a + (o ? +o.kcal || 0 : 0); }, 0);
      // Each row opens its page: Eaten → Nutrition, Burned → Fitness, with a chevron after the numbers (Ash, 2 Jan).
      const bar = (label, v, of, aria) => `<button type="button" class="app-wk-go" data-go-tab="${label === 'Eaten' ? 'food' : 'fitness'}" aria-label="${aria}. Open ${label === 'Eaten' ? 'Nutrition' : 'Fitness'}"><span>${label}</span><span><b>${v.toLocaleString()}</b>${of ? ` of ${of.toLocaleString()}` : ''} cal${EBIcons.chevron.replace('class="eb-ico"', 'class="eb-ico cta-ico"')}</span></button>
        <span class="app-wk-sofar-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${of || v}" aria-valuenow="${v}" aria-label="${aria}"><i style="width:${of ? Math.min(100, Math.round(v / of * 100)) : 0}%"></i></span>`;
      return `<div class="app-wk-sofar" role="group" aria-label="Calories, week of ${range}">
        ${bar('Eaten', ate, goal, `${ate} of ${goal} calories eaten`)}
        ${bar('Burned', burnedWk, burnGoal, `${burnedWk} of ${burnGoal} calories burned`)}
      </div>`;
    } catch { return ''; }
  }
  function weekCardHTML(eaten, target) {
    const d = weekData(), S = weekSummary(d);
    const lose = /DEFICIT/.test(S.label);
    const T = (isPMSMode() ? PMS_TARGETS : TARGETS).cal;
    const range = (() => { const a = new Date(d[0].ds + 'T00:00'), z = new Date(d[6].ds + 'T00:00');
      return `${a.getDate()}–${z.getDate()} ${z.toLocaleDateString(undefined, { month: 'short' })}`; })();
    const today = dateToStr(new Date());
    // The week's food so far vs its allocation (target × 7 + what workouts burned).
    // The marker shows where intake should be by now, and moves through the week.
    const burnedWk = d.reduce((a, x) => a + x.burned, 0);
    const ate = Math.round(d.reduce((a, x) => a + x.eat.cal, 0));
    const alloc = Math.round(T * 7 + burnedWk);
    const idx = Math.max(0, d.findIndex(x => x.ds === today)), now = new Date();
    const expected = Math.round(T * (idx + (now.getHours() + now.getMinutes() / 60) / 24) + burnedWk);
    const note = `<button type="button" class="app-how" data-how aria-expanded="${howOpen}">How is this worked out?</button>${howOpen ? `<p class="app-week-insight">${fatLine()}</p>` : ''}`;
    // When she'd reach 1 kg at this week's real pace (finished days, workouts included).
    const fin = d.filter(x => x.ds < today && x.eat.cal > 0);
    const real = fin.reduce((a, x) => a + (TDEE + x.burned - x.eat.cal), 0), avg = fin.length ? real / fin.length : 0;
    // Days until 1 kg at this week's real pace.
    let kgVal = fin.length ? 'No deficit yet' : 'After a full day';
    if (avg > 0) {
      if (real >= CAL_PER_KG) kgVal = 'Done this week';
      else { const n = Math.ceil((CAL_PER_KG - real) / avg); kgVal = `${n} day${n === 1 ? '' : 's'}`; }
    }
    // The week as seven small bars (height = calories against the daily target),
    // today highlighted, over days grey, days ahead empty. One verdict line under it.
    const minis = d.map(x => {
      const dt = new Date(x.ds + 'T00:00'), c = Math.round(x.eat.cal), future = x.ds > today, isT = x.ds === today;
      // Stacked: green up to the target (where she'd have stopped), orange only for the extra.
      const sc = v => Math.round(v / (T * 1.25) * 100);
      const ok = future || !c ? 0 : Math.min(100, sc(Math.min(c, T))), extra = future || c <= T ? 0 : Math.min(100 - ok, sc(c - T));
      // Tap a day to see what she ate, in a drawer (the number sits above its bar).
      const day = dt.toLocaleDateString(undefined, { weekday: 'long' });
      return `<li class="${isT ? 'today' : ''}${future ? ' future' : ''}${c > T ? ' over' : ''}"><button type="button" class="wkm" data-wkm ${future ? 'disabled' : ''} data-ds="${x.ds}" aria-haspopup="dialog" aria-label="${day}: ${future ? 'not yet' : `${c.toLocaleString()} cal eaten${c > T ? `, ${(c - T).toLocaleString()} over` : ''}. Show what you ate`}"><b class="wkm-n" aria-hidden="true">${future ? '' : c.toLocaleString()}</b><span class="wkm-bar"><i class="wkm-ok${extra ? ' cut' : ''}" style="height:${ok}%"></i>${extra ? `<i class="wkm-x" style="bottom:${ok}%;height:${extra}%"></i>` : ''}</span><span class="wkm-d">${dt.toLocaleDateString(undefined, { weekday: 'narrow' })}</span></button></li>`;
    }).join('');
    const diffWk = expected - ate, leftWk = alloc - ate;
    // Pace: ahead of or behind where she'd be by now (the old progress bar's marker, as words).
    // Pace, in one line above the bars.
    const kg1 = v => (Math.round(v * 10) / 10).toLocaleString();
    // Macros: her average a day on days she logged food, against the day's targets.
    const MT = isPMSMode() ? PMS_TARGETS : TARGETS, ld = d.filter(x => x.eat.cal > 0);
    const avgOf = k => ld.length ? Math.round(ld.reduce((a, x) => a + (+x.eat[k] || 0), 0) / ld.length) : 0;
    // The same rings as Nutrition's macros (design/system.css .macro-ring).
    const macroRow = macroRingsHTML([['Protein', 'p'], ['Carbs', 'c'], ['Fat', 'f'], ['Fibre', 'fib']].map(([label, k]) => ({ label, v: avgOf(k), tg: MT[k] })), 'Average a day on days you logged food, against your targets');
    const paceLine = !fin.length ? 'Your pace shows here after your first full day.'
      : lose ? (avg > 0 ? `You’re on pace to lose about ${kg1(avg * 7 / CAL_PER_KG)} kg this week.` : 'You’re eating more than you burn this week, so you’re not losing yet.')
      : diffWk >= 0 ? 'You’re on track this week.' : `You’re ${(-diffWk).toLocaleString()} cal over where you’d be by now.`;
    return `<section class="app-listcard"><div class="app-list-head"><p class="app-list-title">Daily breakdown</p><span>${range}</span></div><div class="app-card app-weekcard">
      <p class="app-week-pace">${paceLine}</p>
      <ul class="app-wkmini" aria-label="Calories each day this week, against your ${T.toLocaleString()} target">${minis}</ul>
      ${macroRow}
      ${homeWeekOpen ? `${lose ? `<div class="app-week-lines">
        <div><span>1 kg in</span><b>${kgVal}</b></div>${note}
      </div>` : ''}${weekReviewHTML(d)}` : ''}
      <button type="button" class="app-week-more" data-home-week aria-expanded="${homeWeekOpen}">${homeWeekOpen ? 'Show less' : 'Show more'}<i aria-hidden="true">${EBIcons.chevronDown}</i></button>
    </div></section>`;
  }
  // A drawer of plain rows (what she ate on a day, skipped foods, low-protein days).
  function infoSheet(title, rowsHTML) {
    const ov = document.createElement('div'); ov.className = 'eb-cal-overlay app-sheet-overlay';
    ov.innerHTML = `<div class="eb-cal app-sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="app-sheet-head"><b>${esc(title)}</b><button type="button" class="eb-icon-btn" data-sheet-close aria-label="Close">${ICONS.close}</button></div>
      <div class="app-food-rows">${rowsHTML}</div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-sheet-close]')) ov.remove(); });
  }
  const infoRow = (title, sub) => `<div class="app-food-row"><span><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span></div>`;
  const wkDay = ds => new Date(ds + 'T00:00').toLocaleDateString(undefined, { weekday: 'long' });
  const slotItems = (log, id) => Array.isArray(log[id]) ? log[id] : log[id] ? [log[id]] : [];
  // What she ate on a day, meal by meal, then any workouts.
  function dayFoodSheet(ds) {
    const log = getSlotLog(ds) || {}, all = [...MEAL_SLOTS, ...PMS_MEAL_SLOTS.filter(p => !MEAL_SLOTS.some(m => m.id === p.id))];
    const ids = [...all.map(s => s.id).filter(id => slotItems(log, id).length), ...Object.keys(log).filter(id => !all.some(s => s.id === id) && slotItems(log, id).length)];
    let rows = ids.map(id => {
      const slot = all.find(s => s.id === id), items = slotItems(log, id), cal = items.reduce((a, m) => a + (+m.cal || 0), 0);
      return infoRow(esc(items.map(m => plainName(m.name)).join(', ')), `${esc(slot ? slot.name : id)} · ${Math.round(cal).toLocaleString()} cal`);
    }).join('');
    rows += getActivities(ds).map(a => infoRow(esc(String(a.name || '').replace(/<[^>]*>/g, '')), `Workout · ${(parseInt(a.cal) || 0).toLocaleString()} cal burned`)).join('');
    infoSheet(wkDay(ds), rows || infoRow(`Nothing logged on ${wkDay(ds)}`, ''));
  }
  document.addEventListener('click', e => {
    const wf = e.target.closest('[data-wk-food]');
    if (wf) { wf.closest('.app-sheet-overlay')?.remove(); setSharedDate(wf.dataset.wkFood); return go('food'); }
    const b = e.target.closest('[data-wkm]'); if (b && b.dataset.ds) return dayFoodSheet(b.dataset.ds);
    const day = e.target.closest('[data-wkr-day]'); if (day) return dayFoodSheet(day.dataset.wkrDay);
    const r = e.target.closest('[data-wkr]'); if (!r) return;
    const today = dateToStr(new Date()), d = weekData().filter(x => x.ds <= today);
    if (r.dataset.wkr === 'skip') {
      const rows = d.flatMap(x => Object.values(getSlotLog(x.ds) || {}).flat().filter(m => m && m.tag === 'skip')
        .map(m => infoRow(esc(plainName(m.name)), `${wkDay(x.ds)} · ${Math.round(+m.cal || 0).toLocaleString()} cal`)));
      return infoSheet('Marked as Skip', rows.join(''));
    }
    if (r.dataset.wkr === 'protein') {
      const rows = d.filter(x => x.ds < today && x.eat.cal > 0 && (x.eat.p || 0) < TARGETS.p * 0.8)
        .map(x => `<button type="button" class="app-food-row" data-wk-food="${x.ds}"><span><b>${wkDay(x.ds)}</b><small>${Math.round(x.eat.p || 0)} g of ${TARGETS.p} g protein</small></span><span class="cyc-chev">${EBIcons.chevron}</span></button>`);
      return infoSheet('Protein was short', rows.join(''));
    }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-home-week]'); if (!b) return;
    homeWeekOpen = !homeWeekOpen;
    repaintWeek();
  });
  document.addEventListener('click', e => { if (e.target.closest('[data-how]')) { howOpen = !howOpen; repaintWeek(); } });
  function repaintWeek() {
    const card = document.querySelector('#pageHome .app-weekcard')?.closest('.app-listcard');
    if (card) { const tmp = document.createElement('div'); tmp.innerHTML = weekCardHTML(Math.round(computeConsumed(currentDay).cal), isPMSMode() ? PMS_TARGETS.cal : TARGETS.cal); card.replaceWith(tmp.firstElementChild); }
  }
  function paintHomeWeek() {
    const box = $('homeWeekCal'), sec = $('weeklyTrackerSection'); if (!box) return;
    const q = c => { const el = sec && sec.querySelector(c); return el ? el.textContent.trim() : ''; };
    const val = q('.week-card-val'), sub = q('.week-card-sub').replace(/\s*net$/, '');
    box.textContent = val || '0';
    const sb = $('homeWeekSub'); if (sb) sb.textContent = sub ? `${sub} cal` : '';
  }
  function updateMini() {
    const mini = $('trackerMini'), bars = $('calDayBars'); if (!mini || !bars) return;
    // A display-only copy of the Eaten row and its bar: no ids, no tap actions.
    const copy = bars.cloneNode(true); copy.removeAttribute('id');
    copy.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    copy.querySelectorAll('[data-macros-toggle]').forEach(el => { el.removeAttribute('data-macros-toggle'); el.removeAttribute('aria-expanded'); el.tabIndex = -1; });
    mini.replaceChildren(copy);
  }

  let painting = false;
  function repaint() {
    if (painting) return; painting = true;
    try {
      updateMini();
      paintFoodHead(); paintWrapBtn(); markPicked(); markHomePicked(); presetToggle(); trackerFold(); try { const bn = document.querySelector('#pageFitness .app-fit-burned'); if (bn) bn.innerHTML = ''; } catch {} updateWeekMini(); paintHomeWeek(); applyTint(); pushWidget();
      if (active === 'food') { paintWords(); window.EBDayMode && EBDayMode.paint(); }
      if (active === 'home') { renderHome(); try { paintPhaseLine(); } catch {} }
      if (active === 'fitness') renderFitnessPage();
      if (active === 'cycle') renderCyclePage();
    } finally { painting = false; }
  }

  // Move the calendar and day tabs into the open page.
  function placeShared(page) {
    const slot = page.id === 'appParking' ? page : page.querySelector('.app-shared'); if (!slot) return;
    // One date picker on every page: the cycle strip. On Nutrition and Fitness,
    // tapping a day of this week picks the day to log (it replaces the Mon–Sun tabs).
    const park = $('appParking');
    slot.appendChild($('cycleSection'));
    const days = document.querySelector('.day-tabs');
    if (days) park.appendChild(days);
    // Moving the strip resets its scroll; repaint, then put back the week she was looking at on the last tab.
    if (page.id !== 'appParking') {
      const keep = stripWeek;
      try { renderCycleCalendar(); } catch {} markPicked();
      // Put the week back straight away, before the page is drawn, so the strip doesn't slide into place
      // on every tab switch (Ash, 28 Dec); the second try catches a late layout.
      if (keep) { scrollStripTo(keep); requestAnimationFrame(() => requestAnimationFrame(() => scrollStripTo(keep))); }
    }
  }
  // One calendar position across all tabs: remember the first day showing whenever the strip scrolls.
  let stripWeek = null;
  // Where the first day sits when the strip is scrolled to the very start (the strip's own inset included).
  const stripEdge = (wrap, cells) => cells[0].getBoundingClientRect().left + wrap.scrollLeft;
  // For the calendar's own redraw (index.html): put back the week she was looking at, if any.
  window.EBScrollStrip = () => { if (!stripWeek) return false; scrollStripTo(stripWeek); return true; };
  function scrollStripTo(ds) {
    const wrap = $('cycleCalWrap'); if (!wrap) return;
    const cells = [...wrap.querySelectorAll('.cycle-day-cell')], c = cells.find(x => x.dataset.date === ds); if (!c || !cells[0]) return;
    wrap.scrollLeft += c.getBoundingClientRect().left - stripEdge(wrap, cells);
  }
  document.addEventListener('scroll', e => {
    const wrap = e.target; if (!wrap || wrap.id !== 'cycleCalWrap') return;
    const cells = [...wrap.querySelectorAll('.cycle-day-cell')]; if (!cells[0]) return;
    const edge = stripEdge(wrap, cells);
    let best = null, d = Infinity;   // the day whose left edge sits nearest the strip's left edge (measured on screen, so tabs never drift)
    for (const x of cells) { const dx = Math.abs(x.getBoundingClientRect().left - edge); if (dx < d) { d = dx; best = x; } else if (best) break; }
    if (best) stripWeek = best.dataset.date;
  }, true);

  // Strip ↔ logging day (Nutrition and Fitness)
  const WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  function dayKeyFor(ds) { return WEEK.find(k => { try { return dateStrForDay(k) === ds; } catch { return false; } }); }
  function markPicked() {
    const picking = active === 'food' || active === 'fitness';
    let ds = null; try { ds = selectedDateStr(); } catch {}
    document.querySelectorAll('#cycleSection .cycle-day-cell').forEach(c => {
      c.classList.toggle('picked', picking && c.dataset.date === ds);
      c.classList.toggle('in-week', picking && !!dayKeyFor(c.dataset.date));
    });
  }
  document.addEventListener('click', e => {
    if (active !== 'food' && active !== 'fitness') return;
    const cell = e.target.closest('#cycleSection .cycle-day-cell'); if (!cell || !cell.dataset.date) return;
    e.stopPropagation(); e.preventDefault();
    // Any date, past or ahead: move to its week, then open that day.
    setSharedDate(cell.dataset.date);
    switchDay(currentDay); markPicked(); applyTint();
  }, true);

  function closeOverlays() {
    if (window.EBAssistant && EBAssistant.isOpen && EBAssistant.isOpen()) EBAssistant.close(true);
    if (window.EBProfile && EBProfile.isOpen && EBProfile.isOpen()) EBProfile.close();
    if (window.EBDayMode && EBDayMode.closeSubpages) EBDayMode.closeSubpages();
  }
  // Cravings logged on Menstruation open the full craving finder on Nutrition.
  const CRAVE_QUERY = { sweet: 'sweet', salty: 'salty', carbs: 'comfort', chocolate: 'chocolate', spicy: 'spicy', fried: 'fried' };
  function openCraving(c) {
    go('food');
    const inp = $('cravingInput'); if (!inp) return;
    inp.value = CRAVE_QUERY[c] || c;
    try { handleCraving(); } catch {}
    setTimeout(() => window.scrollTo({ top: $('cravingWrap').getBoundingClientRect().top + window.scrollY - 96, behavior: 'smooth' }), 60);
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-go-tab]'); if (b) go(b.dataset.goTab); });   // Home's Eaten / Burned rows
  function go(tab, initial) {
    if (tab === 'chat') { if (window.EBProfile && EBProfile.isOpen()) EBProfile.close(); if (window.EBAssistant && !EBAssistant.isOpen()) EBAssistant.open(); return markActive(); }
    if (tab === 'profile') { if (window.EBAssistant && EBAssistant.isOpen()) EBAssistant.close(true); if (window.EBProfile && !EBProfile.isOpen()) EBProfile.open(); return markActive(); }
    closeOverlays();
    if (!PAGES.includes(tab)) tab = 'home';
    if (!initial && tab !== active) window.EBAnalytics && EBAnalytics.track('tab_viewed', { tab });
    // Home and Menstruation always show this week; Nutrition / Fitness keep the week she picked.
    // All four tabs show the one shared date (picked on any of them).
    applySharedDate();
    active = tab;
    document.body.dataset.tab = tab;
    PAGES.forEach(t => { pageEl(t).hidden = t !== tab; });
    placeShared(pageEl(tab));
    if (tab === 'cycle') { renderCyclePage(); survivalBadge(); }
    if (tab === 'home') { renderHome(); try { renderWeeklyTracker(); } catch {} }
    if (tab === 'fitness') { renderFitnessPage(); try { renderActivity(); } catch {} }
    if (tab === 'food') { try { renderTracker(); renderSlotSection(); } catch {} paintFoodHead(); paintWords(); window.EBDayMode && EBDayMode.paint(); }
    applyTint();
    const mini = $('trackerMini'); if (mini && tab !== 'food') mini.classList.remove('show');
    const wm = $('weekMini'); if (wm && tab !== 'home') wm.classList.remove('show');
    history.replaceState(null, '', '#' + tab);
    try { paintPhaseLine(); } catch {}
    if (!initial) window.scrollTo(0, 0);
    markActive();
  }
  // Luna and Profile are overlays: their tab lights up while they're open.
  // Fitness: "Log a workout" shows just name + cal; common workouts open on demand.
  function presetToggle() {
    const box = $('activityPresets'); if (!box) return;
    // Order: name/cal row → the workout chips (always shown) → what's logged today
    const custom = box.parentElement.querySelector('.activity-custom'), logged = $('activityList');
    if (custom && custom.nextElementSibling !== box) custom.after(box);
    if (logged && box.nextElementSibling !== logged) box.after(logged);
    $('presetsToggle')?.remove();
    box.hidden = false;
  }

  function markActive() {
    const overlay = document.querySelector('.as-overlay') ? 'chat' : (window.EBProfile && EBProfile.isOpen && EBProfile.isOpen()) ? 'profile' : null;
    document.querySelectorAll('.eb-tabbar [data-tab]').forEach(b => {
      const on = b.dataset.tab === (overlay || active);
      b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'page' : 'false');
    });
  }

  // ── Tick sequence: a ticked row leaving a list (Home "Today"; used wherever a ticked item leaves) ──
  // 0–150ms the tick draws in · to 600ms it rests with a grey title · 600–850ms the row slides left 40px and fades ·
  // 850–1100ms the rows below close the gap (the next one slides up and fades in). Undo bar for 4s; Undo plays it back.
  // A second tap during the sequence finishes the first at once, then starts the next. Reduce Motion: fades only.
  // Rows that stay put (a workout that's now done) just tick, then save at 600ms.
  let tickRun = null;
  const reduceMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rowTops(list) { const m = new Map(); if (list) list.querySelectorAll('[data-key]').forEach(r => m.set(r.dataset.key, r.getBoundingClientRect().top)); return m; }
  // After a repaint, slide each row from where it was to where it is now; new rows rise (or come back from the left) and fade in.
  function flipRows(list, before, from) {
    if (!list) return;
    const still = reduceMotion();
    list.querySelectorAll('[data-key]').forEach(r => {
      const was = before.get(r.dataset.key), dy = was == null ? 0 : was - r.getBoundingClientRect().top;
      if (was != null && !dy) return;
      r.classList.add('row-flip');
      if (was == null) { r.classList.add(from === 'left' && !still ? 'row-in-left' : 'row-in'); }
      else if (!still) r.style.translate = `0 ${dy}px`;
      void r.offsetWidth;   // start from there…
      r.classList.add('row-go'); r.style.translate = ''; r.classList.remove('row-in', 'row-in-left');   // …and ease to here
      setTimeout(() => r.classList.remove('row-flip', 'row-go'), 300);
    });
  }
  function tickSequence(btn, { commit, undo, label, leaves }) {
    if (tickRun) {   // a second tap: finish the first now (the list redraws), then start this one on the redrawn row
      const pg = btn.closest('.app-page'), sel = btn.dataset.logNext ? `[data-log-next="${btn.dataset.logNext}"]` : `[data-log-opt="${btn.dataset.logOpt}"]`;
      tickRun.finish();
      const again = pg && pg.querySelector(sel); if (!again || again.classList.contains('on')) return; btn = again;
    }
    const row = btn.closest('.app-plan-row, .fit-main'), list = btn.closest('.app-list-inner');
    btn.classList.add('on'); btn.setAttribute('aria-checked', 'true');
    if (row) row.classList.add('is-done');
    try { window.EBNative && EBNative.haptic('light'); } catch {}
    const timers = [];
    let finished = false;
    const save = animate => {
      const before = animate && leaves ? rowTops(list) : null;
      commit(); repaint();
      if (before) flipRows(document.querySelector('#pageHome .app-list-inner'), before, 'below');
      undoToast(label, () => {
        const l = document.querySelector('#pageHome .app-list-inner'), b = rowTops(l);
        undo(); repaint();
        flipRows(document.querySelector('#pageHome .app-list-inner'), b, 'left');
      }, 4000);
    };
    const run = {
      finish() { if (finished) return; finished = true; timers.forEach(clearTimeout); tickRun = null; save(false); }
    };
    tickRun = run;
    timers.push(setTimeout(() => {
      if (!leaves) return run.finish();
      if (row) row.classList.add('row-leaving');
      timers.push(setTimeout(() => { if (finished) return; finished = true; tickRun = null; save(true); }, 250));
    }, 600));
  }

  // Undo a suggested workout: remove it from the day and take back its goal tick.
  function unlogWorkout(ds, o) {
    const list = getActivities(ds), i = list.map(a => a.name).lastIndexOf(o.name); if (i < 0) return;
    list.splice(i, 1); setActivities(ds, list);
    const key = typeof fitnessKeyForActivity === 'function' ? fitnessKeyForActivity(o.name) : null, counts = getFitnessCounts();
    if (key && counts[key]) { counts[key] -= 1; if (counts[key] <= 0) delete counts[key]; setFitnessCounts(counts); }
    window.EBAnalytics && EBAnalytics.track('workout_removed', { source: 'suggested' });
    try { renderFitness(); renderActivity(); renderTracker(); renderWeeklyTracker(); } catch {}
    EB.toast(`${o.name} unticked`);
    repaint();
  }
  function logWorkout(ds, o, quiet) {
    window.EBAnalytics && EBAnalytics.track('workout_logged', { source: 'suggested', kind: o.kind || '' });
    const list = getActivities(ds);
    list.push({ name: o.name, cal: o.kcal, ts: Date.now(), suggested: ds });
    setActivities(ds, list);
    if (typeof tickGoalForActivity === 'function') tickGoalForActivity(o.name, ds);
    window.EBNative && EBNative.haptic();
    renderActivity(); renderTracker(); try { renderWeeklyTracker(); } catch {}
    if (!quiet) EB.toast(`${o.name} logged`);
  }

  function onPageClick(e) {
    const t = e.target;
    if (t.closest('[data-coach-next]')) { coachTap++; coachSaid = true; try { window.EBNative && EBNative.haptic('light'); } catch {} return renderHome(); }
    if (t.closest('[data-show-done]')) { showDone = !showDone; return renderHome(); }
    const ln = t.closest('[data-log-next]');
    if (ln) {
      e.stopPropagation();
      const ds = selectedDateStr(), sid = ln.dataset.logNext, sl = mealSlots().find(x => x.id === sid);
      if (ln.classList.contains('on')) { restoreDefault(sid, ds); return repaint(); }
      return tickSequence(ln, { leaves: true, label: `${sl ? sl.name : 'Meal'} marked eaten`,
        commit: () => acceptDefault(sid, ds), undo: () => restoreDefault(sid, ds) });
    }
    // Home: a ticked workout row unticks the workouts logged from a suggestion (Apple Health ones stay).
    const ud = t.closest('[data-unlog-day]');
    if (ud) {
      e.stopPropagation();
      const ds = ud.dataset.unlogDay, mine = getActivities(ds).filter(a => a.suggested === ds);
      mine.forEach(a => unlogWorkout(ds, { name: a.name }));
      return;
    }
    const lo = t.closest('[data-log-opt]');
    if (lo && !lo.disabled) {
      e.stopPropagation();
      const ds = selectedDateStr(), o = optByKind(ds, lo.dataset.logOpt); if (!o) return;
      if (lo.classList.contains('on')) return unlogWorkout(ds, o);   // tapping a ticked workout unticks it
      // Undo puts back exactly what was there: the day's workouts and this week's goal counts.
      const acts = JSON.stringify(getActivities(ds)), counts = JSON.stringify(getFitnessCounts());
      return tickSequence(lo, { leaves: false, label: `${o.name} logged`, quiet: true,
        commit: () => logWorkout(ds, o, true),
        undo: () => { setActivities(ds, JSON.parse(acts)); setFitnessCounts(JSON.parse(counts)); try { renderFitness(); renderActivity(); renderTracker(); renderWeeklyTracker(); } catch {} } });
    }
    const cm = t.closest('[data-crave-more]');
    if (cm) { e.preventDefault(); return openCraving(cm.dataset.craveMore); }
    const g = t.closest('[data-go]'); if (g) { e.preventDefault(); return go(g.dataset.go); }
    const en = t.closest('[data-energy]');
    if (en) { const ds0 = selectedDateStr(), v0 = +en.dataset.energy; setEnergy(ds0, lvlOf(energyFor(ds0)) === v0 ? 0 : v0); window.EBAnalytics && EBAnalytics.track('energy_logged'); return repaint(); }
    const tb = t.closest('[data-time]');
    if (tb) { const ds0 = selectedDateStr(), v0 = +tb.dataset.time; setTime(ds0, timeFor(ds0) === v0 ? 0 : v0); window.EBAnalytics && EBAnalytics.track('time_logged'); return repaint(); }
    const fi = t.closest('[data-food-idea]');
    if (fi) { if (window.EBFoodLog) { go('food'); EBFoodLog.focusSearch(fi.dataset.ideaSlot || null, fi.dataset.foodIdea, { cal: +fi.dataset.ideaCal || null }); } return; }
    if (t.closest('[data-cyclog-open]')) { logDraft = draftFor(viewDs()); return renderCyclePage(); }
    if (t.closest('[data-cyclog-cancel]')) { logDraft = null; return renderCyclePage(); }
    if (t.closest('[data-cyclog-save]')) { saveLog(); return renderCyclePage(); }
    const cd = t.closest('[data-cyclog-day]');
    if (cd) { const x = cd.dataset.cyclogDay; setSharedDate(x); logDraft = draftFor(x); return renderCyclePage(); }
    if (logDraft) {
      const d = logDraft;
      if (t.closest('[data-cyclog-start]')) { d.start = !d.start; return syncLogSheet(); }
      if (t.closest('[data-cyclog-pms]')) { d.pms = !d.pms; return syncLogSheet(); }
      const fl = t.closest('[data-flow]'); if (fl) { d.flow = d.flow === fl.dataset.flow ? null : fl.dataset.flow; return syncLogSheet(); }
      const mo = t.closest('[data-mood]'); if (mo) { d.mood = toggleIn(d.mood, mo.dataset.mood); return syncLogSheet(); }
      const cr = t.closest('[data-crave]'); if (cr) { d.cravings = toggleIn(d.cravings, cr.dataset.crave); return syncLogSheet(); }
      const wa = t.closest('[data-water]'); if (wa) { const n = +wa.dataset.water; d.water = d.water === n ? n - 1 : n; return syncLogSheet(); }
      const sy = t.closest('[data-sym]');
      if (sy) { const v = sy.dataset.sym; d.syms = d.syms.includes(v) ? d.syms.filter(x => x !== v) : v === 'none' ? ['none'] : d.syms.filter(x => x !== 'none').concat(v); return syncLogSheet(); }
    }
    if (t.closest('[data-period-log]')) return pickPeriodDate();
    const rm = t.closest('[data-period-remove]');
    if (rm) { if (confirm('Remove this period date?')) { removePeriodStart(rm.dataset.periodRemove); renderCyclePage(); } return; }
    const hb = t.closest('[data-health]');
    if (hb && hb.dataset.health === 'web') { EB.toast('Apple Health connects in the iPhone app'); return; }
    if (hb && window.EBHealth) {
      (hb.dataset.health === 'connect' ? EBHealth.connect() : EBHealth.syncIn().then(() => EBHealth.syncOut()))
        .then(() => { EB.toast('Apple Health synced'); repaint(); })
        .catch(e => EB.toast(e && e.message === 'unavailable' ? 'Apple Health isn’t available on this device' : 'Apple Health: ' + ((e && e.message) || e)));
      return;
    }
    if (t.closest('[data-fit-reset]')) {
      const ds = selectedDateStr();
      if (!confirm(`Reset workouts and energy for ${DAY_NAMES[currentDay]}?`)) return;
      setActivities(ds, []); setEnergy(ds, 0);
      renderActivity(); renderTracker(); try { renderWeeklyTracker(); } catch {}
      return;
    }
    const sh = t.closest('[data-sheet]');
    if (sh) {
      const body = sh.dataset.sheet === 'bedside' ? $('bedsideBody') : $('mealPrepBody');
      if (body) openPage(sh.dataset.sheet === 'bedside' ? 'Snacks' : 'Meal prep', body);
      return;
    }
    if (t.closest('[data-food-search]')) {
      go('food'); if (window.EBFoodLog) EBFoodLog.focusSearch();
    }
  }


  // ── Words from meals: "Roasted chana + chaas" → chana, chaas ──
  const STOP = new Set(('and with the for from into over plus side bowl style quick easy light fresh hot cold warm mini home made homemade ' +
    'cup cups tbsp tsp small big large roasted boiled grilled fried baked steamed toasted stuffed spiced plain extra half full your').split(' '));
  const KEEP_S = new Set(['oats', 'greens', 'sprouts', 'chips', 'nuts', 'seeds', 'peas', 'beans', 'lentils', 'hummus', 'chickpeas', 'dates', 'grapes', 'berries']);
  function topWords(names, n) {
    const c = {};
    // "eggs" and "egg" count as one word; a few words are always plural.
    const one = w => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') && !KEEP_S.has(w)) ? w.slice(0, -1) : w;
    names.forEach(nm => String(nm).toLowerCase().split(/[^a-z]+/).forEach(w => { w = one(w); if (w.length >= 3 && !STOP.has(w)) c[w] = (c[w] || 0) + 1; }));
    return Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n);
  }

  // Nutrition: this week's plan as a block of words, sized by how often each one appears.
  function wordsHTML() {
    const names = [];
    DAY_ORDER.forEach(k => mealSlots().forEach(sl => { const m = getEffectiveDefaultMeal(sl, k, isPMSMode()); if (m) names.push(m.name); }));
    const words = topWords(names, 14);
    if (words.length < 3) return '';
    const max = words[0][1], min = words[words.length - 1][1];
    // Three steps from the type system: header 20/700, title 16/600, secondary 14/400.
    const step = n => n === max ? 'wc-1' : n > (max + min) / 2 ? 'wc-2' : 'wc-3';
    // Biggest in the middle, smaller ones fanning out to both sides: reads as a poster, not a list.
    const order = [];
    words.forEach((w, i) => { if (i % 2) order.push([w, i]); else order.unshift([w, i]); });
    return `<p class="app-card-label">This week in words</p>
      <p class="app-words-cloud">${order.map(([[w, n], i]) => `<span class="${i === 0 ? 'top ' : ''}${step(n)}">${esc(w)}</span>`).join(' ')}</p>
      <p class="app-muted">What’s in this week’s plan, sized by how often it comes up.</p>`;
  }
  function paintWords() {
    const el = $('weekWords'); if (!el) return;
    const html = wordsHTML(); el.hidden = !html; if (html) el.innerHTML = html;
  }

  // ── Weekly poster ──
  // Everything eaten on one date: logged meals, wake-up items and older custom meals.
  function dayTotals(ds) {
    const t = { cal: 0, p: 0, c: 0, f: 0, fib: 0 };
    const add = m => { if (!m) return; t.cal += +m.cal || 0; t.p += +m.p || 0; t.c += +m.c || 0; t.f += +m.f || 0; t.fib += +m.fib || 0; };
    const log = getSlotLog(ds), sig = new Set();
    Object.values(log).forEach(v => (Array.isArray(v) ? v : [v]).forEach(m => { if (m && m.cal) { add(m); sig.add((m.name || '') + '|' + (m.cal || 0)); } }));
    try { add(wakeupTotals(ds)); } catch {}
    try { getCustomMeals(ds).forEach(m => { if (!sig.has((m.title || m.name || '') + '|' + (m.cal || 0))) add(m); }); } catch {}
    try { if (window.EBDayMode) add(EBDayMode.estimate(ds)); } catch {}   // ticked Guide meals (estimate)
    return t;
  }
  // The goal decides the poster's headline: deficit, surplus or days at maintenance.
  function goalMode() {
    const p = EB.getProfile();
    try { const n = window.EBPlanner && EBPlanner.numbers(p); if (n) return n.losing ? 'lose' : n.gaining ? 'gain' : 'maintain'; } catch {}
    return p.goal === 'lose' ? 'lose' : (p.goal === 'gain' || p.goal === 'muscle') ? 'gain' : 'maintain';
  }
  function weekData() {
    return DAY_ORDER.map(k => {
      const ds = dateStrForDay(k), acts = getActivities(ds);
      return { ds, info: phaseOf(ds), eat: dayTotals(ds), burned: acts.reduce((a, x) => a + (parseInt(x.cal) || 0), 0), workouts: acts.length };
    });
  }
  // The week in numbers: the headline depends on the goal (deficit, surplus or maintenance).
  function weekSummary(d) {
    const n0 = v => Math.round(v).toLocaleString();
    const logged = d.filter(x => x.eat.cal > 0), days = logged.length;
    const eaten = logged.reduce((a, x) => a + x.eat.cal, 0), burnedLogged = logged.reduce((a, x) => a + x.burned, 0);
    const need = TDEE * days + burnedLogged;        // what the body used on the logged days
    const mode = goalMode();
    let big, label, sub;
    if (!days) { big = '0'; label = 'DAYS LOGGED'; sub = 'Log meals to see your week'; }
    else if (mode === 'maintain') {
      const ok = logged.filter(x => Math.abs(x.eat.cal - x.burned - TDEE) <= TDEE * 0.1).length;
      big = `${ok}/${days}`; label = 'DAYS AT MAINTENANCE'; sub = `Within 10% of ${n0(TDEE)} cal a day`;
    } else {
      const diff = mode === 'lose' ? need - eaten : eaten - need;   // positive = on track
      big = n0(Math.abs(diff));
      label = mode === 'lose' ? (diff >= 0 ? 'CAL DEFICIT' : 'CAL OVER MAINTENANCE') : (diff >= 0 ? 'CAL EXTRA EATEN' : 'CAL SHORT OF YOUR GOAL');
      sub = `About ${(Math.abs(diff) / CAL_PER_KG).toFixed(2)} kg ${mode === 'lose' ? (diff >= 0 ? 'lost' : 'gained') : (diff >= 0 ? 'toward your gain' : 'below plan')} · ${days} day${days === 1 ? '' : 's'} logged`;
    }
    const T = isPMSMode() ? PMS_TARGETS : TARGETS;
    const avg = k => days ? logged.reduce((a, x) => a + x.eat[k], 0) / days : 0;
    const burned = d.reduce((a, x) => a + x.burned, 0), workouts = d.reduce((a, x) => a + x.workouts, 0);
    return { big, label, sub, days, T, avg, burned, workouts };
  }
  // ── Weekly goals: her own. Add, remove, or change how often. Saved in mealPlan_fitnessGoals (backed up). ──
  // Saved as { v: 2, list: [{ key, name, min, max }] }. Older builds saved { key: { min, max, hidden } }
  // for four goals everyone had; those are kept only if she changed or ticked them.
  const GOALS_KEY = 'mealPlan_fitnessGoals';
  const GOAL_IDEAS = ['Weight training', 'Pilates', 'Yoga', 'Walk', 'Running', 'Dance class', 'Badminton', 'Swim', 'Cycling', 'Jump rope'];
  const clampN = n => Math.min(7, Math.max(1, parseInt(n) || 1));
  function applyGoalEdits() {
    if (typeof FITNESS_GOALS === 'undefined') return;
    let saved = null; try { saved = JSON.parse(localStorage.getItem(GOALS_KEY) || 'null'); } catch {}
    let list = [];
    if (saved && saved.v === 2 && Array.isArray(saved.list)) list = saved.list;
    else {
      const old = saved || {}, counts = getFitnessCounts();
      list = GOAL_PRESETS.filter(p => {
        const e = old[p.key];
        if (e && e.hidden) return false;
        return (counts[p.key] || 0) > 0 || !!(e && (e.min !== p.min || e.max !== p.max));
      }).map(p => { const e = old[p.key] || {}; return { key: p.key, name: p.name, min: e.min || p.min, max: e.max || p.max }; });
      // Write the new shape only when there was something to carry over, so a fresh
      // device never pushes an empty list over goals still on their way from sync.
      if (saved || list.length) { try { localStorage.setItem(GOALS_KEY, JSON.stringify({ v: 2, list })); } catch {} }
    }
    FITNESS_GOALS.length = 0;
    list.forEach(g => {
      if (!g || !g.key || !g.name) return;
      const min = clampN(g.min);
      FITNESS_GOALS.push({ key: g.key, name: g.name, min, max: Math.max(min, clampN(g.max)) });
    });
  }
  function openGoalsSheet() {
    if (document.querySelector('.goals-sheet')) return;
    let draft = FITNESS_GOALS.map(g => ({ key: g.key, name: g.name, min: g.min, max: g.max }));
    // A full page with a back arrow, the same as Manage for challenges.
    const ov = document.createElement('div'); ov.className = 'ob pf app-subpage goals-sheet'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Goals this week');
    const rowHTML = d => `<div class="goal-edit" data-goal="${esc(d.key)}">
        <div class="goal-edit-top"><b>${esc(d.name)}</b><button type="button" class="app-link-btn" data-goal-remove aria-label="Remove ${esc(d.name)}">Remove</button></div>
        <div class="goal-edit-range">
          <span class="goal-step"><button type="button" data-goal-step="min:-1" aria-label="Fewer, at least">−</button><b>${d.min}</b><button type="button" data-goal-step="min:1" aria-label="More, at least">+</button></span>
          <span>to</span><span class="goal-step"><button type="button" data-goal-step="max:-1" aria-label="Fewer, at most">−</button><b>${d.max}</b><button type="button" data-goal-step="max:1" aria-label="More, at most">+</button></span>
          <span>times a week</span>
        </div></div>`;
    const has = name => draft.some(d => actBase(d.name) === actBase(name));
    const paint = () => {
      ov.querySelector('.goals-list').innerHTML = draft.length ? draft.map(rowHTML).join('') : '<p class="goal-none">No goals yet. Pick one above or type your own.</p>';
      ov.querySelector('.goal-add-chips').innerHTML = GOAL_IDEAS.filter(n => !has(n)).map(n => `<button type="button" class="eb-chip" data-goal-add="${esc(n)}">${esc(n)}</button>`).join('');
    };
    const add = name => {
      const n = String(name || '').trim().replace(/\s+/g, ' ');
      if (!n || has(n)) return;
      const slug = actBase(n).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'goal';
      let key = 'g_' + slug, i = 2; while (draft.some(d => d.key === key) || GOAL_PRESETS.some(p => p.key === key)) key = `g_${slug}-${i++}`;
      draft.push({ key, name: n.charAt(0).toUpperCase() + n.slice(1), min: 2, max: 3 });
      paint();
    };
    ov.innerHTML = `<div class="ob-top"><button type="button" class="eb-icon-btn" data-goals-x aria-label="Back"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button><h1 class="pf-title">Goals this week</h1><span class="eb-icon-btn" aria-hidden="true"></span></div>
      <div class="ob-body app-subpage-body">
        <div class="goal-add"><p class="eb-group-label">Add a goal</p><div class="goal-add-chips"></div>
          <form class="goal-add-row"><input class="eb-input" type="text" name="goal" placeholder="Or type one, like Tennis" aria-label="Activity for a new goal" autocomplete="off" maxlength="40"><button type="submit" class="eb-btn secondary">Add</button></form></div>
        <div class="goals-list"></div>
        <div class="eb-cta-row"><button type="button" class="eb-btn secondary" data-goals-x>Cancel</button><button type="button" class="eb-btn primary" data-goals-save>Save</button></div></div>`;
    document.body.appendChild(ov); paint();
    ov.querySelector('.goal-add-row').addEventListener('submit', e => { e.preventDefault(); const f = e.target.goal; add(f.value); f.value = ''; });
    ov.addEventListener('click', e => {
      const t = e.target;
      if (t.closest('[data-goals-x]')) return ov.remove();
      const ad = t.closest('[data-goal-add]'); if (ad) return add(ad.dataset.goalAdd);
      const row = t.closest('[data-goal]'), d = row && draft.find(x => x.key === row.dataset.goal);
      if (t.closest('[data-goal-remove]') && d) { draft = draft.filter(x => x !== d); return paint(); }
      const st = t.closest('[data-goal-step]');
      if (st && d) {
        const [k, n] = st.dataset.goalStep.split(':');
        d[k] = clampN(d[k] + +n);
        if (k === 'min' && d.max < d.min) d.max = d.min;
        if (k === 'max' && d.min > d.max) d.min = d.max;
        return paint();
      }
      if (t.closest('[data-goals-save]')) {
        try { localStorage.setItem(GOALS_KEY, JSON.stringify({ v: 2, list: draft })); } catch {}
        applyGoalEdits(); ov.remove();
        try { renderFitness(); } catch {}
        try { renderFitnessPage(); } catch {}
      }
    });
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-goals-manage]')) openGoalsSheet(); });

  // ── Wrap up: the day and the week so far, and where this pace lands by Sunday ──
  // Deficit per logged day = maintenance + what workouts burned − what she ate (7,700 cal ≈ 1 kg).
  // Expected weight = latest weight − average daily deficit × days left this week ÷ 7,700.
  const WRAP_KEY = 'mealPlan_wrapped';
  function wrapData() {
    let ds = dateToStr(new Date()); try { ds = selectedDateStr(); } catch {}
    const d = weekData(), idx = Math.max(0, d.findIndex(x => x.ds === ds));
    const T = isPMSMode() ? PMS_TARGETS : TARGETS;
    const day = d[idx], logged = d.slice(0, idx + 1).filter(x => x.eat.cal > 0);
    const def = x => TDEE + x.burned - x.eat.cal;
    const total = logged.reduce((a, x) => a + def(x), 0), avg = logged.length ? total / logged.length : 0;
    const left = d.length - 1 - idx;
    const w = (typeof getWeight === 'function' && getWeight()) || {}, unit = w.unit || 'kg', cur = +w.current || null;
    const toUnit = kg => unit === 'lb' ? kg * 2.20462 : kg;
    const soFarKg = total / CAL_PER_KG, aheadKg = avg * left / CAL_PER_KG;
    const sunday = new Date(d[d.length - 1].ds + 'T00:00');
    return { ds, day, T, logged, total, avg, left, unit, cur, soFar: toUnit(soFarKg),
             expected: cur != null ? cur - toUnit(aheadKg) : null, sunday, dayDef: day.eat.cal ? def(day) : null };
  }
  // The day's meals in page order, each with its foods and calories.
  function dayMeals(ds) {
    let l = {}; try { l = getSlotLog(ds) || {}; } catch {}
    const names = {}; try { mealSlots().forEach(x => { names[x.id] = x.name; }); } catch {}
    [...MEAL_SLOTS, ...PMS_MEAL_SLOTS].forEach(x => { if (!names[x.id]) names[x.id] = x.name; });
    const order = Object.keys(names), at = k => order.includes(k) ? order.indexOf(k) : 99;
    const calOf = m => Math.round(+m.cal || (Array.isArray(m.parts) ? m.parts.reduce((a, x) => a + (+x.cal || 0), 0) : 0));
    return Object.keys(l).sort((a, b) => at(a) - at(b)).map(k => ({
      name: String(names[k] || k).replace(/^(morning|evening) snack$/i, 'Snack'),
      items: (Array.isArray(l[k]) ? l[k] : l[k] ? [l[k]] : []).filter(m => m && m.name).map(m => ({ name: plainName(m.name), cal: calOf(m) }))
    })).filter(x => x.items.length);
  }
  // The page: one summary card (sections divided by hairlines, one row pattern), a note to add, Share and Edit my day.
  const NOTE_KEY = 'eb_daynote';
  const noteFor = ds => { try { return JSON.parse(localStorage.getItem(NOTE_KEY) || '{}')[ds] || ''; } catch { return ''; } };
  function setNote(ds, v) {
    try { const m = JSON.parse(localStorage.getItem(NOTE_KEY) || '{}'); if (v.trim()) m[ds] = v; else delete m[ds]; localStorage.setItem(NOTE_KEY, JSON.stringify(m)); } catch {}
  }
  function wrapHTML(W) {
    const n0 = v => Math.round(v).toLocaleString(), e = W.day.eat;
    const row = (name, sub, num, unit) => `<li><div><b>${esc(name)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div><p class="wrap-num">${num}${unit ? ` <small>${unit}</small>` : ''}</p></li>`;
    const sec = (label, rows) => rows.length ? `<section><p class="wrap-label">${label}</p><ul class="wrap-list">${rows.join('')}</ul></section>` : '';
    const d = new Date(W.ds + 'T00:00');
    const date = `${d.toLocaleDateString('en-GB', { weekday: 'long' })}, ${d.getDate()} ${d.toLocaleDateString('en-GB', { month: 'short' })}`;
    const info = phaseOf(W.ds);
    // Totals: hide what has nothing in it rather than show a zero
    const balance = e.cal ? e.cal - TDEE - W.day.burned : null;
    const totals = [['Eaten', e.cal ? n0(e.cal) : null], ['Burned', W.day.burned ? n0(W.day.burned) : null],
      ['Balance', balance == null ? null : `${balance < 0 ? '−' : '+'}${n0(Math.abs(balance))}`]].filter(x => x[1] != null);
    // No time of day: when she logged isn't when she ate (she often logs late)
    const meals = W.meals.map(m => row(m.items.map(x => x.name).join(' + '), m.name, n0(m.items.reduce((a, x) => a + x.cal, 0)), 'cal'));
    const macros = e.cal ? macroRingsHTML([['Protein', 'p'], ['Carbs', 'c'], ['Fat', 'f'], ['Fibre', 'fib']].map(([label, k]) => ({ label, v: e[k], tg: W.T[k] }))) : '';
    let acts = []; try { acts = getActivities(W.ds) || []; } catch {}
    const moves = acts.filter(a => a && a.name).map(a => {
      if (a.hk === 'daily') return a.steps ? row('Steps', `${n0(a.steps)} steps`, n0(a.cal || 0), 'cal') : row('Everyday movement', '', n0(a.cal || 0), 'cal');
      const m = String(a.name).match(/^(.*?)[,·]\s*(\d+\s*min)\b/);
      return row(m ? m[1].trim() : a.name, a.mins ? `${a.mins} min` : m ? m[2] : '', n0(a.cal || 0), 'cal');
    });
    // How I felt: what she logged that day (energy, and cravings from her symptoms)
    const felt = [], en = lvlOf(energyFor(W.ds)), sym = symLog()[W.ds];
    if (en) felt.push(row('Energy', '', ENERGY.find(x => x.v === en).t, ''));
    if (sym && sym.length) felt.push(row('Cravings', '', sym.includes('cravings') ? 'Yes' : 'None', ''));
    const fine = W.logged.length
      ? `At this pace, about ${kg(Math.abs(W.avg * 7 / CAL_PER_KG * (W.unit === 'lb' ? 2.20462 : 1)))} ${W.unit} ${W.avg >= 0 ? '' : 'gained '}a week. Water weight shifts around your period, so the weekly trend matters more than one day.`
      : '';
    return `<div class="app-card wrap-card${info ? ' app-glow-edge' : ''}"${info ? ` style="${phVars(info.phase)}"` : ''}>
        <section class="wrap-head"><p class="wrap-date">${date}</p>${info ? `<p class="wrap-cycle"><i class="wrap-dot" aria-hidden="true"></i>Cycle day ${info.dayNum} · ${PHASE_STYLE[info.phase].word}</p>` : ''}</section>
        ${totals.length ? `<section class="wrap-totals">${totals.map(([k, v]) => `<div><span>${k}</span><b>${v} <small>cal</small></b></div>`).join('')}</section>` : ''}
        ${sec('Meals', meals)}${macros ? `<section><p class="wrap-label">Macros</p>${macros}</section>` : ''}${sec('Movement', moves)}${sec('How I felt', felt)}
        <section class="wrap-note"><label class="wrap-label" for="wrapNote">My note</label><textarea id="wrapNote" class="wrap-note-in" rows="1" maxlength="400" placeholder="Add a note before you share">${esc(noteFor(W.ds))}</textarea></section>
      </div>
      ${fine ? `<p class="wrap-fine">${fine}</p>` : ''}
      <div class="eb-cta-row"><button type="button" class="eb-btn secondary" data-wrap-edit>Edit my day</button><button type="button" class="eb-btn primary" data-wrap-share>${EBIcons.share}Share</button></div>`;
  }
  function kg(v) { return (Math.round(v * 10) / 10).toFixed(1); }
  function openWrapUp() {
    if (document.querySelector('.wrap-page')) return;
    const W = wrapData(); W.meals = dayMeals(W.ds);
    const pg = document.createElement('div'); pg.className = 'ob pf app-subpage wrap-page';
    pg.setAttribute('role', 'dialog'); pg.setAttribute('aria-modal', 'true'); pg.setAttribute('aria-label', 'Wrap up');
    pg.innerHTML = `<div class="ob-top"><button type="button" class="eb-icon-btn" data-wrap-done aria-label="Back"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button><h1 class="pf-title">Wrap up</h1><span class="eb-icon-btn" aria-hidden="true"></span></div>
      <div class="ob-body app-subpage-body">${wrapHTML(W)}</div>`;
    document.body.appendChild(pg); document.documentElement.classList.add('eb-locked');
    try { const m = JSON.parse(localStorage.getItem(WRAP_KEY) || '{}'); m[W.ds] = 1; localStorage.setItem(WRAP_KEY, JSON.stringify(m)); } catch {}
    try { window.EBAnalytics && EBAnalytics.track('day_wrapped'); } catch {}
    const note = pg.querySelector('#wrapNote');
    const grow = () => { note.style.height = 'auto'; note.style.height = note.scrollHeight + 'px'; };
    note.addEventListener('input', () => { setNote(W.ds, note.value); grow(); }); grow();
    const close = () => { pg.remove(); document.documentElement.classList.remove('eb-locked'); paintWrapBtn(); };
    pg._close = close;
    pg.addEventListener('click', e => {
      // Share: the summary card as an image, as it looks on screen; the iPhone share sheet also offers Save as PDF.
      if (e.target.closest('[data-wrap-share]')) {
        const d = new Date(W.ds + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
        try { EBNative.share(drawCard(pg.querySelector('.wrap-card')), `menufi-day-${W.ds}.png`, { pdfName: `Menufi summary - ${d}.pdf` }); } catch {}
        return;
      }
      // Edit my day: open the day again so meals or the check-in can be fixed.
      if (e.target.closest('[data-wrap-edit]')) {
        try { const m = JSON.parse(localStorage.getItem(WRAP_KEY) || '{}'); delete m[W.ds]; localStorage.setItem(WRAP_KEY, JSON.stringify(m)); } catch {}
        return close();
      }
      if (e.target.closest('[data-wrap-done]')) close();
    });
  }
  window.EBWrapUp = openWrapUp;
  // Share the day so far: draw the wrap-up card off screen and hand the picture to the share sheet (Claude is one of the apps there).
  // Nothing is marked wrapped, so the weekly numbers don't count the day as finished.
  function shareDay() {
    const W = wrapData(); W.meals = dayMeals(W.ds);
    const box = document.createElement('div'); box.className = 'ob pf app-subpage wrap-page wrap-offscreen'; box.setAttribute('aria-hidden', 'true');
    box.innerHTML = `<div class="ob-body app-subpage-body">${wrapHTML(W)}</div>`;
    document.body.appendChild(box);
    const d = new Date(W.ds + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    try { EBNative.share(drawCard(box.querySelector('.wrap-card')), `menufi-day-${W.ds}.png`, { pdfName: `Menufi summary - ${d}.pdf` }); } catch {}
    box.remove();
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-share-day]')) shareDay(); });
  function paintWrapBtn() {
    const b = $('wrapBtn'); if (!b) return;
    let ds = dateToStr(new Date()); try { ds = selectedDateStr(); } catch {}
    let done = false; try { done = !!JSON.parse(localStorage.getItem(WRAP_KEY) || '{}')[ds]; } catch {}
    b.textContent = done ? 'Day summary' : 'Wrap up';
    b.dataset.wrapped = done ? '1' : '';
    // Shows once anything is logged that day, or the day is wrapped or already over.
    b.hidden = !(done || ds < dateToStr(new Date()) || dayMeals(ds).length);
    // Reset Day only once there's something worth resetting: more than two meals logged that day.
    const r = document.querySelector('#dayCtas [data-clear-day]');
    if (r) {
      let n = 0; try { n = Object.values(getSlotLog(ds) || {}).filter(v => Array.isArray(v) ? v.length : !!v).length; } catch {}
      r.hidden = n <= 2;
    }
    const sh = $('shareDayBtn'); if (sh) sh.hidden = !dayMeals(ds).length;   // Share once any food is logged
    const row = $('dayCtas'); if (row) row.hidden = b.hidden && (!r || r.hidden) && (!sh || sh.hidden);
  }
  // First time for a day: confirm, since wrapping counts the day as finished in the weekly estimate.
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-wrapup]'); if (!b) return;
    if (b.dataset.wrapped) return openWrapUp();
    const W = wrapData(), cal = Math.round(W.day.eat.cal), isToday = W.ds === dateToStr(new Date());
    EB.ask({ title: 'Ready to wrap up?', ok: 'Wrap up', cancel: 'Not yet',
      body: `${cal ? `You’ve logged ${cal.toLocaleString()} cal ${isToday ? 'today' : 'this day'}.` : 'Nothing is logged for this day yet.'} Wrapping up counts it as a finished day in your week’s numbers.` })
      .then(yes => { if (!yes) return; openWrapUp(); if (window.EBNative && EBNative.maybeAskReview) EBNative.maybeAskReview(W.ds); });
  });

  // Sunday: the week's summary slides up once, as a sheet.
  function weekSheetHTML(d) {
    const S = weekSummary(d), n0 = v => Math.round(v).toLocaleString();
    const top = Math.max(S.T.cal, ...d.map(x => x.eat.cal));
    return `<div class="wk-sum">
      <p class="wk-big">${esc(S.big)}</p>
      <p class="wk-label">${esc(sentence(S.label))}</p>
      <p class="wk-sub">${esc(S.sub)}</p>
      <p class="wk-k">Daily average</p>
      ${macroRingsHTML([['Protein', 'p'], ['Carbs', 'c'], ['Fat', 'f'], ['Fibre', 'fib']].map(([label, k]) => ({ label, v: S.avg(k), tg: S.T[k] })))}
      <p class="wk-k">Burned in workouts</p>
      <p class="wk-burn"><b>${n0(S.burned)}</b> cal · ${S.workouts} workout${S.workouts === 1 ? '' : 's'}</p>
      <p class="wk-k">My week by cycle</p>
      <div class="wk-week" role="img" aria-label="Calories each day, coloured by cycle phase">${d.map((x, i) => `
        <div><span class="wk-bar" style="height:${x.eat.cal ? Math.max(8, 72 * x.eat.cal / top) : 4}px;background:${x.info ? PHASE_META[x.info.phase].color : 'var(--c-line-strong)'}"></span>
          <b>${'MTWTFSS'[i]}</b><small>${x.info ? `D${x.info.dayNum}` : ''}</small></div>`).join('')}</div>
      <div class="wk-key">${[...new Set(d.filter(x => x.info).map(x => x.info.phase))].map(ph => `<span><i style="background:${PHASE_META[ph].color}"></i>${PHASE_STYLE[ph].word}</span>`).join('')}</div>
      <button type="button" class="eb-btn primary" data-week-share>Share as image</button>
    </div>`;
  }
  function openWeekSheet() {
    const d = weekData();
    const body = document.createElement('div'); body.innerHTML = weekSheetHTML(d);
    body.querySelector('[data-week-share]').addEventListener('click', () => EBNative.share(drawPoster(d)));
    const park = $('appParking'); park.appendChild(body);
    openSheet('My week', body);
    const ov = [...document.querySelectorAll('.app-sheet-overlay')].pop();
    if (ov) ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-sheet-close]')) body.remove(); });
  }
  const WKEY = 'eb_week_seen';
  function maybeWeekSheet() {
    if (new Date().getDay() !== 0 || active !== 'home' || document.querySelector('.app-sheet-overlay')) return;
    const d = weekData(); if (!d.some(x => x.eat.cal > 0)) return;
    try { if (localStorage.getItem(WKEY) === d[0].ds) return; localStorage.setItem(WKEY, d[0].ds); } catch { return; }
    setTimeout(openWeekSheet, 600);
  }
  // The summary card as a PNG at 3x, drawn from what's on screen: each piece of text where it sits,
  // in its own font and colour, so the image matches the current light or dark look.
  function drawCard(card) {
    const S = 3, cs = el => getComputedStyle(el), root = cs(document.documentElement);
    const note = card.querySelector('.wrap-note'), noteText = note ? note.querySelector('textarea').value.trim() : '';
    if (note && !noteText) note.hidden = true;                    // an empty note stays out of the picture
    const pad = parseFloat(root.getPropertyValue('--page-margin')) || 16;
    const r0 = card.getBoundingClientRect(), W = r0.width + pad * 2, H = r0.height + pad * 2;
    const cv = document.createElement('canvas'); cv.width = Math.round(W * S); cv.height = Math.round(H * S);
    const g = cv.getContext('2d'); g.scale(S, S);
    g.fillStyle = root.getPropertyValue('--c-page').trim(); g.fillRect(0, 0, W, H);
    g.translate(pad - r0.left, pad - r0.top);
    const box = (el, fill) => { const r = el.getBoundingClientRect(), c = cs(el); g.beginPath(); g.roundRect(r.left, r.top, r.width, r.height, parseFloat(c.borderTopLeftRadius) || 0); return r; };
    // the card, its hairline and the phase's glowing top line
    const cc = cs(card); box(card); g.fillStyle = cc.backgroundColor; g.fill();
    const edge = root.getPropertyValue('--c-line').trim(); g.strokeStyle = edge; g.lineWidth = 1; g.stroke();
    const ph = card.style.getPropertyValue('--ph-card-rgb') && cs(card).getPropertyValue('--ph-card').trim();
    if (ph && parseFloat(root.getPropertyValue('--edge-alpha'))) {
      const gr = g.createLinearGradient(r0.left, 0, r0.right, 0);
      gr.addColorStop(0, 'transparent'); gr.addColorStop(0.5, ph); gr.addColorStop(1, 'transparent');
      g.fillStyle = gr; g.fillRect(r0.left + r0.width * 0.06, r0.top - 0.5, r0.width * 0.88, 1);
    }
    card.querySelectorAll('*').forEach(el => {
      const c = cs(el); if (c.display === 'none' || el.closest('[hidden]')) return;
      const r = el.getBoundingClientRect();
      if (parseFloat(c.borderTopWidth) && c.borderTopStyle !== 'none') { g.fillStyle = c.borderTopColor; g.fillRect(r.left, r.top, r.width, parseFloat(c.borderTopWidth)); }
      if (el.classList.contains('wrap-dot')) { box(el); g.fillStyle = c.backgroundColor; g.fill(); }
    });
    // Macro rings: each SVG circle drawn as an arc (track, fill, over), starting at the top.
    card.querySelectorAll('.macro-ring-dial svg').forEach(svg => {
      const r = svg.getBoundingClientRect(), k = r.width / 56, cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      svg.querySelectorAll('circle').forEach(c => {
        const q = c.getAttribute('stroke-dasharray'), f = q ? parseFloat(q) / 100 : 1; if (!(f > 0)) return;
        g.beginPath(); g.arc(cx, cy, 26 * k, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f);
        g.strokeStyle = cs(c).stroke; g.lineWidth = parseFloat(cs(c).strokeWidth) * k; g.lineCap = q ? 'round' : 'butt'; g.stroke();
      });
    });
    const font = c => `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
    const walk = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
    for (let t; (t = walk.nextNode());) {
      const el = t.parentElement, str = t.textContent.replace(/\s+/g, ' ').trim();
      if (!str || el.closest('[hidden]') || el.tagName === 'TEXTAREA') continue;
      const c = cs(el), rg = document.createRange(); rg.selectNodeContents(t);
      const rects = [...rg.getClientRects()].filter(x => x.width); if (!rects.length) continue;
      g.font = font(c); g.fillStyle = c.color; g.textBaseline = 'middle';
      if (rects.length === 1) { const x = rects[0]; g.fillText(str, x.left, x.top + x.height / 2, x.width + 1); continue; }
      wrapText(str, rects[0].left, rects[0].top, el.getBoundingClientRect().right - rects[0].left, rects[0].height);
    }
    if (noteText) {
      const ta = note.querySelector('textarea'), c = cs(ta), r = ta.getBoundingClientRect();
      g.font = font(c); g.fillStyle = c.color; g.textBaseline = 'middle';
      wrapText(noteText, r.left, r.top, r.width, parseFloat(c.lineHeight) || parseFloat(c.fontSize) * 1.4);
    }
    function wrapText(str, x, y, w, lh) {
      let line = '';
      str.split(' ').forEach(word => {
        const tr = line ? line + ' ' + word : word;
        if (g.measureText(tr).width > w && line) { g.fillText(line, x, y + lh / 2); y += lh; line = word; } else line = tr;
      });
      if (line) g.fillText(line, x, y + lh / 2);
    }
    if (note) note.hidden = false;
    return cv.toDataURL('image/png');
  }
  function drawPoster(d) {
    const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const F = (w, px) => `${w} ${px}px -apple-system, "SF Pro Display", "Helvetica Neue", system-ui, sans-serif`;
    const n0 = v => Math.round(v).toLocaleString();
    const today = phaseOf(todayStr()), st = today && PHASE_STYLE[today.phase];
    const tok = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim();   // poster colours come from the tokens
    g.fillStyle = st ? st.deep : tok('page'); g.fillRect(0, 0, W, H);
    if (today) { g.fillStyle = tok('--c-raised'); g.font = F(900, 900); g.textAlign = 'right'; g.fillText(String(today.dayNum), W + 140, 820); g.textAlign = 'left'; }
    const text = (str, x, y, w, px, a = 1, align = 'left') => { g.globalAlpha = a; g.font = F(w, px); g.textAlign = align; g.fillText(str, x, y); g.globalAlpha = 1; g.textAlign = 'left'; };
    g.fillStyle = tok('--c-ink');

    // Header
    const first = firstName();
    const fmt = s => new Date(s + 'T00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase();
    text(first ? `${first.toUpperCase()}’S WEEK` : 'YOUR WEEK', 72, 124, 800, 44);
    text(`${fmt(d[0].ds)} – ${fmt(d[6].ds)}`, W - 72, 124, 600, 32, .8, 'right');

    const S = weekSummary(d), { big, label, sub, days, T, avg } = S;
    text(big, 56, 430, 900, big.length > 5 ? 230 : 300);
    text(label, 72, 506, 800, 52);
    text(sub, 72, 562, 600, 32, .85);

    // Macros: daily average on logged days, against the target
    text('DAILY AVERAGE', 72, 664, 700, 26, .7);
    const cols = [['PROTEIN', 'p'], ['CARBS', 'c'], ['FAT', 'f'], ['FIBRE', 'fib']], cw = (W - 144) / 4;
    cols.forEach(([nm, k], i) => {
      const x = 72 + i * cw;
      // a ring per macro (rings everywhere, Ash 2 Jan), the number inside, the label and target under it
      const pct = Math.min(1, T[k] ? avg(k) / T[k] : 0), cx = x + (cw - 32) / 2, r = 52;
      g.save(); g.lineWidth = 10; g.lineCap = 'round'; g.strokeStyle = g.fillStyle;
      g.globalAlpha = .25; g.beginPath(); g.arc(cx, 760, r, 0, Math.PI * 2); g.stroke();
      g.globalAlpha = 1; if (pct > 0) { g.beginPath(); g.arc(cx, 760, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct); g.stroke(); }
      g.restore();
      text(`${Math.round(avg(k))}g`, cx, 772, 700, 34, 1, 'center');
      text(nm, cx, 846, 700, 22, .75, 'center'); text(`of ${Math.round(T[k])}g`, cx, 876, 500, 22, .75, 'center');
    });

    // Workouts
    const burned = d.reduce((a, x) => a + x.burned, 0), workouts = d.reduce((a, x) => a + x.workouts, 0);
    text('BURNED IN WORKOUTS', 72, 930, 700, 26, .7);
    text(n0(burned), 72, 1010, 900, 84);
    g.font = F(900, 84); const bw = g.measureText(n0(burned)).width;
    text(`cal · ${workouts} workout${workouts === 1 ? '' : 's'}`, 72 + bw + 16, 1010, 600, 36, .85);

    // The week by cycle: colour = phase, height = calories eaten, cycle day underneath
    const base = 1206, gap = 14, colW = (W - 144 - gap * 6) / 7, maxH = 130;
    const top = Math.max(T.cal, ...d.map(x => x.eat.cal));
    d.forEach((x, i) => {
      const X = 72 + i * (colW + gap), h = x.eat.cal ? Math.max(16, maxH * x.eat.cal / top) : 12;
      g.fillStyle = x.info ? PHASE_META[x.info.phase].color : tok('--c-line-strong');
      g.beginPath(); g.roundRect ? g.roundRect(X, base - h, colW, h, 10) : g.rect(X, base - h, colW, h); g.fill();
      g.lineWidth = 4; g.strokeStyle = tok('--c-ink'); g.stroke();
      g.fillStyle = tok('--c-ink');
      text('MTWTFSS'[i], X + colW / 2, base + 38, 700, 28, 1, 'center');
      if (x.info) text(`D${x.info.dayNum}`, X + colW / 2, base + 70, 600, 22, .75, 'center');
    });
    // Phase key for the phases in this week
    const seen = [...new Set(d.filter(x => x.info).map(x => x.info.phase))];
    let kx = 72;
    seen.forEach(ph => {
      g.fillStyle = PHASE_META[ph].color; g.beginPath(); g.arc(kx + 9, 1310, 9, 0, Math.PI * 2); g.fill();
      g.lineWidth = 2; g.strokeStyle = tok('--c-ink'); g.stroke(); g.fillStyle = tok('--c-ink');
      const nm = PHASE_STYLE[ph].word; text(nm, kx + 26, 1318, 600, 24, .85);
      g.font = F(600, 24); kx += 26 + g.measureText(nm).width + 28;
    });
    text('Menufi', W - 72, 1318, 800, 30, 1, 'right');
    return cv.toDataURL('image/png');
  }

  // ── Widget: two weeks of cycle days + today's meals, for the home and lock screen ──
  function pushWidget() {
    if (!window.EBNative || !EBNative.native) return;
    const days = [], start = new Date(); start.setHours(0, 0, 0, 0);
    for (let i = 0; i < 14; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const ds = iso(d), info = phaseOf(ds); if (!info) continue;
      const st = PHASE_STYLE[info.phase];
      days.push({ d: ds, day: info.dayNum, label: st.word, color: PHASE_META[info.phase].color, deep: st.deep, periodIn: info.cycleLength - info.dayNum + 1 });
    }
    const ds = todayStr(), log = getSlotLog(ds), tk = todayKey();
    const plain = t => String(t || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
    const mode = window.EBDayMode ? EBDayMode.modeFor(ds) : 'plan';
    let meals;
    if (mode === 'guide' && window.EBDayMode) {
      // Guide days: each meal's calorie range, in rough clock windows.
      const WIN = { Breakfast: [7, 10, '7–10am'], 'Mid-morning': [10, 12, '10am–12pm'], 'Morning snack': [10, 12, '10am–12pm'], Lunch: [12, 15, '12–3pm'], Snack: [15, 18, '3–6pm'], 'Evening snack': [15, 18, '3–6pm'], Dinner: [18, 22, '6–10pm'] };
      meals = EBDayMode.guideMeals(ds).map(g => { const w = WIN[g.name] || [0, 24, '']; return {
        slot: (n => String(n || '').replace(/^(morning|evening) snack$/i, 'Snack'))(g.name), time: w[2], start: w[0], end: w[1], name: `${g.lo}–${g.hi} cal`, detail: `About ${g.p} g protein`, logged: !!g.done }; });
    } else {
      meals = mealSlots().map(sl => {
        const w = slotWindow(sl.time) || { start: 0, end: 24 };
        const v = log[sl.id], items = (Array.isArray(v) ? v : v ? [v] : []).filter(it => it && it.name);
        const m = getEffectiveDefaultMeal(sl, tk, isPMSMode());
        const cal = m && (m.cal || (m.macros && m.macros.cal));
        return { slot: sl.name, time: sl.time, start: w.start, end: w.end, name: plain(items.length ? items[0].name : m ? m.name : sl.name),
          detail: !items.length && cal ? `About ${Math.round(cal)} cal` : null, logged: !!(items.length || getSlotEaten(ds, sl.id)) };
      });
    }
    // Today's workout: what she logged, or the same suggestion Fitness shows.
    const acts = getActivities(ds), burned = acts.reduce((a, x) => a + (parseInt(x.cal) || 0), 0);
    let workout = null;
    if (acts.length) {
      const a = acts[0], more = acts.length > 1 ? ` +${acts.length - 1} more` : '';
      workout = { name: `${plain(a.name || 'Workout')}${a.mins ? ` · ${a.mins} min` : ''}${more}`, detail: burned ? `${burned} cal burned` : null, done: true };
    } else {
      const sg = suggest(ds, 2, true), o = sg && sg.options[0];
      if (o) workout = { name: `${o.mins} min ${o.name.toLowerCase()}`, detail: `About ${o.kcal} cal`, done: false, guess: !energyFor(ds) };
    }
    let challenge = null; try { challenge = window.EBChallenges && EBChallenges.widgetLine ? EBChallenges.widgetLine() : null; } catch {}
    // Today's calories, the same numbers as Home: eaten, burned, target and what's left.
    let cal = null;
    try { const C = calorieDay(tk); cal = { eaten: Math.round(C.eaten), burned: Math.round(C.burned), target: Math.round(C.target), left: Math.round(C.target - C.eaten) }; } catch {}
    EBNative.widget({ name: firstName(), days, mealsDate: ds, meals, workout, challenge, cal });
  }

  // ── Food as words, not emoji ──
  // Meal data and older screens still carry emoji; they're taken out as the
  // page renders, so every screen uses the same line icons and plain words.
  const EMOJI = /\p{Extended_Pictographic}️?(?:‍\p{Extended_Pictographic}️?)*\s?/gu;
  function stripEmoji(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (EMOJI.test(n.data)) { EMOJI.lastIndex = 0; n.data = n.data.replace(EMOJI, ''); }
      EMOJI.lastIndex = 0;
    }
  }

  // ── Dummy data (for building and testing) ──
  function iso(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  function seedDummy() {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const daysAgo = n => { const d = new Date(today); d.setDate(d.getDate() - n); return d; };
    const p = EB.getProfile();
    Object.assign(p, {
      name: 'Ananya', birthday: '1996-08-14', goal: 'lose', goals: ['pms', 'energy'],
      weight: { unit: 'kg', current: 68, goal: 62 },
      cycle: { tracks: true, lastStart: iso(daysAgo(12)), cycleLength: 28, periodLength: 5, regular: 'yes', symptoms: ['cramps', 'cravings', 'bloating'], pmsStart: '4-7' },
      activity: { level: 'moderate', types: ['strength', 'yoga', 'walking'] }, trackers: ['apple'],
      food: { diet: 'egg', cuisines: ['north', 'south', 'home'], files: [],
        usual: 'Poha or idli for breakfast, dal rice and sabzi for lunch, makhana in the evening, paneer and roti or khichdi at night. Eggs a few times a week.' },
      nutritionist: { has: 'no', name: '', contact: '' }, sleep: { hours: '7-8', regular: 'mostly' },
      health: { conditions: ['none'], meds: '' }, coach: 'gentle', reminders: ['morning', 'evening'],
      planSource: 'generated', completedAt: new Date().toISOString()
    });
    EB.saveProfile(p);                              // also builds the plan and sets the cycle date
    // This week up to yesterday: planned meals eaten; one day with pizza.
    const tIdx = DAY_ORDER.indexOf(todayKey());
    DAY_ORDER.forEach((day, i) => {
      if (i > tIdx) return;
      const ds = dateStrForDay(day), log = {};
      MEAL_SLOTS.filter(s => ['breakfast', 'lunch', 'snack', 'dinner'].includes(s.id)).forEach(s => {
        if (i === tIdx && s.id !== 'breakfast') return;          // today: breakfast only
        const m = getEffectiveDefaultMeal(s, day, false);
        if (!m) return;
        log[s.id] = [i === tIdx - 2 && s.id === 'snack'
          ? { name: 'Pizza (2 slices)', qty: '2 regular slices', cal: 480, p: 18, c: 54, f: 20, fib: 2 }
          : { ...m }];
        setSlotEaten(ds, s.id, true);
      });
      setSlotLog(ds, log);
      const acts = [];
      if (i === tIdx - 3) acts.push({ name: 'Strength training', cal: 270, ts: Date.now() });
      if (i === tIdx - 1) acts.push({ name: 'Yoga', cal: 75, ts: Date.now() });
      if (acts.length) setActivities(ds, acts);
    });
    setEnergy(iso(today), 3);
    ['renderCycleCalendar', 'renderSlotSection', 'renderTracker', 'renderWeeklyTracker', 'renderActivity', 'renderTabs']
      .forEach(fn => { try { window[fn](); } catch {} });
    go('home');
    EB.toast('Dummy data added');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
  // Everything logged on a day, as chip labels (for the mood sheet).
  function loggedChips(ds) {
    const d = dayLog()[ds] || {}, nm = (list, k) => (list.find(x => x[0] === k) || [, k])[1];
    return [
      ...(periodHistory().includes(ds) ? ['Period started'] : []),
      ...(d.flow ? [nm(FLOW, d.flow) + ' flow'] : []),
      ...(symLog()[ds] || []).filter(v => v !== 'none').map(v => nm(SYMPTOMS, v)),
      ...(d.mood || []).map(v => nm(MOODS, v)),
      ...(d.cravings || []).map(v => 'Craving ' + nm(CRAVINGS, v).toLowerCase()),
    ];
  }
  window.EBApp = { go, suggest, energyFor, seedDummy, loggedChips, phaseOf };
  // Fresh data from the cloud (sync.js): redraw everything in place, no reload.
  document.addEventListener('eb:synced', () => {
    ['renderCycleCalendar', 'renderSlotSection', 'renderTracker', 'renderWeeklyTracker', 'renderActivity', 'renderTabs']
      .forEach(fn => { try { window[fn](); } catch {} });
    try { window.EBDayMode && EBDayMode.refresh(); } catch {}
    try { repaint(); } catch {}
  });
})();
