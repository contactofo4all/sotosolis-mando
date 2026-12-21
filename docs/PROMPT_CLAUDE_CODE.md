# Prompt de inicio para Claude Code

Copia y pega este texto como primer mensaje en Claude Code, con la carpeta del repositorio abierta.

---

Lee `CLAUDE.md` completo y revisa `index.html`, `samples/` y `docs/referencias/`. Este repositorio es el centro de mando de mi club SOTOSOLIS F.C en ManagerZone. Hoy funciona como un solo archivo HTML. Quiero convertirlo en un proyecto mantenible **sin perder ninguna función ni los datos que ya tengo guardados**.

Trabaja por etapas y muéstrame un resumen breve al cerrar cada una antes de seguir:

1. **Diagnóstico.** Abre la app con un servidor estático local (por ejemplo `python3 -m http.server`) y confirma que las 5 pestañas funcionan con los datos precargados. Lista los problemas que encuentres.
2. **Estructura sin build.** Separa el código en `css/app.css` y módulos ES en `js/` (por ejemplo `datos.js` con los datos precargados, `modelo.js` con roles, afinidad y resistencia, `parsers.js` con plantel, estadísticas, XML, eventos y ratings, `analisis.js` con nota, etiquetas e interpretación, `almacen.js` con IndexedDB y respaldo, y un archivo por pestaña en `js/vistas/`). Mantén las mismas claves de IndexedDB y el mismo formato del respaldo `.json`.
3. **Tests.** Agrega tests con `node --test` (sin dependencias) para los parsers y cálculos, usando `samples/`. Deben cumplirse los resultados que lista la sección «Datos de prueba» de `CLAUDE.md`.
4. **Publicación para iPhone.** Configura GitHub Pages (workflow en `.github/workflows/pages.yml`, o la rama main como fuente) y agrega `manifest.webmanifest` con un ícono, para instalarla desde Safari como app. Explícame en 4 pasos cómo activarlo en GitHub.
5. **Migración de mis datos.** Verifica que un respaldo `.json` exportado desde la versión anterior se importe sin errores en la nueva.

Después de eso seguiremos con mejoras (calibrar la «Nota SS» contra el rating R de ManagerZone, el historial por jugador y la sincronización entre el iPhone y el PC). No las empieces todavía.

Reglas: interfaz en español, no uses frameworks ni bundlers, no inventes datos de ManagerZone y consúltame antes de cambiar fórmulas o reglas de juego.
