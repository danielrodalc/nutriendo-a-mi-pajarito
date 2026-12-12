// Referencias para mujer adulta sana (EFSA, valores PRI/AI), de más a menos importante.
// «ref» es un valor inicial: src/core/targets.js lo ajusta a su edad y peso al arrancar.
// core: false = nutrientes menos críticos (hidratos y grasa tienen rangos muy amplios; vitamina C y potasio
// se cubren solos con fruta y verdura): se muestran atenuados y no disparan sugerencias.
// https://www.efsa.europa.eu/en/topics/topic/dietary-reference-values
export const NUTRIENTS = {
  kcal: { label: 'Energía', unit: 'kcal', ref: 1870 },
  protein: { label: 'Proteína', unit: 'g', ref: 50 },
  fiber: { label: 'Fibra', unit: 'g', ref: 25, micro: true },
  carbs: { label: 'Hidratos', unit: 'g', ref: 234, core: false },
  fat: { label: 'Grasa', unit: 'g', ref: 62, core: false },
  iron: { label: 'Hierro', unit: 'mg', ref: 16, micro: true },
  calcium: { label: 'Calcio', unit: 'mg', ref: 950, micro: true },
  vitD: { label: 'Vitamina D', unit: 'µg', ref: 15, micro: true },
  b12: { label: 'Vitamina B12', unit: 'µg', ref: 4, micro: true },
  folate: { label: 'Folato', unit: 'µg', ref: 330, micro: true },
  vitC: { label: 'Vitamina C', unit: 'mg', ref: 95, micro: true, core: false },
  potassium: { label: 'Potasio', unit: 'mg', ref: 3500, micro: true, core: false },
};

// Frecuencias semanales sencillas inspiradas en AESAN (recomendaciones para población española).
export const WEEKLY_GROUP_GOALS = {
  verdura: { label: 'Verdura', perWeek: 14, tip: 'un puñado de espinacas o brócoli congelado' },
  fruta: { label: 'Fruta', perWeek: 14, tip: 'una mandarina o un kiwi' },
  pescado: { label: 'Pescado', perWeek: 3, tip: 'salmón a la sartén, 10 minutos' },
  legumbre: { label: 'Legumbre', perWeek: 3, tip: 'hummus con pan o lentejas salteadas' },
  frutos_secos: { label: 'Frutos secos', perWeek: 3, tip: 'un puñado de nueces' },
  lacteo: { label: 'Lácteo', perWeek: 14, tip: 'un yogur o un vaso de leche' },
};

// Alimentos que aportan cada nutriente, para sugerencias amables.
export const NUTRIENT_TIPS = {
  calcium: 'yogur, queso o almendras', iron: 'lentejas, huevo o espinacas', vitC: 'kiwi, naranja o pimiento',
  b12: 'salmón, huevo o lácteos', folate: 'espinacas, lentejas o aguacate', vitD: 'salmón o huevo',
  potassium: 'plátano, patata o espinacas', fiber: 'fruta, verdura o pan integral', protein: 'huevo, pescado, legumbre o cottage',
};

export const MACROS = ['kcal', 'protein', 'fiber', 'carbs', 'fat'];
export const MICROS = ['iron', 'calcium', 'vitD', 'b12', 'folate', 'vitC', 'potassium'];
