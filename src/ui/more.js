import { MSG, PERSONAL } from '../personal/config.js';
import { esc } from './components.js';

const LINKS = [
  ['log', 'Apuntar con texto', 'Escribe o dicta lo que has comido'],
  ['calendar', 'Calendario', 'Tu historial día a día y los días cumplidos'],
  ['shop', 'Lista de la compra', 'De lo planeado hasta el domingo'],
  ['progress', 'Nido', 'Medias, variedad, logros y premio'],
  ['settings', 'Ajustes', 'Nombre, presupuesto, exclusiones, fotos y copias'],
];

export function render() {
  return `
  <section class="hello"><p class="eyebrow">${esc(PERSONAL.appName)}</p><h2>Más</h2></section>
  <ul class="list links">${LINKS.map(([tab, title, sub]) => `<li><button class="link" data-tab="${tab}">
    <span class="grow"><b>${title}</b><small class="block">${sub}</small></span><span class="muted">›</span></button></li>`).join('')}</ul>
  <p class="muted small center">${esc(MSG.shop())}</p>`;
}

export const actions = {};
