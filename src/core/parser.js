import { FOODS } from '../data/foods.js';

const NUMBERS = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, medio: 0.5, media: 0.5, par: 2 };
export const normalize = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();

const SPLIT = /,|\+|\by\b|\bcon\b|\bmas\b|\bde postre\b/;
const JOINS = /\b(y|con|mas)\b/;

// Alias ordenados de más largo a más corto para que "queso fresco" gane a "queso".
// Los que contienen palabras de corte ("lentejas con chorizo") se protegen uniendo con "_".
// Se recalculan en cada llamada porque Moi puede añadir alimentos.
const aliases = () => Object.values(FOODS)
  .flatMap((f) => [normalize(f.name), ...f.aliases.map(normalize)].map((a) => ({ alias: JOINS.test(a) ? a.replace(/ /g, '_') : a, id: f.id })))
  .sort((a, b) => b.alias.length - a.alias.length);

function parseQuantity(text, food) {
  const g = text.match(/(\d+(?:[.,]\d+)?)\s*(g|gr|gramos|ml)\b/);
  if (g) return { grams: parseFloat(g[1].replace(',', '.')), confident: true };
  const n = text.match(/(\d+(?:[.,]\d+)?)/);
  if (n) return { grams: parseFloat(n[1].replace(',', '.')) * food.unit.grams, confident: true };
  const w = text.split(' ').find((t) => t in NUMBERS);
  if (w) return { grams: NUMBERS[w] * food.unit.grams, confident: true };
  return { grams: food.unit.grams, confident: false };
}

/** "dos huevos con pan y un poco de tomate" -> items reconocidos + fragmentos desconocidos. */
export function parseMealText(text) {
  const ALIASES = aliases();
  let norm = normalize(text);
  for (const { alias } of ALIASES) if (alias.includes('_')) norm = norm.replaceAll(alias.replace(/_/g, ' '), alias);
  const fragments = norm.split(SPLIT).map((s) => s.trim()).filter(Boolean);
  const items = [];
  const unknown = [];
  for (const frag of fragments) {
    let rest = ` ${frag} `;
    let found = false;
    const seen = new Set();
    for (const { alias, id } of ALIASES) {
      const re = new RegExp(`(^|\\s)${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`);
      if (!re.test(rest)) continue;
      rest = rest.replace(re, ' ');
      if (seen.has(id)) continue;
      seen.add(id);
      const food = FOODS[id];
      const q = parseQuantity(frag, food);
      const existing = items.find((i) => i.food === id);
      if (existing) existing.grams += q.grams;
      else items.push({ food: id, grams: q.grams, confident: q.confident });
      found = true;
    }
    if (!found) unknown.push(frag);
  }
  return { items, unknown };
}
