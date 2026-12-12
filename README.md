# 🐦 Nutriendo a mi pajarito

App web instalable (PWA) para que Moi coma variado y suficiente, con recetas de 5–15 minutos, sin cuotas ni servidores. Todo se guarda en su móvil.

## Funciones
Barra inferior minimalista: **Hoy · Ideas · Semana · Recetas · Más**.
- **Hoy**: saludo y mensaje del día (Moi, bolita, mi pajarito…), **dato del día** sobre alimentación (101 que rotan), resumen de lo que ha desayunado, comido, cenado y picoteado (con alimentos y gramos), y **macros y micros que lleva** frente a la referencia diaria (**de más a menos importante**; hidratos, grasa, vitamina C y potasio van atenuados porque se cubren solos comiendo variado). **Deporte** (paseo, monte, body pump, correr, bici): suma las **calorías extra** (MET × peso) a la referencia del día. Si algo estaba planeado para hoy, se marca como comido con un toque. **Cerrar día** lo deja guardado y bloqueado (se puede reabrir) y cuenta para las medias.
- **Ideas**: sugerencias para la siguiente comida y **por qué** (qué nutrientes lleva bajos hoy y qué grupos van por detrás esta semana). **Ver más ideas**, **↻ Otras ideas** y, en cada una, «Qué aporta y cómo queda el día» (barras de macros y micros con lo que suma ese plato).
- **Semana** (lunes a domingo): lo ya apuntado sale **fijo**; los días pasados solo permiten apuntar lo olvidado. Desde hoy al domingo cada hueco se puede **Sugerir** o **Elegir** (buscador + filtro por nota), y al abrirlo se **ajustan los gramos de cada ingrediente**. Muestra el **coste de lo comido hasta ahora y de lo que queda** (no de la compra) y los **nutrientes de la semana** (comido + planeado, frente a la referencia × 7 más las calorías del **deporte** apuntado o planeado en la semana). El plan se guarda. Al abrir un plato se ve **cómo queda ese día** con él (qué barras rellena).
- **Recetas**: más de 110 recetas sencillas, con buscador y filtros por comida, **nota (★5, ★4+, sin nota)**, «Mis platos» (los 32 platos que ya come Maider), creadas por ella y ≤5 min.
  - **Nota de 1 a 5 estrellas** en cada receta: las de 4–5 se proponen más y las de 1 dejan de proponerse.
  - Cualquier ingrediente se puede quitar o cambiar por otro del mismo tipo; la app **recuerda los cambios** para esa receta. 🚫 «No me gusta nunca» lo quita de todas.
  - Puede crear sus recetas, hacer «su versión» de cualquiera y añadir ingredientes nuevos.
- **Apuntar** (desde Hoy o Más): entiende frases como «lentejas con chorizo y una manzana verde» o «café con leche de soja» y deja ajustar las raciones. Con café sale «¡Extra extra! ☕».
- **Más**: **Calendario** (historial día a día: días **cumplidos** —≥ 80 % de energía y proteína, contando el deporte—, a medias, rachas y detalle de cada día), Compra (de lo planeado hasta el domingo, despensa y precios de su súper, Eroski o Mercadona), Nido (medias, variedad AESAN, logros y **🎟 premio**: cada 2 semanas buenas, una cena o comida con Dani) y Ajustes (nombre, **edad y peso**, presupuesto, exclusiones, fotos, recordatorios .ics y copia de seguridad).

## Probar en el ordenador
```powershell
python -m http.server 8765
```
Abre http://localhost:8765. Para ejecutar las pruebas, abre http://localhost:8765/tests/ (debe aparecer «TODO OK»).

## Publicarla gratis para el móvil (GitHub Pages)
1. Crea un repositorio en GitHub y sube esta carpeta.
2. Ve a *Settings → Pages* y selecciona *Deploy from branch*, rama `main` y carpeta `/ (root)`.
3. En el móvil, abre la URL:
   - **iPhone (Safari)**: Compartir → «Añadir a pantalla de inicio».
   - **Android (Chrome)**: menú → «Instalar aplicación».

Al publicar cambios, incrementa `VERSION` en `sw.js`.

## iPhone, Android y ordenador: diferencias
Es la misma app y la misma URL en los tres; solo cambia cómo se instala y algunos extras del sistema.

| | iPhone (Safari) | Android (Chrome) | Ordenador (Chrome/Edge) |
| --- | --- | --- | --- |
| Instalar | Compartir → «Añadir a pantalla de inicio» (solo desde Safari) | Menú → «Instalar aplicación» | Icono de instalar en la barra de direcciones (opcional) |
| Recordatorios (.ics) | Se abre en Calendario y se añaden directamente ✅ | Google Calendar no importa .ics en el móvil: importa el archivo desde calendar.google.com en el ordenador | Se abre en Outlook o Calendario |
| Dictado | Micro del teclado iOS ✅ | Micro de Gboard ✅ | Win + H (Windows) |
| Compartir lista/vale | Menú de compartir ✅ | Menú de compartir ✅ | Se copia al portapapeles |
| Datos guardados | Instálala en la pantalla de inicio: si se usa solo desde Safari, iOS puede borrar los datos tras unas semanas sin abrirla | Estables | Estables |

**Importante:** los datos se guardan en cada dispositivo por separado; el móvil y el ordenador no se sincronizan. Para pasarlos de uno a otro: Ajustes → Exportar en uno e Importar en el otro.

## Personalizar
- Apodos, mensajes de Dani, bromas del súper, logros y **reglas del premio** (`REWARD`): [src/personal/config.js](src/personal/config.js).
- Datos del día: [src/data/facts.js](src/data/facts.js).
- Fotos incluidas en la app: copia los archivos en `assets/photos/` y añade sus nombres a `bundledPhotos`. **Ojo:** si el repositorio es público, esas fotos serán públicas; si prefieres mantenerlas privadas, súbelas desde *Ajustes* en el móvil.
- Alimentos: [src/data/foods.js](src/data/foods.js). Recetas: [src/data/recipes.js](src/data/recipes.js) (los platos de Maider van al final, marcados con `moi`).

## Arquitectura
```
src/data/      catálogo de alimentos, recetas, referencias y datos del día (datos puros)
src/core/      lógica sin interfaz: nutrición, parser, recomendador, catálogo (recetas y precios de Moi), referencias por edad y peso y deporte (targets), historial (calendario), semana (lunes a domingo), premio, compra, estado y almacenamiento (IndexedDB)
src/ui/        una vista por pestaña y componentes compartidos
src/personal/  todo lo personal y divertido
src/app.js     arranque, navegación y acciones comunes
```

## Límites honestos
Los nutrientes son aproximaciones por 100 g procedentes de tablas públicas, y los precios son orientativos. No es consejo médico. Las alergias se excluyen en Ajustes, pero siempre hay que revisar las etiquetas.
