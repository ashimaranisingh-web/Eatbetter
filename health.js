// ── Apple Health ──────────────────────────────────────────────────────
// Only active inside the iOS app (Capacitor + the native HealthPlugin in
// ios/App/App). On the website every call is a no-op.
//
// Reads: weight, period days, workouts, daily steps and active calories.  Writes: each day's eaten calories
// and macros (replaced in place, so re-logging a day never double-counts).
(function () {
  const cap = window.Capacitor;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform() && cap.getPlatform() === 'ios');
  const Health = native ? cap.registerPlugin('Health') : null;
  const KEY = 'eb_health';
  const SINCE = '2020-01-01';   // how far back Apple Health history comes in

  function state() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
  }
  function setState(patch) {
    try { localStorage.setItem(KEY, JSON.stringify({ ...state(), ...patch })); } catch {}
  }
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  async function isAvailable() {
    if (!Health) return false;
    try { return (await Health.isAvailable()).available; } catch { return false; }
  }

  // Shows Apple's permission sheet. iOS never says which reads were
  // allowed, so "connected" means the sheet was answered, not granted.
  async function connect() {
    if (!Health) throw new Error('unavailable');
    const { available } = await Health.isAvailable();
    if (!available) throw new Error('unavailable');
    await Health.requestAuthorization();
    setState({ connected: true });
    window.EBAnalytics && EBAnalytics.track('health_connected');
    await syncIn();
    await syncOut();
  }
  function disconnect() { setState({ connected: false }); }
  const isConnected = () => !!state().connected;

  let authAsked = false;
  // ── Health → app ──
  async function syncIn() {
    if (!Health || !isConnected()) return;
    window.EBAnalytics && EBAnalytics.track('health_synced');
    const p = EB.getProfile();
    let changed = false;

    try {
      const { kg } = await Health.latestWeight();
      if (kg) {
        const val = p.weight.unit === 'lb' ? Math.round(kg * 2.20462 * 10) / 10 : Math.round(kg * 10) / 10;
        if (+p.weight.current !== val) { p.weight.current = val; changed = true; }
      }
    } catch {}

    if (changed) EB.saveProfile(p);

    // Periods: everything logged in Apple Health since 2020. Flow days fill in her
    // period log (a day she logged in Menufi is never overwritten), and Health's
    // period starts join her history. Her cycle length is never changed here: if
    // the logged cycles say otherwise, the Menstruation tab asks her (cycleSuggestion).
    if (p.cycle.tracks !== false) {
      try {
        const { starts, flow } = await Health.periodStarts({ since: SINCE });
        const today = iso(new Date());
        const days = (a, b) => Math.abs(new Date(a) - new Date(b)) / 86400000;
        // Flow and spotting days, only where her own log has no flow for that day.
        if (flow && flow.length) {
          let log = {}; try { log = JSON.parse(localStorage.getItem('eb_cycle_daily') || '{}'); } catch {}
          let added = 0;
          flow.forEach(({ date, flow: f }) => {
            if (!date || date > today || !f) return;
            const d = log[date] || {};
            if (d.flow) return;
            log[date] = { ...d, flow: f, hk: true }; added++;
          });
          if (added) try { localStorage.setItem('eb_cycle_daily', JSON.stringify(log)); } catch {}
        }
        if (starts && starts.length && window.EBSavePeriods) {
          const pr = EB.getProfile(), c = pr.cycle;
          const mine = [...new Set([...(c.history || []), c.lastStart].filter(Boolean))];
          // A Health start within 7 days of one she logged is the same period: hers stays.
          const fresh = starts.filter(s => s <= today && !mine.some(m => days(m, s) < 7));
          const hk = [...new Set([...(c.hkStarts || []), ...starts.filter(s => s <= today)])].sort();
          if (fresh.length || (c.hkStarts || []).length !== hk.length) {
            c.hkStarts = hk; c.tracks = true; EB.saveProfile(pr);
            EBSavePeriods([...mine, ...fresh]);
          }
        }
      } catch {}
    }

    // Workouts: every one since 2020 the first time, then from a week before the
    // last sync. Each becomes an entry on its day, once (matched by Health's id).
    try {
      const st = state();
      let since = SINCE;
      if (st.workoutsFrom) { const d = new Date(st.workoutsFrom + 'T00:00'); d.setDate(d.getDate() - 7); since = iso(d); }
      const { workouts } = await Health.workouts({ since });
      let added = false;
      (workouts || []).forEach(w => {
        if (!w.date) return;
        const list = getActivities(w.date);
        if (list.some(a => a.hk === w.id)) return;
        list.push({ name: w.name, cal: Math.round(w.kcal || 0), mins: w.minutes || 0, ts: Date.parse(w.start) || Date.now(), hk: w.id });
        setActivities(w.date, list);
        added = true;
      });
      setState({ workoutsFrom: iso(new Date()) });
      if (added) { renderActivity(); renderTracker(); renderWeeklyTracker(); }
    } catch {}

    // Everyday movement: each day's steps and active calories. Calories already
    // counted by imported workouts are subtracted, so nothing is counted twice.
    try {
      // Asks only for permissions not yet answered (steps were added later), so it's silent after the first time.
      if (!authAsked) { authAsked = true; try { await Health.requestAuthorization(); } catch {} }
      const { days } = await Health.dailyActivity({ days: 7 });
      let touched = false;
      (days || []).forEach(day => {
        const list = getActivities(day.date);
        const workoutKcal = list.filter(a => a.hk && a.hk !== 'daily').reduce((n, a) => n + (parseInt(a.cal) || 0), 0);
        const extra = Math.max(0, Math.round((day.kcal || 0) - workoutKcal));
        const i = list.findIndex(a => a.hk === 'daily');
        const entry = day.steps > 0 || extra > 0
          ? { name: day.steps > 0 ? `Steps · ${day.steps.toLocaleString()}` : 'Everyday movement', cal: extra, ts: Date.parse(day.date + 'T12:00') || Date.now(), hk: 'daily', steps: day.steps }
          : null;
        const old = i >= 0 ? list[i] : null;
        if (entry && old && old.cal === entry.cal && old.steps === entry.steps) return;
        if (i >= 0) list.splice(i, 1);
        if (entry) list.push(entry);
        if (entry || old) { setActivities(day.date, list); touched = true; }
      });
      if (touched) { renderActivity(); renderTracker(); renderWeeklyTracker(); }
    } catch {}
    // How active she really is: the last 4 weeks of workouts and steps, put on the
    // same scale as the activity levels in setup. The Fitness tab compares it with
    // the level she picked and asks before changing anything (activitySuggestion).
    try {
      const { days } = await Health.dailyActivity({ days: 28 });
      const from = new Date(); from.setDate(from.getDate() - 27);
      const { workouts } = await Health.workouts({ since: iso(from) });
      const stepDays = (days || []).filter(d => d.steps > 0);
      const n = (workouts || []).filter(w => (w.minutes || 0) >= 10).length;   // short blips don't count as a workout
      if (stepDays.length >= 14 || n >= 4) {
        const steps = stepDays.length ? Math.round(stepDays.reduce((a, d) => a + d.steps, 0) / stepDays.length) : 0;
        const perWeek = Math.round(n / 4 * 10) / 10;
        setState({ activity: { perWeek, steps, days: stepDays.length, level: levelFrom(perWeek, steps), at: iso(new Date()) } });
      }
    } catch {}
    setState({ lastSync: Date.now() });
    document.dispatchEvent(new Event('eb-health-synced'));
  }
  // Same bands as setup's activity question: 1–2 workouts a week is light, 3–4 moderate,
  // 5+ very. Lots of steps (an on-your-feet day) lifts the level too.
  const ORDER = ['sedentary', 'light', 'moderate', 'very'];
  function levelFrom(perWeek, steps) {
    const byWorkouts = perWeek >= 5 ? 3 : perWeek >= 3 ? 2 : perWeek >= 1 ? 1 : 0;
    const bySteps = steps >= 12500 ? 3 : steps >= 10000 ? 2 : steps >= 7500 ? 1 : 0;
    return ORDER[Math.max(byWorkouts, bySteps)];
  }
  const activityFromHealth = () => (isConnected() && state().activity) || null;

  // ── App → Health ── the selected day's totals, debounced
  let outTimer;
  function syncOut() {
    if (!Health || !isConnected()) return Promise.resolve();
    clearTimeout(outTimer);
    return new Promise(resolve => {
      outTimer = setTimeout(async () => {
        try {
          const t = computeConsumed(currentDay);
          await Health.saveDailyNutrition({ date: selectedDateStr(), cal: t.cal, p: t.p, c: t.c, f: t.f, fib: t.fib });
        } catch {}
        resolve();
      }, 800);
    });
  }

  // Any change to the day's log repaints the tracker — hook that.
  if (native) {
    const orig = window.renderTracker;
    if (typeof orig === 'function') {
      window.renderTracker = function () { const r = orig.apply(this, arguments); syncOut(); return r; };
    }
    const resync = () => { if (document.visibilityState === 'visible') syncIn(); };
    document.addEventListener('visibilitychange', resync);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', resync); else resync();
  }

  window.EBHealth = { native, isAvailable, connect, disconnect, isConnected, syncIn, syncOut, activityFromHealth };
})();
