# SOTOSOLIS F.C – Centro de mando táctico

App web para ManagerZone: plantel, afinidad por posición, resistencia, tácticas y contratácticas, historial de partidos y análisis por jugador. Funciona sin servidor ni instalación.

## Abrirla en el PC
Haz doble clic en `index.html`, o, mejor, ejecuta en la carpeta:

```
python3 -m http.server 8000
```

y abre http://localhost:8000

## Usarla en el iPhone
Publícala en GitHub Pages (los pasos están en `docs/PROMPT_CLAUDE_CODE.md`, etapa 4). Después ábrela en Safari, toca Compartir → «Agregar a pantalla de inicio».

## Pasar tus datos desde la versión anterior
En la versión anterior: Ajustes → Exportar .json. En esta versión: Ajustes → Importar respaldo .json. Cada dirección web guarda sus datos por separado; el respaldo es la forma de moverlos.

## Estructura
- `index.html` – la app completa (versión 1, un solo archivo).
- `CLAUDE.md` – contexto, reglas de juego y restricciones para Claude Code.
- `docs/PROMPT_CLAUDE_CODE.md` – primer mensaje para Claude Code.
- `docs/referencias/` – imágenes originales (benchmarks, resistencia, combos, contratácticas, capturas de MZ).
- `samples/` – datos reales de prueba (plantel y partido vs Yerber FC).
