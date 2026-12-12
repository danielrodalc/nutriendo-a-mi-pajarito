// 💌 Todo lo personal está aquí: cámbialo sin tocar el resto de la app.
import { FACTS } from '../data/facts.js';

export const PERSONAL = {
  appName: 'Nutriendo a mi pajarito',
  fullName: 'Maider',
  nickname: 'Moi',
  nicknames: ['Moi', 'bolita', 'mi pajarito'],
  author: 'Dani',
  // Fotos incluidas con la app: copia los archivos en assets/photos/ y añade aquí su nombre.
  // También se pueden subir desde Ajustes (se guardan solo en el móvil).
  bundledPhotos: [],
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];
// Elige lo mismo durante todo el día (y cambia al siguiente), para que no baile en cada toque.
const seed = (isoDate, salt = 0) => [...isoDate].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7 + salt);
export const pickDaily = (list, isoDate, salt = 0) => list[seed(isoDate, salt) % list.length];
const dayIndex = (isoDate) => Math.floor(new Date(`${isoDate}T12:00:00Z`).getTime() / 86400000);

const nick = () => pick([PERSONAL.nickname, ...PERSONAL.nicknames.slice(1)]);
const isWeekday = (isoDate) => { const d = new Date(`${isoDate}T12:00:00`).getDay(); return d >= 1 && d <= 5; };

const LOVE = [
  'Dani te quiere, y está aquí 💛',
  'Estás guapísima hoy. Bueno, como siempre.',
  'Qué culito más bonito tienes, que lo sepas 🍑',
  'Eres una persona muy inteligente, y por eso sabes que comer bien es parte del plan.',
  'Del comité de dirección y con las mejores ideas: toca alimentar a quien las tiene 💼',
  'Hay que alimentar a la bomba y las bombetas 💣',
  'Dani está aquí para lo que necesites, también para cocinar.',
  'Eres lo más bonito del nido 🪺',
];
const WEEKDAY = [
  'Estás haciendo muy buen trabajo esta semana, pero hay que tomarse descansos para comer bien.',
  'Entre semana lo estás petando. Ahora, pausa y a comer como una reina.',
];

export const MSG = {
  // Fijo para todo el día: saludo + mensaje de Dani.
  greeting: (hour, isoDate) => {
    const n = pickDaily(PERSONAL.nicknames, isoDate, hour < 12 ? 1 : hour < 20 ? 2 : 3);
    const hi = hour < 12 ? `Buenos días, ${n}` : hour < 20 ? `Hola, ${n}` : `Buenas noches, ${n}`;
    return hi;
  },
  love: (isoDate) => pickDaily(isWeekday(isoDate) ? [...LOVE, ...WEEKDAY, ...WEEKDAY] : LOVE, isoDate, 5),
  fact: (isoDate) => FACTS[((dayIndex(isoDate) % FACTS.length) + FACTS.length) % FACTS.length],
  logged: () => pick([`¡Apuntado, ${nick()}!`, 'Un plumón más para el nido 🪶', `Dani está orgulloso de ti, ${nick()} 💛`, 'La bomba y las bombetas te lo agradecen 💣', 'Eso es, directora ✨']),
  coffee: () => pick(['¡Extra extra! ☕', '¡Extra extra! Café a bordo ☕', '☕ ¡Extra extra, extra!']),
  closed: () => pick([`Día cerrado. ¡Muy buen trabajo, ${nick()}! 💛`, 'Día cerrado. Dani te quiere y está aquí 🪺', 'Día cerrado. La bomba y las bombetas, alimentadas 💣']),
  ideas: () => 'Hay que alimentar a la bomba y las bombetas 💣',
  nothingToday: () => `${nick()}, ¿has comido algo y se te ha olvidado apuntarlo? 🐦`,
  noOptions: () => 'Con tus filtros no encuentro nada. Prueba a quitar alguna exclusión o subir el tiempo máximo.',
  shop: () => pick([
    '¿Eroski o Mercadona? Lo importante es volver con algo verde 🥦',
    'Mercadona por la mañana, Eroski por la tarde… y Dani llevando las bolsas 🛍️',
    'Truco: si en el Mercadona no está, en el Eroski seguro que sí (y al revés).',
  ]),
  budget: () => pick(['Ni Juan Roig ni el Eroski se van a hacer ricos contigo.', 'Cuentas más claras que un ticket del Mercadona.', 'Presupuesto con más estilo que la sección de frutas del Eroski.']),
};

// Pequeños logros sin castigos: se consiguen y no se pierden.
// 🎟 Premio gordo: cada N semanas buenas (no hace falta que sean seguidas) -> cena o comida conmigo.
export const REWARD = {
  weeksNeeded: 2,
  prize: 'una cena o comida con Dani, invita él 🍽️💛',
  rules: { mealsPerDay: 2, days: 5, groups: { pescado: 2, verdura: 5, fruta: 5, legumbre: 1 } },
};
export const BADGES = [
  { id: 'first', emoji: '🐣', label: 'Primer picoteo', test: (s) => s.log.length >= 1 },
  { id: 'fish', emoji: '🐟', label: 'Pajarito pescador', test: (s) => s.log.some((e) => e.groups.includes('pescado')) },
  { id: 'veg', emoji: '🥦', label: 'Jardinera', test: (s) => s.log.some((e) => e.groups.includes('verdura')) },
  { id: 'legume', emoji: '🫘', label: 'Legumbrera', test: (s) => s.log.some((e) => e.groups.includes('legumbre')) },
  { id: 'fruit5', emoji: '🍊', label: '5 frutas', test: (s) => s.log.filter((e) => e.groups.includes('fruta')).length >= 5 },
  { id: 'cook10', emoji: '👩‍🍳', label: '10 recetas', test: (s) => s.log.filter((e) => e.recipeId).length >= 10 },
  { id: 'variety', emoji: '🌈', label: 'Arcoíris', test: (s) => new Set(s.log.flatMap((e) => e.groups)).size >= 8 },
  { id: 'nest', emoji: '🪺', label: '30 apuntes', test: (s) => s.log.length >= 30 },
  { id: 'closed7', emoji: '🔒', label: '7 días cerrados', test: (s) => Object.keys(s.completeDays ?? {}).length >= 7 },
];
