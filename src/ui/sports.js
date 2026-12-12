import { SPORTS } from '../data/sports.js';
import { iso, uid } from '../core/state.js';
import { sportKcal } from '../core/targets.js';
import { dayName, esc } from './components.js';

const sportOf = (id) => SPORTS.find((s) => s.id === id);

/** Deporte hecho o planeado en esas fechas. Con varias fechas se puede elegir el día. */
export function sportsCard(ctx, dates) {
  const list = ctx.state.sports.filter((s) => dates.includes(s.date)).sort((a, b) => a.date.localeCompare(b.date));
  const total = list.reduce((a, s) => a + s.kcal, 0);
  const today = iso();
  return `<section class="card sports">
    <h3>Deporte <small>suma calorías extra a tu referencia</small></h3>
    ${list.length ? `<ul class="rows">${list.map((s) => `<li>
      <span class="grow">${sportOf(s.sport).emoji} ${sportOf(s.sport).label}
        <small class="block">${dates.length > 1 ? `${dayName(s.date)} · ` : ''}${s.minutes} min</small></span>
      <span class="muted small">+${s.kcal} kcal</span>
      <button class="ghost icon" data-action="del-sport" data-id="${s.id}" aria-label="Quitar">✕</button></li>`).join('')}</ul>
      <p class="small"><b>+${total} kcal</b> extra${dates.length > 1 ? ' esta semana' : ' hoy'}, ya sumadas a la referencia.</p>` : ''}
    <div class="row wrap">
      ${dates.length > 1 ? `<select id="sport-day" aria-label="Día">${dates.map((d) => `<option value="${d}" ${d === today ? 'selected' : ''}>${esc(dayName(d))}</option>`).join('')}</select>` : ''}
      <select id="sport-kind" aria-label="Deporte">${SPORTS.map((s) => `<option value="${s.id}">${s.emoji} ${s.label}</option>`).join('')}</select>
      <input id="sport-min" class="mini" type="number" min="5" step="5" value="30" inputmode="numeric" aria-label="Minutos"><span class="muted small">min</span>
      <button data-action="add-sport">Añadir</button>
    </div>
  </section>`;
}

export const sportActions = {
  'add-sport': async (ctx) => {
    const minutes = Math.max(5, Math.round(+document.querySelector('#sport-min').value || 0));
    const sport = document.querySelector('#sport-kind').value;
    const date = document.querySelector('#sport-day')?.value ?? iso();
    const kcal = sportKcal(ctx.state.settings.weight, sport, minutes);
    ctx.state.sports.push({ id: uid(), date, sport, minutes, kcal });
    await ctx.save(); ctx.render(); ctx.toast(`+${kcal} kcal extra 💪`);
  },
  'del-sport': async (ctx, el) => {
    ctx.state.sports = ctx.state.sports.filter((s) => s.id !== el.dataset.id);
    await ctx.save(); ctx.render();
  },
};
