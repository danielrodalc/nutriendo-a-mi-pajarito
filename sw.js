// Caché del "esqueleto" de la app para que funcione sin conexión. Sube VERSION al publicar cambios.
const VERSION = 'pajarito-v4';
const FILES = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest', 'assets/icon.svg',
  'src/app.js', 'src/core/nutrition.js', 'src/core/parser.js', 'src/core/recommender.js', 'src/core/shopping.js',
  'src/core/state.js', 'src/core/store.js', 'src/core/reminders.js', 'src/core/catalog.js', 'src/core/rewards.js', 'src/core/week.js',
  'src/core/targets.js', 'src/core/history.js', 'src/data/foods.js', 'src/data/recipes.js', 'src/data/facts.js', 'src/data/sports.js',
  'src/data/references.js', 'src/personal/config.js', 'src/ui/components.js', 'src/ui/today.js', 'src/ui/log.js',
  'src/ui/week.js', 'src/ui/shop.js', 'src/ui/progress.js', 'src/ui/settings.js', 'src/ui/recipeModal.js', 'src/ui/recipes.js', 'src/ui/recipeForm.js',
  'src/ui/ideas.js', 'src/ui/more.js', 'src/ui/picker.js', 'src/ui/sports.js', 'src/ui/calendar.js',
];

self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
));
// Red primero (para recibir mejoras), caché si no hay conexión.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((res) => {
    if (res.ok && new URL(e.request.url).origin === location.origin) {
      const copy = res.clone();
      caches.open(VERSION).then((c) => c.put(e.request, copy));
    }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
