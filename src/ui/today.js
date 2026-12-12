import { MEALS } from '../data/recipes.js';
import { FOODS } from '../data/foods.js';
import { MSG } from '../personal/config.js';
import { iso } from '../core/state.js';
import { sumTotals } from '../core/nutrition.js';
import { extraRefs, sportsKcal } from '../core/targets.js';
import { findRecipe } from '../core/catalog.js';
import { buildDish } from '../core/recommender.js';
import { esc, nutrientsBlock, meta } from './components.js';
import { sportsCard, sportActions } from './sports.js';

export const mealByHour = (h = new Date().getHours()) => (h < 11 ? 'desayuno' : h < 17 ? 'comida' : h < 23 ? 'cena' : 'picoteo');
const longDate = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
const itemsText = (items = []) => items.map((i) => `${FOODS[i.food]?.name ?? i.food} ${Math.round(i.grams)} g`).join(' · ');

function plannedDish(ctx, date, meal) {
  const p = ctx.state.plan[date]?.[meal];
  const recipe = p && findRecipe(p.recipeId);
  return recipe ? buildDish(recipe, p.custom ?? {}) : null;
}

function mealSection(ctx, m, entries, closed, today) {
  const kcal = Math.round(entries.reduce((s, e) => s + (e.totals.kcal ?? 0), 0));
  const planned = !entries.length && !closed && plannedDish(ctx, today, m.id);
  return `<section class="meal">
    <div class="meal-head"><h3>${m.label}</h3>
      <span class="muted small">${entries.length ? `${kcal} kcal` : ''}</span>
      ${closed ? '' : `<button class="ghost small" data-action="add" data-meal="${m.id}">+ Añadir</button>`}</div>
    ${entries.length ? `<ul class="rows">${entries.map((e) => `<li>
        <span class="grow">${esc(e.label)}<small class="block">${esc(itemsText(e.items))}</small></span>
        <span class="muted small">${entries.length > 1 ? `${Math.round(e.totals.kcal)} kcal` : ''}</span>
        ${closed ? '' : `<button class="ghost icon" data-action="del" data-id="${e.id}" aria-label="Borrar">✕</button>`}</li>`).join('')}</ul>`
    : planned ? `<div class="planned"><span class="grow">Planeado: ${planned.recipe.emoji} ${esc(planned.recipe.name)}<small class="block">${meta(planned)}</small></span>
        <button class="small" data-action="eat-plan" data-meal="${m.id}">Me lo he comido</button></div>`
      : '<p class="muted small empty">Nada apuntado</p>'}
  </section>`;
}

export function render(ctx) {
  const today = iso();
  const log = ctx.state.log.filter((e) => e.date === today);
  const totals = sumTotals(log.map((e) => e.totals));
  const closed = !!ctx.state.completeDays[today];

  return `
  <section class="hello">
    <p class="eyebrow">${longDate(today)}</p>
    <h2>${esc(MSG.greeting(new Date().getHours(), today))}</h2>
    <p class="love">${esc(MSG.love(today))}</p>
  </section>

  <section class="card fact"><p class="label">Dato del día</p><p>${esc(MSG.fact(today))}</p></section>

  ${closed ? '<div class="banner">Día cerrado ✓ <button class="ghost small" data-action="reopen">Reabrir</button></div>' : ''}

  <h3 class="label">Lo que has comido</h3>
  <div class="card meals">${MEALS.map((m) => mealSection(ctx, m, log.filter((e) => e.meal === m.id), closed, today)).join('')}</div>

  ${sportsCard(ctx, [today])}

  <h3 class="label">Nutrientes de hoy <small>frente a la referencia diaria</small></h3>
  <section class="card">${nutrientsBlock(totals, { extra: extraRefs(sportsKcal(ctx.state.sports, [today])) })}
    <p class="muted small">Referencias EFSA para tu edad y peso (se cambian en Ajustes), ordenadas de más a menos importante. Las atenuadas (hidratos, grasa, vitamina C y potasio) cuentan menos: se cubren solas comiendo variado. No es consejo médico.</p></section>

  ${closed ? '' : `<button class="primary big" data-action="close-day" ${log.length ? '' : 'disabled'}>Cerrar día</button>
  <p class="muted small center">Ciérralo cuando lo hayas apuntado todo: queda guardado y cuenta para tus medias.</p>`}`;
}

export const actions = {
  ...sportActions,
  add: (ctx, el) => ctx.go('log', { meal: el.dataset.meal }),
  del: (ctx, el) => ctx.removeEntry(el.dataset.id),
  'eat-plan': async (ctx, el) => {
    const today = iso(), meal = el.dataset.meal;
    const dish = plannedDish(ctx, today, meal);
    if (!dish) return;
    const entry = await ctx.addEntry({ meal, label: dish.recipe.name, recipeId: dish.recipe.id, items: dish.items });
    if (entry) delete ctx.state.plan[today][meal];
    await ctx.save(); ctx.render();
  },
  'close-day': async (ctx) => {
    ctx.state.completeDays[iso()] = true;
    await ctx.save();
    ctx.celebrate(MSG.closed(), 3000);
    ctx.render();
  },
  reopen: async (ctx) => {
    delete ctx.state.completeDays[iso()];
    await ctx.save(); ctx.render(); ctx.toast('Día reabierto');
  },
};
