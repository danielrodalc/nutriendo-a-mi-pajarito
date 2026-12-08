import { MEALS } from '../data/recipes.js';
import { NUTRIENTS, NUTRIENT_TIPS, WEEKLY_GROUP_GOALS } from '../data/references.js';
import { MSG, REWARD } from '../personal/config.js';
import { iso } from '../core/state.js';
import { recipeItems } from '../core/nutrition.js';
import { buildDish, personalize } from '../core/recommender.js';
import { findRecipe } from '../core/catalog.js';
import { dishCard, esc } from './components.js';

export const mealByHour = (h = new Date().getHours()) => (h < 11 ? 'desayuno' : h < 17 ? 'comida' : h < 23 ? 'cena' : 'picoteo');

function nudges(ctx) {
  const out = [];
  const todayLog = ctx.state.log.filter((e) => e.date === iso());
  if (!todayLog.length && new Date().getHours() >= 13) out.push(MSG.nothingToday());
  const s = ctx.weekSummary();
  const gap = s.gaps[0];
  if (gap) out.push(MSG.gap(NUTRIENTS[gap].label, NUTRIENT_TIPS[gap]));
  else if (s.loggedDays.length >= 3) {
    const [g, goal] = Object.entries(WEEKLY_GROUP_GOALS).sort(([a, ga], [b, gb]) => s.groups[a] / ga.perWeek - s.groups[b] / gb.perWeek)[0];
    if (s.groups[g] / goal.perWeek < 0.3) out.push(MSG.group(goal.label, goal.tip));
  }
  return out;
}

function habitual(ctx) {
  const seen = new Map();
  for (const e of [...ctx.state.log].reverse()) if (!seen.has(e.label)) seen.set(e.label, e);
  return [...seen.values()].slice(0, 6);
}

export function render(ctx) {
  const meal = ctx.params.meal ?? mealByHour();
  const todayLog = ctx.state.log.filter((e) => e.date === iso());
  const planned = ctx.state.plan[iso()]?.[meal];
  const plannedRecipe = planned && findRecipe(planned.recipeId);
  const recs = ctx.recommend(meal);
  const complete = !!ctx.state.completeDays[iso()];
  const rw = ctx.reward();

  return `
  <section class="hello"><p>${esc(MSG.greeting(new Date().getHours()))}</p></section>
  ${nudges(ctx).map((n) => `<div class="nudge">🐦 ${esc(n)}</div>`).join('')}
  <button class="card reward-mini" data-tab="progress">
    ${rw.available ? `🎟 <b>¡Tienes un vale para ${esc(REWARD.prize)}!</b> Toca para canjearlo.` : `🎟 <b>Reto premio</b>: ${rw.towardsNext}/${REWARD.weeksNeeded} semanas buenas
    <span class="checks">${rw.current.checks.map((c) => `<span class="${c.ok ? 'ok' : ''}">${c.ok ? '✅' : '⬜'} ${esc(c.label)} ${c.value}/${c.goal}</span>`).join('')}</span>`}
  </button>

  <section class="card quick">
    <label for="quick">¿Qué has comido? <small>(escribe o usa el micro del teclado 🎤)</small></label>
    <div class="row"><input id="quick" placeholder="dos huevos con pan y un kiwi" autocomplete="off">
      <button class="primary" data-action="quick-log">Apuntar</button></div>
    ${habitual(ctx).length ? `<div class="chips repeat">${habitual(ctx).map((e) => `<button class="chip" data-action="repeat" data-id="${e.id}">↺ ${esc(e.label)}</button>`).join('')}</div>` : ''}
  </section>

  <div class="tabs">${MEALS.map((m) => `<button class="${m.id === meal ? 'active' : ''}" data-action="meal" data-meal="${m.id}">${m.emoji} ${m.label}</button>`).join('')}</div>

  ${plannedRecipe ? `<h2>📅 Tenías planeado</h2>${dishCard({ ...buildDish(plannedRecipe, planned.custom), reasons: [] }, '★')}` : ''}
  <h2>Ideas para ${MEALS.find((m) => m.id === meal).label.toLowerCase()} <small>de mejor a peor</small></h2>
  ${recs.length ? recs.map((d, i) => dishCard(d, i + 1, `<button data-action="fav" data-id="${d.recipe.id}">${ctx.state.settings.favorites.includes(d.recipe.id) ? '💛' : '🤍'}</button>`)).join('') : `<p class="muted">${MSG.noOptions()}</p>`}

  <h2>Hoy has picoteado</h2>
  ${todayLog.length ? `<ul class="entries">${todayLog.map((e) => `<li><span>${MEALS.find((m) => m.id === e.meal)?.emoji ?? ''} ${esc(e.label)}</span>
    <button class="ghost" data-action="del" data-id="${e.id}" aria-label="Borrar">✕</button></li>`).join('')}</ul>` : '<p class="muted">Nada todavía. ¡El nido espera! 🪺</p>'}
  <label class="toggle"><input type="checkbox" data-change="complete" ${complete ? 'checked' : ''}> Hoy lo he apuntado todo <small>(solo así calculo qué falta)</small></label>`;
}

export const actions = {
  meal: (ctx, el) => ctx.go('today', { meal: el.dataset.meal }),
  'quick-log': (ctx) => {
    const text = document.querySelector('#quick').value.trim();
    if (text) ctx.go('log', { text, meal: ctx.params.meal ?? mealByHour() });
  },
  repeat: async (ctx, el) => {
    const e = ctx.state.log.find((x) => x.id === el.dataset.id);
    await ctx.addEntry({ meal: ctx.params.meal ?? mealByHour(), label: e.label, recipeId: e.recipeId, items: structuredClone(e.items) });
    ctx.render();
  },
  'eat-recipe': async (ctx, el) => {
    const meal = ctx.params.meal ?? mealByHour();
    const recipe = findRecipe(el.dataset.id);
    const planned = ctx.state.plan[iso()]?.[meal];
    const custom = planned?.recipeId === recipe.id ? planned.custom : personalize(recipe, ctx.prefs());
    await ctx.addEntry({ meal, label: recipe.name, recipeId: recipe.id, items: recipeItems(recipe, custom ?? {}) });
    ctx.render();
  },
  'open-recipe': (ctx, el) => {
    const meal = ctx.params.meal ?? mealByHour();
    const recipe = findRecipe(el.dataset.id);
    const planned = ctx.state.plan[iso()]?.[meal];
    const isPlanned = planned?.recipeId === recipe.id;
    const custom = isPlanned ? planned.custom : personalize(recipe, ctx.prefs());
    ctx.openRecipe(recipe.id, { meal, custom: structuredClone(custom ?? { removed: [], swaps: {} }), ...(isPlanned ? { planDate: iso(), planMeal: meal } : {}) });
  },
  fav: async (ctx, el) => {
    const favs = ctx.state.settings.favorites;
    const i = favs.indexOf(el.dataset.id);
    i >= 0 ? favs.splice(i, 1) : favs.push(el.dataset.id);
    await ctx.save(); ctx.render();
  },
  del: (ctx, el) => ctx.removeEntry(el.dataset.id),
  complete: async (ctx, el) => {
    if (el.checked) ctx.state.completeDays[iso()] = true; else delete ctx.state.completeDays[iso()];
    await ctx.save(); ctx.toast(el.checked ? '¡Gracias, pajarito! 🪶' : 'Vale, día parcial');
  },
};

export function mounted() {
  document.querySelector('#quick')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') document.querySelector('[data-action="quick-log"]').click(); });
}
