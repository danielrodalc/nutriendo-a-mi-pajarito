import { NUTRIENTS, WEEKLY_GROUP_GOALS } from '../data/references.js';
import { BADGES, REWARD, PERSONAL } from '../personal/config.js';
import { lastDays } from '../core/state.js';
import { bar, dayName, esc } from './components.js';

export function render(ctx) {
  const dates = lastDays(7);
  const s = ctx.weekSummary(dates);
  const photo = ctx.photoUrl();
  return `
  <h2>Cómo va el nido <small>últimos 7 días</small></h2>
  ${photo ? `<img class="hero" src="${photo}" alt="">` : ''}
  <div class="card stats">
    <div><b>${s.loggedDays.length}</b><small>días con algo apuntado</small></div>
    <div><b>${s.fullDays.length}</b><small>días completos</small></div>
    <div><b>${dates.reduce((n, d) => n + s.byDay[d].length, 0)}</b><small>apuntes</small></div>
  </div>
  <div class="week-dots">${dates.map((d) => `<span class="${s.fullDays.includes(d) ? 'full' : s.byDay[d].length ? 'some' : ''}" title="${dayName(d)}">${dayName(d).slice(0, 2)}</span>`).join('')}</div>

  ${rewardSection(ctx)}

  <section class="card"><h3>Variedad semanal <small>raciones apuntadas</small></h3>
    ${Object.entries(WEEKLY_GROUP_GOALS).map(([g, goal]) => bar(goal.label, s.groups[g], goal.perWeek, `${s.groups[g]} / ${goal.perWeek}`)).join('')}
  </section>

  <section class="card"><h3>Nutrientes <small>media de días completos vs referencia orientativa</small></h3>
    ${s.fullDays.length ? Object.entries(NUTRIENTS).filter(([, n]) => n.ref).map(([k, n]) => bar(n.label, s.avg[k], n.ref, `${Math.round(s.avg[k])} / ${n.ref} ${n.unit}`)).join('')
      : '<p class="muted">Marca «Hoy lo he apuntado todo» algún día y aquí verás medias. Un día a medias no cuenta, para no asustarte con faltas que no son reales 🐦</p>'}
    <p class="muted small">Referencias EFSA para mujer adulta sana. Son orientativas, no un diagnóstico. Si te notas cansada o comes muy poco a menudo, mejor hablarlo con un profesional sanitario.</p>
  </section>

  <section class="card"><h3>Logros <small>se ganan y no se pierden</small></h3>
    <div class="badges">${BADGES.map((b) => `<span class="badge ${b.test(ctx.state) ? 'got' : ''}"><i>${b.emoji}</i>${b.label}</span>`).join('')}</div>
  </section>`;
}

function rewardSection(ctx) {
  const rw = ctx.reward();
  const redeemed = ctx.state.rewardsRedeemed;
  return `<section class="card reward ${rw.available ? 'won' : ''}">
    <h3>🎟 Premio: ${esc(REWARD.prize)}</h3>
    ${rw.available ? `<div class="voucher"><p>🎉 <b>¡${esc(ctx.state.settings.name)}, lo has conseguido!</b><br>Vale por ${esc(REWARD.prize)}</p>
      <div class="actions"><button class="primary" data-action="redeem" data-choice="cena">🌙 Quiero cena</button>
      <button class="primary" data-action="redeem" data-choice="comida">☀️ Quiero comida</button></div></div>` : ''}
    <p>Cada <b>${REWARD.weeksNeeded} semanas buenas</b> (no hace falta que sean seguidas) ganas un vale. Llevas <b>${rw.towardsNext}/${REWARD.weeksNeeded}</b>.</p>
    <p class="muted small">Una semana (de lunes a domingo) es buena si consigues todo esto:</p>
    <div class="checks">${rw.current.checks.map((c) => `<span class="${c.ok ? 'ok' : ''}">${c.ok ? '✅' : '⬜'} ${esc(c.label)}: ${c.value}/${c.goal}</span>`).join('')}</div>
    <div class="week-dots history">${rw.weeks.slice(-8).map((w) => `<span class="${w.good ? 'full' : ''}" title="Semana del ${w.monday}">${w.good ? '🌟' : '·'}</span>`).join('')}</div>
    ${redeemed.length ? `<p class="muted small">Vales canjeados: ${redeemed.map((r) => `${r.choice === 'cena' ? '🌙' : '☀️'} ${new Date(r.at).toLocaleDateString('es-ES')}`).join(', ')}</p>` : ''}
  </section>`;
}

export const actions = {
  redeem: async (ctx, el) => {
    const choice = el.dataset.choice;
    ctx.state.rewardsRedeemed.push({ at: Date.now(), choice });
    await ctx.save();
    const text = `🎟 ¡${ctx.state.settings.name} ha ganado una ${choice} contigo! ${REWARD.weeksNeeded} semanas buenas en «${PERSONAL.appName}» 🐦💛 ¿Cuándo vamos?`;
    ctx.celebrate(`🎉 ¡A disfrutar esa ${choice}!`, 3500);
    if (navigator.share) await navigator.share({ text }).catch(() => {});
    else { await navigator.clipboard?.writeText(text); ctx.toast('Mensaje copiado: ¡mándaselo! 💌'); }
    ctx.render();
  },
};
