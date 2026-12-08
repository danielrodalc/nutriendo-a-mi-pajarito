import { allRecipes } from './catalog.js';
import { WEEKLY_GROUP_GOALS, NUTRIENTS } from '../data/references.js';
import { FOODS } from '../data/foods.js';
import { recipeItems, sumItems, itemsCost, groupsOf, coverage } from './nutrition.js';

/** Construye un plato concreto (con personalizaciones) y sus KPIs. */
export function buildDish(recipe, custom = {}) {
  const items = recipeItems(recipe, custom);
  const { totals, partial } = sumItems(items);
  const changes = [
    ...(custom.removed ?? []).map((i) => `sin ${FOODS[recipe.ingredients[i]?.food]?.name.toLowerCase() ?? '?'}`),
    ...Object.entries(custom.swaps ?? {}).filter(([i, f]) => recipe.ingredients[i] && recipe.ingredients[i].food !== f)
      .map(([, f]) => `con ${FOODS[f]?.name.toLowerCase() ?? '?'}`),
  ];
  return { recipe, custom, items, totals, partial, changes, cost: itemsCost(items), groups: groupsOf(items), coverage: coverage(totals) };
}

/**
 * Adapta una receta a Moi: parte de sus cambios guardados y quita o sustituye lo que no come.
 * Devuelve null si el ingrediente protagonista (el primero) está excluido y no tiene alternativa.
 */
export function personalize(recipe, prefs = {}) {
  const excluded = new Set(prefs.excluded ?? []);
  const saved = prefs.recipeCustom?.[recipe.id];
  const custom = { removed: [...(saved?.removed ?? [])], swaps: { ...(saved?.swaps ?? {}) } };
  for (const [idx, ing] of recipe.ingredients.entries()) {
    if (custom.removed.includes(idx)) continue;
    if (!excluded.has(custom.swaps[idx] ?? ing.food)) continue;
    const alt = [ing.food, ...ing.alts].find((a) => !excluded.has(a));
    if (alt) custom.swaps[idx] = alt;
    else if (idx === 0) return null;
    else { custom.removed.push(idx); delete custom.swaps[idx]; }
  }
  if (custom.removed.length >= recipe.ingredients.length) return null;
  return custom;
}

/**
 * Propone recetas para una comida, ordenadas de mejor a peor, con motivos legibles.
 * ctx: { meal, weekGroups, gaps, recentRecipeIds, prefs: { excluded, favorites, maxTotal, maxCost, recipeCustom }, pantry }
 */
export function recommend(ctx, limit = 3) {
  const { meal, weekGroups = {}, gaps = [], recentRecipeIds = [], prefs = {}, pantry = [], reuse = [], reuseWeight = 3 } = ctx;
  const favorites = new Set(prefs.favorites ?? []);
  const maxTotal = prefs.maxTotal ?? 30;
  const maxCost = prefs.maxCost ?? Infinity;

  const candidates = allRecipes().filter((r) => r.meals.includes(meal) && r.total <= maxTotal)
    .map((recipe) => {
      const custom = personalize(recipe, prefs);
      return custom && buildDish(recipe, custom);
    })
    .filter((d) => d && d.cost <= maxCost);

  const scored = candidates.map((dish) => {
    let score = 0;
    const reasons = [];
    for (const g of dish.groups) {
      const goal = WEEKLY_GROUP_GOALS[g];
      if (!goal) continue;
      const missing = Math.max(0, 1 - (weekGroups[g] ?? 0) / goal.perWeek);
      score += missing * 3;
      if (missing > 0.5) reasons.push(`Suma ${goal.label.toLowerCase()} a la semana`);
    }
    for (const k of gaps) {
      const pct = dish.coverage[k] ?? 0;
      score += Math.min(pct, 50) / 25;
      if (pct >= 20) reasons.push(`Aporta ${NUTRIENTS[k].label.toLowerCase()} (${pct}%)`);
    }
    if (favorites.has(dish.recipe.id)) { score += 2; reasons.push('De tus favoritas'); }
    const inPantry = dish.items.filter((i) => pantry.includes(i.food)).length;
    if (inPantry) { score += inPantry / dish.items.length * 2; if (inPantry === dish.items.length) reasons.push('Tienes todo en casa'); }
    const reused = dish.items.filter((i) => reuse.includes(i.food)).length;
    if (reused) { score += (reused / dish.items.length) * reuseWeight; if (reused / dish.items.length >= 0.5) reasons.push('Reaprovecha la compra'); }
    if (recentRecipeIds.includes(dish.recipe.id)) score -= 2.5;
    score -= dish.recipe.active / 10 + dish.cost / 2;
    if (dish.recipe.active <= 5) reasons.push('Lista en 5 minutos de trabajo');
    if (dish.cost <= 1.5) reasons.push('Barata');
    return { ...dish, score: Math.round(score * 10) / 10, reasons: reasons.slice(0, 3) };
  });

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}

export const foodName = (id) => FOODS[id]?.name ?? id;
