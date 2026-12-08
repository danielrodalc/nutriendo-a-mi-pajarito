import { PERSONAL, MSG, BADGES, REWARD } from './personal/config.js';
import { loadState, saveState, loadPhotos, iso, lastDays, uid } from './core/state.js';
import { requestPersistence } from './core/store.js';
import { sumItems, groupsOf, periodSummary } from './core/nutrition.js';
import { recommend } from './core/recommender.js';
import { applyUserData } from './core/catalog.js';
import { rewardStatus } from './core/rewards.js';
import * as today from './ui/today.js';
import * as log from './ui/log.js';
import * as recipes from './ui/recipes.js';
import * as recipeForm from './ui/recipeForm.js';
import * as week from './ui/week.js';
import * as shop from './ui/shop.js';
import * as progress from './ui/progress.js';
import * as settings from './ui/settings.js';
import * as recipeModal from './ui/recipeModal.js';

const VIEWS = { today, log, recipes, recipeForm, week, shop, progress, settings };
const $ = (s) => document.querySelector(s);

const ctx = {
  state: null, photos: [], tab: 'today', params: {}, modal: null,

  async save() { await saveState(ctx.state); },
  /** Tras cambiar recetas, alimentos o precios de Moi. */
  async saveCatalog() { applyUserData(ctx.state); await ctx.save(); },
  reward: () => rewardStatus(ctx.state, REWARD, iso()),
  go(tab, params = {}) { ctx.tab = tab; ctx.params = params; ctx.render(); window.scrollTo(0, 0); },
  toast(msg, undo = false) {
    const t = $('#toast');
    t.textContent = msg;
    if (undo) t.insertAdjacentHTML('beforeend', ' <button data-action="undo">Deshacer</button>');
    t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), undo ? 6000 : 2600);
  },
  photoUrl() {
    const all = [...PERSONAL.bundledPhotos.map((f) => `assets/photos/${f}`), ...ctx.photos.map((p) => p.dataUrl)];
    return all.length ? all[Math.floor(Math.random() * all.length)] : null;
  },
  celebrate(text, ms = 2200) {
    const url = ctx.photoUrl();
    const c = $('#celebrate');
    c.innerHTML = `<div class="celebrate-box">${url ? `<img src="${url}" alt="">` : '<div class="big">🐦</div>'}<p>${text}</p></div>`;
    c.classList.add('show');
    setTimeout(() => c.classList.remove('show'), ms);
  },

  /** Registra lo que ha comido. Guarda una instantánea de nutrientes para que el historial no cambie. */
  async addEntry({ meal, label, recipeId = null, items, date = iso() }) {
    const before = new Set(BADGES.filter((b) => b.test(ctx.state)).map((b) => b.id));
    const rewardBefore = ctx.reward();
    const { totals, partial } = sumItems(items);
    const entry = { id: uid(), date, meal, label, recipeId, items, totals, partial, groups: groupsOf(items), at: Date.now() };
    ctx.state.log.push(entry);
    await ctx.save();
    const rewardAfter = ctx.reward();
    const newBadge = BADGES.find((b) => !before.has(b.id) && b.test(ctx.state));
    if (rewardAfter.earned > rewardBefore.earned) return ctx.celebrate(`🎟 ¡${PERSONAL.nickname}, has ganado ${REWARD.prize}! Míralo en «Nido».`, 5000), entry;
    if (rewardAfter.good > rewardBefore.good) return ctx.celebrate(`🌟 ¡Semana buena! ${rewardAfter.towardsNext}/${REWARD.weeksNeeded} para tu premio`, 3500), entry;
    const msg = newBadge ? `${newBadge.emoji} ¡Logro: ${newBadge.label}!` : ctx.state.settings.humor ? MSG.logged() : 'Apuntado ✔';
    ctx.celebrate(msg);
    return entry;
  },
  async removeEntry(id) {
    const idx = ctx.state.log.findIndex((e) => e.id === id);
    if (idx < 0) return;
    const [removed] = ctx.state.log.splice(idx, 1);
    await ctx.save();
    ctx.render();
    ctx.undo = async () => { ctx.state.log.push(removed); await ctx.save(); ctx.render(); $('#toast').classList.remove('show'); };
    ctx.toast('Borrado.', true);
  },

  weekSummary(dates = lastDays(7)) { return periodSummary(ctx.state.log, dates, ctx.state.completeDays); },

  recContext(meal, extra = {}) {
    const s = ctx.weekSummary();
    const recent = ctx.state.log.filter((e) => lastDays(3).includes(e.date) && e.recipeId).map((e) => e.recipeId);
    const { excluded, favorites, maxTotal, budget } = ctx.state.settings;
    return {
      meal, weekGroups: s.groups, gaps: s.gaps, recentRecipeIds: recent, pantry: ctx.state.pantry,
      prefs: { excluded, favorites, maxTotal, maxCost: budget / 7, recipeCustom: ctx.state.recipeCustom }, ...extra,
    };
  },
  recommend: (meal, extra, n) => recommend(ctx.recContext(meal, extra), n),
  prefs() {
    const { excluded } = ctx.state.settings;
    return { excluded, recipeCustom: ctx.state.recipeCustom };
  },

  openRecipe(id, opts = {}) { ctx.modal = { id, custom: opts.custom ?? { removed: [], swaps: {} }, ...opts }; renderModal(); },
  closeModal() { ctx.modal = null; renderModal(); },

  render() {
    const view = VIEWS[ctx.tab];
    $('#view').innerHTML = view.render(ctx);
    document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('active', b.dataset.tab === ctx.tab));
    $('#title').textContent = PERSONAL.appName;
    const url = ctx.photoUrl();
    $('#avatar').innerHTML = url ? `<img src="${url}" alt="">` : '🐦';
    view.mounted?.(ctx);
  },
};

function renderModal() {
  const m = $('#modal');
  m.innerHTML = ctx.modal ? recipeModal.render(ctx) : '';
  m.classList.toggle('show', !!ctx.modal);
}

async function dispatch(e, type) {
  const el = e.target.closest(`[data-${type}]`);
  if (!el) return;
  const name = el.dataset[type];
  if (name === 'undo') { await ctx.undo?.(); ctx.undo = null; return; }
  const inModal = !!el.closest('#modal');
  const handlers = inModal ? recipeModal.actions : VIEWS[ctx.tab].actions;
  const fn = handlers?.[name];
  if (!fn) return;
  if (type === 'action') e.preventDefault();
  await fn(ctx, el, e);
  if (inModal && ctx.modal) renderModal();
}

async function start() {
  [ctx.state, ctx.photos] = await Promise.all([loadState(), loadPhotos()]);
  applyUserData(ctx.state);
  PERSONAL.nickname = ctx.state.settings.name;
  document.title = PERSONAL.appName;
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (b) return ctx.go(b.dataset.tab);
    dispatch(e, 'action');
  });
  document.addEventListener('change', (e) => dispatch(e, 'change'));
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') ctx.closeModal(); });
  ctx.render();
  requestPersistence();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js');
}

window.__pajarito = ctx; // útil para depurar desde la consola
start();
