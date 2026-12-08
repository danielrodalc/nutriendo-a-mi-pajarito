import { MEALS } from '../data/recipes.js';
import { FOODS } from '../data/foods.js';
import { allRecipes } from '../core/catalog.js';
import { buildDish, personalize } from '../core/recommender.js';
import { normalize } from '../core/parser.js';
import { esc, euro } from './components.js';

export function render(ctx) {
  const meal = ctx.params.meal ?? 'all';
  const filter = ctx.params.filter ?? 'all';
  const prefs = ctx.prefs();
  const rows = allRecipes()
    .filter((r) => meal === 'all' || r.meals.includes(meal))
    .filter((r) => filter === 'all' || (filter === 'mine' ? r.mine : filter === 'fav' ? ctx.state.settings.favorites.includes(r.id) : r.active <= 5))
    .map((r) => {
      const custom = personalize(r, prefs);
      return { r, dish: buildDish(r, custom ?? { removed: [], swaps: {} }), blocked: !custom };
    })
    .sort((a, b) => a.blocked - b.blocked || a.r.name.localeCompare(b.r.name));

  return `
  <h2>Recetario <small>${rows.length} recetas</small></h2>
  <button class="primary big" data-action="new">➕ Crear mi receta</button>
  <input id="search" type="search" placeholder="Buscar: salmón, pasta, huevo…" value="${esc(ctx.params.q ?? '')}">
  <div class="tabs"><button class="${meal === 'all' ? 'active' : ''}" data-action="meal" data-meal="all">Todas</button>
    ${MEALS.map((m) => `<button class="${m.id === meal ? 'active' : ''}" data-action="meal" data-meal="${m.id}">${m.emoji} ${m.label}</button>`).join('')}</div>
  <div class="tabs">${[['all', 'Todo'], ['quick', '⚡ ≤5 min'], ['fav', '💛 Favoritas'], ['mine', '✍️ Mías']]
    .map(([id, l]) => `<button class="${id === filter ? 'active' : ''}" data-action="filter" data-filter="${id}">${l}</button>`).join('')}</div>
  <ul class="recipe-list">${rows.map(({ r, dish, blocked }) => `<li data-text="${esc(normalize(`${r.name} ${dish.items.map((i) => FOODS[i.food].name).join(' ')}`))}" class="${blocked ? 'blocked' : ''}">
    <button class="link" data-action="open" data-id="${r.id}">
      <span class="emoji">${r.emoji}</span>
      <span><b>${esc(r.name)}</b>${r.mine ? ' <span class="chip">tuya</span>' : ''}
        <small>⏱ ${r.active}′/${r.total}′ · 💶 ${euro(dish.cost)} · 💪 ${Math.round(dish.totals.protein)} g${dish.changes.length ? ` · ✂️ ${esc(dish.changes.join(', '))}` : ''}${blocked ? ' · 🚫 lleva algo que no te gusta' : ''}</small></span>
    </button></li>`).join('')}</ul>`;
}

export const actions = {
  new: (ctx) => ctx.go('recipeForm', { form: null }),
  meal: (ctx, el) => ctx.go('recipes', { ...ctx.params, meal: el.dataset.meal }),
  filter: (ctx, el) => ctx.go('recipes', { ...ctx.params, filter: el.dataset.filter }),
  open: (ctx, el) => {
    const r = allRecipes().find((x) => x.id === el.dataset.id);
    const custom = personalize(r, ctx.prefs()) ?? { removed: [], swaps: {} };
    ctx.openRecipe(r.id, { custom: structuredClone(custom), meal: r.meals[0] });
  },
};

// Filtra sin re-renderizar para no perder el foco del teclado.
export function mounted(ctx) {
  const input = document.querySelector('#search');
  const apply = () => {
    const q = normalize(input.value);
    ctx.params.q = input.value;
    document.querySelectorAll('.recipe-list li').forEach((li) => { li.hidden = !!q && !li.dataset.text.includes(q); });
  };
  input.addEventListener('input', apply);
  apply();
}
