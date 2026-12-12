import { MEALS } from '../data/recipes.js';
import { FOODS } from '../data/foods.js';
import { findRecipe } from '../core/catalog.js';
import { buildDish } from '../core/recommender.js';
import { iso } from '../core/state.js';
import { weekView, dayPicture } from '../core/week.js';
import { esc, meta, dayName, recipeToForm, stars, nutrientsBlock, dayImpact } from './components.js';

// Opciones de cambio: alternativas pensadas + cualquier alimento del mismo grupo.
const swapOptions = (ing, excluded) => [...new Set([ing.food, ...ing.alts,
  ...Object.values(FOODS).filter((f) => f.group === FOODS[ing.food]?.group).map((f) => f.id)])]
  .filter((f) => FOODS[f] && (f === ing.food || !excluded.includes(f)));

const planDays = (ctx) => weekView(ctx.state, iso()).days.filter((d) => d.editable).map((d) => d.date);

export function render(ctx) {
  const m = ctx.modal;
  const recipe = findRecipe(m.id);
  if (!recipe) return '';
  const dish = buildDish(recipe, m.custom);
  const removed = new Set(m.custom.removed);
  const excluded = ctx.state.settings.excluded;
  const canEat = !m.planDate || m.planDate === iso();
  const days = planDays(ctx);
  const day = m.planDate ?? m.day ?? days[0];
  const meal = m.planMeal ?? m.meal ?? 'comida';
  const pic = day && dayPicture(ctx.state, day, meal);

  return `<div class="sheet">
    <button class="ghost close" data-action="close" aria-label="Cerrar">✕</button>
    ${m.planDate ? `<p class="eyebrow">Plan · ${dayName(m.planDate)} · ${MEALS.find((x) => x.id === m.planMeal)?.label ?? ''}</p>` : ''}
    <h2>${recipe.emoji} ${esc(recipe.name)}</h2>
    <p class="meta">${meta(dish)}${recipe.mine ? ' · tuya' : recipe.moi ? ' · de tus platos' : ''}</p>
    <div class="rate-row"><span class="muted small">Tu nota</span>${stars(ctx.state.ratings[recipe.id], recipe.id)}</div>

    <h4 class="label">Ingredientes <small>ajusta cantidades, quita o cambia</small></h4>
    <ul class="ingredients">${recipe.ingredients.map((ing, i) => {
      const current = m.custom.swaps[i] ?? ing.food;
      const off = removed.has(i);
      const opts = swapOptions(ing, excluded);
      const grams = +(m.custom.grams?.[i] ?? ing.grams);
      return `<li class="${off ? 'off' : ''}">
        <input type="checkbox" data-change="toggle" data-i="${i}" ${off ? '' : 'checked'} aria-label="Incluir">
        ${opts.length > 1 && !off ? `<select data-change="swap" data-i="${i}">${opts.map((f) => `<option value="${f}" ${f === current ? 'selected' : ''}>${esc(FOODS[f].name)}</option>`).join('')}</select>` : `<span class="grow">${esc(FOODS[current]?.name ?? '?')}</span>`}
        <span class="grams"><input type="number" min="0" step="5" inputmode="numeric" value="${grams}" data-change="grams" data-i="${i}" ${off ? 'disabled' : ''} aria-label="gramos"> g</span>
        <button class="ghost icon" data-action="never" data-food="${current}" title="No me gusta nunca">🚫</button></li>`;
    }).join('')}</ul>
    <p class="muted small">Las cantidades se guardan en el plan. Quitar/cambiar se recuerda para esta receta. 🚫 = no me gusta nunca.</p>
    ${dish.changes.length || Object.keys(m.custom.grams ?? {}).length ? '<button class="ghost small" data-action="reset">↺ Volver a la receta original</button>' : ''}

    <details><summary>Pasos</summary><ol>${recipe.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></details>
    ${pic ? `<h4 class="label">Tu día ${dayName(day)} con este plato</h4>${dayImpact(pic, dish.totals)}` : ''}
    <details><summary>Nutrientes de este plato</summary>${nutrientsBlock(dish.totals, { highlight: false })}
      ${dish.partial.length ? '<p class="muted small">Algún ingrediente no tiene todos los datos: estos números se quedan cortos.</p>' : ''}</details>

    <div class="actions">
      ${canEat ? '<button class="primary" data-action="eat">Me lo he comido</button>' : ''}
      ${m.planDate ? '' : `${days.length ? `<select id="plan-day" data-change="day">${days.map((d) => `<option value="${d}" ${d === day ? 'selected' : ''}>${dayName(d)}</option>`).join('')}</select>
      <select id="plan-meal" data-change="meal">${MEALS.map((x) => `<option value="${x.id}" ${x.id === meal ? 'selected' : ''}>${x.label}</option>`).join('')}</select>
      <button data-action="plan">Al plan</button>` : ''}`}
      ${m.planDate ? '<button data-action="close">Guardar</button>' : ''}
    </div>
    <div class="actions">
      <button class="ghost" data-action="edit">✏️ ${recipe.mine ? 'Editar' : 'Hacer mi versión'}</button>
      ${recipe.mine ? '<button class="ghost danger" data-action="delete">Borrar</button>' : ''}
    </div>
  </div>`;
}

// Quitar/cambiar se recuerda para la receta; las cantidades solo para ese hueco del plan.
async function remember(ctx) {
  const m = ctx.modal;
  const { removed, swaps } = structuredClone(m.custom);
  if (removed.length || Object.keys(swaps).length) ctx.state.recipeCustom[m.id] = { removed, swaps };
  else delete ctx.state.recipeCustom[m.id];
  const slot = m.planDate && ctx.state.plan[m.planDate]?.[m.planMeal];
  if (slot?.recipeId === m.id) slot.custom = structuredClone(m.custom);
  await ctx.save();
}

export const actions = {
  close: (ctx) => { ctx.closeModal(); ctx.render(); },
  rate: async (ctx, el) => {
    const id = el.dataset.id, n = +el.dataset.n;
    if (ctx.state.ratings[id] === n) delete ctx.state.ratings[id]; else ctx.state.ratings[id] = n;
    await ctx.save();
  },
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
  grams: async (ctx, el) => {
    const i = +el.dataset.i, g = Math.max(0, Math.round(+el.value || 0));
    const base = findRecipe(ctx.modal.id).ingredients[i].grams;
    ctx.modal.custom.grams ??= {};
    if (g === base) delete ctx.modal.custom.grams[i]; else ctx.modal.custom.grams[i] = g;
    await remember(ctx);
  },
  reset: async (ctx) => { ctx.modal.custom = { removed: [], swaps: {}, grams: {} }; await remember(ctx); },
  day: (ctx, el) => { ctx.modal.day = el.value; },
  meal: (ctx, el) => { ctx.modal.meal = el.value; },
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
    ctx.toast(`Vale, nada de ${FOODS[f].name.toLowerCase()}`);
  },
  eat: async (ctx) => {
    const m = ctx.modal;
    const dish = buildDish(findRecipe(m.id), m.custom);
    const meal = m.planMeal ?? m.meal ?? 'comida';
    const entry = await ctx.addEntry({ meal, label: dish.recipe.name, recipeId: dish.recipe.id, items: dish.items });
    if (!entry) return;
    if (m.planDate && ctx.state.plan[m.planDate]?.[meal]) { delete ctx.state.plan[m.planDate][meal]; await ctx.save(); }
    ctx.closeModal(); ctx.render();
  },
  plan: async (ctx) => {
    const day = document.querySelector('#plan-day').value, meal = document.querySelector('#plan-meal').value;
    (ctx.state.plan[day] ??= {})[meal] = { recipeId: ctx.modal.id, custom: structuredClone(ctx.modal.custom) };
    await ctx.save();
    ctx.toast(`Planeado para ${dayName(day)}`);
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

