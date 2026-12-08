# 🐦 Nutriendo a mi pajarito

App web instalable (PWA) para que Moi coma variado y suficiente, con recetas de 5–15 minutos, sin cuotas ni servidores. Todo se guarda en su móvil.

## Funciones
- **Hoy**: tres ideas por comida, ordenadas de mejor a peor y explicadas (tiempo, dificultad, coste, proteína, fibra y micronutrientes). Registro rápido por texto o dictado, «repetir» con un toque, deshacer y progreso del reto.
- **Apuntar**: entiende frases como «dos huevos con pan y un kiwi» y deja ajustar las raciones.
- **Recetas**: más de 80 recetas sencillas, con buscador y filtros (comida, ≤5 min, favoritas, mías).
  - Cualquier ingrediente se puede quitar o cambiar por otro del mismo tipo. **La app recuerda sus cambios** para esa receta, por ejemplo «salmón sin espinacas».
  - 🚫 «No me gusta nunca» lo quita de todas las recetas; si es el ingrediente principal y no tiene alternativa, esa receta deja de proponerse.
  - ✏️ Moi puede crear sus recetas, hacer «su versión» de cualquier receta y añadir ingredientes que no estén en la lista (con precio y, si quiere, nutrientes de la etiqueta).
- **Semana**: rellena huecos automáticamente buscando variedad, reaprovechando ingredientes y respetando el presupuesto.
- **Compra**: lista de envases, coste estimado, despensa («ya lo tengo»), opción de compartir y **✏️ precios de su súper** (precio y tamaño del envase).
- **Nido**: variedad semanal (AESAN), medias de nutrientes solo con días completos (referencias de EFSA), logros y **🎟 premio**: cada 2 semanas buenas (no hace falta que sean seguidas) gana un vale para una cena o comida contigo. Al canjearlo te envía un mensaje.
- **Ajustes** (⚙️ arriba a la derecha): nombre, presupuesto, tiempo máximo, alimentos excluidos, fotos, recordatorios en el calendario (.ics) y copia de seguridad.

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
- Textos, apodo, mensajes, logros y **reglas del premio** (`REWARD`): [src/personal/config.js](src/personal/config.js).
- Fotos incluidas en la app: copia los archivos en `assets/photos/` y añade sus nombres a `bundledPhotos`. **Ojo:** si el repositorio es público, esas fotos serán públicas; si prefieres mantenerlas privadas, súbelas desde *Ajustes* en el móvil.
- Alimentos: [src/data/foods.js](src/data/foods.js). Recetas: [src/data/recipes.js](src/data/recipes.js).

## Arquitectura
```
src/data/      catálogo de alimentos, recetas y referencias (datos puros)
src/core/      lógica sin interfaz: nutrición, parser, recomendador, catálogo (recetas y precios de Moi), premio, compra, estado y almacenamiento (IndexedDB)
src/ui/        una vista por pestaña y componentes compartidos
src/personal/  todo lo personal y divertido
src/app.js     arranque, navegación y acciones comunes
```

## Límites honestos
Los nutrientes son aproximaciones por 100 g procedentes de tablas públicas, y los precios son orientativos. No es consejo médico. Las alergias se excluyen en Ajustes, pero siempre hay que revisar las etiquetas.
