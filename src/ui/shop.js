import { FOODS } from '../data/foods.js';
import { PERSONAL, MSG } from '../personal/config.js';
import { iso } from '../core/state.js';
import { shoppingList } from '../core/shopping.js';
import { normalize } from '../core/parser.js';
import { esc, euro } from './components.js';
import { weekView } from '../core/week.js';

const listFor = (ctx) => shoppingList(weekView(ctx.state, iso()).plannedDishes, ctx.state.pantry);

export function render(ctx) {
  const list = listFor(ctx);
  const pantryNames = ctx.state.pantry;
  return `
  <section class="hello"><p class="eyebrow">Lo planeado hasta el domingo</p><h2>Lista de la compra</h2>
    <p class="muted small">${esc(MSG.shop())}</p></section>
  ${list.lines.length ? `
  <div class="card budget ${list.buyCost > ctx.state.settings.budget ? 'over' : ''}">Total estimado: <b>${euro(list.buyCost)}</b> · presupuesto ${euro(ctx.state.settings.budget)}
    <small class="block">Precios orientativos: ajústalos a lo que pagas en el Eroski o el Mercadona.</small></div>
  <ul class="shop">${list.lines.map((l) => `<li class="${ctx.state.bought.includes(l.food) ? 'done' : ''}">
    <label><input type="checkbox" data-change="bought" data-food="${l.food}" ${ctx.state.bought.includes(l.food) ? 'checked' : ''}>
      <span>${esc(l.name)}</span></label>
    <small>${l.packs} × ${l.packGrams} g · ${euro(l.buyCost)}</small>
    <button class="ghost" data-action="have" data-food="${l.food}" title="Ya lo tengo">🏠</button></li>`).join('')}</ul>
  <div class="actions"><button class="primary" data-action="share">Compartir lista</button>
    <button data-action="stock">Comprado → a la despensa</button></div>`
    : '<p class="muted">Planifica algunas comidas en «Semana» y aquí aparecerá lo que tienes que comprar.</p>'}
  ${pantryNames.length ? `<h3>En casa</h3><div class="chips">${pantryNames.map((f) => `<button class="chip" data-action="unhave" data-food="${f}">${esc(FOODS[f]?.name ?? f)} ✕</button>`).join('')}</div>
    <p class="muted small">Toca para quitar cuando se acabe.</p>` : ''}
  ${priceEditor(ctx, list)}`;
}

function priceEditor(ctx, list) {
  const inList = new Set(list.lines.map((l) => l.food));
  const foods = Object.values(FOODS).sort((a, b) => (inList.has(b.id) - inList.has(a.id)) || a.name.localeCompare(b.name));
  return `<details class="card prices-box" ${ctx.params.pricesOpen ? 'open' : ''}>
    <summary>Precios de mi súper (Eroski, Mercadona…)</summary>
    <p class="muted small">Pon lo que pagas por el envase que compras. Lo de tu lista sale primero.</p>
    <input id="price-search" type="search" placeholder="Buscar alimento…">
    <ul class="prices">${foods.map((f) => {
      const edited = !!ctx.state.prices[f.id] || f.mine;
      return `<li data-food="${f.id}" data-text="${esc(normalize(f.name))}" class="${edited ? 'edited' : ''}">
        <span>${inList.has(f.id) ? '🛒 ' : ''}${esc(f.name)}</span>
        <span class="price-inputs"><input type="number" step="0.01" min="0" data-change="price" value="${((f.pricePerKg * f.packGrams) / 1000).toFixed(2)}" aria-label="Precio €">€ /
        <input type="number" min="1" data-change="price" value="${f.packGrams}" aria-label="Gramos del envase">g</span>
        ${ctx.state.prices[f.id] ? `<button class="ghost" data-action="reset-price" data-food="${f.id}" title="Precio original">↺</button>` : ''}</li>`;
    }).join('')}</ul></details>`;
}

export function mounted(ctx) {
  const box = document.querySelector('.prices-box');
  box?.addEventListener('toggle', () => { ctx.params.pricesOpen = box.open; });
  const input = document.querySelector('#price-search');
  input?.addEventListener('input', () => {
    const q = normalize(input.value);
    document.querySelectorAll('.prices li').forEach((li) => { li.hidden = !!q && !li.dataset.text.includes(q); });
  });
}

export const actions = {
  price: async (ctx, el) => {
    const li = el.closest('li');
    const [priceEl, gramsEl] = li.querySelectorAll('input');
    const price = +priceEl.value, grams = +gramsEl.value;
    if (!(price >= 0) || !(grams > 0)) return ctx.toast('Revisa el precio y los gramos');
    const id = li.dataset.food;
    const value = { pricePerKg: (price / grams) * 1000, packGrams: grams };
    const mine = ctx.state.customFoods.find((f) => f.id === id);
    if (mine) Object.assign(mine, value); else ctx.state.prices[id] = value;
    await ctx.saveCatalog(); ctx.render(); ctx.toast('Precio guardado 💶');
  },
  'reset-price': async (ctx, el) => { delete ctx.state.prices[el.dataset.food]; await ctx.saveCatalog(); ctx.render(); },
  bought: async (ctx, el) => {
    const b = ctx.state.bought, f = el.dataset.food;
    el.checked ? b.push(f) : b.splice(b.indexOf(f), 1);
    await ctx.save(); ctx.render();
  },
  have: async (ctx, el) => { ctx.state.pantry.push(el.dataset.food); await ctx.save(); ctx.render(); },
  unhave: async (ctx, el) => { ctx.state.pantry = ctx.state.pantry.filter((f) => f !== el.dataset.food); await ctx.save(); ctx.render(); },
  stock: async (ctx) => {
    ctx.state.pantry = [...new Set([...ctx.state.pantry, ...ctx.state.bought])];
    ctx.state.bought = [];
    await ctx.save(); ctx.render(); ctx.toast('Despensa actualizada 🏠');
  },
  share: async (ctx) => {
    const list = listFor(ctx);
    const text = `🛒 Compra de ${PERSONAL.nickname} (rumbo al Mercadona… o al Eroski)\n${list.lines.map((l) => `- ${l.name} (${l.packs} × ${l.packGrams} g)`).join('\n')}\nTotal ≈ ${euro(list.buyCost)}`;
    if (navigator.share) await navigator.share({ text }).catch(() => {});
    else { await navigator.clipboard.writeText(text); ctx.toast('Lista copiada 📋'); }
  },
};
