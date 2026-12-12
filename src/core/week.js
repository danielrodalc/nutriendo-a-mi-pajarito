// Semana de lunes a domingo: lo comido es fijo y lo planeado (de hoy en adelante) se puede cambiar.
import { addDays, iso } from './state.js';
import { mondayOf } from './rewards.js';
import { findRecipe } from './catalog.js';
import { buildDish } from './recommender.js';
import { sumTotals, itemsCost, groupCounts } from './nutrition.js';
import { MEALS } from '../data/recipes.js';
import { NUTRIENTS, MICROS, WEEKLY_GROUP_GOALS } from '../data/references.js';
import { extraRefs, sportsKcal } from './targets.js';

export const weekDates = (today = iso()) => Array.from({ length: 7 }, (_, i) => addDays(mondayOf(today), i));
const round2 = (v) => Math.round(v * 100) / 100;

export function weekView(state, today = iso()) {
  const dates = weekDates(today);
  const days = dates.map((date) => {
    const status = date < today ? 'past' : date === today ? 'today' : 'future';
    const closed = !!state.completeDays?.[date];
    const editable = status === 'future' || (status === 'today' && !closed);
    const slots = MEALS.map((m) => {
      const entries = state.log.filter((e) => e.date === date && e.meal === m.id);
      const p = state.plan?.[date]?.[m.id];
      const recipe = p && findRecipe(p.recipeId);
      const planned = editable && !entries.length && recipe ? buildDish(recipe, p.custom ?? {}) : null;
      return { meal: m.id, entries, planned, fixed: entries.length > 0 || !editable };
    });
    const entries = slots.flatMap((s) => s.entries);
    const planned = slots.filter((s) => s.planned).map((s) => s.planned);
    return {
      date, status, closed, editable, slots,
      eatenTotals: sumTotals(entries.map((e) => e.totals)),
      plannedTotals: sumTotals(planned.map((d) => d.totals)),
      eatenCost: round2(entries.reduce((a, e) => a + itemsCost(e.items ?? []), 0)),
      plannedCost: round2(planned.reduce((a, d) => a + d.cost, 0)),
      extra: extraRefs(sportsKcal(state.sports, [date])),
    };
  });
  const entries = days.flatMap((d) => d.slots.flatMap((s) => s.entries));
  const plannedDishes = days.flatMap((d) => d.slots.filter((s) => s.planned).map((s) => s.planned));
  const eatenGroups = groupCounts(entries);
  const groups = { ...eatenGroups };
  for (const dish of plannedDishes) for (const g of dish.groups) if (g in groups) groups[g] += 1;
  return {
    dates, days, plannedDishes, eatenGroups, groups,
    eatenTotals: sumTotals(days.map((d) => d.eatenTotals)),
    plannedTotals: sumTotals(days.map((d) => d.plannedTotals)),
    eatenCost: round2(days.reduce((a, d) => a + d.eatenCost, 0)),
    plannedCost: round2(days.reduce((a, d) => a + d.plannedCost, 0)),
    extra: extraRefs(sportsKcal(state.sports, dates)),
  };
}

/** Cómo va un día (comido + planeado en otros huecos) para ver el efecto de un plato en el hueco «meal». */
export function dayPicture(state, date, meal, today = iso()) {
  const day = weekView(state, today).days.find((d) => d.date === date);
  if (!day) return null;
  const others = day.slots.filter((s) => s.planned && s.meal !== meal).map((s) => s.planned.totals);
  return { totals: sumTotals([day.eatenTotals, ...others]), extra: day.extra };
}

/** Nutrientes importantes (proteína, fibra y micros clave) por debajo de lo esperado, de más a menos urgente. */
export function nutrientNeeds(totals, ref = 1, threshold = 0.8) {
  return ['protein', 'fiber', ...MICROS].filter((k) => NUTRIENTS[k].core !== false)
    .map((k) => [k, (totals[k] ?? 0) / (NUTRIENTS[k].ref * ref)])
    .filter(([, pct]) => pct < threshold)
    .sort((a, b) => a[1] - b[1])
    .map(([k, pct]) => ({ key: k, pct: Math.round(pct * 100) }));
}

/** Grupos que van por detrás del ritmo semanal (fraction = parte de la semana que ya ha pasado). */
export function groupNeeds(groups, fraction = 1) {
  return Object.entries(WEEKLY_GROUP_GOALS)
    .map(([g, goal]) => ({ group: g, label: goal.label, tip: goal.tip, have: groups[g] ?? 0, goal: goal.perWeek, expected: Math.ceil(goal.perWeek * fraction) }))
    .filter((x) => x.have < x.expected * 0.8)
    .sort((a, b) => a.have / a.goal - b.have / b.goal);
}
