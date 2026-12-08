import { FOODS } from '../data/foods.js';
import { MEALS } from '../data/recipes.js';
import { parseMealText } from '../core/parser.js';
import { sumItems } from '../core/nutrition.js';
import { esc, foodOptions } from './components.js';
import { mealByHour } from './today.js';

function draft(ctx) {
  if (!ctx.params.draft) {
    const text = ctx.params.text ?? '';
    ctx.params.draft = { text, meal: ctx.params.meal ?? mealByHour(), ...(text ? parseMealText(text) : { items: [], unknown: [] }) };
  }
  return ctx.params.draft;
}

const amount = (item) => {
  const u = FOODS[item.food].unit;
  const n = Math.round((item.grams / u.grams) * 10) / 10;
  return `${n} ${u.name}${n === 1 ? '' : 's'} <small>(${Math.round(item.grams)} g)</small>`;
};

export function render(ctx) {
  const d = draft(ctx);
  const { totals } = d.items.length ? sumItems(d.items) : { totals: null };
  return `
  <h2>Apuntar lo que has comido</h2>
  <section class="card">
    <textarea id="text" rows="2" placeholder="Ej.: pasta con tomate y queso, una mandarina">${esc(d.text)}</textarea>
    <div class="row"><select id="meal">${MEALS.map((m) => `<option value="${m.id}" ${m.id === d.meal ? 'selected' : ''}>${m.emoji} ${m.label}</option>`).join('')}</select>
      <button data-action="parse">🔎 Entender</button></div>
  </section>

  ${d.unknown.length ? `<div class="nudge">No reconozco: <b>${d.unknown.map(esc).join(', ')}</b>. Añádelo abajo eligiendo el alimento más parecido, o ignóralo.</div>` : ''}

  <section class="card">
    <h3>Confirma cantidades <small>aproximadas, sin agobios</small></h3>
    ${d.items.length ? `<ul class="items">${d.items.map((it, i) => `<li>
      <span>${esc(FOODS[it.food].name)}${it.confident === false ? ' <span class="warn" title="Cantidad supuesta">?</span>' : ''}</span>
      <span class="qty"><button data-action="less" data-i="${i}">−</button>${amount(it)}<button data-action="more" data-i="${i}">+</button></span>
      <button class="ghost" data-action="rm" data-i="${i}">✕</button></li>`).join('')}</ul>` : '<p class="muted">Aún no hay alimentos.</p>'}
    <div class="row"><select id="add">${foodOptions()}</select><button data-action="add">Añadir</button></div>
    ${totals ? `<p class="muted">≈ ${Math.round(totals.kcal)} kcal · ${Math.round(totals.protein)} g proteína · ${Math.round(totals.fiber)} g fibra</p>` : ''}
  </section>
  <button class="primary big" data-action="save" ${d.items.length ? '' : 'disabled'}>✔ Guardar</button>`;
}

const syncDom = (ctx) => {
  const d = draft(ctx);
  d.text = document.querySelector('#text')?.value ?? d.text;
  d.meal = document.querySelector('#meal')?.value ?? d.meal;
};

const step = (ctx, el, dir) => {
  syncDom(ctx);
  const it = draft(ctx).items[el.dataset.i];
  const u = FOODS[it.food].unit.grams;
  it.grams = Math.max(u / 2, it.grams + (dir * u) / 2);
  it.confident = true;
  ctx.render();
};

export const actions = {
  parse: (ctx) => {
    const text = document.querySelector('#text').value;
    ctx.params.draft = { text, meal: document.querySelector('#meal').value, ...parseMealText(text) };
    ctx.render();
  },
  less: (ctx, el) => step(ctx, el, -1),
  more: (ctx, el) => step(ctx, el, 1),
  rm: (ctx, el) => { syncDom(ctx); draft(ctx).items.splice(+el.dataset.i, 1); ctx.render(); },
  add: (ctx) => {
    syncDom(ctx);
    const food = document.querySelector('#add').value;
    draft(ctx).items.push({ food, grams: FOODS[food].unit.grams, confident: true });
    ctx.render();
  },
  save: async (ctx) => {
    const d = draft(ctx);
    const text = document.querySelector('#text').value.trim();
    const label = text || d.items.map((i) => FOODS[i.food].name).join(' + ');
    await ctx.addEntry({ meal: document.querySelector('#meal').value, label, items: d.items.map(({ food, grams }) => ({ food, grams })) });
    ctx.go('today');
  },
};
