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
 * ctx: { meal, weekGroups, gaps, needGroups?, recentRecipeIds, prefs: { excluded, favorites, ratings, maxTotal, maxCost, recipeCustom }, pantry }
 * gaps: nutrientes que faltan (los primeros pesan más). needGroups: grupos que van por detrás (si se pasa, solo esos se explican).
 */
export function recommend(ctx, limit = 3) {
  const { meal, weekGroups = {}, gaps = [], needGroups = null, recentRecipeIds = [], prefs = {}, pantry = [], reuse = [], reuseWeight = 3, gapWhen = 'esta semana' } = ctx;
  const favorites = new Set(prefs.favorites ?? []);
  const ratings = prefs.ratings ?? {};
  const maxTotal = prefs.maxTotal ?? 30;
  const maxCost = prefs.maxCost ?? Infinity;

  // Los platos de Moi se proponen aunque tarden más: ya sabe hacerlos (o comprarlos).
  const candidates = allRecipes().filter((r) => r.meals.includes(meal) && (r.total <= maxTotal || r.moi))
    .filter((r) => (ratings[r.id] ?? 3) > 1)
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
      if (needGroups ? needGroups.includes(g) : missing > 0.5) reasons.push(`Falta ${goal.label.toLowerCase()} ${gapWhen}`);
    }
    gaps.forEach((k, i) => {
      const pct = dish.coverage[k] ?? 0;
      score += (Math.min(pct, 50) / 25) * (i < 2 ? 1.5 : 1);
      if (pct >= 20) reasons.push(`Vas baja de ${NUTRIENTS[k].label.charAt(0).toLowerCase()}${NUTRIENTS[k].label.slice(1)}: aporta ${pct}%`);
    });
    const rating = ratings[dish.recipe.id];
    if (rating) {
      score += (rating - 3) * 1.5;
      if (rating >= 4) reasons.push(`Le diste ${'★'.repeat(rating)}`);
    } else if (favorites.has(dish.recipe.id)) { score += 2; reasons.push('De tus favoritas'); }
    if (dish.recipe.moi) score += 0.5;
    const inPantry = dish.items.filter((i) => pantry.includes(i.food)).length;
    if (inPantry) { score += inPantry / dish.items.length * 2; if (inPantry === dish.items.length) reasons.push('Tienes todo en casa'); }
    const reused = dish.items.filter((i) => reuse.includes(i.food)).length;
    if (reused) { score += (reused / dish.items.length) * reuseWeight; if (reused / dish.items.length >= 0.5) reasons.push('Reaprovecha la compra'); }
    const repeats = recentRecipeIds.filter((id) => id === dish.recipe.id).length;
    score -= repeats * 4;
    score -= dish.recipe.active / 10 + dish.cost / 2;
    if (dish.recipe.active <= 5) reasons.push('5 minutos de trabajo');
    return { ...dish, score: Math.round(score * 10) / 10, reasons: reasons.slice(0, 3) };
  });

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}

export const foodName = (id) => FOODS[id]?.name ?? id;
