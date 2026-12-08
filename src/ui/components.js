import { FOODS, GROUP_LABELS } from '../data/foods.js';
import { NUTRIENTS } from '../data/references.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const euro = (v) => `${v.toFixed(2).replace('.', ',')} €`;
export const level = (n) => ['', 'Muy fácil', 'Fácil', 'Media'][n] ?? '';
export const dayName = (isoDate) => new Date(`${isoDate}T12:00:00`).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' });

export const groupChips = (groups) => groups.filter((g) => !['grasa', 'salsa'].includes(g))
  .map((g) => `<span class="chip">${GROUP_LABELS[g]}</span>`).join('');

export function topMicros(coverage, n = 3) {
  return Object.entries(coverage).filter(([k]) => NUTRIENTS[k].micro).sort((a, b) => b[1] - a[1]).slice(0, n);
}

export function kpis(dish) {
  const micros = topMicros(dish.coverage).map(([k, v]) => `<li><b>${v}%</b> ${NUTRIENTS[k].label}</li>`).join('');
  return `<div class="kpis">
    <span title="Tiempo de trabajo / total">⏱ ${dish.recipe.active}′ / ${dish.recipe.total}′</span>
    <span>${'●'.repeat(dish.recipe.level)}${'○'.repeat(3 - dish.recipe.level)} ${level(dish.recipe.level)}</span>
    <span>💶 ${euro(dish.cost)}</span>
    <span>💪 ${Math.round(dish.totals.protein)} g prot.</span>
    <span>🌾 ${Math.round(dish.totals.fiber)} g fibra</span>
  </div>
  <ul class="micros">${micros}</ul>`;
}

export function dishCard(dish, rank, extra = '') {
  return `<article class="card dish" data-recipe="${dish.recipe.id}">
    <div class="dish-head"><span class="rank">#${rank}</span><span class="emoji">${dish.recipe.emoji}</span>
      <h3>${esc(dish.recipe.name)}</h3></div>
    ${dish.changes?.length ? `<p class="changes">✂️ ${dish.changes.map(esc).join(' · ')}</p>` : ''}
    ${dish.reasons?.length ? `<p class="reasons">${dish.reasons.map(esc).join(' · ')}</p>` : ''}
    ${kpis(dish)}
    <div class="chips">${groupChips(dish.groups)}</div>
    <div class="actions">
      <button class="primary" data-action="eat-recipe" data-id="${dish.recipe.id}">😋 Me lo he comido</button>
      <button data-action="open-recipe" data-id="${dish.recipe.id}">Ver / cambiar</button>
      ${extra}
    </div>
  </article>`;
}

export const foodOptions = (selected) => Object.values(FOODS).sort((a, b) => a.name.localeCompare(b.name))
  .map((f) => `<option value="${f.id}" ${f.id === selected ? 'selected' : ''}>${esc(f.name)}</option>`).join('');

export function bar(label, value, max, suffix = '') {
  const pct = Math.min(100, Math.round((100 * value) / max));
  return `<div class="bar"><div class="bar-label"><span>${esc(label)}</span><span>${suffix}</span></div>
    <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div></div>`;
}

/** Receta (con sus cambios aplicados) -> borrador editable del formulario. */
export function recipeToForm(recipe, custom = { removed: [], swaps: {} }) {
  return {
    id: recipe.mine ? recipe.id : null,
    name: recipe.mine ? recipe.name : `${recipe.name} (mi versión)`,
    emoji: recipe.emoji, meals: [...recipe.meals], active: recipe.active, total: recipe.total, level: recipe.level,
    ingredients: recipe.ingredients.map((ing, i) => ({ food: custom.swaps?.[i] ?? ing.food, grams: ing.grams, optional: ing.optional }))
      .filter((_, i) => !custom.removed?.includes(i)),
    steps: recipe.steps.join('\n'),
  };
}
