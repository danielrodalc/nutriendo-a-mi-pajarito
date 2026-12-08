// Catálogo vivo: recetas y alimentos de la app + los que añade Moi, con sus precios de súper.
import { FOODS, NUTRIENT_KEYS } from '../data/foods.js';
import { RECIPES } from '../data/recipes.js';

const DEFAULT_PRICES = Object.fromEntries(Object.values(FOODS).map((f) => [f.id, { pricePerKg: f.pricePerKg, packGrams: f.packGrams }]));
let mine = [];

export function makeFood(f) {
  return {
    id: f.id, name: f.name, aliases: [f.name.toLowerCase()], group: f.group,
    unit: { name: f.unitName || 'ración', grams: +f.unitGrams || 100 },
    pricePerKg: +f.pricePerKg || 0, packGrams: +f.packGrams || 500,
    per100: Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, f.per100?.[k] ?? null])),
    source: 'Añadido por ti (valores de la etiqueta)', mine: true,
  };
}

/** Aplica los datos de Moi sobre el catálogo base. Idempotente: se puede llamar tras cada cambio. */
export function applyUserData({ customFoods = [], customRecipes = [], prices = {} } = {}) {
  for (const id of Object.keys(FOODS)) if (FOODS[id].mine) delete FOODS[id];
  for (const f of customFoods) FOODS[f.id] = makeFood(f);
  for (const [id, d] of Object.entries(DEFAULT_PRICES)) Object.assign(FOODS[id], d, prices[id] ?? {});
  mine = customRecipes.filter((r) => r.ingredients.every((i) => FOODS[i.food])).map((r) => ({ ...r, mine: true }));
}

export const allRecipes = () => [...RECIPES, ...mine];
export const findRecipe = (id) => allRecipes().find((r) => r.id === id);
export const isPriceEdited = (id, prices) => !!prices[id];
export const defaultPrice = (id) => DEFAULT_PRICES[id];
