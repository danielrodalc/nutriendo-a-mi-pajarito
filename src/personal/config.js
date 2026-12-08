// 💌 Todo lo personal está aquí: cámbialo sin tocar el resto de la app.
export const PERSONAL = {
  appName: 'Nutriendo a mi pajarito',
  fullName: 'Maider',
  nickname: 'Moi',
  author: 'tu chico',
  // Fotos incluidas con la app: copia los archivos en assets/photos/ y añade aquí su nombre.
  // También se pueden subir desde Ajustes (se guardan solo en el móvil).
  bundledPhotos: [],
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const n = () => PERSONAL.nickname;

export const MSG = {
  greeting: (hour) => pick(hour < 12
    ? [`¡Buenos días, ${n()}! 🌅 ¿Qué picoteamos hoy?`, `Pío pío, ${n()} ☀️ El nido abre la cocina.`]
    : hour < 20
      ? [`¡Hola, ${n()}! 🐦 ¿Cómo va ese buche?`, `${n()}, pajarito, que el pan solo se aburre 🍞`]
      : [`Buenas noches, ${n()} 🌙 ¿Una cena rica y fácil?`, `${n()}, antes de dormir, ¿algo calentito? 🌙`]),
  logged: () => pick([`¡Apuntado, ${n()}! 🐣`, 'Pío de aprobación 🐦✨', '¡Un plumón más para el nido! 🪶', `Orgulloso de ti, ${n()} 💛`]),
  firstFish: () => `¡Pescado a la vista! 🐟 Un pajarito pescador, ${n()}.`,
  firstVeg: () => `¡Verde detectado! 🥦 Esto ya es nivel jardín, ${n()}.`,
  nothingToday: () => pick([`${n()}, ¿has comido algo y se te ha olvidado apuntarlo? 🐦`, `El nido está vacío hoy… ¿apuntamos lo que has picoteado? 🪺`]),
  gap: (label, tip) => `En lo que has apuntado esta semana va bajito ${label.toLowerCase()}. ¿Probamos con ${tip}?`,
  group: (label, tip) => `Esta semana aún falta ${label.toLowerCase()} 🌱 Idea fácil: ${tip}.`,
  noOptions: () => 'Con tus filtros no encuentro nada. Prueba a quitar alguna exclusión o subir el tiempo máximo.',
};

// Pequeños logros sin castigos: se consiguen y no se pierden.
// 🎟 Premio gordo: cada N semanas buenas (no hace falta que sean seguidas) -> cena o comida conmigo.
export const REWARD = {
  weeksNeeded: 2,
  prize: 'una cena o comida conmigo, invito yo 🍽️💛',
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
];
