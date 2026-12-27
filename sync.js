// ── Accounts + sync (Supabase) ────────────────────────────────────────
// Optional. Without an account everything stays on this device, as before.
// Signed in, the app's saved data is backed up as one snapshot and kept in
// step across devices. Sign-in is a 6-digit code by email (no password).
(function () {
  const cfg = (window.EB_CONFIG || {}).supabase || {};
  const lib = window.supabase;
  const sb = lib && cfg.url && cfg.anonKey
    ? lib.createClient(cfg.url, cfg.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })
    : null;

  const META_KEY = 'eb_sync';
  // Saved data that follows the person between devices. Left out on purpose:
  // eb_health (each phone connects to Health itself), eb_theme, eb_consent,
  // eb_sync, weekExpanded and Supabase's own session keys.
  const SYNCED = /^(eb_profile|eb_food_recent|eb_food_fav|eb_food_scanned|eb_saved_meals|eb_plan|eb_energy|eb_time|eb_grocery|eb_hidden_slots|eb_prebrekkie|eb_symptoms|eb_cycle_daily|eb_moodfaces|eb_challenges|mealPlan_|slots_|slotEaten_|wakeup_|lastBuild_|supp_)/;

  let session = null, applying = false, pushTimer = null;

  const meta = () => { try { return JSON.parse(localStorage.getItem(META_KEY) || '{}'); } catch { return {}; } };
  const setMeta = patch => { try { localStorage.setItem(META_KEY, JSON.stringify({ ...meta(), ...patch })); } catch {} };

  // ── Snapshot of everything synced, as raw strings ──
  function snapshot() {
    const keys = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (SYNCED.test(k)) keys[k] = localStorage.getItem(k);
    }
    // The Claude API key never leaves the device.
    if (keys.eb_profile) {
      try { const p = JSON.parse(keys.eb_profile); delete p.apiKey; keys.eb_profile = JSON.stringify(p); } catch {}
    }
    return keys;
  }

  function apply(keys) {
    const localKey = (() => { try { return JSON.parse(localStorage.getItem('eb_profile') || '{}').apiKey || ''; } catch { return ''; } })();
    applying = true;
    try {
      const drop = [];
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (SYNCED.test(k) && !(k in keys)) drop.push(k); }
      drop.forEach(k => localStorage.removeItem(k));
      for (const [k, v] of Object.entries(keys)) {
        if (k === 'eb_profile' && localKey) {
          try { const p = JSON.parse(v); p.apiKey = localKey; localStorage.setItem(k, JSON.stringify(p)); continue; } catch {}
        }
        localStorage.setItem(k, v);
      }
    } finally { applying = false; }
  }

  const same = (a, b) => {
    const ka = Object.keys(a), kb = Object.keys(b);
    return ka.length === kb.length && ka.every(k => b[k] === a[k] || (k === 'eb_profile' && stripKey(a[k]) === stripKey(b[k])));
  };
  const stripKey = s => { try { const p = JSON.parse(s); delete p.apiKey; return JSON.stringify(p); } catch { return s; } };

  // Decides what this device should end up with when the phone and the cloud
  // both have data.
  //   local, remote: { storageKey: rawString }
  //   info: { localChangedAt, remoteChangedAt, lastSyncedAt }  (ms, or 0 if never)
  // Returns the { storageKey: rawString } map to keep on both sides.
  function mergeSnapshots(local, remote, info) {
    // First sync on this phone: the cloud is the long-lived record, so it wins
    // where both have a key, and anything only this phone has is kept.
    if (!info.lastSyncedAt) return { ...local, ...remote };
    const localChanged = info.localChangedAt > info.lastSyncedAt;
    const remoteChanged = info.remoteChangedAt > info.lastSyncedAt;
    if (!localChanged) return remote;            // nothing new here: take the cloud
    if (!remoteChanged) return local;            // only this phone changed
    return { ...remote, ...local };              // both changed: keep both, this phone wins clashes
  }

  // Watch every save so a change is pushed a few seconds later.
  const origSet = Storage.prototype.setItem, origRemove = Storage.prototype.removeItem;
  const touched = k => {
    if (applying || !SYNCED.test(k)) return;
    setMeta({ localChangedAt: Date.now() });
    if (session) { clearTimeout(pushTimer); pushTimer = setTimeout(push, 3000); }
  };
  Storage.prototype.setItem = function (k, v) { origSet.call(this, k, v); if (this === localStorage) touched(k); };
  Storage.prototype.removeItem = function (k) { origRemove.call(this, k); if (this === localStorage) touched(k); };

  // `at` = when `keys` was read. Anything saved after that (e.g. Apple Health
  // steps arriving while the upload is in flight) stays "newer than the last
  // sync", so the next sync keeps it instead of overwriting it with the cloud.
  async function push(keys, at) {
    if (!sb || !session) return;
    if (!keys) { at = Date.now(); keys = snapshot(); }
    const { error } = await sb.from('user_data').upsert({ user_id: session.user.id, data: { keys }, updated_at: new Date(at).toISOString() });
    if (!error) setMeta({ lastSyncedAt: at });
    return !error;
  }

  // Pull, reconcile, push. Returns true when local data changed (caller repaints).
  // One sync at a time: opening the app fires several triggers at once.
  let inFlight = null;
  function syncNow() {
    if (!inFlight) inFlight = syncOnce().finally(() => { inFlight = null; });
    return inFlight;
  }
  async function syncOnce() {
    if (!sb || !session) return false;
    const { data: row, error } = await sb.from('user_data').select('data, updated_at').eq('user_id', session.user.id).maybeSingle();
    if (error) throw error;
    const readAt = Date.now();
    const local = snapshot();
    if (!row || !row.data || !row.data.keys) { await push(local, readAt); return false; }
    const m = meta();
    const merged = mergeSnapshots(local, row.data.keys, {
      localChangedAt: m.localChangedAt || 0,
      remoteChangedAt: Date.parse(row.updated_at) || 0,
      lastSyncedAt: m.lastSyncedAt || 0,
    }) || local;
    const changedHere = !same(merged, local);
    // Her account's data arriving ends "looking around": otherwise the look-around
    // guard drops these writes, the data never lands, and the app reloads forever.
    if (changedHere && window.EBExplore && EBExplore.isOn()) EBExplore.end();
    if (changedHere) apply(merged);
    if (!same(merged, row.data.keys)) await push(merged, readAt); else setMeta({ lastSyncedAt: readAt });
    return changedHere;
  }

  // New data from the cloud: redraw in place. A full reload only when this
  // phone had no profile yet (an account restored onto a fresh install);
  // reloading on every app open is what made opening from the widget glitch.
  async function syncAndRepaint() {
    try {
      const hadProfile = !!(window.EB && EB.getProfile && EB.getProfile().completedAt);
      if (!(await syncNow())) return;
      // At most one restore-reload a minute, so a failed restore can never loop.
      let recent = false; try { recent = Date.now() - (+sessionStorage.getItem('eb_restore_reload') || 0) < 60000; } catch {}
      if (!hadProfile && !recent) { try { sessionStorage.setItem('eb_restore_reload', String(Date.now())); } catch {} return location.reload(); }
      document.dispatchEvent(new CustomEvent('eb:profile'));
      document.dispatchEvent(new CustomEvent('eb:synced'));
    }
    catch { /* offline or not set up: try again next time the app opens */ }
  }

  // ── Auth ──
  async function sendCode(email) {
    const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
    if (error) throw error;
  }
  // App Review account: Apple's reviewer can't receive email codes, so this one
  // address signs in with a password instead. Only its SHA-256 is stored here
  // (the repo is public); the password lives in Supabase and App Store Connect.
  const REVIEW_HASH = 'aeb3f677a91d638b496910d495620aff519c91922959a3118f1a922a197d3e68';
  async function isReviewEmail(email) {
    try {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(email).trim().toLowerCase()));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('') === REVIEW_HASH;
    } catch { return false; }
  }
  async function signInReview(email, password) {
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    session = data.session;
    if (window.EBAnalytics && EBAnalytics.identifyTester) EBAnalytics.identifyTester();
    await syncAndRepaint();
  }
  async function verifyCode(email, token) {
    const { data, error } = await sb.auth.verifyOtp({ email, token, type: 'email' });
    if (error) throw error;
    session = data.session;
    const fresh = data.user && Date.now() - Date.parse(data.user.created_at) < 5 * 60 * 1000;
    if (fresh && window.EBAnalytics) EBAnalytics.track('account_created');
    if (window.EBAnalytics && EBAnalytics.identifyTester) EBAnalytics.identifyTester();
    await syncAndRepaint();
  }
  async function signOut() {
    if (sb) await sb.auth.signOut();
    session = null;
    setMeta({ lastSyncedAt: 0 });
  }
  // Make sure the account has the latest copy, then remove it from this phone.
  async function signOutAndClear() {
    if (!sb || !session) return false;
    try { await syncNow(); } catch { return false; }
    if (!(await push())) return false;
    await signOut();
    try { localStorage.clear(); } catch {}
    location.reload();
    return true;
  }
  async function deleteAccount() {
    if (!sb || !session) return;
    const { error } = await sb.rpc('delete_my_account');
    if (error) throw error;
    await signOut();
  }

  // ── Sign-in sheet ──
  const X = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>';
  function openSignIn(onDone) {
    const { esc } = EB;
    const ov = document.createElement('div');
    ov.className = 'eb-cal-overlay app-sheet-overlay';
    let email = '', step = 'email', busy = false, err = '', review = false;
    const body = () => step === 'email' ? `
        <p class="acct-lead">Back up your plan, logs and cycle history, and use Menufi on more than one phone. We’ll email you a 6-digit code. No password.</p>
        <label class="ch-field"><span>Email</span><input class="eb-input" id="acctEmail" type="email" inputmode="email" autocomplete="email" value="${esc(email)}"></label>
        ${err ? `<p class="acct-err" role="alert">${esc(err)}</p>` : ''}
        <button type="button" class="eb-btn primary" data-acct="send" ${busy ? 'disabled' : ''}>${busy ? 'Sending…' : 'Send code'}</button>`
      : `
        <p class="acct-lead">${review ? `Enter the password for <b>${esc(email)}</b>.` : `Enter the code we sent to <b>${esc(email)}</b>.`}</p>
        ${review ? `<label class="ch-field"><span>Password</span><input class="eb-input" id="acctCode" type="password" autocomplete="current-password"></label>`
          : `<label class="ch-field"><span>Code</span><input class="eb-input" id="acctCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></label>`}
        ${err ? `<p class="acct-err" role="alert">${esc(err)}</p>` : ''}
        <div class="eb-cta-row">
          <button type="button" class="eb-btn secondary" data-acct="back">Change email</button>
          <button type="button" class="eb-btn primary" data-acct="verify" ${busy ? 'disabled' : ''}>${busy ? 'Checking…' : 'Sign in'}</button>
        </div>`;
    const paint = () => { ov.querySelector('.ch-sheet-body').innerHTML = body(); (ov.querySelector('#acctEmail') || ov.querySelector('#acctCode')).focus(); };
    ov.innerHTML = `<div class="eb-cal app-lsheet ch-sheet" role="dialog" aria-modal="true" aria-label="Sign in">
      <div class="ch-sheet-head"><b>Sign in</b><button type="button" class="eb-icon-btn" data-acct="close" aria-label="Close">${X}</button></div>
      <div class="ch-sheet-body"></div></div>`;
    document.body.appendChild(ov); paint();
    ov.addEventListener('click', async e => {
      const a = e.target.closest('[data-acct]');
      if (e.target === ov || a?.dataset.acct === 'close') return ov.remove();
      if (!a || busy) return;
      err = '';
      if (a.dataset.acct === 'back') { step = 'email'; review = false; return paint(); }
      if (a.dataset.acct === 'send') {
        email = ov.querySelector('#acctEmail').value.trim();
        if (!/^\S+@\S+\.\S+$/.test(email)) { err = 'Enter an email address like name@example.com.'; return paint(); }
        busy = true; paint();
        review = await isReviewEmail(email);
        if (review) { busy = false; step = 'code'; return paint(); }
        try { await sendCode(email); step = 'code'; }
        catch (x) { err = x.status === 429 ? 'Too many codes sent. Wait a minute and try again.' : 'Couldn’t send the code. Check your connection and try again.'; }
        busy = false; return paint();
      }
      if (a.dataset.acct === 'verify' && review) {
        const pw = ov.querySelector('#acctCode').value;
        if (!pw) { err = 'Enter the password.'; return paint(); }
        busy = true; paint();
        try { await signInReview(email, pw); ov.remove(); EB.toast('Signed in. Your data is backed up.'); onDone && onDone(); }
        catch { busy = false; err = 'That password didn’t work.'; paint(); }
        return;
      }
      if (a.dataset.acct === 'verify') {
        const code = ov.querySelector('#acctCode').value.replace(/\D/g, '');
        if (code.length !== 6) { err = 'The code is 6 digits.'; return paint(); }
        busy = true; paint();
        try { await verifyCode(email, code); ov.remove(); EB.toast('Signed in. Your data is backed up.'); onDone && onDone(); }
        catch { busy = false; err = 'That code didn’t work. Check it, or send a new one.'; paint(); }
      }
    });
  }

  // ── Boot ──
  if (sb) {
    sb.auth.getSession().then(({ data }) => { session = data.session; if (session) syncAndRepaint(); });
    sb.auth.onAuthStateChange((_e, s) => { session = s; });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && session) syncAndRepaint(); });
  }

  // ── Shared pack database (supabase/food-products.sql) ──
  // Read: anyone (public pack info). Submit: signed-in only, one vote each.
  async function lookupProduct(barcode) {
    if (!sb) return null;
    const { data, error } = await sb.from('food_products').select('*').eq('barcode', barcode).maybeSingle();
    if (error) throw error;
    return data;
  }
  async function submitLabel(barcode, f) {
    if (!sb || !session) return false;
    const base = { p_barcode: barcode, p_name: f.name, p_per: f.per, p_cal: f.cal, p_protein: f.p, p_carbs: f.c,
      p_fat: f.f, p_fibre: f.fib, p_pack: f.pack, p_serving: f.serving };
    let { error } = await sb.rpc('submit_food_label_v2', { ...base, p_sugar: f.sug, p_sodium: f.na });
    // Before food-products-v2.sql has been run, fall back to the first version.
    if (error && /PGRST202|Could not find the function/i.test(error.code + ' ' + error.message)) ({ error } = await sb.rpc('submit_food_label', base));
    if (error) throw error;
    return true;
  }
  async function flagProduct(barcode) {
    if (!sb || !session) return false;
    const { error } = await sb.rpc('flag_food_product', { p_barcode: barcode });
    if (error) throw error;
    return true;
  }

  window.EBSync = {
    lookupProduct, submitLabel, flagProduct,
    enabled: () => !!sb,
    email: () => session?.user?.email || '',
    signedIn: () => !!session,
    lastSyncedAt: () => meta().lastSyncedAt || 0,
    openSignIn, signOut, signOutAndClear, deleteAccount,
    syncNow: syncAndRepaint,
  };
})();
