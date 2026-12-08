import { MEALS } from '../data/recipes.js';
import { FOODS, GROUPS, GROUP_LABELS } from '../data/foods.js';
import { uid } from '../core/state.js';
import { esc, foodOptions } from './components.js';

const EMOJIS = ['🍽️', '🥗', '🍝', '🍳', '🐟', '🍗', '🥪', '🌯', '🍲', '🥔', '🍚', '🥣', '🍓', '🥑', '🍕', '🫘'];
const blank = () => ({ id: null, name: '', emoji: '🍽️', meals: ['comida', 'cena'], active: 5, total: 10, level: 1,
  ingredients: [{ food: 'huevo', grams: 110, optional: false }], steps: '' });

const form = (ctx) => (ctx.params.form ??= blank());
const $ = (s) => document.querySelector(s);

// Copia lo escrito en pantalla al borrador antes de re-renderizar.
function sync(ctx) {
  const f = form(ctx);
  if (!$('#rf-name')) return f;
  f.name = $('#rf-name').value;
  f.active = +$('#rf-active').value || 1;
  f.total = Math.max(f.active, +$('#rf-total').value || f.active);
  f.level = +$('#rf-level').value;
  f.steps = $('#rf-steps').value;
  f.meals = [...document.querySelectorAll('[name=rf-meal]:checked')].map((x) => x.value);
  f.ingredients = [...document.querySelectorAll('.rf-ing')].map((row) => ({
    food: row.querySelector('select').value,
    grams: +row.querySelector('input[type=number]').value || 0,
    optional: row.querySelector('input[type=checkbox]').checked,
  }));
  return f;
}

export function render(ctx) {
  const f = form(ctx);
  return `
  <h2>${f.id ? 'Editar receta' : 'Nueva receta'}</h2>
  <section class="card form">
    <label>Nombre <input id="rf-name" value="${esc(f.name)}" placeholder="Mis macarrones de los domingos"></label>
    <div class="emoji-pick">${EMOJIS.map((e) => `<button class="${e === f.emoji ? 'active' : ''}" data-action="emoji" data-e="${e}">${e}</button>`).join('')}</div>
    <div class="chips">${MEALS.map((m) => `<label class="chip"><input type="checkbox" name="rf-meal" value="${m.id}" ${f.meals.includes(m.id) ? 'checked' : ''}> ${m.emoji} ${m.label}</label>`).join('')}</div>
    <div class="row3">
      <label>Trabajo (min)<input id="rf-active" type="number" min="1" max="60" value="${f.active}"></label>
      <label>Total (min)<input id="rf-total" type="number" min="1" max="120" value="${f.total}"></label>
      <label>Dificultad<select id="rf-level">${[1, 2, 3].map((n) => `<option value="${n}" ${n === f.level ? 'selected' : ''}>${['', 'Muy fácil', 'Fácil', 'Media'][n]}</option>`).join('')}</select></label>
    </div>
  </section>

  <section class="card">
    <h3>Ingredientes <small>el primero es el protagonista</small></h3>
    ${f.ingredients.map((ing, i) => `<div class="rf-ing row">
      <select data-change="ing-food" data-i="${i}">${foodOptions(ing.food)}</select>
      <input type="number" min="1" value="${ing.grams}" aria-label="gramos"><small>g</small>
      <label class="small"><input type="checkbox" ${ing.optional ? 'checked' : ''}> opc.</label>
      <button class="ghost" data-action="rm-ing" data-i="${i}">✕</button></div>`).join('')}
    <div class="actions"><button data-action="add-ing">➕ Ingrediente</button>
      <button data-action="toggle-food">🆕 No está en la lista</button></div>
    ${ctx.params.newFood ? newFoodForm() : ''}
  </section>

  <section class="card form"><label>Pasos <small>(uno por línea)</small>
    <textarea id="rf-steps" rows="4" placeholder="Cuece la pasta.&#10;Mezcla con el tomate.">${esc(f.steps)}</textarea></label></section>
  <button class="primary big" data-action="save">💾 Guardar receta</button>
  <button class="ghost" data-action="cancel">Cancelar</button>`;
}

function newFoodForm() {
  return `<div class="card inset form">
    <h3>Nuevo ingrediente</h3>
    <label>Nombre <input id="nf-name" placeholder="Queso de cabra"></label>
    <label>Tipo <select id="nf-group">${GROUPS.map((g) => `<option value="${g}">${GROUP_LABELS[g]}</option>`).join('')}</select></label>
    <div class="row3">
      <label>Precio envase (€)<input id="nf-price" type="number" step="0.01" min="0" placeholder="2.50"></label>
      <label>Envase (g)<input id="nf-pack" type="number" min="1" placeholder="250"></label>
      <label>Ración típica (g)<input id="nf-unit" type="number" min="1" placeholder="50"></label>
    </div>
    <details><summary>Nutrientes por 100 g (de la etiqueta, opcional)</summary>
      <div class="row3">${[['kcal', 'kcal'], ['protein', 'Proteína g'], ['carbs', 'Hidratos g'], ['fat', 'Grasa g'], ['fiber', 'Fibra g']]
        .map(([k, l]) => `<label>${l}<input id="nf-${k}" type="number" step="0.1" min="0"></label>`).join('')}</div>
      <p class="muted small">Lo que dejes vacío cuenta como «desconocido», no como cero.</p></details>
    <button data-action="add-food">Añadir ingrediente</button></div>`;
}

export const actions = {
  emoji: (ctx, el) => { sync(ctx).emoji = el.dataset.e; ctx.render(); },
  'ing-food': (ctx, el) => {
    const f = sync(ctx);
    f.ingredients[+el.dataset.i].grams = FOODS[el.value].unit.grams;
    ctx.render();
  },
  'add-ing': (ctx) => { sync(ctx).ingredients.push({ food: 'tomate', grams: 120, optional: true }); ctx.render(); },
  'rm-ing': (ctx, el) => { sync(ctx).ingredients.splice(+el.dataset.i, 1); ctx.render(); },
  'toggle-food': (ctx) => { sync(ctx); ctx.params.newFood = !ctx.params.newFood; ctx.render(); },
  'add-food': async (ctx) => {
    const f = sync(ctx);
    const name = $('#nf-name').value.trim();
    if (!name) return ctx.toast('Ponle nombre al ingrediente');
    const pack = +$('#nf-pack').value || 500;
    const num = (id) => ($(id).value === '' ? null : +$(id).value);
    const food = {
      id: `u_${uid()}`, name, group: $('#nf-group').value, unitName: 'ración', unitGrams: +$('#nf-unit').value || 100,
      pricePerKg: ((+$('#nf-price').value || 0) / pack) * 1000, packGrams: pack,
      per100: Object.fromEntries(['kcal', 'protein', 'carbs', 'fat', 'fiber'].map((k) => [k, num(`#nf-${k}`)])),
    };
    ctx.state.customFoods.push(food);
    await ctx.saveCatalog();
    f.ingredients.push({ food: food.id, grams: food.unitGrams, optional: false });
    ctx.params.newFood = false;
    ctx.render(); ctx.toast(`«${name}» añadido 🆕`);
  },
  cancel: (ctx) => ctx.go('recipes'),
  save: async (ctx) => {
    const f = sync(ctx);
    if (!f.name.trim()) return ctx.toast('Ponle un nombre a la receta');
    if (!f.ingredients.length) return ctx.toast('Añade al menos un ingrediente');
    if (!f.meals.length) return ctx.toast('Elige cuándo se come');
    const recipe = {
      id: f.id ?? `mine_${uid()}`, name: f.name.trim(), emoji: f.emoji, meals: f.meals,
      active: f.active, total: f.total, level: f.level,
      ingredients: f.ingredients.filter((i) => i.grams > 0).map((i) => ({ ...i, alts: [] })),
      steps: f.steps.split('\n').map((s) => s.trim()).filter(Boolean),
    };
    if (!recipe.steps.length) recipe.steps = ['A tu manera 😉'];
    const list = ctx.state.customRecipes;
    const idx = list.findIndex((r) => r.id === recipe.id);
    if (idx >= 0) list[idx] = recipe; else list.push(recipe);
    delete ctx.state.recipeCustom[recipe.id];
    await ctx.saveCatalog();
    ctx.celebrate(`👩‍🍳 ¡Receta guardada, ${ctx.state.settings.name}!`);
    ctx.go('recipes', { filter: 'mine' });
  },
};
