import { FOODS } from '../data/foods.js';

/**
 * Lista de la compra a partir de platos planificados (cada uno con .items).
 * Distingue el coste de lo que se usa y el desembolso de comprar envases completos.
 */
export function shoppingList(dishes, pantry = []) {
  const need = {};
  for (const d of dishes) for (const { food, grams } of d.items) need[food] = (need[food] ?? 0) + grams;
  const lines = Object.entries(need)
    .filter(([food]) => !pantry.includes(food))
    .map(([food, grams]) => {
      const f = FOODS[food];
      const packs = Math.ceil(grams / f.packGrams);
      return {
        food, name: f.name, group: f.group, grams: Math.round(grams), packs, packGrams: f.packGrams,
        usedCost: +(f.pricePerKg * grams / 1000).toFixed(2),
        buyCost: +(f.pricePerKg * packs * f.packGrams / 1000).toFixed(2),
      };
    })
    .sort((a, b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name));
  return {
    lines,
    usedCost: +lines.reduce((s, l) => s + l.usedCost, 0).toFixed(2),
    buyCost: +lines.reduce((s, l) => s + l.buyCost, 0).toFixed(2),
  };
}
