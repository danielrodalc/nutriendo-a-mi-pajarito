import { FOODS, NUTRIENT_KEYS } from '../data/foods.js';
import { NUTRIENTS, WEEKLY_GROUP_GOALS } from '../data/references.js';

const round = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

export function itemNutrients(foodId, grams) {
  const food = FOODS[foodId];
  if (!food) throw new Error(`Alimento desconocido: ${foodId}`);
  return Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, food.per100[k] == null ? null : (food.per100[k] * grams) / 100]));
}

// Suma; los nutrientes con algún dato desconocido se marcan como parciales (nunca se tratan como 0).
export function sumItems(items) {
  const totals = Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, 0]));
  const partial = new Set();
  for (const { food, grams } of items) {
    const n = itemNutrients(food, grams);
    for (const k of NUTRIENT_KEYS) n[k] == null ? partial.add(k) : (totals[k] += n[k]);
  }
  return { totals: Object.fromEntries(Object.entries(totals).map(([k, v]) => [k, round(v)])), partial: [...partial] };
}

export function sumTotals(list) {
  const out = Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, 0]));
  for (const t of list) for (const k of NUTRIENT_KEYS) out[k] += t?.[k] ?? 0;
  return out;
}

// Aplica quitar/cambiar/ajustar ingredientes. custom = { removed: [idx], swaps: { idx: foodId }, grams: { idx: g } }
export function recipeItems(recipe, custom = {}) {
  const removed = new Set(custom.removed ?? []);
  return recipe.ingredients
    .map((ing, idx) => ({ ...ing, idx }))
    .filter((ing) => !removed.has(ing.idx))
    .map((ing) => ({ food: custom.swaps?.[ing.idx] ?? ing.food, grams: +(custom.grams?.[ing.idx] ?? ing.grams) }));
}

// Coste de lo que se usa (no de envases enteros). Ignora alimentos que ya no existan.
export const itemsCost = (items) => round(items.reduce((s, { food, grams }) => s + ((FOODS[food]?.pricePerKg ?? 0) * grams) / 1000, 0), 2);
export const groupsOf = (items) => [...new Set(items.map(({ food }) => FOODS[food]?.group).filter(Boolean))];

// % de la referencia diaria orientativa que aporta un plato (solo nutrientes con referencia).
export function coverage(totals) {
  return Object.fromEntries(Object.entries(NUTRIENTS).filter(([, n]) => n.ref).map(([k, n]) => [k, Math.round((100 * (totals[k] ?? 0)) / n.ref)]));
}

export function groupCounts(entries) {
  const counts = Object.fromEntries(Object.keys(WEEKLY_GROUP_GOALS).map((g) => [g, 0]));
  for (const e of entries) for (const g of e.groups ?? []) if (g in counts) counts[g] += 1;
  return counts;
}

/**
 * Resumen de un periodo. Los huecos de nutrientes solo se calculan con días marcados como completos,
 * porque un día sin apuntar no significa un día sin comer.
 */
export function periodSummary(entries, dates, completeDays = {}) {
  const byDay = Object.fromEntries(dates.map((d) => [d, entries.filter((e) => e.date === d)]));
  const loggedDays = dates.filter((d) => byDay[d].length);
  const fullDays = dates.filter((d) => completeDays[d] && byDay[d].length);
  const avg = Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, 0]));
  if (fullDays.length) {
    const tot = sumTotals(fullDays.flatMap((d) => byDay[d].map((e) => e.totals)));
    for (const k of NUTRIENT_KEYS) avg[k] = round(tot[k] / fullDays.length);
  }
  const gaps = fullDays.length >= 2
    ? Object.entries(NUTRIENTS).filter(([k, n]) => n.micro && n.core !== false && n.ref && avg[k] < n.ref * 0.6).map(([k]) => k)
    : [];
  return { byDay, loggedDays, fullDays, avg, gaps, groups: groupCounts(entries.filter((e) => dates.includes(e.date))) };
}
