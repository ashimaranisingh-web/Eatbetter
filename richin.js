// ── "Rich in": which vitamins and minerals a planned meal's ingredients are known for ──
// Shown in an open meal card, under its macros (Ash, 28 Dec).
//
// Rules:
// - Every ingredient → nutrient pair names the source it rests on. No source, no pair.
//   Anything the sources didn't clearly name was left out.
// - It says what an ingredient is known for, not an amount: a sprinkle and a bowl count the same.
//
// Sources (checked 28 Dec 2026):
// [NIH Mg]       NIH Office of Dietary Supplements. Magnesium: Fact Sheet for Health Professionals,
//                Table 2 (updated 6 Jan 2026). Listed only at 10% of the daily value or more per serving.
//                ods.od.nih.gov/factsheets/Magnesium-HealthProfessional
// [NHS iron]     NHS. Vitamins and minerals: Iron, "Good sources". nhs.uk/conditions/vitamins-and-minerals/iron
// [NHS calcium]  NHS. Vitamins and minerals: Calcium, "Sources". nhs.uk/conditions/vitamins-and-minerals/calcium
// [NHS C]        NHS. Vitamins and minerals: Vitamin C, "Good sources". nhs.uk/conditions/vitamins-and-minerals/vitamin-c
// [NHS A]        NHS. Vitamins and minerals: Vitamin A, "Good sources" (incl. beta-carotene). nhs.uk/conditions/vitamins-and-minerals/vitamin-a
// [NHS B]        NHS. Vitamins and minerals: B vitamins and folic acid, "Good sources of folate / B12".
//                nhs.uk/conditions/vitamins-and-minerals/vitamin-b
// [NHS others]   NHS. Vitamins and minerals: Others, "Good sources of potassium / beta-carotene".
//                nhs.uk/conditions/vitamins-and-minerals/others
// [Harvard n-3]  Harvard T.H. Chan School of Public Health, The Nutrition Source. Omega-3 Fatty Acids:
//                ALA is found in flax, walnuts, chia and flax seeds. nutritionsource.hsph.harvard.edu
//
// Left out on purpose:
// - Spinach → iron: the NHS iron page doesn't list spinach. Spinach → calcium: the NHS says the body can't absorb most of it.
// - Pumpkin seeds → zinc, dark chocolate, coconut water, dal / moong, lemon: no clear listing in these sources.
// - Plain soy milk → calcium: the NHS only counts soya drinks with added calcium.
(function () {
  const RULES = [
    [/pumpkin seed/i, ['magnesium']],                                   // [NIH Mg] 37% DV per ounce
    [/\bchia\b/i, ['magnesium', 'omega-3']],                            // [NIH Mg] 26% DV; [Harvard n-3]
    [/\bflax/i, ['omega-3']],                                           // [Harvard n-3]
    [/walnut/i, ['omega-3']],                                           // [Harvard n-3]
    [/almond(?!\s*milk)/i, ['magnesium']],                              // [NIH Mg] 19% DV
    [/cashew/i, ['magnesium']],                                         // [NIH Mg] 18% DV
    [/peanut|\bpb\b/i, ['magnesium']],                                  // [NIH Mg] peanuts 15%, peanut butter 12% DV
    [/spinach|palak/i, ['magnesium', 'folate']],                        // [NIH Mg] 19% DV; [NHS B]
    [/rajma|kidney bean/i, ['iron', 'folate', 'potassium']],            // [NHS iron]; [NHS B]; [NHS others] beans and pulses
    [/chickpea|kala chana|\bchana\b|chole/i, ['iron', 'folate']],       // [NHS iron]; [NHS B]
    [/soy[a]?\s*milk/i, ['magnesium']],                                 // [NIH Mg] soymilk 15% DV
    [/dahi|curd|yog(h)?urt|raita|paneer|cheese|(?<!soy |soya |coconut |almond |oat )\bmilk\b/i, ['calcium']],   // [NHS calcium] milk, cheese and other dairy
    [/\beggs?\b/i, ['vitamin B12', 'vitamin A']],                       // [NHS B]; [NHS A]
    [/banana/i, ['potassium']],                                         // [NHS others]
    [/broccoli/i, ['vitamin C', 'folate', 'potassium']],                // [NHS C]; [NHS B]; [NHS others]
    [/capsicum|bell pepper|red pepper/i, ['vitamin C']],                // [NHS C] peppers
    [/\borange/i, ['vitamin C']],                                       // [NHS C] citrus fruit, such as oranges
    [/\bpeas\b|\bmatar\b/i, ['folate']],                                // [NHS B]
    [/carrot/i, ['vitamin A']],                                         // [NHS others] beta-carotene
    [/mango|papaya/i, ['vitamin A']],                                   // [NHS others] beta-carotene
    [/chicken/i, ['potassium']],                                        // [NHS others]
  ];
  // The order they're listed in, and at most 4, so the line stays one line.
  const ORDER = ['iron', 'calcium', 'magnesium', 'omega-3', 'folate', 'vitamin C', 'potassium', 'vitamin A', 'vitamin B12'];
  window.EBRichIn = function (text) {
    const found = new Set();
    RULES.forEach(([re, ns]) => { if (re.test(text || '')) ns.forEach(n => found.add(n)); });
    return ORDER.filter(n => found.has(n)).slice(0, 4);
  };
})();
