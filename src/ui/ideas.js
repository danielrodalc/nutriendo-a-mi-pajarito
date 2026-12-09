import { MEALS } from '../data/recipes.js';
import { NUTRIENTS } from '../data/references.js';
import { MSG } from '../personal/config.js';
import { iso } from '../core/state.js';
import { sumTotals } from '../core/nutrition.js';
import { weekView, nutrientNeeds, groupNeeds } from '../core/week.js';
import { findRecipe } from '../core/catalog.js';
import { personalize } from '../core/recommender.js';
import { recipeItems } from '../core/nutrition.js';
import { dishCard, esc, lc } from './components.js';
import { mealByHour } from './today.js';

// Parte del día que «debería» estar comida a esta hora, para no agobiar por la mañana.
const shareByHour = (h) => (h < 11 ? 0.25 : h < 17 ? 0.6 : h < 21 ? 0.85 : 1);

function nextMeal(ctx, today) {
  const done = new Set(ctx.state.log.filter((e) => e.date === today).map((e) => e.meal));
  const order = MEALS.map((m) => m.id);
  const start = order.indexOf(mealByHour());
  return order.slice(start).find((m) => !done.has(m) && m !== 'picoteo') ?? mealByHour();
}

export function insights(ctx, today = iso()) {
  const totals = sumTotals(ctx.state.log.filter((e) => e.date === today).map((e) => e.totals));
  const share = shareByHour(new Date().getHours());
  const needs = nutrientNeeds(totals, 1, share * 0.8).slice(0, 3);
  const view = weekView(ctx.state, today);
  const fraction = (view.dates.indexOf(today) + 1) / 7;
  const groups = groupNeeds(view.eatenGroups, fraction).slice(0, 2);
  return { needs, groups, view };
}

export function render(ctx) {
  const today = iso();
  const meal = ctx.params.meal ?? nextMeal(ctx, today);
  const { needs, groups, view } = insights(ctx, today);
  const recs = ctx.recommend(meal, {
    gaps: needs.map((n) => n.key), needGroups: groups.map((g) => g.group), weekGroups: view.eatenGroups, gapWhen: 'esta semana',
  }, 3);

  return `
  <section class="hello"><p class="eyebrow">Ideas para hoy</p><h2>${esc(MSG.ideas())}</h2></section>

  <section class="card">
    <p class="label">Por qué te propongo esto</p>
    ${needs.length || groups.length ? `<ul class="why big">
      ${needs.map((n) => `<li>Hoy llevas <b>${n.pct}%</b> de ${lc(NUTRIENTS[n.key].label)}</li>`).join('')}
      ${groups.map((g) => `<li>Esta semana: <b>${g.have}/${g.goal}</b> raciones de ${g.label.toLowerCase()}</li>`).join('')}
    </ul>` : '<p>¡Vas genial hoy y esta semana! Cualquier cosa rica vale 💛</p>'}
  </section>

  <div class="tabs">${MEALS.map((m) => `<button class="${m.id === meal ? 'active' : ''}" data-action="meal" data-meal="${m.id}">${m.label}</button>`).join('')}</div>

  ${recs.length ? recs.map((d) => dishCard(d, { actions: `
      <button class="primary" data-action="eat" data-id="${d.recipe.id}">Me lo he comido</button>
      <button data-action="open" data-id="${d.recipe.id}">Ver y ajustar</button>
      <button class="ghost" data-action="plan" data-id="${d.recipe.id}">Planear hoy</button>` })).join('')
    : `<p class="muted">${MSG.noOptions()}</p>`}`;
}

const mealOf = (ctx) => ctx.params.meal ?? nextMeal(ctx, iso());
const customFor = (ctx, recipe) => personalize(recipe, ctx.prefs()) ?? { removed: [], swaps: {} };

export const actions = {
  meal: (ctx, el) => ctx.go('ideas', { meal: el.dataset.meal }),
  eat: async (ctx, el) => {
    const recipe = findRecipe(el.dataset.id);
    const entry = await ctx.addEntry({ meal: mealOf(ctx), label: recipe.name, recipeId: recipe.id, items: recipeItems(recipe, customFor(ctx, recipe)) });
    if (entry) ctx.go('today');
  },
  open: (ctx, el) => {
    const recipe = findRecipe(el.dataset.id);
    ctx.openRecipe(recipe.id, { meal: mealOf(ctx), custom: structuredClone(customFor(ctx, recipe)) });
  },
  plan: async (ctx, el) => {
    const recipe = findRecipe(el.dataset.id);
    (ctx.state.plan[iso()] ??= {})[mealOf(ctx)] = { recipeId: recipe.id, custom: structuredClone(customFor(ctx, recipe)) };
    await ctx.save(); ctx.toast('Planeado para hoy'); ctx.go('today');
  },
};
