import { MEALS } from '../data/recipes.js';
import { SPORTS } from '../data/sports.js';
import { iso } from '../core/state.js';
import { dayReport, monthCells, streaks } from '../core/history.js';
import { esc, nutrientsBlock } from './components.js';

const MONTH_NAMES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const longDate = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
const STATUS_TEXT = { met: 'Día cumplido ✓', partial: 'A medias', empty: 'Nada apuntado' };

function detail(state, date) {
  const r = dayReport(state, date);
  const sports = r.sports.map((s) => { const sp = SPORTS.find((x) => x.id === s.sport); return `${sp.emoji} ${sp.label} ${s.minutes} min (+${s.kcal} kcal)`; });
  return `<section class="card">
    <p class="eyebrow">${esc(longDate(date))}</p>
    <h3>${STATUS_TEXT[r.status]}${r.closed ? ' · cerrado 🔒' : ''}</h3>
    ${r.entries.length ? `<p class="muted small">Energía ${r.kcalPct}% · Proteína ${r.proteinPct}% de lo recomendado (cumple con el 80% de ambas).</p>
      ${MEALS.map((m) => {
        const es = r.entries.filter((e) => e.meal === m.id);
        return es.length ? `<p class="small"><b>${m.label}:</b> ${es.map((e) => `${esc(e.label)} <span class="muted">(${Math.round(e.totals.kcal)} kcal)</span>`).join(' · ')}</p>` : '';
      }).join('')}` : ''}
    ${sports.length ? `<p class="small">${sports.map(esc).join(' · ')}</p>` : ''}
    ${r.entries.length ? nutrientsBlock(r.totals, { extra: r.extra }) : ''}
  </section>`;
}

export function render(ctx) {
  const today = iso();
  const now = new Date();
  const { y = now.getFullYear(), m = now.getMonth(), sel = today } = ctx.params;
  const cells = monthCells(ctx.state, y, m);
  const days = cells.filter(Boolean);
  const met = days.filter((d) => d.status === 'met').length;
  const { current, best } = streaks(ctx.state, today);
  const isCurrent = y === now.getFullYear() && m === now.getMonth();
  return `
  <section class="hello"><p class="eyebrow">Historial</p><h2>Calendario</h2></section>

  <div class="card stats">
    <div><b>${met}</b><small>días cumplidos este mes</small></div>
    <div><b>${current}</b><small>racha actual</small></div>
    <div><b>${best}</b><small>mejor racha</small></div>
  </div>

  <div class="cal-nav"><button class="ghost" data-action="prev" aria-label="Mes anterior">‹</button>
    <h3>${MONTH_NAMES[m]} ${y}</h3>
    <button class="ghost" data-action="next" aria-label="Mes siguiente" ${isCurrent ? 'disabled' : ''}>›</button></div>
  <div class="cal">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => `<span class="cal-h">${d}</span>`).join('')}
    ${cells.map((c) => (c ? `<button class="${c.status} ${c.date === today ? 'today' : ''} ${c.date === sel ? 'sel' : ''}" data-action="select" data-date="${c.date}"
      aria-label="${esc(longDate(c.date))}: ${STATUS_TEXT[c.status]}">${+c.date.slice(8)}${c.sports.length ? '<i></i>' : ''}</button>` : '<span></span>')).join('')}</div>
  <p class="legend"><span class="dot met"></span> cumplido <span class="dot partial"></span> a medias <i class="sport-dot"></i> deporte</p>

  ${detail(ctx.state, sel)}`;
}

const shift = (ctx, by) => {
  const d = new Date(ctx.params.y ?? new Date().getFullYear(), (ctx.params.m ?? new Date().getMonth()) + by, 1);
  ctx.go('calendar', { y: d.getFullYear(), m: d.getMonth(), sel: ctx.params.sel });
};

export const actions = {
  prev: (ctx) => shift(ctx, -1),
  next: (ctx) => shift(ctx, 1),
  select: (ctx, el) => { ctx.params.sel = el.dataset.date; ctx.render(); },
};
