import { MEALS } from '../data/recipes.js';
import { MSG } from '../personal/config.js';
import { iso, lastDays } from '../core/state.js';
import { sumTotals } from '../core/nutrition.js';
import { weekView, nutrientNeeds } from '../core/week.js';
import { esc, euro, dayName, meta, nutrientsBlock } from './components.js';
import { sportsCard, sportActions } from './sports.js';

const MAIN = ['desayuno', 'comida', 'cena'];
const label = (meal) => MEALS.find((m) => m.id === meal).label;
const shortDate = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });

function slotRow(day, s) {
  const head = `<span class="slot-meal">${label(s.meal)}</span>`;
  if (s.entries.length) {
    return `<div class="slot fixed">${head}<span class="grow">${s.entries.map((e) => esc(e.label)).join(' + ')}
      <small class="block">${Math.round(s.entries.reduce((a, e) => a + e.totals.kcal, 0))} kcal · apuntado</small></span><span class="lock" title="Ya comido">✓</span></div>`;
  }
  if (!day.editable) {
    if (s.meal === 'picoteo') return '';
    return `<div class="slot fixed empty">${head}<span class="grow muted">—</span>
      ${day.closed ? '' : `<button class="ghost small" data-action="log" data-day="${day.date}" data-meal="${s.meal}">Apuntar</button>`}</div>`;
  }
  if (s.planned) {
    return `<div class="slot">${head}
      <button class="link grow" data-action="open" data-day="${day.date}" data-meal="${s.meal}">${s.planned.recipe.emoji} ${esc(s.planned.recipe.name)}
        <small class="block">${meta(s.planned)}</small></button>
      <span class="slot-actions"><button class="ghost icon" data-action="swap" data-day="${day.date}" data-meal="${s.meal}" title="Otra sugerencia">↻</button>
      <button class="ghost icon" data-action="rm" data-day="${day.date}" data-meal="${s.meal}" title="Quitar">✕</button></span></div>`;
  }
  return `<div class="slot">${head}<span class="grow"></span>
    <button class="ghost small" data-action="suggest" data-day="${day.date}" data-meal="${s.meal}">Sugerir</button>
    <button class="ghost small" data-action="choose" data-day="${day.date}" data-meal="${s.meal}">Elegir</button></div>`;
}

function dayCard(day) {
  const kcal = Math.round(day.eatenTotals.kcal + day.plannedTotals.kcal);
  const cost = day.eatenCost + day.plannedCost;
  const tag = day.status === 'today' ? 'Hoy' : day.status === 'past' ? (day.closed ? 'Cerrado' : 'Pasado') : '';
  return `<section class="card day ${day.status}">
    <div class="day-head"><h3>${dayName(day.date)}</h3>${tag ? `<span class="tag">${tag}</span>` : ''}
      <span class="muted small push">${kcal ? `${kcal} kcal · ${euro(cost)}` : ''}</span></div>
    ${day.slots.map((s) => slotRow(day, s)).join('')}
  </section>`;
}

export function render(ctx) {
  const v = weekView(ctx.state, iso());
  const budget = ctx.state.settings.budget;
  const total = v.eatenCost + v.plannedCost;
  return `
  <section class="hello"><p class="eyebrow">Semana · ${shortDate(v.dates[0])} – ${shortDate(v.dates[6])}</p><h2>Mi plan</h2>
    <p class="muted small">Lo ya comido queda fijo. Lo de hoy en adelante se puede sugerir, elegir y ajustar.</p></section>

  <section class="card">
    <p class="label">Coste de la semana</p>
    <div class="stats3">
      <div><b>${euro(v.eatenCost)}</b><small>hasta ahora</small></div>
      <div><b>${euro(v.plannedCost)}</b><small>lo que queda</small></div>
      <div class="${total > budget ? 'over' : ''}"><b>${euro(total)}</b><small>de ${euro(budget)}</small></div>
    </div>
    <p class="muted small">Coste de lo que se come, no de la compra. ${esc(MSG.budget())}</p>
  </section>

  ${sportsCard(ctx, v.dates)}

  <section class="card">
    <p class="label">Nutrientes de la semana <small>referencia × 7${v.extra.kcal ? ` + ${v.extra.kcal} kcal de deporte` : ''}</small></p>
    <p class="legend"><i></i> comido <i class="plan"></i> planeado</p>
    ${nutrientsBlock(v.eatenTotals, { days: 7, planned: v.plannedTotals, extra: v.extra })}
  </section>

  <div class="actions"><button class="primary" data-action="fill">Sugerir lo que falta</button>
    <button class="ghost" data-action="clear">Vaciar lo planeado</button></div>

  ${v.days.map(dayCard).join('')}`;
}

// Planifica de forma voraz: cada elección cuenta para la variedad y los nutrientes de los siguientes huecos.
function suggestFor(ctx, day, meal, avoid = []) {
  const v = weekView(ctx.state, iso());
  const projected = sumTotals([v.eatenTotals, v.plannedTotals]);
  const gaps = nutrientNeeds(projected, 7, 1).slice(0, 4).map((n) => n.key);
  const used = v.plannedDishes.map((d) => d.recipe.id);
  const recent = ctx.state.log.filter((e) => lastDays(3).includes(e.date) && e.recipeId).map((e) => e.recipeId);
  const reuse = [...new Set(v.plannedDishes.flatMap((d) => d.items.map((i) => i.food)))];
  const options = ctx.recommend(meal, { weekGroups: v.groups, gaps, recentRecipeIds: [...used, ...recent, ...avoid], reuse }, 10);
  const best = options.find((o) => !avoid.includes(o.recipe.id));
  if (best) (ctx.state.plan[day] ??= {})[meal] = { recipeId: best.recipe.id, custom: best.custom };
  return best;
}

export const actions = {
  ...sportActions,
  fill: async (ctx) => {
    const v = weekView(ctx.state, iso());
    let n = 0;
    for (const day of v.days.filter((d) => d.editable)) {
      for (const s of day.slots) if (MAIN.includes(s.meal) && !s.entries.length && !s.planned && suggestFor(ctx, day.date, s.meal)) n += 1;
    }
    await ctx.save(); ctx.render(); ctx.toast(n ? `${n} huecos rellenos. Cambia lo que quieras` : 'No quedaban huecos');
  },
  clear: async (ctx) => {
    if (!confirm('¿Vaciar lo planeado de esta semana? Lo comido no se toca.')) return;
    for (const day of weekView(ctx.state, iso()).days.filter((d) => d.editable)) delete ctx.state.plan[day.date];
    await ctx.save(); ctx.render();
  },
  suggest: async (ctx, el) => {
    if (!suggestFor(ctx, el.dataset.day, el.dataset.meal)) ctx.toast(MSG.noOptions());
    await ctx.save(); ctx.render();
  },
  choose: (ctx, el) => ctx.openPicker({ date: el.dataset.day, meal: el.dataset.meal }),
  swap: async (ctx, el) => {
    const { day, meal } = el.dataset;
    const current = ctx.state.plan[day][meal];
    delete ctx.state.plan[day][meal];
    if (!suggestFor(ctx, day, meal, [current.recipeId])) ctx.state.plan[day][meal] = current;
    await ctx.save(); ctx.render();
  },
  rm: async (ctx, el) => { delete ctx.state.plan[el.dataset.day][el.dataset.meal]; await ctx.save(); ctx.render(); },
  open: (ctx, el) => {
    const { day, meal } = el.dataset;
    const p = ctx.state.plan[day][meal];
    ctx.openRecipe(p.recipeId, { custom: structuredClone(p.custom ?? {}), planDate: day, planMeal: meal, meal });
  },
  log: (ctx, el) => ctx.go('log', { meal: el.dataset.meal, date: el.dataset.day }),
};
