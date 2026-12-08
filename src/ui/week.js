import { MEALS } from '../data/recipes.js';
import { findRecipe } from '../core/catalog.js';
import { WEEKLY_GROUP_GOALS } from '../data/references.js';
import { buildDish } from '../core/recommender.js';
import { nextDays, iso } from '../core/state.js';
import { shoppingList } from '../core/shopping.js';
import { esc, euro, dayName } from './components.js';

const SLOTS = MEALS.filter((m) => m.id !== 'picoteo');

export function plannedDishes(state, days = nextDays(7)) {
  return days.flatMap((d) => SLOTS.map((m) => state.plan[d]?.[m.id]).filter(Boolean)
    .filter((p) => findRecipe(p.recipeId))
    .map((p) => buildDish(findRecipe(p.recipeId), p.custom)));
}

export function render(ctx) {
  const days = nextDays(7);
  const list = shoppingList(plannedDishes(ctx.state, days), ctx.state.pantry);
  const budget = ctx.state.settings.budget;
  return `
  <h2>Mi semana <small>propuesta, no obligación</small></h2>
  <div class="card budget ${list.buyCost > budget ? 'over' : ''}">
    🛒 Compra estimada: <b>${euro(list.buyCost)}</b> de ${euro(budget)}
    <small>(lo que se usa ≈ ${euro(list.usedCost)}; los envases sobrantes duran más)</small>
    ${list.buyCost > budget ? '<br><small>Te pasas un poco: cambia algún plato con 🔄 o marca en «Compra» lo que ya tienes en casa 🏠.</small>' : ''}
  </div>
  <div class="actions"><button class="primary" data-action="fill">✨ Rellenar huecos</button>
    <button data-action="clear">Vaciar semana</button></div>
  ${days.map((d) => `<section class="card day"><h3>${dayName(d)}${d === iso() ? ' · hoy' : ''}</h3>
    ${SLOTS.map((m) => {
      const p = ctx.state.plan[d]?.[m.id];
      const r = p && findRecipe(p.recipeId);
      return `<div class="slot"><span class="slot-meal">${m.emoji}</span>
        ${r ? `<button class="link" data-action="open" data-day="${d}" data-meal="${m.id}">${r.emoji} ${esc(r.name)}</button>
          <span class="slot-actions"><button class="ghost" data-action="swap" data-day="${d}" data-meal="${m.id}" title="Otra idea">🔄</button>
          <button class="ghost" data-action="rm" data-day="${d}" data-meal="${m.id}" title="Quitar">✕</button></span>`
        : `<button class="link muted" data-action="suggest" data-day="${d}" data-meal="${m.id}">+ proponer</button>`}</div>`;
    }).join('')}</section>`).join('')}`;
}

// Planifica de forma voraz: cada elección cuenta para la variedad de los siguientes huecos.
function suggestFor(ctx, day, meal, avoid = []) {
  const weekGroups = { ...ctx.weekSummary().groups };
  const planned = plannedDishes(ctx.state);
  for (const dish of planned) for (const g of dish.groups) if (g in WEEKLY_GROUP_GOALS) weekGroups[g] = (weekGroups[g] ?? 0) + 1;
  const used = planned.map((d) => d.recipe.id);
  const reuse = [...new Set(planned.flatMap((d) => d.items.map((i) => i.food)))];
  const options = ctx.recommend(meal, { weekGroups, recentRecipeIds: [...used, ...avoid], reuse }, 10);
  const best = options.find((o) => !avoid.includes(o.recipe.id));
  if (best) (ctx.state.plan[day] ??= {})[meal] = { recipeId: best.recipe.id, custom: best.custom };
  return best;
}

export const actions = {
  fill: async (ctx) => {
    for (const d of nextDays(7)) for (const m of SLOTS) if (!ctx.state.plan[d]?.[m.id]) suggestFor(ctx, d, m.id);
    await ctx.save(); ctx.render(); ctx.toast('Semana lista. Cambia lo que quieras 🐦');
  },
  clear: async (ctx) => {
    if (!confirm('¿Vaciar el plan de la semana?')) return;
    for (const d of nextDays(7)) delete ctx.state.plan[d];
    await ctx.save(); ctx.render();
  },
  suggest: async (ctx, el) => { suggestFor(ctx, el.dataset.day, el.dataset.meal); await ctx.save(); ctx.render(); },
  swap: async (ctx, el) => {
    const { day, meal } = el.dataset;
    const current = ctx.state.plan[day][meal].recipeId;
    delete ctx.state.plan[day][meal];
    if (!suggestFor(ctx, day, meal, [current])) ctx.state.plan[day][meal] = { recipeId: current, custom: { removed: [], swaps: {} } };
    await ctx.save(); ctx.render();
  },
  rm: async (ctx, el) => { delete ctx.state.plan[el.dataset.day][el.dataset.meal]; await ctx.save(); ctx.render(); },
  open: (ctx, el) => {
    const { day, meal } = el.dataset;
    const p = ctx.state.plan[day][meal];
    ctx.openRecipe(p.recipeId, { custom: structuredClone(p.custom), planDate: day, planMeal: meal, meal });
  },
};
