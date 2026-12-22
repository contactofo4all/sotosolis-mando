# SOTOSOLIS F.C – Centro de mando táctico

App web para ManagerZone: plantel, afinidad por posición, resistencia, tácticas y contratácticas, historial de partidos y análisis por jugador. Funciona sin servidor ni instalación.

## Abrirla en el PC
Desde la versión 2 la app está dividida en módulos y **no abre con doble clic** sobre `index.html` (el navegador lo bloquea). Usa su dirección de GitHub Pages o ejecuta en la carpeta:

```
python3 -m http.server 8000
```

y abre http://localhost:8000

## Publicarla y usarla en el iPhone
Cada cambio que se sube a `main` corre los tests y, si pasan, se publica solo en GitHub Pages (`.github/workflows/pages.yml`).

1. En GitHub: **Settings → Pages → Build and deployment → Source: «GitHub Actions»**.
2. En la pestaña **Actions**, abre «Publicar en GitHub Pages» y usa **Run workflow** (o vuelve a ejecutar el último intento). Espera el visto bueno verde.
3. Abre en Safari del iPhone: https://contactofo4all.github.io/sotosolis-mando/
4. Toca **Compartir → «Agregar a pantalla de inicio»**. Desde ese ícono se abre como app, a pantalla completa.

Nota: con una cuenta gratuita de GitHub, Pages solo publica repositorios **públicos**. Si el repositorio es privado y tu cuenta es gratuita, cámbialo en **Settings → General → Danger Zone → Change repository visibility**, o usa un plan de pago. Tus datos personales no se suben al repositorio: quedan solo en cada dispositivo.

## Usarla en varios equipos
En **Ajustes → Sincronización entre equipos** se conecta la app a tu Google Drive (se configura una vez, con los pasos que muestra la app). Luego, en ese mismo lugar, «Copiar enlace para otro equipo» y abre ese enlace en cada computador o en el iPhone. Los cambios se suben solos y se descargan al abrir la app. Si dos equipos cambiaron datos a la vez, la app pregunta cuáles conservar. El enlace incluye la clave de tus datos: no lo compartas.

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
- `js/sync.js`, `js/sync-script.js` y `js/vistas/sincronizacion.js` – sincronización con Google Drive.
- `js/tacticas-lib.js` – «Mis tácticas»: identifica la táctica de cada XML por la ubicación de los jugadores.
- `js/vistas/competicion.js` – lista de competiciones.
- `js/historial-jugador.js` – historial por jugador (totales, promedios por 90' y tendencia).
- `js/seleccion.js` – enlace Historial ↔ Partidos, filtros compartidos y partidos usados para el rendimiento (últimos 15 o elegidos).
- `js/auto-historial.js` – registro automático de cada análisis en el historial y tácticas con nombre genérico.
- `js/mercado.js` y `js/vistas/mercado.js` – evaluar un jugador del mercado contra el plantel.
- `js/plantilla.js` – plantilla recomendada (4-6-5-4-4-3): hasta 2 roles por jugador, solo aptos con 65 % o más.
- `js/entrenamiento.js` – informe del ojeador (H, L, velocidad), techo estimado, plan de entrenamiento y proyección de juveniles.
- `js/vistas/` – una pestaña por archivo (plantel, posiciones, tácticas, historial, partidos y ajustes).
- `manifest.webmanifest` e `icons/` – instalación como app (nombre, colores e íconos).
- `.github/workflows/pages.yml` – tests y publicación automática en GitHub Pages.
- `tests/` – tests de parsers y cálculos (`node --test`).
- `package.json` – solo declara los módulos ES y el comando de tests; no hay dependencias.
- `CLAUDE.md` – contexto, reglas de juego y restricciones para Claude Code.
- `docs/PROMPT_CLAUDE_CODE.md` – primer mensaje para Claude Code.
- `docs/referencias/` – imágenes originales (benchmarks, resistencia, combos, contratácticas, capturas de MZ).
- `samples/` – datos reales de prueba (plantel y partido vs Yerber FC).
