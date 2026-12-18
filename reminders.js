// ── Reminders ─────────────────────────────────────────────────────────
// Local notifications in the iOS app (Capacitor LocalNotifications). The
// website has no reliable way to notify, so there it only saves the choice.
(function () {
  const cap = window.Capacitor;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const LN = native ? cap.registerPlugin('LocalNotifications') : null;

  // Fixed ids so re-applying replaces instead of stacking.
  const IDS = { morning: 101, lunch: 102, dinner: 103, evening: 104, pms: 105 };
  // Morning and evening are planned a week ahead as one-offs (ids 1100+, 1200+), so each can say
  // something about that day's phase, and today's evening one can be dropped once she's ticked something.
  const DAYS = 7, MORNING_ID = i => 1100 + i, EVENING_ID = i => 1200 + i;
  const ALL_IDS = [...Object.values(IDS), ...Array.from({ length: DAYS }, (_, i) => MORNING_ID(i)), ...Array.from({ length: DAYS }, (_, i) => EVENING_ID(i))];
  // Reminders tell her something; they never ask her to log.
  const MORNING = { menstrual: 'Period. Go gentle today: a walk or yoga, and warm, iron-rich food.',
    follicular: 'Follicular. Energy is building, so it’s a good day to lift.',
    ovulation: 'Ovulation. Your strongest days: lift heavy and add extra protein.',
    luteal: 'PMS. A little more food today, on purpose. Pilates or a walk.' };
  const dstr = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const phase = ds => { try { return (window.EBApp && EBApp.phaseOf(ds) || {}).phase || ''; } catch { return ''; } };
  function tickedOn(ds) {
    try {
      const log = typeof getSlotLog === 'function' ? getSlotLog(ds) || {} : {};
      const food = Object.values(log).some(v => Array.isArray(v) ? v.length : v);
      const moved = typeof getActivities === 'function' && getActivities(ds).some(a => a.hk !== 'daily');
      return food || moved;
    } catch { return false; }
  }
  const PMS_LEAD = { '1-3': 3, '4-7': 7, '7+': 10 };

  function pmsDate(p) {
    if (p.cycle.tracks === false || !p.cycle.lastStart) return null;
    const [y, m, d] = p.cycle.lastStart.split('-').map(Number);
    const len = +p.cycle.cycleLength || 28;
    const lead = PMS_LEAD[p.cycle.pmsStart] || 5;
    const now = new Date();
    const period = new Date(y, m - 1, d, 9, 0);
    let at;
    do { period.setDate(period.getDate() + len); at = new Date(period); at.setDate(at.getDate() - lead - 2); } while (at <= now);
    return at;
  }

  function build(p) {
    const on = p.reminders || [];
    const list = [];
    const now = new Date();
    for (let i = 0; i < DAYS; i++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i), ds = dstr(day), ph = phase(ds);
      const am = new Date(day); am.setHours(8, 0, 0, 0);
      if (on.includes('morning') && am > now) list.push({ id: MORNING_ID(i), title: 'Today', body: MORNING[ph] || 'Your plan for today is ready.', schedule: { at: am } });
      // Evening: only on a day with nothing ticked, and gently.
      const pm = new Date(day); pm.setHours(21, 0, 0, 0);
      if (on.includes('evening') && pm > now && !(i === 0 && tickedOn(ds)))
        list.push({ id: EVENING_ID(i), title: 'Quiet day?', body: 'That’s okay. Tomorrow’s plan is ready when you are.', schedule: { at: pm } });
    }
    if (on.includes('meals')) {
      list.push({ id: IDS.lunch, title: 'Lunch time', body: 'Your planned lunch is waiting.', schedule: { on: { hour: 12, minute: 45 } } });
      list.push({ id: IDS.dinner, title: 'Dinner time', body: 'Check tonight’s dinner before you cook.', schedule: { on: { hour: 19, minute: 30 } } });
    }
    // Heads-up two days before PMS, never on the day.
    const at = on.includes('pms') && pmsDate(p);
    if (at) list.push({ id: IDS.pms, title: 'PMS starts in 2 days', body: 'Energy dips and cravings creep up. Use the energy you have now, and keep your comfort snacks ready.', schedule: { at } });
    return list;
  }

  async function apply(p) {
    if (!LN) return;
    try {
      await LN.cancel({ notifications: ALL_IDS.map(id => ({ id })) });
      const list = build(p);
      if (!list.length) return;
      const perm = await LN.requestPermissions();
      if (perm.display !== 'granted') { EB.toast('Turn on notifications for Menufi in Settings to get reminders'); return; }
      await LN.schedule({ notifications: list });
    } catch {}
  }

  // One-offs: re-plan whenever the app opens or goes to the background (so a tick today drops tonight's reminder).
  if (LN) document.addEventListener('visibilitychange', () => {
    const p = EB.getProfile(); if ((p.reminders || []).length) apply(p);
  });

  window.EBReminders = { apply, build, native };
})();
