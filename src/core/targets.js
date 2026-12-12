// Referencias diarias personalizadas (mujer adulta) y energía extra por deporte.
import { NUTRIENTS } from '../data/references.js';
import { SPORTS } from '../data/sports.js';

const PAL = 1.4; // EFSA: vida de oficina con actividad ligera. El deporte se suma aparte.

// Metabolismo basal en mujeres (Schofield / OMS): solo necesita edad y peso.
const bmr = (age, kg) => (age < 30 ? 14.818 * kg + 486.6 : age < 60 ? 8.126 * kg + 845.6 : 9.082 * kg + 658.5);

/** Referencias EFSA (PRI/AI) para una mujer adulta de esa edad y peso. */
export function dailyRefs({ age, weight }) {
  const kcal = Math.round((bmr(age, weight) * PAL) / 10) * 10;
  return {
    kcal,
    protein: Math.round(0.83 * weight),
    fiber: 25,
    carbs: Math.round((0.5 * kcal) / 4),
    fat: Math.round((0.3 * kcal) / 9),
    iron: age < 51 ? 16 : 11, // antes / después de la menopausia
    calcium: age < 25 ? 1000 : 950,
    vitD: 15, b12: 4, folate: 330, vitC: 95, potassium: 3500,
  };
}

export function applyProfile(profile) {
  for (const [k, v] of Object.entries(dailyRefs(profile))) NUTRIENTS[k].ref = v;
}

/** Calorías extra (por encima de estar en reposo) de una actividad. */
export const sportKcal = (weight, sportId, minutes) => {
  const sport = SPORTS.find((s) => s.id === sportId);
  return Math.round(((sport.met - 1) * weight * minutes) / 60);
};

/** Cuánto suben las referencias con esas calorías extra (hidratos y grasa siguen el reparto de energía). */
export const extraRefs = (kcal) => ({ kcal, carbs: Math.round((0.5 * kcal) / 4), fat: Math.round((0.3 * kcal) / 9) });

export const sportsKcal = (sports = [], dates) => sports.filter((s) => dates.includes(s.date)).reduce((a, s) => a + s.kcal, 0);
