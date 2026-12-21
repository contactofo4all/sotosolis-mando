# SOTOSOLIS F.C – Centro de mando táctico

App web para ManagerZone: plantel, afinidad por posición, resistencia, tácticas y contratácticas, historial de partidos y análisis por jugador. Funciona sin servidor ni instalación.

## Abrirla en el PC
Desde la versión 2 la app está dividida en módulos y **no abre con doble clic** sobre `index.html` (el navegador lo bloquea). Usa su dirección de GitHub Pages o ejecuta en la carpeta:

```
python3 -m http.server 8000
```

y abre http://localhost:8000

## Usarla en el iPhone
Publícala en GitHub Pages (los pasos están en `docs/PROMPT_CLAUDE_CODE.md`, etapa 4). Después ábrela en Safari, toca Compartir → «Agregar a pantalla de inicio».

## Pasar tus datos desde la versión anterior
En la versión anterior: Ajustes → Exportar .json. En esta versión: Ajustes → Importar respaldo .json. Cada dirección web guarda sus datos por separado; el respaldo es la forma de moverlos.

## Tests
Requieren Node 18 o superior, sin instalar nada:

```
node --test
```

## Estructura
- `index.html` – página principal (solo la estructura).
- `css/app.css` – estilos.
- `js/app.js` – arranque y eventos de la interfaz.
- `js/util.js`, `js/modelo.js` (roles, afinidad, resistencia, combos), `js/parsers.js` (plantel, estadísticas, ratings, XML y eventos), `js/analisis.js` (Nota SS e interpretación), `js/graficos.js`, `js/datos.js` (datos precargados), `js/estado.js`, `js/almacen.js` (IndexedDB y respaldo), `js/ui.js`.
- `js/vistas/` – una pestaña por archivo (plantel, posiciones, tácticas, historial, partidos y ajustes).
- `tests/` – tests de parsers y cálculos (`node --test`).
- `package.json` – solo declara los módulos ES y el comando de tests; no hay dependencias.
- `CLAUDE.md` – contexto, reglas de juego y restricciones para Claude Code.
- `docs/PROMPT_CLAUDE_CODE.md` – primer mensaje para Claude Code.
- `docs/referencias/` – imágenes originales (benchmarks, resistencia, combos, contratácticas, capturas de MZ).
- `samples/` – datos reales de prueba (plantel y partido vs Yerber FC).
