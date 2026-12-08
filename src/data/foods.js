// Valores por 100 g de porción comestible, aproximados a partir de tablas públicas
// (USDA FoodData Central / etiquetado habitual en España). null = dato desconocido, nunca 0.
export const NUTRIENT_KEYS = ['kcal', 'protein', 'carbs', 'fat', 'fiber', 'calcium', 'iron', 'vitC', 'b12', 'folate', 'vitD', 'potassium'];

// [id, nombre, alias, grupo, [unidad, gramos], €/kg orientativo, gramos del envase, valores en orden NUTRIENT_KEYS]
const raw = [
  ['pan', 'Pan', ['pan', 'barra', 'baguette', 'tostada', 'tostadas', 'pan blanco', 'bocadillo'], 'cereal', ['rebanada', 30], 3, 250, [270, 9, 50, 3, 2.7, 25, 1.5, 0, 0, 30, 0, 120]],
  ['pan_integral', 'Pan integral', ['pan integral', 'integral'], 'cereal', ['rebanada', 30], 3.5, 400, [250, 10, 43, 3.5, 7, 40, 2.5, 0, 0, 40, 0, 250]],
  ['huevo', 'Huevo', ['huevo', 'huevos', 'tortilla', 'revuelto'], 'huevo', ['unidad', 55], 3.5, 660, [143, 12.6, 0.7, 9.5, 0, 56, 1.75, 0, 0.9, 47, 2, 138]],
  ['salmon', 'Salmón', ['salmon'], 'pescado', ['filete', 125], 14, 250, [208, 20, 0, 13, 0, 9, 0.3, 0, 3.2, 26, 11, 363]],
  ['merluza', 'Merluza congelada', ['merluza', 'pescado blanco', 'bacalao'], 'pescado', ['filete', 125], 8, 400, [75, 16, 0, 1, 0, 25, 0.3, 0, 1, 10, 1, 300]],
  ['pasta', 'Pasta seca', ['pasta', 'macarrones', 'espaguetis', 'spaghetti', 'tallarines', 'fideos'], 'cereal', ['ración', 80], 1.5, 500, [371, 13, 75, 1.5, 3.2, 21, 1.3, 0, 0, 18, 0, 223]],
  ['arroz', 'Arroz', ['arroz'], 'cereal', ['ración', 75], 1.5, 1000, [360, 6.6, 79, 0.6, 1.3, 9, 0.8, 0, 0, 8, 0, 86]],
  ['avena', 'Copos de avena', ['avena', 'copos de avena', 'porridge'], 'cereal', ['ración', 40], 2.5, 500, [389, 16.9, 66, 6.9, 10.6, 54, 4.7, 0, 0, 56, 0, 429]],
  ['patata', 'Patata', ['patata', 'patatas'], 'verdura', ['unidad', 170], 1.2, 2000, [77, 2, 17, 0.1, 2.2, 12, 0.8, 20, 0, 15, 0, 425]],
  ['tomate_frito', 'Tomate frito', ['tomate frito', 'salsa de tomate', 'salsa'], 'salsa', ['cucharada', 15], 2.5, 400, [80, 1.5, 10, 3.5, 1.5, 20, 0.8, 8, 0, 10, 0, 300]],
  ['tomate', 'Tomate', ['tomate', 'tomates'], 'verdura', ['unidad', 120], 2, 1000, [18, 0.9, 3.9, 0.2, 1.2, 10, 0.3, 14, 0, 15, 0, 237]],
  ['espinacas', 'Espinacas frescas', ['espinacas', 'espinaca'], 'verdura', ['puñado', 30], 6, 250, [23, 2.9, 3.6, 0.4, 2.2, 99, 2.7, 28, 0, 194, 0, 558]],
  ['brocoli', 'Brócoli congelado', ['brocoli'], 'verdura', ['ración', 150], 2.5, 1000, [34, 2.8, 6.6, 0.4, 2.6, 47, 0.7, 40, 0, 60, 0, 316]],
  ['judias', 'Judías verdes congeladas', ['judias verdes', 'judias'], 'verdura', ['ración', 150], 2, 1000, [31, 1.8, 7, 0.2, 2.7, 37, 1, 12, 0, 33, 0, 211]],
  ['guisantes', 'Guisantes congelados', ['guisantes'], 'verdura', ['ración', 80], 2, 1000, [81, 5.4, 14.5, 0.4, 5.1, 25, 1.5, 40, 0, 65, 0, 244]],
  ['pimiento', 'Pimiento rojo', ['pimiento', 'pimientos'], 'verdura', ['unidad', 150], 3, 500, [31, 1, 6, 0.3, 2.1, 7, 0.43, 128, 0, 46, 0, 211]],
  ['champinones', 'Champiñones', ['champinones', 'setas'], 'verdura', ['ración', 100], 4, 250, [22, 3.1, 3.3, 0.3, 1, 3, 0.5, 2, 0.04, 17, 0.2, 318]],
  ['aguacate', 'Aguacate', ['aguacate'], 'fruta', ['medio', 70], 5, 400, [160, 2, 8.5, 14.7, 6.7, 12, 0.55, 10, 0, 81, 0, 485]],
  ['platano', 'Plátano', ['platano', 'banana'], 'fruta', ['unidad', 120], 1.8, 1000, [89, 1.1, 23, 0.3, 2.6, 5, 0.26, 8.7, 0, 20, 0, 358]],
  ['naranja', 'Naranja o mandarina', ['naranja', 'naranjas', 'mandarina', 'mandarinas'], 'fruta', ['unidad', 130], 1.6, 1000, [47, 0.9, 12, 0.1, 2.4, 40, 0.1, 53, 0, 30, 0, 181]],
  ['manzana', 'Manzana', ['manzana', 'manzanas'], 'fruta', ['unidad', 150], 2, 1000, [52, 0.3, 14, 0.2, 2.4, 6, 0.12, 4.6, 0, 3, 0, 107]],
  ['kiwi', 'Kiwi', ['kiwi', 'kiwis'], 'fruta', ['unidad', 75], 3.5, 1000, [61, 1.1, 14.7, 0.5, 3, 34, 0.31, 93, 0, 25, 0, 312]],
  ['yogur', 'Yogur natural', ['yogur', 'yogures', 'yogurt'], 'lacteo', ['unidad', 125], 2, 500, [61, 3.5, 4.7, 3.3, 0, 121, 0.05, 0.5, 0.4, 7, 0, 155]],
  ['leche', 'Leche semidesnatada', ['leche', 'vaso de leche', 'cafe con leche'], 'lacteo', ['vaso', 250], 0.9, 1000, [46, 3.3, 4.8, 1.6, 0, 120, 0, 1, 0.45, 5, 0, 150]],
  ['queso_fresco', 'Queso fresco', ['queso fresco', 'burgos', 'queso de burgos'], 'lacteo', ['ración', 60], 7, 250, [174, 12, 3, 13, 0, 180, 0.2, 0, 0.6, 15, 0.2, 110]],
  ['queso', 'Queso semicurado', ['queso', 'queso curado', 'queso semicurado'], 'lacteo', ['loncha', 20], 12, 250, [390, 25, 0.5, 32, 0, 800, 0.5, 0, 1.5, 20, 0.3, 100]],
  ['hummus', 'Hummus', ['hummus', 'humus'], 'legumbre', ['cucharada', 30], 8, 240, [166, 7.9, 14, 9.6, 6, 38, 2.4, 0, 0, 83, 0, 228]],
  ['lentejas', 'Lentejas cocidas (frasco)', ['lentejas'], 'legumbre', ['ración', 150], 3, 400, [116, 9, 20, 0.4, 7.9, 19, 3.3, 1.5, 0, 181, 0, 369]],
  ['pollo', 'Pechuga de pollo', ['pollo', 'pechuga'], 'carne', ['filete', 125], 7, 500, [120, 22.5, 0, 2.6, 0, 5, 0.4, 0, 0.2, 4, 0.1, 370]],
  ['jamon', 'Jamón serrano', ['jamon', 'serrano'], 'carne', ['loncha', 15], 20, 100, [240, 30, 0, 13, 0, 10, 1.5, 0, 0.6, 3, 0.5, 400]],
  ['nueces', 'Nueces', ['nueces', 'nuez'], 'frutos_secos', ['puñado', 25], 12, 200, [654, 15, 14, 65, 6.7, 98, 2.9, 1.3, 0, 98, 0, 441]],
  ['almendras', 'Almendras', ['almendras', 'almendra'], 'frutos_secos', ['puñado', 25], 12, 200, [579, 21, 22, 50, 12.5, 269, 3.7, 0, 0, 44, 0, 733]],
  ['atun', 'Atún en lata al natural', ['atun', 'atun en lata'], 'pescado', ['lata', 52], 10, 156, [116, 26, 0, 1, 0, 10, 1.3, 0, 2.5, 4, 1.7, 240]],
  ['gambas', 'Gambas peladas congeladas', ['gambas', 'langostinos'], 'pescado', ['ración', 100], 12, 400, [71, 15, 0.5, 1, 0, 70, 0.5, 0, 1.1, 19, 0, 170]],
  ['salmon_ahumado', 'Salmón ahumado', ['salmon ahumado'], 'pescado', ['loncha', 20], 25, 100, [117, 18, 0, 4.3, 0, 11, 0.85, 0, 3.3, 2, 17, 175]],
  ['pavo', 'Pavo en lonchas', ['pavo', 'fiambre de pavo', 'fiambre'], 'carne', ['loncha', 15], 10, 200, [104, 18, 2, 2.5, 0, 10, 0.7, 0, 0.4, 5, 0.2, 300]],
  ['ternera', 'Carne picada de ternera', ['ternera', 'carne picada', 'hamburguesa', 'albondigas', 'carne'], 'carne', ['ración', 120], 9, 400, [250, 17, 0, 20, 0, 18, 2.2, 0, 2.6, 7, 0.1, 270]],
  ['lomo', 'Lomo de cerdo', ['lomo', 'cerdo', 'cinta de lomo'], 'carne', ['filete', 120], 7, 500, [143, 21, 0, 6, 0, 6, 0.8, 0.6, 0.6, 1, 0.5, 360]],
  ['garbanzos', 'Garbanzos cocidos (frasco)', ['garbanzos'], 'legumbre', ['ración', 150], 3, 400, [139, 7, 18, 2.6, 6, 40, 1.6, 1, 0, 59, 0, 180]],
  ['alubias', 'Alubias cocidas (frasco)', ['alubias', 'judias blancas', 'frijoles'], 'legumbre', ['ración', 150], 3, 400, [110, 7, 16, 0.5, 6.4, 40, 1.8, 0, 0, 60, 0, 350]],
  ['calabacin', 'Calabacín', ['calabacin'], 'verdura', ['unidad', 200], 2, 1000, [17, 1.2, 3.1, 0.3, 1, 16, 0.4, 18, 0, 24, 0, 261]],
  ['zanahoria', 'Zanahoria', ['zanahoria', 'zanahorias'], 'verdura', ['unidad', 80], 1.2, 1000, [41, 0.9, 9.6, 0.2, 2.8, 33, 0.3, 6, 0, 19, 0, 320]],
  ['cebolla', 'Cebolla', ['cebolla'], 'verdura', ['unidad', 150], 1.5, 1000, [40, 1.1, 9.3, 0.1, 1.7, 23, 0.2, 7.4, 0, 19, 0, 146]],
  ['pepino', 'Pepino', ['pepino'], 'verdura', ['unidad', 200], 1.8, 1000, [15, 0.7, 3.6, 0.1, 0.5, 16, 0.3, 2.8, 0, 7, 0, 147]],
  ['lechuga', 'Ensalada en bolsa', ['lechuga', 'ensalada', 'canonigos', 'rucula', 'brotes'], 'verdura', ['puñado', 40], 6, 200, [17, 1.2, 3.3, 0.3, 2.1, 33, 1, 24, 0, 136, 0, 247]],
  ['maiz', 'Maíz dulce', ['maiz'], 'verdura', ['cucharada', 30], 4, 300, [86, 3.3, 19, 1.4, 2, 2, 0.5, 7, 0, 46, 0, 270]],
  ['gazpacho', 'Gazpacho (brik)', ['gazpacho', 'salmorejo'], 'verdura', ['vaso', 250], 2.5, 1000, [45, 0.8, 3.5, 3, 1, 12, 0.3, 10, 0, 15, 0, 200]],
  ['verdura_salteado', 'Salteado de verduras congelado', ['salteado', 'verduras congeladas', 'menestra', 'wok de verduras', 'verduras'], 'verdura', ['ración', 150], 3, 450, [40, 2, 6, 0.5, 2.5, 30, 0.7, 15, 0, 30, 0, 200]],
  ['pan_molde', 'Pan de molde integral', ['pan de molde', 'sandwich', 'molde'], 'cereal', ['rebanada', 28], 3, 460, [250, 10, 43, 4, 6, 90, 2.5, 0, 0, 40, 0, 250]],
  ['tortilla_trigo', 'Tortillas de trigo (wraps)', ['wrap', 'wraps', 'tortilla de trigo', 'burrito', 'fajita', 'fajitas'], 'cereal', ['unidad', 40], 5, 320, [310, 8, 51, 7.5, 3, 80, 3, 0, 0, 100, 0, 150]],
  ['cuscus', 'Cuscús', ['cuscus'], 'cereal', ['ración', 70], 2.5, 500, [376, 12.8, 77, 0.6, 5, 24, 1.1, 0, 0, 20, 0, 166]],
  ['mozzarella', 'Mozzarella fresca', ['mozzarella'], 'lacteo', ['ración', 60], 8, 125, [253, 18, 1, 19.5, 0, 350, 0.3, 0, 1, 10, 0.3, 100]],
  ['pera', 'Pera', ['pera', 'peras'], 'fruta', ['unidad', 170], 2, 1000, [57, 0.4, 15, 0.1, 3.1, 9, 0.18, 4.3, 0, 7, 0, 116]],
  ['fresas', 'Fresas o frutos rojos', ['fresas', 'fresa', 'frutos rojos', 'arandanos'], 'fruta', ['ración', 150], 4, 500, [32, 0.7, 7.7, 0.3, 2, 16, 0.4, 59, 0, 24, 0, 153]],
  ['uvas', 'Uvas', ['uvas', 'uva'], 'fruta', ['racimo', 150], 3, 500, [69, 0.7, 18, 0.2, 0.9, 10, 0.36, 3.2, 0, 2, 0, 191]],
  ['cacahuete', 'Crema de cacahuete', ['crema de cacahuete', 'mantequilla de cacahuete', 'cacahuete', 'cacahuetes'], 'frutos_secos', ['cucharada', 15], 8, 350, [588, 25, 20, 50, 6, 43, 1.7, 0, 0, 87, 0, 558]],
  ['chocolate', 'Chocolate negro', ['chocolate', 'onza'], 'otros', ['onza', 10], 10, 100, [546, 4.9, 61, 31, 7, 73, 8, 0, 0.2, 12, 0, 559]],
  ['pesto', 'Pesto', ['pesto'], 'salsa', ['cucharada', 15], 12, 190, [450, 5, 6, 45, 2, 150, 1, 1, 0, 10, 0, 200]],
  ['aceite', 'Aceite de oliva', ['aceite', 'aceite de oliva', 'aove'], 'grasa', ['cucharada', 10], 6, 1000, [884, 0, 0, 100, 0, 1, 0.56, 0, 0, 0, 0, 1]],
];

// Objeto mutable: catalog.js añade alimentos de Moi y aplica sus precios.
export const FOODS = Object.fromEntries(raw.map(([id, name, aliases, group, unit, price, pack, values]) => [id, {
  id, name, aliases, group, unit: { name: unit[0], grams: unit[1] }, pricePerKg: price, packGrams: pack,
  per100: Object.fromEntries(NUTRIENT_KEYS.map((k, i) => [k, values[i] ?? null])),
  source: 'Aproximado (USDA FDC / etiquetas ES)',
}]));

export const GROUPS = ['pescado', 'carne', 'huevo', 'lacteo', 'legumbre', 'verdura', 'fruta', 'cereal', 'frutos_secos', 'grasa', 'salsa', 'otros'];

export const GROUP_LABELS = {
  pescado: '🐟 Pescado', carne: '🍗 Carne', huevo: '🥚 Huevo', lacteo: '🥛 Lácteo', legumbre: '🫘 Legumbre',
  verdura: '🥦 Verdura', fruta: '🍊 Fruta', cereal: '🍞 Cereal', frutos_secos: '🌰 Frutos secos', grasa: '🫒 Aceite', salsa: '🥫 Salsa', otros: '🍫 Otros',
};
