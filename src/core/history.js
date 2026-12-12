// Historial día a día: qué se comió, si «cumplió» y rachas.
import { addDays, iso } from './state.js';
import { sumTotals } from './nutrition.js';
import { extraRefs } from './targets.js';
import { NUTRIENTS } from '../data/references.js';

// Un día se cumple si cubre al menos el 80 % de la energía y de la proteína (con el extra del deporte).
export const MET_SHARE = 0.8;

export function dayReport(state, date) {
  const entries = state.log.filter((e) => e.date === date);
  const sports = (state.sports ?? []).filter((s) => s.date === date);
  const totals = sumTotals(entries.map((e) => e.totals));
  const extra = extraRefs(sports.reduce((a, s) => a + s.kcal, 0));
  const share = (k) => totals[k] / (NUTRIENTS[k].ref + (extra[k] ?? 0));
  const met = share('kcal') >= MET_SHARE && share('protein') >= MET_SHARE;
  return {
    date, entries, sports, totals, extra, closed: !!state.completeDays?.[date],
    kcalPct: Math.round(100 * share('kcal')), proteinPct: Math.round(100 * share('protein')),
    status: met ? 'met' : entries.length ? 'partial' : 'empty',
  };
}

/** Celdas de un mes (lunes primero). `month` va de 0 a 11. Los huecos iniciales son null. */
export function monthCells(state, year, month) {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  return [
    ...Array(lead).fill(null),
    ...Array.from({ length: count }, (_, i) => dayReport(state, iso(new Date(year, month, i + 1, 12)))),
  ];
}

/** Racha actual (hoy en curso no la rompe) y mejor racha de días cumplidos. */
export function streaks(state, today = iso()) {
  if (!state.log.length) return { current: 0, best: 0 };
  let day = state.log.reduce((min, e) => (e.date < min ? e.date : min), today);
  let run = 0, best = 0;
  for (; day <= today; day = addDays(day, 1)) {
    if (dayReport(state, day).status === 'met') best = Math.max(best, ++run);
    else if (day !== today) run = 0;
  }
  return { current: run, best };
}
