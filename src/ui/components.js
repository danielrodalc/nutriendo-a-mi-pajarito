import { FOODS } from '../data/foods.js';
import { NUTRIENTS, MACROS, MICROS } from '../data/references.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const euro = (v) => `${(v ?? 0).toFixed(2).replace('.', ',')} €`;
export const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);
export const level = (n) => ['', 'Muy fácil', 'Fácil', 'Media'][n] ?? '';
export const dayName = (isoDate) => new Date(`${isoDate}T12:00:00`).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' });
const fmt = (v) => (v >= 100 ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString('es-ES');

export function topMicros(coverage, n = 3) {
  return Object.entries(coverage).filter(([k]) => NUTRIENTS[k].micro).sort((a, b) => b[1] - a[1]).slice(0, n);
}

/** Una línea de datos clave: tiempo · coste · kcal · proteína. */
export const meta = (dish) => [
  dish.recipe ? `${dish.recipe.total}′` : null,
  euro(dish.cost), `${Math.round(dish.totals.kcal)} kcal`, `${Math.round(dish.totals.protein)} g prot.`,
].filter(Boolean).join(' · ');

export const microLine = (dish) => topMicros(dish.coverage).filter(([, v]) => v >= 10)
  .map(([k, v]) => `${NUTRIENTS[k].label} ${v}%`).join(' · ');

export function stars(rating = 0, id = '') {
  return `<span class="stars" role="group" aria-label="Tu nota">${[1, 2, 3, 4, 5].map((n) => `<button class="star ${n <= rating ? 'on' : ''}" data-action="rate" data-id="${id}" data-n="${n}" aria-label="${n} estrellas">★</button>`).join('')}</span>`;
}
export const starsMini = (rating) => (rating ? `<span class="stars-mini">${'★'.repeat(rating)}</span>` : '');

export function dishCard(dish, { actions = '', reasons = true } = {}) {
  return `<article class="card dish">
    <h3>${dish.recipe.emoji} ${esc(dish.recipe.name)}</h3>
    <p class="meta">${meta(dish)}</p>
    ${reasons && dish.reasons?.length ? `<ul class="why">${dish.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
    ${dish.changes?.length ? `<p class="meta">${dish.changes.map(esc).join(' · ')}</p>` : ''}
    <div class="actions">${actions}</div>
  </article>`;
}

/**
 * Filas de nutrientes frente a la referencia (× días). Si hay «planned», la barra muestra lo comido
 * en sólido y lo planeado en claro.
 */
export function nutrientRows(eaten, { days = 1, planned = null, keys = [...MACROS, ...MICROS], highlight = true } = {}) {
  return `<ul class="nutrients">${keys.map((k) => {
    const n = NUTRIENTS[k];
    const ref = n.ref * days;
    const a = eaten[k] ?? 0, b = planned?.[k] ?? 0;
    const pa = Math.min(100, (100 * a) / ref), pb = Math.min(100 - pa, (100 * b) / ref);
    const pct = Math.round((100 * (a + b)) / ref);
    return `<li><span class="n-label">${n.label}</span>
      <span class="n-val">${fmt(a + b)} <small>/ ${fmt(ref)} ${n.unit}</small></span>
      <span class="n-bar"><i style="width:${pa}%"></i>${planned ? `<i class="plan" style="width:${pb}%"></i>` : ''}</span>
      <span class="n-pct ${highlight && pct < 60 ? 'low' : ''}">${pct}%</span></li>`;
  }).join('')}</ul>`;
}

export function nutrientsBlock(eaten, opts = {}) {
  return `<h4 class="label">Macros</h4>${nutrientRows(eaten, { ...opts, keys: MACROS })}
    <h4 class="label">Micros</h4>${nutrientRows(eaten, { ...opts, keys: MICROS })}`;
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
    ingredients: recipe.ingredients.map((ing, i) => ({ food: custom.swaps?.[i] ?? ing.food, grams: +(custom.grams?.[i] ?? ing.grams), optional: ing.optional }))
      .filter((_, i) => !custom.removed?.includes(i)),
    steps: recipe.steps.join('\n'),
  };
}
