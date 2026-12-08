import { MEALS } from '../data/recipes.js';
import { FOODS } from '../data/foods.js';
import { NUTRIENTS } from '../data/references.js';
import { findRecipe } from '../core/catalog.js';
import { buildDish } from '../core/recommender.js';
import { nextDays } from '../core/state.js';
import { esc, kpis, groupChips, dayName, recipeToForm } from './components.js';

// Opciones de cambio: alternativas pensadas + cualquier alimento del mismo grupo.
const swapOptions = (ing, excluded) => [...new Set([ing.food, ...ing.alts,
  ...Object.values(FOODS).filter((f) => f.group === FOODS[ing.food]?.group).map((f) => f.id)])]
  .filter((f) => FOODS[f] && (f === ing.food || !excluded.includes(f)));

export function render(ctx) {
  const m = ctx.modal;
  const recipe = findRecipe(m.id);
  if (!recipe) return '';
  const dish = buildDish(recipe, m.custom);
  const removed = new Set(m.custom.removed);
  const excluded = ctx.state.settings.excluded;
  const micros = Object.entries(dish.coverage).map(([k, v]) => `<li><b>${v}%</b> ${NUTRIENTS[k].label}</li>`).join('');

  return `<div class="sheet">
    <button class="ghost close" data-action="close">✕</button>
    <h2>${recipe.emoji} ${esc(recipe.name)} ${recipe.mine ? '<span class="chip">✍️ tuya</span>' : ''}</h2>
    ${dish.changes.length ? `<p class="changes">✂️ ${dish.changes.map(esc).join(' · ')}</p>` : ''}
    ${kpis(dish)}
    <div class="chips">${groupChips(dish.groups)}</div>
    <h3>Ingredientes <small>quita o cambia lo que quieras: lo recordaré</small></h3>
    <ul class="ingredients">${recipe.ingredients.map((ing, i) => {
      const current = m.custom.swaps[i] ?? ing.food;
      const off = removed.has(i);
      const opts = swapOptions(ing, excluded);
      return `<li class="${off ? 'off' : ''}">
        <label class="ing-check"><input type="checkbox" data-change="toggle" data-i="${i}" ${off ? '' : 'checked'}></label>
        ${opts.length > 1 && !off ? `<select data-change="swap" data-i="${i}">${opts.map((f) => `<option value="${f}" ${f === current ? 'selected' : ''}>${esc(FOODS[f].name)}</option>`).join('')}</select>` : `<span>${esc(FOODS[current]?.name ?? '?')}</span>`}
        <small>${ing.grams} g</small>
        <button class="ghost never" data-action="never" data-food="${current}" title="No me gusta nunca">🚫</button></li>`;
    }).join('')}</ul>
    <p class="muted small">☑️ quitar/poner · 🔽 cambiar · 🚫 «no me gusta nunca» (se quita de todas las recetas).</p>
    ${m.custom.removed.includes(0) ? '<p class="nudge">Has quitado el ingrediente principal: los números ya están recalculados.</p>' : ''}
    ${dish.changes.length ? '<button class="ghost small" data-action="reset">↺ Volver a la receta original</button>' : ''}
    <h3>Pasos</h3><ol>${recipe.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
    <details><summary>Todos los nutrientes (% referencia diaria orientativa)</summary><ul class="micros all">${micros}</ul>
      ${dish.partial.length ? '<p class="muted small">Algún ingrediente no tiene todos los datos: estos números se quedan cortos.</p>' : ''}
      <p class="muted small">Estimación con datos aproximados por 100 g. No es un análisis clínico.</p></details>
    <div class="actions">
      <button class="primary" data-action="eat">😋 Me lo he comido</button>
      <select id="plan-day">${nextDays(7).map((d) => `<option value="${d}" ${d === m.planDate ? 'selected' : ''}>${dayName(d)}</option>`).join('')}</select>
      <select id="plan-meal">${MEALS.filter((x) => x.id !== 'picoteo').map((x) => `<option value="${x.id}" ${x.id === (m.planMeal ?? m.meal) ? 'selected' : ''}>${x.label}</option>`).join('')}</select>
      <button data-action="plan">📅 Al plan</button>
    </div>
    <div class="actions">
      <button data-action="edit">✏️ ${recipe.mine ? 'Editar' : 'Hacer mi versión'}</button>
      ${recipe.mine ? '<button class="danger" data-action="delete">🗑 Borrar</button>' : ''}
    </div>
  </div>`;
}

// Guarda los cambios como preferencia de esa receta (y en el plan si se abrió desde allí).
async function remember(ctx) {
  const m = ctx.modal;
  const custom = structuredClone(m.custom);
  if (custom.removed.length || Object.keys(custom.swaps).length) ctx.state.recipeCustom[m.id] = custom;
  else delete ctx.state.recipeCustom[m.id];
  if (m.planDate && ctx.state.plan[m.planDate]?.[m.planMeal]?.recipeId === m.id) ctx.state.plan[m.planDate][m.planMeal].custom = custom;
  await ctx.save();
}

export const actions = {
  close: (ctx) => { ctx.closeModal(); ctx.render(); },
  toggle: async (ctx, el) => {
    const i = +el.dataset.i, r = ctx.modal.custom.removed;
    if (el.checked) r.splice(r.indexOf(i), 1); else r.push(i);
    await remember(ctx);
  },
  swap: async (ctx, el) => {
    const i = +el.dataset.i;
    if (el.value === findRecipe(ctx.modal.id).ingredients[i].food) delete ctx.modal.custom.swaps[i];
    else ctx.modal.custom.swaps[i] = el.value;
    await remember(ctx);
  },
  reset: async (ctx) => { ctx.modal.custom = { removed: [], swaps: {} }; await remember(ctx); },
  never: async (ctx, el) => {
    const f = el.dataset.food;
    if (!confirm(`¿Quitar «${FOODS[f].name}» de todas las recetas? Se puede deshacer en Ajustes.`)) return;
    ctx.state.settings.excluded.push(f);
    const recipe = findRecipe(ctx.modal.id);
    recipe.ingredients.forEach((ing, i) => {
      if ((ctx.modal.custom.swaps[i] ?? ing.food) === f && !ctx.modal.custom.removed.includes(i)) {
        delete ctx.modal.custom.swaps[i];
        ctx.modal.custom.removed.push(i);
      }
    });
    await remember(ctx);
    ctx.toast(`Vale, nada de ${FOODS[f].name.toLowerCase()} 🙅‍♀️`);
  },
  eat: async (ctx) => {
    const dish = buildDish(findRecipe(ctx.modal.id), ctx.modal.custom);
    await ctx.addEntry({ meal: ctx.modal.meal ?? ctx.modal.planMeal ?? 'comida', label: dish.recipe.name, recipeId: dish.recipe.id, items: dish.items });
    ctx.closeModal(); ctx.render();
  },
  plan: async (ctx) => {
    const day = document.querySelector('#plan-day').value, meal = document.querySelector('#plan-meal').value;
    (ctx.state.plan[day] ??= {})[meal] = { recipeId: ctx.modal.id, custom: structuredClone(ctx.modal.custom) };
    await ctx.save();
    ctx.toast(`Planeado para ${dayName(day)} 📅`);
    ctx.closeModal(); ctx.render();
  },
  edit: (ctx) => {
    const form = recipeToForm(findRecipe(ctx.modal.id), ctx.modal.custom);
    ctx.closeModal();
    ctx.go('recipeForm', { form });
  },
  delete: async (ctx) => {
    if (!confirm('¿Borrar esta receta tuya?')) return;
    ctx.state.customRecipes = ctx.state.customRecipes.filter((r) => r.id !== ctx.modal.id);
    delete ctx.state.recipeCustom[ctx.modal.id];
    await ctx.saveCatalog();
    ctx.closeModal(); ctx.render(); ctx.toast('Receta borrada');
  },
};
