// ── Why she might feel this: every reason sentence in one place ─────────
// Ash reviews all the wording here. The UI (app.js) only picks which lines to show.
//
// Rules for the copy:
// - Plain language. "often", "can" and "may", never "will" or "because you are".
//   These are common patterns, not a diagnosis.
// - Every sentence names the source it rests on (a review paper or a medical
//   reference) in the comment above it. No source, no sentence: the gaps are
//   listed at the bottom under "Needs a source".
//
// Keys: a symptom, mood or craving id from app.js (SYMPTOMS, MOODS, CRAVINGS).
// Phases come from hormones.js (the same day-to-hormone mapping as the chart):
//   menstrual · follicular · ovulation · luteal, plus late = the last 5 days
//   before her period ("PMS days" on the chart). 'any' = a day when the cycle
//   isn't the likely cause.
(function () {
  // Sources, cited by short name in the comments below.
  // [Dawood 2006]    Dawood MY. Primary dysmenorrhea: advances in pathogenesis and management. Obstet Gynecol 2006;108(2):428–441.
  // [NHS ovulation]  NHS. Ovulation pain (mittelschmerz). nhs.uk/conditions/ovulation-pain
  // [NHS period]     NHS. Period pain: when to see a GP. nhs.uk/conditions/period-pain
  // [Wald 1981]      Wald A et al. Gastrointestinal transit: the effect of the menstrual cycle. Gastroenterology 1981;80(6):1497–1500.
  // [White 2011]     White CP, Hitchcock CL, Vigna YM, Prior JC. Fluid retention over the menstrual cycle: 1-year data from the Prospective Ovulation Cohort. Obstet Gynecol Int 2011:138451.
  // [Bernstein 2014] Bernstein MT et al. Gastrointestinal symptoms before and during menses in healthy women. BMC Womens Health 2014;14:14.
  // [Geller 2014]    Geller L et al. Perimenstrual flare of adult acne. J Clin Aesthet Dermatol 2014;7(8):30–34.
  // [NHS anaemia]    NHS. Iron deficiency anaemia: causes (heavy periods). nhs.uk/conditions/iron-deficiency-anaemia
  // [Baker 2007]     Baker FC, Driver HS. Circadian rhythms, sleep, and the menstrual cycle. Sleep Med 2007;8(6):613–622.
  // [NHS tiredness]  NHS. Tiredness and fatigue. nhs.uk/conditions/tiredness-and-fatigue
  // [MacGregor 2006] MacGregor EA et al. Incidence of migraine relative to menstrual cycle phases of rising and falling estradiol. Neurology 2006;67(12):2154–2158.
  // [NHS headaches]  NHS. Headaches: causes (dehydration, missed meals, poor sleep). nhs.uk/conditions/headaches
  // [NHS back pain]  NHS. Back pain. nhs.uk/conditions/back-pain
  // [Smith 2004]     Smith RL, Pruthi S, Fitzpatrick LA. Evaluation and management of breast pain. Mayo Clin Proc 2004;79(3):353–372.
  // [Rapkin 2012]    Rapkin AJ, Akopians AL. Pathophysiology of premenstrual syndrome and premenstrual dysphoric disorder. Menopause Int 2012;18(2):52–59.
  // [Romans 2012]    Romans S et al. Mood and the menstrual cycle: a review of prospective data studies. Gend Med 2012;9(5):361–384.
  // [Fink 1996]      Fink G et al. Estrogen control of central neurotransmission: effect on mood, mental state, and memory. Cell Mol Neurobiol 1996;16(3):325–344.
  // [Backstrom 2014] Bäckström T et al. Allopregnanolone and mood disorders. Prog Neurobiol 2014;113:88–94.
  // [Webb 1986]      Webb P. 24-hour energy expenditure and the menstrual cycle. Am J Clin Nutr 1986;44(5):614–619.
  // [Davidsen 2007]  Davidsen L, Vistisen B, Astrup A. Impact of the menstrual cycle on determinants of energy balance. Int J Obes 2007;31(12):1777–1785.
  // [Dye 1997]       Dye L, Blundell JE. Menstrual cycle and appetite control: implications for weight regulation. Hum Reprod 1997;12(6):1142–1151.
  // [Zellner 2004]   Zellner DA, Garriga-Trillo A, Centeno S, Wadsworth E. Chocolate craving and the menstrual cycle. Appetite 2004;42(1):119–121.
  // [Sherwood 1986]  Sherwood RA et al. Magnesium and the premenstrual syndrome. Ann Clin Biochem 1986;23(6):667–670.
  // [Wurtman 1989]   Wurtman JJ et al. Effect of nutrient intake on premenstrual depression. Am J Obstet Gynecol 1989;161(5):1228–1234.
  // [Frye 1994]      Frye CA, Demolar GL. Menstrual cycle and sex differences influence salt preference. Physiol Behav 1994;55(1):193–197.
  // [Polivy 2005]    Polivy J, Coleman J, Herman CP. The effect of deprivation on food cravings and eating behavior. Int J Eat Disord 2005;38(4):301–309.
  // [Greer 2013]     Greer SM, Goldstein AN, Walker MP. The impact of sleep deprivation on food desire in the human brain. Nat Commun 2013;4:2259.
  // [Epel 2001]      Epel E, Lapidus R, McEwen B, Brownell K. Stress may add bite to appetite in women. Psychoneuroendocrinology 2001;26(1):37–49.

  // ── Symptoms and moods, by phase ──
  const LOW_MOOD = {
    // [Rapkin 2012]
    late: 'Oestrogen and progesterone fall before a period, and this can lower serotonin, which helps steady mood.',
    // [Rapkin 2012]
    luteal: 'Progesterone is high now, and as it starts to fall some people feel more sensitive.',
    // [Rapkin 2012] premenstrual symptoms often carry into the first days of bleeding
    menstrual: 'Mood dips from the days before a period can carry into the first days, and pain or tiredness can add to it.',
    // [Romans 2012] most prospective studies find mood isn't strongly tied to cycle phase
    any: 'Mood often isn’t tied to the cycle on days like this, so sleep, stress or what’s going on around you may matter more.'
  };
  const CYCLE = {
    cramps: {
      // [Dawood 2006]
      menstrual: 'Prostaglandins make the uterus contract to shed its lining. Higher levels often mean stronger cramps.',
      // [Dawood 2006]
      late: 'Prostaglandins can start rising in the days before a period.',
      // [NHS ovulation]
      ovulation: 'Some people feel a twinge on one side around ovulation. It’s often called mittelschmerz.',
      // [NHS period]
      any: 'Cramps aren’t usually linked to this part of the cycle. If they keep coming back, it’s worth checking with a doctor.'
    },
    bloating: {
      // [Wald 1981] [White 2011]
      luteal: 'Progesterone can slow digestion, and the body often holds on to more water in the days before a period.',
      // [Bernstein 2014]
      menstrual: 'Prostaglandins can affect the gut as well as the uterus, so bloating is common on period days.',
      // [White 2011] fluid retention rises a little around ovulation
      ovulation: 'Some people hold a little extra water around ovulation.',
      // [White 2011] fluid retention is lowest in the mid-follicular days
      any: 'Water retention is usually lowest at this point, so food, salt or stress may be the bigger cause.'
    },
    acne: {
      // [Geller 2014]
      luteal: 'Skin often gets oilier in the week before a period, and breakouts commonly flare then.',
      // [Geller 2014]
      menstrual: 'Breakouts from the days before your period may still be healing.',
      // [Geller 2014] flares cluster before a period, not now
      any: 'Breakouts tend to flare before a period, not at this point, so skin care, stress or sleep may matter more.'
    },
    fatigue: {
      // [NHS anaemia]
      menstrual: 'You lose some iron with blood on period days, and low iron can drain energy.',
      // [Baker 2007]
      luteal: 'Progesterone can feel sedating and raises body temperature slightly, which can disturb sleep.',
      // [NHS tiredness]
      any: 'Tiredness on days like this is more often about sleep, food or stress than the cycle.'
    },
    headache: {
      // [MacGregor 2006]
      menstrual: 'The drop in oestrogen around a period is a common headache and migraine trigger.',
      // [MacGregor 2006]
      late: 'The drop in oestrogen before a period is a common headache and migraine trigger.',
      // [NHS headaches]
      any: 'Headaches on days like this are more often about water, sleep, screens or a skipped meal.'
    },
    back: {
      // [Dawood 2006]
      menstrual: 'The same prostaglandins behind cramps can spread the ache to your lower back.',
      // [Dawood 2006]
      late: 'Prostaglandins can start rising before a period and may ache in the lower back.',
      // [NHS back pain]
      any: 'Back pain isn’t usually linked to this part of the cycle. Posture or a workout is more likely.'
    },
    tender: {
      // [Smith 2004]
      luteal: 'Breast tissue often swells and holds fluid in the days before a period.',
      // [Smith 2004]
      any: 'Breast pain isn’t usually linked to this part of the cycle. If it’s new or on one side only, check with a doctor.'
    },
    mood: LOW_MOOD, sensitive: LOW_MOOD, irritable: LOW_MOOD, anxious: LOW_MOOD, low: LOW_MOOD,
    calm: {
      // [Fink 1996]
      follicular: 'Rising oestrogen may support serotonin and dopamine, which help lift mood.',
      // [Backstrom 2014]
      luteal: 'Progesterone can have a calming effect early in this phase.',
      late: ''   // not on PMS days: the calming effect is early in the phase
    },
    // ── Cravings ──
    // Only phases with a source get a line. A craving on any other day gets NOT_TYPICAL.
    cravings: {
      // [Webb 1986] [Davidsen 2007]
      luteal: 'After ovulation the body often burns a little more energy and appetite tends to rise, so cravings can feel stronger.',
      // [Dye 1997]
      menstrual: 'Appetite and cravings often stay higher in the first days of a period.'
    },
    sweet: {
      // [Davidsen 2007] [Dye 1997]
      luteal: 'Appetite tends to rise after ovulation, and sweet food can feel more tempting in the days before a period.',
      // [Dye 1997]
      menstrual: 'Sweet cravings often carry on into the first days of a period, when energy is low.'
    },
    chocolate: {
      // [Zellner 2004] [Davidsen 2007] [Sherwood 1986]
      luteal: 'Chocolate cravings are commonly reported in the days before a period, when appetite tends to rise. Chocolate also has magnesium, which some studies find runs lower in PMS.',
      // [Zellner 2004]
      menstrual: 'Chocolate cravings are commonly reported around a period, often into its first days.'
    },
    carbs: {
      // [Dye 1997] [Wurtman 1989]
      luteal: 'Appetite for carbs often rises before a period, and carbs can help raise serotonin, which tends to dip then.',
      // [Dye 1997]
      menstrual: 'A bigger appetite for carbs often carries on into the first days of a period.'
    },
    fried: {
      // [Dye 1997]
      luteal: 'Many people eat more fat and carbs in the days before a period, so fried food can feel more tempting.',
      // [Dye 1997]
      menstrual: 'Appetite for rich food often carries on into the first days of a period.'
    },
    salty: {
      // [Frye 1994]
      luteal: 'Liking for salt can rise in the days before a period.'
    }
  };
  CYCLE.happy = CYCLE.calm;

  // Cravings with no link to the cycle in the research at all (not "not now", just not cycle-linked).
  // [Polivy 2005] [Greer 2013] [Epel 2001]
  const NO_CYCLE_LINK = { spicy: 'Spicy cravings aren’t clearly linked to the cycle. Hunger, short sleep or stress are more common reasons.',
    other: 'Cravings like this are more often about a skipped meal, short sleep or stress than the cycle.' };
  // A cycle-linked craving on a day it isn't typical. [Polivy 2005] [Greer 2013] [Epel 2001]
  const NOT_TYPICAL = day => `This isn’t a typical craving for day ${day}. It’s more often about a skipped meal, short sleep or stress.`;

  // ── What she ate today ──
  // [Polivy 2005] going without food raises cravings
  const CRAVE_WORD = { chocolate: 'sweets', sweet: 'sweets', carbs: 'bread or rice', fried: 'fried food', salty: 'salty food' };
  const LOW_FOOD_CRAVE = (eaten, target, key) => `You’ve had ${eaten.toLocaleString()} of ${target.toLocaleString()} cal so far today. Hunger alone can make ${CRAVE_WORD[key] || 'cravings'} feel urgent.`;
  // [NHS headaches] [NHS tiredness] missed meals can bring on headaches and tiredness
  const LOW_FOOD_BODY = (eaten, target) => `You’ve had ${eaten.toLocaleString()} of ${target.toLocaleString()} cal so far today. Running low on food can make tiredness, headaches and low mood feel worse.`;
  const FOOD_KEYS = ['fatigue', 'headache', 'mood', 'irritable', 'low'];

  // ── Her own pattern (her logs only, never averages) ──
  const PATTERN = (label, from, to) => `You logged ${label} cravings on ${from === to ? `day ${from}` : `days ${from}–${to}`} in your last two cycles.`;

  // The day line: "Day 24 · PMS days", or "Likely day 24 · PMS days" when her cycle is hard to predict.
  const DAY_LINE = (day, stage, likely) => `${likely ? 'Likely day' : 'Day'} ${day} · ${stage}`;
  const isLikely = cycle => !!cycle && (cycle.regular === 'no' || ['irregular', 'pcos', 'thyroid', 'unsure'].includes(cycle.condition));

  // Free text under "Something else" → the closest craving, or 'other'.
  function matchCraving(text) {
    const q = String(text || '').toLowerCase(); if (!q.trim()) return 'other';
    return /choc|cocoa|brownie|nutella/.test(q) ? 'chocolate' : /chip|crisp|namkeen|bhujia|fries|fried|pakora|samosa|oily|greasy|vada/.test(q) ? 'fried'
      : /salt/.test(q) ? 'salty' : /spic|chilli|chili|masala|hot/.test(q) ? 'spicy'
      : /bread|pasta|carb|rice|noodle|pizza|maggi|paratha|roti/.test(q) ? 'carbs'
      : /sweet|sugar|cake|mithai|ice ?cream|dessert|candy|biscuit|cookie|ladoo|halwa/.test(q) ? 'sweet' : 'other';
  }
  // The cycle sentence for this key on this day, or ''.
  function cycleLine(key, phase, late) {
    const m = CYCLE[key]; if (!m) return '';
    if (late && 'late' in m) return m.late;   // '' on purpose = nothing to say on PMS days
    return m[phase] || (phase === 'luteal' && m.late) || '';
  }
  const CRAVE_KEYS = ['cravings', 'sweet', 'chocolate', 'carbs', 'fried', 'salty', 'spicy', 'other'];
  // All lines for one log, in order: food first (when she's eaten well under target), then the cycle, then her pattern.
  // ctx: { day, phase, late, food: { eaten, target } | null, pattern: { label, from, to } | null }
  function lines(key, ctx) {
    const out = [], crave = CRAVE_KEYS.includes(key);
    if (ctx.food) { if (crave) out.push(LOW_FOOD_CRAVE(ctx.food.eaten, ctx.food.target, key)); else if (FOOD_KEYS.includes(key)) out.push(LOW_FOOD_BODY(ctx.food.eaten, ctx.food.target)); }
    const c = cycleLine(key, ctx.phase, ctx.late);
    if (c) out.push(c);
    else if (crave) out.push(NO_CYCLE_LINK[key] || NOT_TYPICAL(ctx.day));
    else if (CYCLE[key] && CYCLE[key].any && !(ctx.late && 'late' in CYCLE[key])) out.push(CYCLE[key].any);
    if (crave && ctx.pattern) out.push(PATTERN(ctx.pattern.label, ctx.pattern.from, ctx.pattern.to));
    return out;
  }

  // ── Needs a source ──
  // Left out until a source is found (they were in the app before this file):
  // - Headache around ovulation ("oestrogen peaks then falls quickly").
  // - Breast tenderness around ovulation.
  // - Calm or happy around ovulation ("your most confident days").
  // - Salty cravings on period days ("salt helps hold on to fluid").
  // - Spicy cravings in the luteal phase.

  window.EBReasons = { CYCLE, lines, cycleLine, matchCraving, isLikely, DAY_LINE };
})();
