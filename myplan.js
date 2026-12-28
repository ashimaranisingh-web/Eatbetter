// ── Ash's own 4-week plan (from her nutritionist) ─────────────────────
// Only for one account: the signed-in email's SHA-256 must match OWNER_HASH
// (the repo is public, so the address itself is never stored here).
// Replaces the meals Plan mode shows, on normal and PMS days alike (never changed by cycle phase), with
// the nutritionist's 4 weeks in their original order, every meal, portion and combination kept.
// Portions are starting points: she can add more with Replace / Add. Week 1 starts Monday 28 Dec 2026 and the
// 4 weeks then repeat. Portions are hers, not scaled to a calorie target;
// calories and macros are estimates.
// items: [name, qty, cal, protein, carbs, fat, fiber]
(function () {
  const OWNER_HASH = 'a1cda088f7635b9837e955ed3838d5d56733095ff0279ee845abd4a2dd402c5c';
  const START = '2026-12-28';   // a Monday: week 1, day 1
  const FLAG = 'eb_ownplan';    // remembers the match, so it works before sign-in finishes or offline

  // ── Shared foods ──
  const F = {
    banana: ['Banana', '1', 105, 1.3, 27, 0.4, 3],
    apple: ['Apple', '1', 95, 0.5, 25, 0.3, 4],
    almonds8: ['Almonds, soaked overnight', '8', 55, 2, 2, 5, 1],
    almonds7: ['Almonds', '7', 48, 1.8, 1.7, 4.2, 1],
    walnuts3: ['Walnuts', '3', 78, 1.8, 1.6, 7.8, 0.8],
    raisins7: ['Raisins', '7', 10, 0.1, 2.6, 0, 0.1],
    dates2: ['Dates', '2', 130, 1, 35, 0, 3],
    nutsMix: ['Mixed nuts with 4 walnuts', '1 handful', 170, 5, 5, 15, 2],
    pomegranate: ['Pomegranate', '1 cup', 145, 3, 33, 2, 7],
    coconut: ['Tender coconut water', '1 glass', 45, 0.5, 10, 0, 0],
    vegJuice: ['Vegetable juice', '200 ml', 50, 1, 11, 0, 2],
    papaya: ['Papaya', '12–15 pieces', 107, 1.2, 27, 0.7, 4],
    papayaBowl: ['Papaya', '1 medium bowl', 120, 1.3, 30, 0.8, 4.5],
    buttermilk: ['Buttermilk', '1 glass', 40, 3, 5, 1, 0],
    flax: ['Flax seeds', '1 tsp', 37, 1.3, 2, 3, 2.7],
    chia: ['Chia seeds', '1 tsp', 20, 0.7, 1.7, 1.3, 1.4],
    curd: ['Curd', '1 small bowl', 60, 4, 5, 3, 0],
    raita: ['Cucumber raita', '1 small bowl', 60, 3, 6, 3, 0.5],
    salad: ['Salad', '1 bowl', 40, 1, 8, 0, 3],
    saladBig: ['Salad', '1 big bowl', 60, 2, 12, 0, 4],
    rice: ['Rice', '1 small bowl', 130, 3, 28, 0, 1],
    roti: ['Roti', '1', 90, 3, 18, 1, 3],
    millet: ['Millet roti', '1', 100, 3, 20, 1, 3],
    paratha: ['Paratha', '1', 200, 4, 28, 8, 3],
    bwDosa: ['Buckwheat dosa', '1', 110, 3, 20, 2, 2.5],
    egg: ['Boiled egg', '1', 70, 6, 0.5, 5, 0],
    eggs2: ['Eggs', '2', 180, 12, 2, 14, 0],
    chicken: ['Grilled chicken', '100 g', 165, 31, 0, 4, 0],
    chilla2: ['Moong dal chilla with veggies', '2 small', 260, 14, 30, 8, 7],
    chutney: ['Chutney', '2 tbsp', 15, 1, 2, 0, 1],
    turai: ['Turai sabzi', '1 bowl', 90, 2, 10, 5, 3],
    bhindi: ['Bhindi sabzi', '1 small bowl', 90, 2, 10, 5, 3],
    dal: ['Dal', '1 medium bowl', 150, 9, 20, 4, 6],
    makhana: ['Roasted makhana chaat', '1 small bowl', 120, 4, 20, 3, 2],
    melonCelery: ['Watermelon + celery juice', '1 small glass', 40, 1, 9, 0, 0.5],
    paneerSalad: ['Paneer salad (80 g paneer + 2 handfuls veggies)', '1 bowl', 262, 16, 13, 16, 3],
    openToast: ['Paneer vegetable open toast', '2 slices', 335, 17, 30, 15, 4],
    oatsBowl: ['Oats + almond milk + nuts + banana (elaichi)', '1 handful + 200 ml + 1 handful + 1', 420, 12, 56, 19, 9],
    sambhar: ['Sambhar', '1 medium bowl', 130, 6, 20, 3, 5],
    upma: ['Vegetable upma', '1 small bowl', 200, 5, 30, 7, 3],
    eggWhiteOm: ['2-egg-white omelette with lots of veggies + sweet corn', '1', 150, 10, 16, 5, 4],
  };
  const M = (name, ...items) => ({ name, items });
  // Notes from the plan's header, shown as rows with no calories
  const NOTE = n => [n, '', 0, 0, 0, 0, 0];
  const WATER = NOTE('Early morning: 2 glasses of water in Malasana');
  const DURING = NOTE('During workout: coconut water, lemon water or ginger-fennel seed water');
  const BY8 = NOTE('Dinner before 8:00 pm');
  const PRE = (...items) => items.map(it => [`Before workout: ${it[0]}`, ...it.slice(1)]);

  // [pre-workout items, breakfast, lunch, snack, dinner]; Sundays have no workout.
  const WEEKS = [
    // ── Week 1 ──
    [
      [PRE(F.banana), M('Chocolate chia pudding', ['Chia pudding: thick dahi 80 g, soy milk 120 ml, chia 2 tbsp, pumpkin seeds 1 tbsp, ½ scoop plant protein', '1 bowl', 340, 19, 25, 17, 11]),
        M('Moong dal chilla + spinach, carrot + chutney', F.chilla2, F.chutney),
        M('Watermelon + flax seeds', ['Watermelon', '15 pieces', 90, 2, 23, 0, 1], F.flax),
        M('Vegetable pulao + mint raita', ['Vegetable pulao', '1 medium bowl', 280, 6, 45, 8, 4], ['Mint raita / dahi / chaas', '1 medium bowl', 100, 5, 8, 5, 1])],
      [PRE(F.apple, F.almonds8), M('Paneer, cucumber + cheese open toast', ['Open toast: paneer, cucumber, cheese slice', '2 slices', 360, 19, 31, 17, 3]),
        M('Egg wrap or 2 chapatis + 2 eggs + veggies', ['Chapati', '2', 180, 6, 36, 2, 6], F.eggs2, ['Veggies', '1 bowl', 40, 2, 8, 0, 3]),
        M('Buttermilk + chia seeds', ['Buttermilk', '200 ml', 40, 3, 5, 1, 0], F.chia),
        M('Dal + rice + cucumber, carrot', ['Dal', '1 small bowl', 120, 7, 16, 3, 5], F.rice, ['Cucumber + carrot', '1 bowl', 30, 1, 7, 0, 2])],
      [PRE(F.nutsMix, F.dates2), M('Berry chia pudding', ['Chia pudding with berries', '1 bowl', 330, 18, 28, 15, 12]),
        M('Quinoa salad', ['Cooked quinoa', '1 cup', 222, 8, 39, 4, 5], ['Cucumber, tomato, bell pepper, herbs, lemon', '1 cup', 40, 1.5, 8, 0, 2.5], ['Olive oil', '1 tbsp', 120, 0, 0, 14, 0]),
        M('Pomegranate + flax seeds + coconut water', ['Pomegranate', '½ cup', 72, 1.5, 16, 1, 3.5], F.flax, F.coconut),
        M('Grilled chicken (or 5 eggs, or 130–150 g paneer + dahi) + grilled veggies', F.chicken, ['Grilled veggies', '1 bowl', 80, 3, 12, 3, 4])],
      [PRE(F.banana, ['Dark chocolate', '1 piece', 30, 0.4, 3, 2, 0.5]), M('Omelette, cucumber, tomato', F.eggs2, ['Cucumber + tomato', '1 bowl', 25, 1, 5, 0, 1.5]),
        M('Paratha + chana, rajma or chole salad', F.paratha, ['Chana / rajma / chole salad', '1 medium bowl', 200, 10, 30, 4, 8]),
        M('Papaya', F.papaya),
        M('Paneer salad', F.paneerSalad)],
      [PRE(F.banana, ['Orange or apple', '1', 60, 1, 15, 0, 3], F.walnuts3, F.raisins7), M('Spinach or moong dal chilla + buttermilk', ['Spinach / moong dal chilla', '2 small', 240, 13, 28, 8, 7], F.buttermilk),
        M('Sprouts + paratha', ['Sprouts', '1 medium bowl', 150, 11, 25, 1, 6], F.paratha),
        M('Papaya + puffed rice chana bhel', ['Papaya', '1 cup', 62, 0.7, 16, 0.4, 2.5], ['Puffed rice + chana bhel', '1 small bowl', 180, 6, 30, 4, 4]),
        M('Black dal + cucumber raita + roti', ['Black dal', '1 small bowl', 170, 8, 20, 6, 6], ['Cucumber raita', '1 medium bowl', 80, 4, 7, 4, 1], F.roti)],
      [PRE(F.apple, F.almonds8), M('Savoury oats porridge with veggies + buttermilk, flax', ['Savoury oats porridge with veggies', '1 small bowl', 200, 7, 32, 4, 5], F.buttermilk, F.flax),
        M('Turai + curd + 2 buckwheat dosa', F.turai, F.curd, ['Buckwheat dosa', '2', 220, 6, 40, 4, 5]),
        M('Pomegranate', F.pomegranate),
        M('Green moong dal khichdi + curd, cucumber', ['Green split moong dal khichdi', '1 medium bowl', 280, 11, 45, 6, 6], ['Curd + cucumber', '1 small bowl', 70, 4, 7, 3, 0.5])],
      [[], M('Eggs scrambled with lots of veggies', ['Scrambled eggs with veggies', '2 eggs', 200, 13, 6, 14, 2]),
        M('Chole + rice + salad', ['Chole', '1 small bowl', 180, 8, 24, 6, 7], F.rice, F.salad),
        M('Papaya', F.papayaBowl),
        M('Palak paneer + buckwheat dosa + salad', ['Palak paneer', '1 small bowl', 220, 11, 8, 16, 3], F.bwDosa, F.salad)],
    ],
    // ── Week 2 ──
    [
      [PRE(F.apple), M('Oats, almond milk, nuts + banana', F.oatsBowl),
        M('Quinoa porridge + buttermilk', ['Quinoa porridge', '1 small bowl', 180, 6, 30, 3, 3], F.buttermilk),
        M('Puffed rice groundnut bhel', ['Puffed rice groundnut bhel', '1 small bowl', 200, 6, 28, 7, 3]),
        M('Moong dal chilla + veggies + chutney', F.chilla2, F.chutney)],
      [PRE(['Cucumber, watermelon + flax juice', '200 ml', 60, 1.5, 10, 1.5, 2]), M('Veg upma + boiled egg', F.upma, F.egg),
        M('Rice noodles with veggies + grilled paneer (homemade Chinese style)', ['Rice noodles + lots of veggies (1:1)', '1 small bowl', 200, 3, 42, 2, 3], ['Grilled paneer + veggies', '1 medium bowl', 260, 15, 10, 18, 3]),
        M('Boiled whole moong', ['Boiled whole moong dal', '1 small bowl', 140, 10, 25, 0.5, 8]),
        M('Grilled chicken + grilled broccoli, corn', F.chicken, ['Grilled broccoli + corn', '1 bowl', 110, 4, 20, 1.5, 4])],
      [PRE(F.nutsMix, F.dates2), M('Paneer vegetable uttapam + boiled egg', ['Paneer vegetable uttapam', '1 medium', 280, 12, 36, 10, 3], F.egg),
        M('Rajma + fried rice + salad', ['Rajma', '1 medium bowl', 200, 10, 28, 5, 8], ['Fried rice', '1 small bowl', 200, 4, 32, 6, 1.5], F.saladBig),
        M('Pomegranate + celery + coconut water', ['Pomegranate', '½ cup', 72, 1.5, 16, 1, 3.5], ['Celery stalk', '1', 10, 0.5, 2, 0, 1], F.coconut),
        M('Grilled chicken + vegetable soup', F.chicken, ['Vegetable soup', '1 bowl', 70, 2, 12, 1.5, 3])],
      [PRE(F.pomegranate), M('Scrambled eggs + coconut water', F.eggs2, F.coconut),
        M('Palak paneer + millet roti + salad', ['Palak paneer', '1 medium bowl', 280, 14, 10, 20, 4], F.millet, F.salad),
        M('Papaya', F.papaya),
        M('Grilled fish or paneer + millet roti + cucumber', ['Grilled fish or paneer', '150 g', 190, 35, 0, 5, 0], F.millet, ['Cucumber', '1', 15, 0.7, 3.5, 0, 0.5])],
      [PRE(F.apple, F.walnuts3, F.raisins7), M('Buckwheat dosa + buttermilk + chutney', ['Buckwheat dosa', '2 small', 220, 6, 40, 4, 5], F.buttermilk, ['Chutney', '2 tbsp', 30, 1, 3, 2, 1]),
        M('Spinach dal + rice + salad', ['Spinach dal', '1 medium bowl', 160, 9, 20, 4, 7], F.rice, F.salad),
        M('Watermelon celery juice + makhana chaat', F.melonCelery, F.makhana),
        M('Lauki + millet roti + cucumber raita', ['Lauki sabzi', '1 medium bowl', 80, 2, 10, 4, 3], F.millet, F.raita)],
      [PRE(F.apple, F.almonds8), M('Fruit bowl', ['Fruit bowl', '1 big bowl', 150, 2, 37, 0.5, 5]),
        M('Raw banana sabzi + curd + 2 millet roti', ['Raw banana sabzi', '1 medium bowl', 180, 2, 30, 6, 4], F.curd, ['Millet roti', '2', 200, 6, 40, 2, 6]),
        M('Vegetable juice', F.vegJuice),
        M('Quinoa khichdi', ['Quinoa khichdi', '1 medium bowl', 280, 10, 44, 6, 5])],
      [[], M('Eggs scrambled with lots of veggies', ['Scrambled eggs with veggies', '2 eggs', 200, 13, 6, 14, 2]),
        M('Lobia + millet roti + bhindi + salad', ['Lobia', '1 small bowl', 150, 9, 25, 1.5, 6], F.millet, F.bhindi, F.salad),
        M('Papaya', F.papayaBowl),
        M('Chicken veg stir-fry', ['Chicken veg stir-fry', '1 bowl', 280, 28, 12, 12, 3])],
    ],
    // ── Week 3 ──
    [
      [PRE(['Mixed nuts: 7 almonds, 2 walnuts, 8 raisins', '1 handful', 112, 3, 7, 9, 1.5]), M('Oats, almond milk, nuts + banana', F.oatsBowl),
        M('Paneer bhurji + millet roti + salad', ['Paneer bhurji', '1 small bowl', 200, 12, 4, 15, 1], F.millet, F.salad),
        M('Vegetable juice', F.vegJuice),
        M('Protein shake', ['Protein shake', '1 scoop', 150, 24, 6, 3, 1])],
      [PRE(F.banana, F.almonds7, ['Figs, soaked overnight', '2', 60, 1, 15, 0, 2]), M('Chia seed fruit pudding', ['Chia seed fruit pudding', '1 small bowl', 220, 7, 25, 10, 10]),
        M('Turai + cucumber raita + millet roti', F.turai, F.raita, F.millet),
        M('Vegetable juice + roasted chana', F.vegJuice, ['Roasted chana', '1 small bowl', 110, 6, 18, 2, 5]),
        M('Paneer salad', F.paneerSalad)],
      [PRE(F.apple, F.dates2, ['Walnuts', '4', 105, 2.5, 2, 10, 1]), M('Suji chilla with veggies + buttermilk', ['Suji chilla', '2 small', 220, 6, 34, 7, 3], ['Veggies', '2 handfuls', 40, 2, 8, 0, 3], F.buttermilk),
        M('Brinjal + spinach dal + millet roti or rice', ['Brinjal sabzi', '1 medium bowl', 120, 3, 14, 7, 5], ['Spinach dal', '1 small bowl', 120, 7, 16, 3, 5], F.millet),
        M('Fruit bowl', ['Fruit bowl', '1 small bowl', 100, 1, 25, 0.3, 3]),
        M('Mixed veg + millet roti + cucumber raita', ['Mixed veg', '1 medium bowl', 140, 3, 14, 8, 4], F.millet, F.raita)],
      [PRE(F.pomegranate), M('Egg white omelette with veggies + sweet corn', F.eggWhiteOm),
        M('Mushroom peas + millet roti + salad', ['Mushroom peas sabzi', '1 medium bowl', 150, 7, 18, 6, 6], F.millet, F.salad),
        M('Papaya', F.papaya),
        M('Turai or lauki + besan-wheat roti + cucumber + curd', F.turai, ['Besan + wheat flour roti', '1', 110, 4, 18, 2, 3], ['Cucumber', '1', 15, 0.7, 3.5, 0, 0.5], F.curd)],
      [PRE(F.banana, F.walnuts3, F.raisins7), M('Paneer open toast', F.openToast),
        M('Kadhi + rice + salad', ['Kadhi', '1 medium bowl', 160, 6, 14, 9, 1], F.rice, F.salad),
        M('Watermelon celery juice + makhana chaat', F.melonCelery, F.makhana),
        M('Egg whites scrambled with veggies', ['Scrambled egg whites + veggies', '3 whites + 2 handfuls', 140, 13, 11, 5, 3])],
      [PRE(['Chikoo', '2', 140, 1, 34, 1, 9], F.almonds8), M('Vegetable upma + boiled egg', F.upma, F.egg),
        M('Dal + bhindi + rice + salad', F.dal, F.bhindi, F.rice, F.salad),
        M('Vegetable juice', F.vegJuice),
        M('Moong dal spinach chilla', F.chilla2)],
      [[], M('Idli + sambhar', ['Idli', '3', 120, 6, 24, 1, 2], F.sambhar),
        M('Paneer pasta in red sauce', ['Paneer pasta, red sauce', '1 medium bowl', 420, 18, 52, 15, 5]),
        M('Papaya', F.papayaBowl),
        M('Outside meal', ['Outside meal (your pick)', '1', 600, 20, 65, 28, 5])],
    ],
    // ── Week 4 ──
    [
      [PRE(F.coconut), M('Scrambled egg with veggies', ['Scrambled 1 whole egg + 2 whites with veggies', '1 plate', 175, 14, 6, 10, 2]),
        M('Soy veg curry + salad + rice', ['Soy + veggies curry', '1 small bowl', 180, 15, 14, 7, 5], F.salad, F.rice),
        M('Boiled peas chaat + apple', ['Boiled peas chaat', '1 small bowl', 120, 7, 20, 1, 6], F.apple),
        M('Vegetable soup + quinoa vegetable khichdi', ['Vegetable soup', '1 bowl', 70, 2, 12, 1.5, 3], ['Quinoa vegetable khichdi', '1 small bowl', 220, 8, 36, 5, 5])],
      [PRE(['Vegetable juice in coconut water', '200 ml', 60, 1, 13, 0, 2]), M('Paneer vegetable open toast', F.openToast),
        M('Watermelon + cooked sprouts', ['Watermelon', '1 bowl', 60, 1, 15, 0, 1], ['Cooked sprouts', '1 small bowl', 130, 9, 20, 1, 5]),
        M('Bel sharbat with mint (no sugar)', ['Bel sharbat, no sugar, blended with mint', '1 glass', 80, 1, 19, 0, 3]),
        M('Kuttu chilla + turai + curd', ['Kuttu chilla', '2', 220, 7, 38, 5, 5], F.turai, F.curd)],
      [PRE(F.coconut), M('Mango shake (no sugar) + peanut butter toast with veggies', ['Mango shake, no sugar', '1 glass', 200, 7, 30, 6, 2], ['Peanut butter toast topped with veggies', '1 slice', 185, 7, 17, 9, 3]),
        M('White peas (chole kulcha style) + chapati + salad', ['White peas sabzi', '1 medium bowl', 200, 11, 32, 3, 9], ['Chapati', '1', 90, 3, 18, 1, 3], F.saladBig),
        M('Boiled corn + peas chaat + 8 almonds', ['Boiled corn + peas chaat', '1 small bowl', 150, 6, 30, 2, 5], ['Almonds', '8', 55, 2, 2, 5, 1]),
        M('Moong dal chilla + veggies + buttermilk', F.chilla2, F.buttermilk)],
      [PRE(F.coconut), M('Egg white omelette with corn, spinach, broccoli, bell pepper', F.eggWhiteOm),
        M('Brinjal + chapati + salad + curd', ['Brinjal sabzi', '1 medium bowl', 120, 3, 14, 7, 5], ['Chapati', '1', 90, 3, 18, 1, 3], F.salad, F.curd),
        M('Banana shake', ['Banana shake, no sugar', '1 glass', 210, 8, 34, 5, 3]),
        M('Chickpea salad', ['Chickpea salad', '1 medium bowl', 250, 11, 35, 7, 9])],
      [PRE(F.coconut), M('Fruit bowl with feta + oats veg chilla', ['Fruit bowl + feta', '1 medium bowl + 5 g', 123, 2, 27, 1.4, 4], ['Oats veg chilla', '1 medium', 180, 6, 26, 5, 4]),
        M('Black chana curry + rice + salad', ['Black chana curry', '1 medium bowl', 220, 11, 32, 5, 9], F.rice, F.salad),
        M('Watermelon celery juice + makhana chaat', F.melonCelery, F.makhana),
        M('Broken wheat vegetable khichdi + buttermilk', ['Broken wheat vegetable khichdi', '1 small bowl', 220, 7, 40, 4, 6], F.buttermilk)],
      [PRE(F.coconut), M('Poha + boiled egg', ['Poha', '1 medium bowl', 250, 5, 42, 7, 3], F.egg),
        M('Dal + bhindi + rice + salad', F.dal, F.bhindi, F.rice, F.salad),
        M('Vegetable juice + flax seeds', F.vegJuice, F.flax),
        M('Paneer vegetable pasta (pasta : veg = 1 : 3)', ['Paneer vegetable pasta', '1 medium bowl', 330, 16, 38, 12, 7])],
      [[], M('Vegetable appe + sambhar', ['Vegetable appe', '6', 200, 6, 32, 5, 3], F.sambhar),
        M('Homemade biryani or soy pulao + mint raita', ['Homemade biryani / soy pulao', '1 medium bowl', 380, 15, 55, 10, 4], ['Mint raita', '1 small bowl', 80, 4, 7, 4, 1]),
        M('Papaya + almonds + walnuts', F.papayaBowl, F.almonds7, ['Walnuts', '2', 52, 1.2, 1, 5, 0.5]),
        M('Besan chilla + veggies', ['Besan chilla with veggies', '2', 280, 14, 30, 11, 6])],
    ],
  ];

  const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const SLOT_AT = { breakfast: 1, lunch: 2, snack: 3, dinner: 4 };
  const r1 = n => Math.round(n * 10) / 10;

  function meal(m, extra) {
    const rows = [...extra, ...m.items];
    const sum = k => r1(rows.reduce((a, it) => a + it[k], 0));
    return {
      name: m.name,
      qty: rows.map(([n, q]) => q ? `${n} (${q})` : n).join(' · '),
      cal: Math.round(sum(2)), p: sum(3), c: sum(4), f: sum(5), fib: sum(6),
      items: rows.map(([n, q, cal, p, c, f, fib]) => ({ n: q ? `${n} (${q})` : n, cal, p, c, f, fib })),
      planned: true, ownPlan: true,
    };
  }
  // Which of the 4 weeks a date falls in (repeats every 28 days, also before START).
  function weekOf(ds) {
    const a = Date.UTC(...START.split('-').map((v, i) => i === 1 ? v - 1 : +v));
    const b = Date.UTC(...ds.split('-').map((v, i) => i === 1 ? v - 1 : +v));
    const w = Math.floor(Math.round((b - a) / 864e5) / 7);
    return ((w % 4) + 4) % 4;
  }

  let on = false;
  try { on = localStorage.getItem(FLAG) === '1'; } catch {}

  // Morning routine only carries a planned meal on this account, and only while the plan is on.
  const MARK = { name: 'Own plan', own: true };
  [typeof MEAL_SLOTS !== 'undefined' && MEAL_SLOTS, typeof PMS_MEAL_SLOTS !== 'undefined' && PMS_MEAL_SLOTS].forEach(list => (list || []).forEach(s => {
    if (s.id === 'wakeup') Object.defineProperty(s, 'defaultMeal', { get: () => on ? MARK : undefined, configurable: true });
  }));
  const before = window.getEffectiveDefaultMeal;
  window.getEffectiveDefaultMeal = function (slot, day, pms) {
    const id = slot && slot.id, at = SLOT_AT[id], d = DAYS.indexOf(day);
    const mine = at || id === 'wakeup';
    if (!on || !mine || d < 0 || typeof dateStrForDay !== 'function') return before.apply(this, arguments);
    const row = WEEKS[weekOf(dateStrForDay(day))][d];
    // Morning routine: what to have before the workout, then the drink during it, without the "Before / During workout:" labels
    // and without the morning water (Ash, 28 Dec). Sundays: no workout, so no card.
    // One line (Ash, 28 Dec): "Banana + coconut water / lemon water or ginger-fennel seed water", no "(1)".
    if (id === 'wakeup') return row[0].length ? meal(M([...row[0].map(it => it[0].replace(/^Before workout: /, '').replace(/\s*\(1\)$/, '')), 'coconut water / lemon water or ginger-fennel seed water'].join(' + '),
      ...row[0].map(it => [it[0].replace(/^Before workout: /, ''), ...it.slice(1)]), ['Coconut water / lemon water or ginger-fennel seed water', ...DURING.slice(1)]), []) : null;
    // Dinner carries the plan's before-8pm rule.
    const m = meal(row[at], []);
    if (at === 4) return meal({ name: m.name, items: [...row[4].items, BY8] }, []);
    return m;
  };

  async function sha(s) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s).trim().toLowerCase()));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  // Signed in as her: on. Signed in as anyone else: off. Not signed in yet: keep the remembered answer.
  async function check() {
    if (!window.EBSync || !EBSync.signedIn()) return;
    let next = false;
    try { next = (await sha(EBSync.email())) === OWNER_HASH; } catch {}
    if (next === on) return;
    on = next;
    try { next ? localStorage.setItem(FLAG, '1') : localStorage.removeItem(FLAG); } catch {}
    ['renderSlotSection', 'renderTracker', 'renderWeeklyTracker', 'renderTabs'].forEach(fn => { try { window[fn](); } catch {} });
  }
  document.addEventListener('eb:synced', check);
  [500, 3000].forEach(ms => setTimeout(check, ms));

  window.EBOwnPlan = { isOn: () => on, weekOf, WEEKS };
})();
