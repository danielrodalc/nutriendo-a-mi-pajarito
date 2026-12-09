import { MEALS } from '../data/recipes.js';
import { allRecipes } from '../core/catalog.js';
import { buildDish, personalize } from '../core/recommender.js';
import { normalize } from '../core/parser.js';
import { FOODS } from '../data/foods.js';
import { esc, dayName, meta, starsMini } from './components.js';

export const RATING_FILTERS = [['all', 'Todas'], ['5', '★5'], ['4', '★4+'], ['moi', 'Mis platos'], ['unrated', 'Sin nota']];

export function matchesRating(filter, rating, recipe) {
  if (filter === '5') return rating === 5;
  if (filter === '4') return rating >= 4;
  if (filter === 'unrated') return !rating;
  if (filter === 'moi') return !!recipe.moi || !!recipe.mine;
  return true;
}

export function render(ctx) {
  const m = ctx.modal;
  const ratings = ctx.state.ratings;
  const rows = allRecipes()
    .filter((r) => m.allMeals || r.meals.includes(m.meal))
    .filter((r) => matchesRating(m.filter ?? 'all', ratings[r.id], r))
    .map((r) => {
      const custom = personalize(r, ctx.prefs());
      return custom && { r, custom, dish: buildDish(r, custom) };
    })
    .filter(Boolean)
    .sort((a, b) => (ratings[b.r.id] ?? 0) - (ratings[a.r.id] ?? 0) || a.r.name.localeCompare(b.r.name));
  const mealLabel = MEALS.find((x) => x.id === m.meal).label;

  return `<div class="sheet">
    <button class="ghost close" data-action="close" aria-label="Cerrar">✕</button>
    <p class="eyebrow">${dayName(m.date)}</p><h2>Elegir ${mealLabel.toLowerCase()}</h2>
    <input id="pick-search" type="search" placeholder="Buscar: lentejas, dorada, tostada…" value="${esc(m.q ?? '')}">
    <div class="tabs">${RATING_FILTERS.map(([id, l]) => `<button class="${id === (m.filter ?? 'all') ? 'active' : ''}" data-action="filter" data-filter="${id}">${l}</button>`).join('')}</div>
    <label class="toggle small"><input type="checkbox" data-change="all-meals" ${m.allMeals ? 'checked' : ''}> Ver también platos de otras comidas</label>
    <ul class="list pick-list">${rows.map(({ r, dish }) => `<li data-text="${esc(normalize(`${r.name} ${dish.items.map((i) => FOODS[i.food].name).join(' ')}`))}">
      <button class="link" data-action="pick" data-id="${r.id}"><span class="emoji">${r.emoji}</span>
        <span class="grow"><b>${esc(r.name)}</b> ${starsMini(ratings[r.id])}<small class="block">${meta(dish)}</small></span></button></li>`).join('')
      || '<li class="muted">Nada con este filtro.</li>'}</ul>
  </div>`;
}

export function mounted(ctx) {
  const input = document.querySelector('#pick-search');
  const apply = () => {
    const q = normalize(input.value);
    ctx.modal.q = input.value;
    document.querySelectorAll('.pick-list li[data-text]').forEach((li) => { li.hidden = !!q && !li.dataset.text.includes(q); });
  };
  input?.addEventListener('input', apply);
  if (input) apply();
}

export const actions = {
  close: (ctx) => ctx.closeModal(),
  filter: (ctx, el) => { ctx.modal.filter = el.dataset.filter; },
  'all-meals': (ctx, el) => { ctx.modal.allMeals = el.checked; },
  pick: async (ctx, el) => {
    const { date, meal } = ctx.modal;
    const r = allRecipes().find((x) => x.id === el.dataset.id);
    (ctx.state.plan[date] ??= {})[meal] = { recipeId: r.id, custom: personalize(r, ctx.prefs()) ?? { removed: [], swaps: {} } };
    await ctx.save();
    ctx.closeModal(); ctx.render();
    ctx.openRecipe(r.id, { custom: structuredClone(ctx.state.plan[date][meal].custom), planDate: date, planMeal: meal, meal });
  },
};
