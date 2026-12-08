// Reto: semanas buenas (de lunes a domingo) que se canjean por una cena o comida.
import { addDays } from './state.js';
import { groupCounts } from './nutrition.js';
import { WEEKLY_GROUP_GOALS } from '../data/references.js';

export function mondayOf(isoDate) {
  const dow = (new Date(`${isoDate}T12:00:00`).getDay() + 6) % 7;
  return addDays(isoDate, -dow);
}

export function evaluateWeek(log, monday, rules) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const entries = log.filter((e) => days.includes(e.date));
  const perDay = days.map((d) => entries.filter((e) => e.date === d).length);
  const counts = groupCounts(entries);
  const checks = [
    { id: 'days', label: `Días con ${rules.mealsPerDay}+ comidas`, value: perDay.filter((n) => n >= rules.mealsPerDay).length, goal: rules.days },
    ...Object.entries(rules.groups).map(([g, goal]) => ({ id: g, label: WEEKLY_GROUP_GOALS[g]?.label ?? g, value: counts[g] ?? 0, goal })),
  ].map((c) => ({ ...c, ok: c.value >= c.goal }));
  return { monday, checks, good: checks.every((c) => c.ok) };
}

/** Las semanas buenas se acumulan (no hace falta que sean seguidas) y nunca se pierden. */
export function rewardStatus(state, reward, today) {
  const current = mondayOf(today);
  const first = state.log.length ? mondayOf(state.log.map((e) => e.date).sort()[0]) : current;
  const weeks = [];
  for (let m = first; m <= current; m = addDays(m, 7)) weeks.push(evaluateWeek(state.log, m, reward.rules));
  const good = weeks.filter((w) => w.good).length;
  const earned = Math.floor(good / reward.weeksNeeded);
  return {
    weeks, current: weeks[weeks.length - 1], good, earned,
    available: Math.max(0, earned - (state.rewardsRedeemed?.length ?? 0)),
    towardsNext: good % reward.weeksNeeded,
  };
}
