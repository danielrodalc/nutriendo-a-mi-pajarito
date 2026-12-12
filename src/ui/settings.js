import { FOODS, GROUPS, GROUP_LABELS } from '../data/foods.js';
import { PERSONAL } from '../personal/config.js';
import { exportJson, parseImport, savePhotos, uid } from '../core/state.js';
import { remindersIcs } from '../core/reminders.js';
import { dailyRefs } from '../core/targets.js';
import { esc } from './components.js';

const download = (name, text, type) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

// Reduce la foto para no llenar el móvil.
const shrink = (file) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => {
    const k = Math.min(1, 900 / Math.max(img.width, img.height));
    const c = Object.assign(document.createElement('canvas'), { width: img.width * k, height: img.height * k });
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(img.src);
    resolve(c.toDataURL('image/jpeg', 0.8));
  };
  img.onerror = reject;
  img.src = URL.createObjectURL(file);
});

export function render(ctx) {
  const st = ctx.state.settings;
  const refs = dailyRefs(st);
  return `
  <h2>Ajustes del nido</h2>
  <section class="card form">
    <label>¿Cómo te llamo? <input id="name" value="${esc(st.name)}"></label>
    <div class="row3"><label>Edad <input id="age" type="number" min="18" max="90" value="${st.age}"></label>
      <label>Peso (kg) <input id="weight" type="number" min="35" max="150" step="0.5" value="${st.weight}"></label></div>
    <p class="muted small">Con esto calculo tus referencias (EFSA): ahora ≈ ${refs.kcal} kcal y ${refs.protein} g de proteína al día, sin contar el deporte.</p>
    <label>Presupuesto semanal (€) <input id="budget" type="number" min="10" step="5" value="${st.budget}"></label>
    <label>Tiempo máximo hasta comer (min) <input id="maxTotal" type="number" min="1" max="60" value="${st.maxTotal}"></label>
    <label class="toggle"><input id="humor" type="checkbox" ${st.humor ? 'checked' : ''}> Mensajes graciosos</label>
    <button class="primary" data-action="save">Guardar</button>
  </section>

  <section class="card"><h3>📸 Nuestras fotos</h3>
    <div class="photos">${ctx.photos.map((p) => `<figure><img src="${p.dataUrl}" alt=""><button class="ghost" data-action="del-photo" data-id="${p.id}">✕</button></figure>`).join('')}</div>
    <label class="button">Añadir fotos <input id="photo-input" type="file" accept="image/*" multiple data-change="photos" hidden></label>
    <p class="muted small">Se guardan solo en este móvil y salen por la app.</p>
  </section>

  <section class="card"><h3>🚫 Cosas que no quiero</h3>
    <p class="muted small">Toca lo que no te gusta: lo quitaré o cambiaré en todas las recetas.</p>
    ${GROUPS.map((g) => {
      const foods = Object.values(FOODS).filter((f) => f.group === g);
      return foods.length ? `<h4>${GROUP_LABELS[g]}</h4><div class="chips">${foods.map((f) => `<label class="chip ${st.excluded.includes(f.id) ? 'off' : ''}"><input type="checkbox" data-change="exclude" data-food="${f.id}" ${st.excluded.includes(f.id) ? 'checked' : ''} hidden>${esc(f.name)}</label>`).join('')}</div>` : '';
    }).join('')}
    <p class="muted small">Las alergias van aquí también, pero revisa siempre las etiquetas.</p>
  </section>

  <section class="card"><h3>⏰ Recordatorios</h3>
    <label>Horas (separadas por comas) <input id="times" value="${st.reminderTimes.join(', ')}"></label>
    <button data-action="ics">Añadir a mi calendario</button>
    <p class="muted small">Descarga un archivo de calendario con avisos diarios: el móvil avisa aunque la app esté cerrada.</p>
  </section>

  <section class="card"><h3>💾 Copia de seguridad</h3>
    <label class="toggle"><input id="with-photos" type="checkbox"> Incluir fotos</label>
    <div class="actions"><button data-action="export">Exportar</button>
      <label class="button">Importar <input type="file" accept="application/json" data-change="import" hidden></label></div>
    <p class="muted small">Todo vive en este móvil. Si borras los datos del navegador se pierde: exporta de vez en cuando.</p>
  </section>

  <section class="card muted small"><h3>ℹ️ Sobre la app</h3>
    <p>Hecha con cariño por ${esc(PERSONAL.author)} para ${esc(PERSONAL.fullName)}. Nutrientes aproximados (USDA FoodData Central y etiquetas habituales en España); referencias EFSA y recomendaciones AESAN. Es una ayuda para comer variado, no consejo médico.</p>
  </section>`;
}

export const actions = {
  save: async (ctx) => {
    const st = ctx.state.settings;
    st.name = document.querySelector('#name').value.trim() || 'Moi';
    st.age = Math.min(90, Math.max(18, Math.round(+document.querySelector('#age').value || st.age)));
    st.weight = Math.min(150, Math.max(35, +document.querySelector('#weight').value || st.weight));
    st.budget = Math.max(10, +document.querySelector('#budget').value || 50);
    st.maxTotal = Math.min(60, Math.max(1, +document.querySelector('#maxTotal').value || 30));
    st.humor = document.querySelector('#humor').checked;
    PERSONAL.nickname = st.name;
    PERSONAL.nicknames[0] = st.name;
    await ctx.save(); ctx.toast('Guardado 🪶'); ctx.render();
  },
  exclude: async (ctx, el) => {
    const ex = ctx.state.settings.excluded, f = el.dataset.food;
    el.checked ? ex.push(f) : ex.splice(ex.indexOf(f), 1);
    await ctx.save(); ctx.render();
  },
  photos: async (ctx, el) => {
    for (const file of el.files) ctx.photos.push({ id: uid(), dataUrl: await shrink(file) });
    await savePhotos(ctx.photos); ctx.render(); ctx.toast('¡Qué bonitos! 💛');
  },
  'del-photo': async (ctx, el) => {
    ctx.photos = ctx.photos.filter((p) => p.id !== el.dataset.id);
    await savePhotos(ctx.photos); ctx.render();
  },
  ics: async (ctx) => {
    const times = document.querySelector('#times').value.split(',').map((t) => t.trim()).filter((t) => /^\d{1,2}:\d{2}$/.test(t)).map((t) => t.padStart(5, '0'));
    if (!times.length) return ctx.toast('Escribe horas como 10:00, 14:30');
    ctx.state.settings.reminderTimes = times; await ctx.save();
    download('recordatorios-pajarito.ics', remindersIcs(times, location.href.split('#')[0], ctx.state.settings.name), 'text/calendar');
  },
  export: (ctx) => {
    const withPhotos = document.querySelector('#with-photos').checked;
    download(`pajarito-${new Date().toISOString().slice(0, 10)}.json`, exportJson(ctx.state, ctx.photos, withPhotos), 'application/json');
  },
  import: async (ctx, el) => {
    const file = el.files[0];
    if (!file) return;
    try {
      const { state, photos } = parseImport(await file.text());
      if (!confirm('Esto reemplaza los datos actuales por la copia. ¿Seguro?')) return;
      ctx.state = state; await ctx.saveCatalog();
      if (photos?.length) { ctx.photos = photos; await savePhotos(photos); }
      ctx.toast('Copia restaurada ✔'); ctx.render();
    } catch (err) { ctx.toast(`No se pudo importar: ${err.message}`); }
  },
};
