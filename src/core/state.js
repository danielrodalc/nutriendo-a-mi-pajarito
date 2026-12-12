import * as store from './store.js';

export const DEFAULT_STATE = {
  schema: store.SCHEMA_VERSION,
  settings: { name: 'Moi', budget: 50, maxTotal: 30, excluded: [], favorites: [],   humor: true, age: 30, weight: 60, reminderTimes: ['10:00', '14:30', '21:30'] },
  log: [],            // { id, date, meal, label, recipeId?, items, totals, partial, groups, at }
  sports: [],         // { id, date, sport, minutes, kcal } -> deporte hecho o planeado (kcal = extra sobre el reposo)
  completeDays: {},   // { 'YYYY-MM-DD': true } -> días cerrados («Cerrar día»: lo apuntó todo)
  plan: {},           // { 'YYYY-MM-DD': { comida: { recipeId, custom: { removed, swaps, grams } } } }
  ratings: {},        // { recipeId: 1..5 } -> nota de Moi
  pantry: ['aceite'], // foodIds que tiene en casa (el aceite se presupone: una botella dura meses)
  bought: [],         // foodIds marcados en la lista de la compra
  recipeCustom: {},   // { recipeId: { removed: [idx], swaps: { idx: foodId } } } -> sus cambios recordados
  customRecipes: [],  // recetas creadas por Moi
  customFoods: [],    // alimentos creados por Moi
  prices: {},         // { foodId: { pricePerKg, packGrams } } -> precios de su súper
  rewardsRedeemed: [], // { at, choice }
};

export const iso = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const addDays = (isoDate, n) => { const d = new Date(`${isoDate}T12:00:00`); d.setDate(d.getDate() + n); return iso(d); };
export const lastDays = (n, from = iso()) => Array.from({ length: n }, (_, i) => addDays(from, i - n + 1));
export const nextDays = (n, from = iso()) => Array.from({ length: n }, (_, i) => addDays(from, i));
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

// Mezcla en profundidad con los valores por defecto (sirve como migración suave entre versiones).
export function migrate(data) {
  const s = { ...structuredClone(DEFAULT_STATE), ...data };
  s.settings = { ...DEFAULT_STATE.settings, ...(data?.settings ?? {}) };
  // Las antiguas favoritas pasan a tener 5 estrellas.
  for (const id of s.settings.favorites) s.ratings[id] ??= 5;
  s.settings.favorites = [];
  s.schema = store.SCHEMA_VERSION;
  return s;
}

export async function loadState() { return migrate((await store.get('state')) ?? {}); }
export async function saveState(state) { await store.set('state', state); }

export async function loadPhotos() { return (await store.get('photos')) ?? []; }
export async function savePhotos(photos) { await store.set('photos', photos); }

export function exportJson(state, photos, includePhotos) {
  return JSON.stringify({ app: 'nutriendo-a-mi-pajarito', exportedAt: new Date().toISOString(), state, photos: includePhotos ? photos : [] });
}

export function parseImport(text) {
  const data = JSON.parse(text);
  if (data?.app !== 'nutriendo-a-mi-pajarito' || typeof data.state !== 'object') throw new Error('Este archivo no es una copia de la app.');
  if (!Array.isArray(data.state.log)) throw new Error('La copia está incompleta.');
  return { state: migrate(data.state), photos: Array.isArray(data.photos) ? data.photos : null };
}
