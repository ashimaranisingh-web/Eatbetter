// ── Profile ───────────────────────────────────────────────────────────
// Grouped-list settings page. Every onboarding answer is a row; tapping one
// opens that same onboarding step as an editor.
(function () {
  const { esc, ICONS } = EB;
  let el;

  function initials(name) {
    return (name || '').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  }
  function avatarHTML(p, size) {
    if (p.photo) return `<img src="${p.photo}" alt="" width="${size}" height="${size}">`;
    const i = initials(p.name);
    return i ? `<span>${esc(i)}</span>` : ICONS.person;
  }

  function open() {
    el = document.createElement('div');
    el.className = 'ob pf';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'pfTitle');
    document.body.appendChild(el);
    document.documentElement.classList.add('eb-locked');
    render(); checkOwner();
    el.addEventListener('click', onClick);
    el.addEventListener('change', onChange);
    el.addEventListener('input', onInput);
  }
  function close() {
    detailsOpen = false; foodsOpen = false;
    el.remove(); el = null;
    document.documentElement.classList.remove('eb-locked');
    renderHeaderAvatar();
  }

  // Feedback form, hosted on Tally (answers live in the Tally dashboard, not Supabase).
  const FEEDBACK_URL = 'https://tally.so/r/Z9Epva';
  // Owner-only rows (Redo onboarding, the Claude API key). The repo is public,
  // so the owner's email is stored only as a SHA-256 hash.
  const OWNER = 'a1cda088f7635b9837e955ed3838d5d56733095ff0279ee845abd4a2dd402c5c';
  let isOwner = false;
  async function checkOwner() {
    const email = window.EBSync && EBSync.signedIn() && EBSync.email();
    if (!email || !(window.crypto && crypto.subtle)) return (isOwner = false);
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(email).trim().toLowerCase()));
    const hex = [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    const was = isOwner; isOwner = hex === OWNER;
    if (was !== isOwner && el) render();
    return isOwner;
  }

  const PRIVACY_URL = 'https://ashimaranisingh-web.github.io/Eatbetter/privacy.html';
  function accountHTML() {
    if (!EBSync.signedIn()) return `
        <section class="eb-group"><p class="eb-group-label">Account</p>
        <div class="eb-list">
          <button type="button" class="eb-list-row" data-pf="signIn"><span class="eb-row-text"><span class="eb-list-label">Sign in or create account</span>
            <span class="eb-list-value">Saves everything to your email</span></span>${ICONS.chevron}</button>
        </div></section>`;
    return `
        <section class="eb-group"><p class="eb-group-label">Account</p>
        <div class="eb-list">
          <button type="button" class="eb-list-row" data-pf="signOut"><span class="eb-list-label">Sign out</span></button>
        </div>
        <p class="eb-group-note">Everything saves to your account by itself.</p></section>`;
  }

  // "My details" is one row on Account that opens its own page.
  let detailsOpen = false;
  function detailsRow(s, p) {
    const sum = s.summary(p);
    return `<button type="button" class="eb-list-row" data-step-edit="${s.id}">
            <span class="eb-row-text"><span class="eb-list-label">${s.short}</span>
            <span class="eb-list-value${sum ? '' : ' muted'}">${esc(sum || 'Not set')}</span></span>${ICONS.chevron}</button>`;
  }
  function renderDetails(p, steps) {
    el.innerHTML = `
      <div class="ob-top">
        <button type="button" class="eb-icon-btn" data-pf="detailsBack" aria-label="Back">${ICONS.back}</button>
        <h1 class="pf-title" id="pfTitle">My Details</h1>
        <span class="eb-icon-btn" aria-hidden="true"></span>
      </div>
      <div class="ob-body pf-body">
        <section class="eb-group"><div class="eb-list">${steps.map(s => detailsRow(s, p)).join('')}</div>
        ${window.EBDayMode && EBDayMode.openDishes && p.food.diet ? `<div class="eb-list">
          <button type="button" class="eb-list-row" data-pf="dishes"><span class="eb-row-text"><span class="eb-list-label">Dishes in My Plan</span>
            <span class="eb-list-value">${(p.food.skip || []).length ? `${p.food.skip.length} crossed out` : 'See and cross out dishes'}</span></span>${ICONS.chevron}</button>
        </div>` : ''}
        <p class="eb-group-note">Your plan updates when you change these.</p></section>
      </div>`;
  }

  // "Your meals": rename or delete the meals she saved from the food tray.
  let foodsOpen = false;
  function renderFoods() {
    const list = EBFoodLog.savedMeals();
    el.innerHTML = `
      <div class="ob-top">
        <button type="button" class="eb-icon-btn" data-pf="foodsBack" aria-label="Back">${ICONS.back}</button>
        <h1 class="pf-title" id="pfTitle">Your Meals</h1>
        <span class="eb-icon-btn" aria-hidden="true"></span>
      </div>
      <div class="ob-body pf-body">
        <section class="eb-group">${list.length ? `<div class="eb-list">${list.map(m => {
          const t = window.EBMealMath ? EBMealMath.sum(m.parts) : { cal: 0 };
          return `<div class="eb-list-row is-input pf-meal"><span class="eb-row-text"><input class="pf-inline" data-pf-meal="${esc(m.id)}" value="${esc(m.name)}" aria-label="Meal name" autocomplete="off" enterkeyhint="done">
            <span class="eb-list-value">${m.parts.length} foods · ${Math.round(t.cal)} cal</span></span>
            <button type="button" class="app-link-btn" data-pf-meal-del="${esc(m.id)}" aria-label="Delete ${esc(m.name)}">Delete</button></div>`; }).join('')}</div>
          <p class="eb-group-note">Tap a name to rename it. Meals you’ve already logged don’t change.</p>`
          : `<p class="eb-group-note">When you add several foods at once and choose “One meal”, it’s saved here so you can add it again in one tap.</p>`}</section>
      </div>`;
  }

  // Re-drawing replaces the scrolling box, so keep its place when the same page is drawn again
  // (a switch flipped, a row saved). Opening another page starts at its top.
  let lastView = '';
  function render() {
    const view = foodsOpen ? 'foods' : detailsOpen ? 'details' : 'main';
    const old = el.querySelector('.ob-body'), y = old && view === lastView ? old.scrollTop : 0;
    draw();
    lastView = view;
    const body = el.querySelector('.ob-body'); if (body && y) body.scrollTop = y;
  }
  function draw() {
    const p = EB.getProfile();
    if (foodsOpen) return renderFoods();
    const pref = EB.getThemePref();
    const steps = EBOnboarding.STEPS.filter(s => !s.info && s.profile !== false && (!s.when || s.when(p)));
    if (detailsOpen) return renderDetails(p, steps);
    const setCount = steps.filter(s => s.summary(p)).length;
    el.innerHTML = `
      <div class="ob-top">
        <button type="button" class="eb-icon-btn" data-pf="close" aria-label="Close">${ICONS.back}</button>
        <h1 class="pf-title" id="pfTitle">Profile</h1>
        <span class="eb-icon-btn" aria-hidden="true"></span>
      </div>
      <div class="ob-body pf-body">
        <label class="pf-avatar" aria-label="Change profile photo">
          <span class="pf-avatar-img">${avatarHTML(p, 88)}</span>
          <span class="pf-avatar-edit">${p.photo ? 'Change photo' : 'Add photo'}</span>
          <input type="file" accept="image/*" data-pf="photo" hidden>
        </label>


        <div class="eb-list">
          <label class="eb-list-row is-input"><span class="eb-list-label">Name</span>
            <input class="pf-inline" data-pf="name" value="${esc(p.name)}" placeholder="Add" autocomplete="given-name"></label>
          ${window.EBSync && EBSync.enabled() ? (EBSync.signedIn()
            ? `<div class="eb-list-row is-input"><span class="eb-list-label">Email</span><span class="pf-email">${esc(EBSync.email())}</span></div>`
            : `<button type="button" class="eb-list-row is-input" data-pf="signIn"><span class="eb-list-label">Email</span><span class="pf-email muted">Sign in to add</span></button>`) : ''}
        </div>

        ${window.EBDayMode && EBDayMode.MODES ? `
        <section class="eb-group"><p class="eb-group-label">Nutrition plan</p>
        <p class="eb-group-note pf-track-note">Applies from today. Best kept the same for a while, so your weeks compare fairly.</p>
        <div class="pf-track" role="radiogroup" aria-label="How you track food">${EBDayMode.MODES.map(m => {
          const on = EBDayMode.currentMode() === m.v;
          return `<button type="button" class="pf-track-opt${on ? ' on' : ''}" data-track-mode="${m.v}" role="radio" aria-checked="${on}">
            <span><b>${m.t}</b><small>${m.line}</small></span><i class="eb-radio" aria-hidden="true"></i></button>`;
        }).join('')}</div>
        ${EBDayMode.currentMode() === 'plan' ? `<div class="eb-list"><button type="button" class="eb-list-row" data-pf="mealPlan"><span class="eb-row-text"><span class="eb-list-label">Change plan</span>
          <span class="eb-list-value">The meals in your plan</span></span>${ICONS.chevron}</button></div>` : ''}</section>` : ''}

        ${window.EBFoodLog && EBFoodLog.savedMeals ? `<section class="eb-group"><p class="eb-group-label">Your foods</p>
        <div class="eb-list"><button type="button" class="eb-list-row" data-pf="foods"><span class="eb-row-text"><span class="eb-list-label">Your Meals</span>
          <span class="eb-list-value${EBFoodLog.savedMeals().length ? '' : ' muted'}">${EBFoodLog.savedMeals().length ? `${EBFoodLog.savedMeals().length} saved` : 'None saved yet'}</span></span>${ICONS.chevron}</button></div></section>` : ''}

        ${window.EBHealth && EBHealth.native ? `
        <section class="eb-group"><p class="eb-group-label">Apple Health</p>
        <div class="eb-list">
          ${EBHealth.isConnected()
            ? `<div class="eb-list-row"><span class="eb-row-text"><span class="eb-list-label">Your data is syncing</span>
                 <span class="eb-list-value">Weight, periods and workouts in · meals out</span></span><button type="button" class="app-link-btn" data-pf="healthOff">Stop</button></div>`
            : `<button type="button" class="eb-list-row" data-pf="healthOn"><span class="eb-row-text"><span class="eb-list-label">Sync your data</span>
                 <span class="eb-list-value">Weight, periods and workouts in · meals out</span></span>${ICONS.chevron}</button>`}
        </div></section>` : ''}

        <section class="eb-group"><p class="eb-group-label">About you</p>
        <div class="eb-list">
          <button type="button" class="eb-list-row" data-pf="details"><span class="eb-row-text"><span class="eb-list-label">My Details</span>
            <span class="eb-list-value">Goal, body, cycle, food and more · ${setCount} of ${steps.length} set</span></span>${ICONS.chevron}</button>
          <button type="button" class="eb-list-row" data-pf="showWeight" role="switch" aria-checked="${!!p.showWeight}"><span class="eb-row-text"><span class="eb-list-label">Show Current Weight</span>
            <span class="eb-list-value">A small line under the dates on every page</span></span><span class="pf-switch${p.showWeight ? ' on' : ''}" aria-hidden="true"></span></button>
          <button type="button" class="eb-list-row" data-pf="showLibido" role="switch" aria-checked="${p.showLibido !== false}"><span class="eb-row-text"><span class="eb-list-label">Show Libido</span>
            <span class="eb-list-value">One word on the Menstruation page, with energy and mood</span></span><span class="pf-switch${p.showLibido !== false ? ' on' : ''}" aria-hidden="true"></span></button>
          <button type="button" class="eb-list-row" data-theme-pref="${pref === 'light' ? 'dark' : 'light'}" role="switch" aria-checked="${pref === 'light'}"><span class="eb-row-text"><span class="eb-list-label">Light Mode</span>
            <span class="eb-list-value">A white background instead of black</span></span><span class="pf-switch${pref === 'light' ? ' on' : ''}" aria-hidden="true"></span></button>
          <button type="button" class="eb-list-row" data-pf="redo"><span class="eb-row-text"><span class="eb-list-label">See the Intro Again</span>
            <span class="eb-list-value">The welcome and setup questions, with your answers filled in</span></span>${ICONS.chevron}</button>
        </div></section>


        ${isOwner ? `
        <section class="eb-group"><p class="eb-group-label">Meal Assistant · only you see this</p>
        <div class="eb-list">
          <label class="eb-list-row is-input"><span class="eb-list-label">Claude API Key</span>
            <input type="password" class="pf-inline" data-pf="apiKey" value="${esc(p.apiKey)}" placeholder="Optional" autocomplete="off" spellcheck="false"></label>
        </div>
        <p class="eb-group-note">Lets the app ask Claude for calories of foods it doesn’t know. Stays on this phone.</p></section>` : ''}

        ${window.EBAnalytics && EBAnalytics.enabled() ? `<section class="eb-group"><p class="eb-group-label">Privacy</p>
        <div class="eb-list">
          <button type="button" class="eb-list-row" data-pf="stats" role="switch" aria-checked="${EBAnalytics.statsOn()}"><span class="eb-row-text"><span class="eb-list-label">Usage Stats and Screen Replays</span>
            <span class="eb-list-value">Never health, cycle, weight or food details</span></span><span class="pf-switch${EBAnalytics.statsOn() ? ' on' : ''}" aria-hidden="true"></span></button>
        </div></section>` : ''}

        ${window.EBSync && EBSync.enabled() ? accountHTML() : ''}

        <section class="eb-group pf-end"><div class="eb-list pf-actions">
          <a class="eb-list-row" href="${FEEDBACK_URL}" target="_blank" rel="noopener"><span class="eb-row-text"><span class="eb-list-label">Send Feedback</span>
            <span class="eb-list-value">What you love, what’s annoying. It takes a minute</span></span>${ICONS.chevron}</a>
          <a class="eb-list-row" href="${PRIVACY_URL}" target="_blank" rel="noopener"><span class="eb-row-text"><span class="eb-list-label">Privacy and food data</span>
            <span class="eb-list-value">What’s saved, and where the numbers come from</span></span>${ICONS.chevron}</a>
        </div>
        <p class="eb-group-note center">Not medical advice. Check with your doctor before big diet changes.</p>
        ${window.EBSync && EBSync.signedIn()
          ? '<button type="button" class="pf-danger-link" data-pf="deleteAcct">Delete account</button>'
          : '<button type="button" class="pf-danger-link" data-pf="erase">Erase everything</button>'}</section>
      </div>`;
  }

  function patch(fn) {
    const p = EB.getProfile(); fn(p); EB.saveProfile(p, { sync: false });
    return p;
  }
  function onInput(e) {
    const k = e.target.dataset.pf;
    if (k === 'name' || k === 'apiKey') {
      const v = e.target.value;
      const p = patch(p => { p[k] = k === 'apiKey' ? v.trim() : v; });
      if (k === 'name' && !p.photo) el.querySelector('.pf-avatar-img').innerHTML = avatarHTML(p, 88);
    }
  }
  async function onChange(e) {
    if (e.target.dataset.pfMeal) { EBFoodLog.renameSaved(e.target.dataset.pfMeal, e.target.value); return; }
    const k = e.target.dataset.pf;
    if (k === 'birthday') patch(p => { p.birthday = e.target.value; });
    if (k === 'photo' && e.target.files[0]) {
      try {
        const url = await resizeImage(e.target.files[0], 256);
        patch(p => { p.photo = url; });
        render();
      } catch { EB.toast('Couldn’t read that image'); }
    }
  }
  function onClick(e) {
    const t = e.target;
    const del = t.closest('[data-pf-meal-del]');
    if (del) {
      const m = EBFoodLog.savedMeals().find(x => x.id === del.dataset.pfMealDel); if (!m) return;
      if (!confirm(`Delete “${m.name}”? Meals you’ve already logged stay as they are.`)) return;
      EBFoodLog.deleteSaved(m.id); EB.toast(`${m.name} deleted`); return render();
    }
    if (t.closest('[data-pf="stats"]')) {
      const on = !EBAnalytics.statsOn(); EBAnalytics.setStats(on);
      EB.toast(on ? 'Usage stats and replays on. Thank you!' : 'Usage stats and replays off');
      return render();
    }
    // Current weight under the dates: off unless she turns it on.
    if (t.closest('[data-pf="showWeight"]')) {
      patch(p => { p.showWeight = !p.showWeight; });
      try { renderCycleCalendar(); } catch {}
      return render();
    }
    // Libido on the Menstruation page: on unless she turns it off.
    if (t.closest('[data-pf="showLibido"]')) {
      patch(p => { p.showLibido = p.showLibido === false; });
      return render();
    }
    if (t.closest('.pf-test-card')) { try { window.EBAnalytics && EBAnalytics.track('feedback_opened'); } catch {} }
    const ps = t.closest('[data-plan-src]');
    if (ps) { patch(p => { p.planSource = ps.dataset.planSrc; }); if (window.EBPlanner) EBPlanner.refresh(); return render(); }
    const tm = t.closest('[data-track-mode]');
    if (tm && window.EBDayMode) {
      const v = tm.dataset.trackMode, cur = EBDayMode.currentMode();
      if (v === cur) return;
      const name = (EBDayMode.MODES.find(m => m.v === v) || {}).t || v;
      return EBDayMode.confirmSwitch(v).then(yes => {
        if (!yes) return;
        EBDayMode.changeMode(v);
        patch(p => { p.trackMode = v; });
        EB.toast(`Tracking with ${name} from today`);
        render();
      });
    }
    const tp = t.closest('[data-theme-pref]');
    if (tp) { EB.setThemePref(tp.dataset.themePref); return render(); }
    const se = t.closest('[data-step-edit]');
    if (se) return openEditor(se.dataset.stepEdit);
    const a = t.closest('[data-pf]'); if (!a) return;
    if (a.dataset.pf === 'details') { detailsOpen = true; render(); el.querySelector('.ob-body').scrollTop = 0; return; }
    if (a.dataset.pf === 'dishes') { EBDayMode.openDishes(); return; }
    if (a.dataset.pf === 'detailsBack') { detailsOpen = false; return render(); }
    if (a.dataset.pf === 'foods') { foodsOpen = true; render(); el.querySelector('.ob-body').scrollTop = 0; return; }
    if (a.dataset.pf === 'foodsBack') { foodsOpen = false; return render(); }
    if (a.dataset.pf === 'close') close();
    if (a.dataset.pf === 'signIn') EBSync.openSignIn(() => el && (render(), checkOwner()));
    if (a.dataset.pf === 'syncNow') EBSync.syncNow().then(() => { EB.toast('Synced'); el && render(); });
    if (a.dataset.pf === 'signOut') {
      if (!confirm('Sign out? Your data stays in your account and is removed from this phone. Sign in again to get it back.')) return;
      EBSync.signOutAndClear().then(ok => { if (!ok) EB.toast('Couldn’t save to your account. Check your connection and try again.'); });
    }
    if (a.dataset.pf === 'deleteAcct') {
      EB.ask({ title: 'Delete your account?', danger: true, ok: 'Delete', cancel: 'Keep account',
        body: 'Your plan, meals, cycle history and logs are removed from your account and this phone. <b>This can’t be undone.</b>' })
      .then(yes => yes && EBSync.deleteAccount().then(() => { try { localStorage.clear(); } catch {} location.reload(); })
        .catch(() => EB.toast('Couldn’t delete the account. Check your connection and try again.')));
    }
    if (a.dataset.pf === 'healthOn') connectHealth();
    if (a.dataset.pf === 'mealPlan') { close(); return window.EBDayMode && EBDayMode.openMealPlan(); }
    if (a.dataset.pf === 'healthSync') EBHealth.syncIn().then(() => EBHealth.syncOut()).then(() => { EB.toast('Synced with Apple Health'); render(); });
    if (a.dataset.pf === 'healthOff') { EBHealth.disconnect(); render(); }
    if (a.dataset.pf === 'redo') { close(); EBOnboarding.open(); }
    if (a.dataset.pf === 'erase') {
      EB.ask({ title: 'Erase everything?', danger: true, ok: 'Erase', cancel: 'Keep my data',
        body: 'Your plan, meals, periods and logs are removed from this phone. <b>This can’t be undone.</b>' })
      .then(yes => {
        if (!yes) return;
        const p = EB.getProfile();
        ((p.food && p.food.files) || []).forEach(f => EB.deleteFile(f.id));
        try { localStorage.clear(); } catch {}
        location.reload();
      });
    }
  }

  async function connectHealth() {
    try { await EBHealth.connect(); EB.toast('Apple Health connected'); }
    catch { EB.toast('Apple Health isn’t available on this device'); }
    if (el) render();
  }

  // Edit one onboarding step in place
  function openEditor(stepId) {
    const step = EBOnboarding.STEPS.find(s => s.id === stepId);
    const draft = EB.getProfile();
    draft.weight._unit = draft.weight.unit;
    const ed = document.createElement('div');
    ed.className = 'ob ob-edit';
    ed.setAttribute('role', 'dialog'); ed.setAttribute('aria-modal', 'true'); ed.setAttribute('aria-labelledby', 'edTitle');
    ed.innerHTML = `
      <div class="ob-top">
        <button type="button" class="eb-text-btn" data-ed="cancel">Cancel</button>
        <span></span>
        <button type="button" class="eb-text-btn strong" data-ed="save">Save</button>
      </div>
      <div class="ob-body">
        <h1 class="ob-title" id="edTitle" tabindex="-1">${EBOnboarding.titleOf(step, draft)}</h1>
        <div class="ob-fields">${step.render(draft)}</div>
      </div>`;
    document.body.appendChild(ed);
    const fields = ed.querySelector('.ob-fields');
    const saveBtn = ed.querySelector('[data-ed="save"]');
    const refresh = () => { saveBtn.disabled = !(step.optional && !(step.touched ? step.touched(draft) : true)) && !step.valid(draft); };
    EBOnboarding.bindStep(fields, step, draft, {
      rerender: () => {
        fields.innerHTML = step.render(draft);
        fields.querySelectorAll('[data-dictate]').forEach(b => EB.attachDictation(b, b.parentElement.querySelector('textarea')));
        refresh();
      },
      refresh,
      onNoPeriods: () => save()
    });
    refresh();
    function save() {
      delete draft.weight._unit;
      EB.saveProfile(draft);
      if (window.EBReminders && (step.id === 'reminders' || step.id === 'cycle')) EBReminders.apply(draft);
      ed.remove(); render();
      if (step.id === 'food' && draft.trackMode !== 'guide' && window.EBDayMode && EBDayMode.openDishes) EBDayMode.openDishes();
    }
    ed.addEventListener('click', (e) => {
      const a = e.target.closest('[data-ed]'); if (!a) return;
      if (a.dataset.ed === 'cancel') { ed.remove(); }
      if (a.dataset.ed === 'save' && !a.disabled) save();
    });
    ed.querySelector('#edTitle').focus({ preventScroll: true });
  }

  function resizeImage(file, max) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(img.width, img.height);
        const c = document.createElement('canvas'); c.width = c.height = max;
        c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, max, max);
        URL.revokeObjectURL(img.src);
        resolve(c.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  }

  // ── Header buttons (assistant + avatar) ──
  function renderHeaderAvatar() {
    const btn = document.getElementById('ebAvatarBtn');
    // Home's avatar: her photo, or the person icon (no initials).
    if (btn) { const p = EB.getProfile(); btn.innerHTML = p.photo ? avatarHTML(p, 36) : ICONS.person; }
  }
  function mountHeader() {
    const header = document.querySelector('.container > header');
    if (!header || document.getElementById('ebAvatarBtn')) return;
    header.classList.add('eb-header');
    const text = document.createElement('div');
    text.className = 'eb-header-text';
    while (header.firstChild) text.appendChild(header.firstChild);
    header.appendChild(text);
    const actions = document.createElement('div');
    actions.className = 'eb-header-actions';
    actions.innerHTML = `
      <button type="button" class="eb-icon-btn outlined" id="ebAssistantBtn" aria-label="Log what you ate">${ICONS.spark}</button>
      <button type="button" class="eb-avatar-btn" id="ebAvatarBtn" aria-label="Profile"></button>`;
    header.appendChild(actions);
    renderHeaderAvatar();
    // The avatar stays in the old (hidden) header: Profile now opens from the tab bar.
    document.getElementById('ebAvatarBtn').addEventListener('click', open);
    document.getElementById('ebAssistantBtn').addEventListener('click', () => window.EBAssistant && EBAssistant.open());
  }
  document.addEventListener('eb:profile', renderHeaderAvatar);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountHeader); else mountHeader();

  window.EBProfile = { open, close: () => el && close(), isOpen: () => !!el };
})();
