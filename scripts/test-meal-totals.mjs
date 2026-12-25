// The same 5 foods logged two ways (5 separate rows, or one meal) must give the same day total.
// node scripts/test-meal-totals.mjs
import { createRequire } from 'node:module';
const M = createRequire(import.meta.url)('../mealmath.js');

const foods = [
  { name: 'Dal', qty: '1 katori', cal: 150, p: 9, c: 20, f: 4, fib: 6 },
  { name: 'Rice', qty: '1 katori', cal: 195, p: 4, c: 43, f: 0, fib: 1 },
  { name: 'Roti', qty: '2', cal: 197, p: 7, c: 39, f: 2, fib: 7 },
  { name: 'Veeba sweet onion sauce', qty: '1 serving', cal: 187, p: 0.6, c: 45.3, f: 0.4, fib: 0 },
  { name: 'Curd', qty: '100 g', cal: 60.5, p: 3.1, c: 4.7, f: 3.3, fib: 0 }
];
const breakfast = [{ name: 'Poha', cal: 250, p: 6, c: 45, f: 6, fib: 3 }];

const separate = { breakfast, lunch: foods.map(f => ({ ...f })) };
const meal = M.combine(foods, '');
const oneMeal = { breakfast, lunch: [meal] };
// A meal grouped later and then reused inside another meal still flattens to the same foods.
const nested = { breakfast, lunch: [M.combine([M.combine(foods.slice(0, 2), 'Dal, rice'), ...foods.slice(2)], 'Lunch')] };

const a = M.dayTotals(separate), b = M.dayTotals(oneMeal), c = M.dayTotals(nested);
let ok = true;
for (const k of ['cal', 'p', 'c', 'f', 'fib']) {
  const same = Math.abs(a[k] - b[k]) < 1e-9 && Math.abs(a[k] - c[k]) < 1e-9;
  ok = ok && same;
  console.log(`${k.padEnd(4)} separate ${String(a[k]).padStart(6)} · one meal ${String(b[k]).padStart(6)} · nested ${String(c[k]).padStart(6)}  ${same ? 'same' : 'DIFFERENT'}`);
}
console.log(`Suggested name: "${meal.name}" · ${meal.parts.length} foods kept inside the meal`);
ok = ok && meal.name === 'Dal, rice' && meal.parts.length === 5;
console.log(ok ? 'PASS: totals match however the foods are grouped' : 'FAIL');
process.exit(ok ? 0 : 1);
