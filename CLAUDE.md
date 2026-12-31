# SOTOSOLIS F.C – Centro de mando táctico (ManagerZone)

Contexto permanente del proyecto para Claude Code. Léelo completo antes de cambiar código.

## Qué es

App web **mobile-first** para administrar el club **SOTOSOLIS F.C** en ManagerZone (MZ). El dueño la usa sobre todo desde **Safari en iPhone** (vertical) y también desde el PC. Sirve para:

1. Ver el plantel con tarjetas, fotos y habilidades (pelotitas 0–10).
2. Calcular la afinidad de cada jugador con cada posición según benchmarks Senior y Sub-21.
3. Aplicar la regla de resistencia (9 min por pelotita) y sugerir cambios.
4. Recomendar combos de estilo y agresión según el nivel del rival (Teoría de Combos) y mostrar las contratácticas.
5. Sugerir el XI ideal con 3 cambios programados.
6. Llevar el historial de partidos y saber qué táctica rinde mejor contra cada rival.
7. Analizar cada partido (tabla de estadísticas MZ, XML de táctica y eventos 2D): puntuar a cada jugador según su posición y acumular un historial por jugador.
8. Seguir a los juveniles: qué habilidades subir para llegar al ideal Senior.

**El usuario no programa.** La interfaz debe ser en español, clara y sin jerga técnica. Las explicaciones al usuario deben ser breves y formales.

## Restricciones técnicas (no romper)

- **Sin backend, sin build, sin Docker.** HTML + CSS + JavaScript puro. Si se divide en archivos, se usan módulos ES nativos (`<script type="module">`) cargados por ruta relativa; nada de bundlers.
- Debe funcionar servido como sitio estático (GitHub Pages recomendado, HTTPS) y abrirse en iPhone con «Agregar a pantalla de inicio».
- Persistencia: **IndexedDB** (base `sotosolis-mando`, store `kv`, claves `players`, `matches`, `analyses`, `set`). Respaldo con `localStorage` si IndexedDB falla. **No cambiar nombres de claves ni ids sin escribir una migración**: el usuario ya tiene datos guardados.
- Exportar e importar el respaldo completo en `.json` (formato `{app:'sotosolis-mando', v:1, players, matches, analyses, set}`). Exportar el plantel en `.csv` con las 20 columnas exactas.
- Safari iOS: `viewport-fit=cover` + `env(safe-area-inset-*)`, botones de 44 px como mínimo, inputs de 16 px (evitan el zoom), hojas modales deslizables.
- Fotos de jugadores: recorte cuadrado a 256×256 en canvas, JPEG con calidad 0.75, guardadas como data URL dentro del jugador.
- Tema oscuro deportivo: fondo pizarra `#0b1220`, verde `#10B981`, cian `#06B6D4` y amarillo `#facc15` para las pelotitas. Fuentes Barlow / Barlow Condensed.
- Todo valor que venga de pegados, XML o JSON se escapa antes de insertarlo en HTML (`esc()`).

## Estado actual

La app tiene 5 pestañas (Plantel, Posiciones, Tácticas, Historial y Partidos) más una hoja de Ajustes. La primera vez que se abre carga los 53 jugadores y el partido de ejemplo vs Yerber FC. La exportación usa una descarga normal con `<a download>` y, si falla, muestra el texto para copiar.

Estructura (módulos ES nativos, sin build; no abre con `file://`):
- `index.html` (estructura), `css/app.css`, `js/app.js` (eventos y arranque).
- `js/util.js`, `js/modelo.js`, `js/estado.js` (`S` datos del usuario, `U` estado de la interfaz), `js/parsers.js`, `js/datos.js`, `js/almacen.js` (IndexedDB, `cargar()`, `backup()`, `csv()`), `js/analisis.js`, `js/graficos.js`, `js/ui.js` (hoja modal, avisos, navegación; `RENDER` lo completa `app.js`).
- `js/vistas/`: `plantel.js`, `posiciones.js`, `tacticas.js`, `historial.js`, `partidos.js`, `ajustes.js`.
- El XML se lee con `readXML()` (propio, en `parsers.js`), no con `DOMParser`, para que funcione igual en el navegador y en Node. Rechaza lo mismo que el navegador; además tolera espacios antes de `<?xml`.
- Publicación: `.github/workflows/pages.yml` corre `node --test` y publica `index.html`, `manifest.webmanifest`, `css/`, `js/` e `icons/` en https://contactofo4all.github.io/sotosolis-mando/. Un archivo nuevo que la app necesite debe agregarse a la lista de copia del workflow.
- Sincronización entre equipos (Google Drive): `js/sync-script.js` (código de Apps Script que el usuario instala en su cuenta, con una clave única), `js/sync.js` (lógica: revisiones, pendientes y conflictos; sin DOM, se prueba en Node) y `js/vistas/sincronizacion.js` (tarjeta en Ajustes, elección ante conflicto y conexión con `?enlace=`). En la nube se guarda exactamente el respaldo `.json` v1. La configuración de cada equipo va en `localStorage` (`sotosolis-sync`), no en IndexedDB ni en el respaldo. `save(k)` avisa de cada cambio (`alCambiar`); `save(k,true)` no avisa (carga inicial y datos que vienen de la nube). Nunca se sobrescribe un lado con cambios sin preguntar. Si se cambia el protocolo del script, subir `VERSION` y mantener compatibilidad con los scripts ya instalados.
- `S` y `U` son objetos compartidos: se modifican sus propiedades, nunca se reasignan. `DB` y `STORE` solo se asignan dentro de `almacen.js`.

## Modelo de datos

```js
player   = { id, num, name, value, salary, age, temp, s:{ve,res,int,pa,rem,ca,at,ctrl,en,pl,bp}, exp, ef, t, photo, notes, pid, pot, max }
           // pot:{h:[k,k],hs:2-4,l:[k,k],ls,s:1-4} informe del ojeador; max:[k] habilidades al máximo (rojo en MZ). Opcionales.
match    = { id, anaId, date, tourn, rival, tier:'mf'|'f'|'m'|'d', tid, tname, form, atk, sty:'O'|'N'|'D', agg:'A'|'N'|'P', rtid, rtac, mval, rval, gf, gc, pos, shots, notes }
           // auto:1 si lo creó el registro automático (tier, sty y agg pueden quedar vacíos). anaId: análisis del partido (los antiguos se enlazan por fecha y rival). tid/rtid: id de la táctica guardada (S.set.tacticas); mval/rval: valor de cada equipo en USD. Opcionales: los partidos antiguos no los tienen.
analysis = { id, date, comp, teams:[{name, players:[stat], totalRaw, check, sum:{value,age,fouls,corners,sog,poss}}], mine:0|1,
             ratings:{nombreNormalizado:valor}, raw:{hx,ax,he,ae}, tac:{home,away}, ev:{home:[evento],away:[evento]}, hist:1, orden }
           // hist: ya pasó por el registro automático en el historial.
stat     = { num, name, po, min, gs, a, dis, gp, dg, dgp, ec, pas, pase, pasf, pasp, distpas, int, ent, ente, entf, entp, pos(seg), posp, dist, distpos, velpos, velcorr, cor, tl, pen, ta, tr, par }
evento   = { min, type:'Save'|'Goal'|'Miss'|'Sub'|..., name, num, out?:{name,num} }
```

`teams[0]` es siempre el local. `mine` indica cuál es SOTOSOLIS F.C.

## Reglas de juego (fuente: docs/referencias/)

### Columnas de la «Plantilla Resumida» (extensión MZY), 20 en total
`N° | Nombre | Valor | Sueldo | Edad | Temp | Ve | Res | In | Pa | Rem | Ca | At | Ctrl | En | PL | BP | Exp | EF | T`
- T = suma de las 11 habilidades (validar cuadratura). EF va de 0 a 9 (alerta si es < 9).
- Pegado desde MZ: 5 líneas por jugador (N°, Nombre, «1 547 013 USD», «21 162 USD», 16 números). También se acepta 1 línea por jugador separada por `\t`, `|` o `;`. Hay que limpiar `\u00A0`.

### Benchmarks (ponderación = valor ideal; cada aporte se topa al 100%)
Senior (edad > 21):
- Arquero: At 10, In 10, Res 8, PL 7
- Defensor: En 10, Res 9, In 9, PL 8, Ve 7
- Medio (P. Cortos): En 9, Res 9, In 9, Ve 8, Ctrl 8, Pa 8
- Medio (Extremos): PL 9, En 9, In 9, Res 9, Ctrl 8, Pa 7, Ve 7
- Extremo: PL 10, Ve 9, In 9, Ctrl 9, Res 6
- Delantero (P. Cortos): Rem 10, In 9, Ctrl 9, Pa 8, Ve 8, Res 7
- Del. Cabeceador: Ca 10, Rem 10, Ctrl 9, In 9, Res 7, Ve 6

Sub-21 (edad ≤ 21):
- Arquero: At 10, Res 7, PL 6, In 5
- Defensor: En 9, Res 9, Ve 7, PL 7, In 5
- Medio: En 8, Res 8, PL 7, Ve 5, Ctrl 5, In 4, Pa 4
- Extremo: PL 10, Ve 7, Res 7, Ctrl 7, In 4
- Delantero (P. Cortos): Rem 9, Ve 8, Ctrl 8, Res 6, Pa 6, In 4
- Del. Cabeceador: Ca 9, Rem 9, Ctrl 7, Res 6, Ve 5, In 5

Afinidad (fórmula aprobada por el usuario en diciembre de 2026; antes era `Σ min(skill/ideal,1) × ideal / Σ ideal`):
- `r = min(skill/ideal, 1)`; `base = Σ r² × ideal / Σ ideal` (el déficit pesa más que el cumplimiento).
- Habilidad imprescindible: ideal ≥ 9 en el rol. Si a alguna le faltan 2 pelotitas o más, `afinidad = base × r` de la peor de ellas.
- Está en `aff()` (`modelo.js`), con `IMPRESCINDIBLE` y `FALTA_IMPRESCINDIBLE`. Se etiqueta como «Cálculo estimado».

Valoración (aprobada por el usuario, dic. 2026; `valoracion()` en `modelo.js`, `aff()` la entrega como `v`):
- `valoración = afinidad × (0,8 + 0,2 × complementos)`. Complementos (0–1): 40 % habilidades secundarias (las que no están en el ideal del rol, sin Atajando en jugadores de campo; promedio sobre 10), 40 % total de las 11 habilidades sobre 110 (sin estado físico) y 20 % experiencia sobre 10. Arquero: 70 % total y 30 % experiencia.
- La afinidad sigue decidiendo el umbral de la plantilla (65 % / 60 %); la valoración ordena dentro de cada grupo y el reparto, y el lugar en «Evaluar jugador del mercado».

### Estándar por edad (pedido del usuario, dic. 2026)
- En modo automático (`setOf`, `EDAD_SENIOR` = 18): estándar Senior desde los 18 años; Sub-21 solo para menores de 18. Antes era Senior solo desde los 22. Las categorías del plantel (Senior > 21, Sub-21 19–21, Juveniles ≤ 18) no cambian.

### Importar plantel: bajas
- Si el pegado trae al menos el 80 % del plantel guardado (planilla completa), la casilla para eliminar a los jugadores que ya no están viene marcada y los nombra (criterio propio); si no, desmarcada.

### Resistencia
100% hasta el minuto `Res × 9`; después pierde 1 pelotita cada 9 minutos: `pérdida = floor((min − Res×9)/9)` si min > Res×9.

### Teoría de Combos
Estilo (Ofensivo 3, Normal 2, Defensivo 1) + Agresión (Agresivo 3, Normal 2, Pasivo 1). En una liga de 12: 1°–3° Muy Fuerte → N-P o D-N; 4°–6° Fuerte → O-P, N-N o D-A; 7°–9° Medio → O-N o N-A; 10°–12° Débil → O-A. Ligas de otro tamaño: cuartiles.

### Contratácticas
9 ofensivas y 9 defensivas, con las coordenadas de cada punto en `CT_ATT` / `CT_DEF` (dibujadas desde `docs/referencias/contratacticas-*.png`).

### Tabla de estadísticas de partido MZ (31 columnas después de N° y Nombre)
`Po, Min, Gs, A(asist.), Dis, G%, DG, DisG%, EC, Pas, PasE, PasF, Pas%, DistPas, Int, Ent, EntE, EntF, Ent%, Pos, Pos%, Dist, DistPos, VelPos, VelCorr, Cor, TL, Pen, A(amarillas), R(rojas), Par`
- La columna 4 (A = asistencias) y la 29 (A = tarjetas amarillas) son distintas.
- La fila «Equipo» separa los equipos y sirve para validar los totales.
- Los nombres pueden traer acentos, Ș, CJK (梅霖德), etc.

### Vista 2D del partido
- `CopiarXML(local/visitante)` → `<SoccerTactics><Team tactics playstyle aggression/><Pos pos="goalie|normal" pid x y x1 y1 x2 y2 pt fk/>…`. Cancha de unos 210 × 330; y = 315 es el propio arco. La formación se deduce agrupando por `y` (umbral de 30).
- **Observado:** los dos XML del partido de ejemplo traen los mismos 11 pid, así que el pid solo es confiable para el propio equipo. `tactics/playstyle/aggression` llegan como «null».
- Eventos: líneas `86' Edmund Lewicki(9)↑ Amos Marchesani(17)↓`, `22' Gheorghe Ispir(11) Goal`, `7' Tomas Donovan(1) Save`, `53' X(19) Miss`. Cada columna corresponde a los eventos de los jugadores de ese equipo («Save» = atajada de su propio arquero). Se ignoran las líneas `null null null` y `preset60'[…]`.

### Nota de rendimiento «Nota SS» (estimada, 0–10)
Está en `nota()` (`analisis.js`), con los pesos en `NOTA_POS` y `NOTA_COMUN`. Recalibrada con autorización del usuario (diciembre de 2026); no se cambia sin consultarle.
- Base 6 para todos. Las acciones repetidas (pases, entradas, intercepciones, remates, atajadas) se cuentan por cada 90 minutos (divisor mínimo 45) y pesan según los minutos jugados (completas desde 60').
- Goles, asistencias, goles en contra (EC, −1,5), tarjetas (amarilla −0,5, roja −2) y resultado (victoria +0,2, derrota −0,2) valen completos.
- Precisión de pases: entre −1 y +1, completa desde 15 pases; la mitad para arquero y delantero.
- Goles recibidos con el jugador en cancha (eventos 2D; si faltan, proporcional a los minutos): arquero −0,6, defensa −0,3, mediocampista −0,1. Valla invicta desde 60': arquero +0,7, defensa +0,4.
- Sobre 8,5 cada punto vale la mitad. TL (tiros libres) solo se muestra; Pen (penales) se omite por decisión del usuario. Distancia y velocidad no se usan.
- La pestaña Partidos explica el cálculo («¿Cómo se calcula la Nota SS?»), armado con los mismos pesos.

### Nota del partido (decisión del usuario, dic. 2026)
- La nota es solo la Nota SS (estadísticas del partido); no se intenta imitar el rating R de MZ. Se quitaron el campo de ratings R y la calibración (`js/calibracion.js`). Los `ratings` y `S.set.calib` que ya existan en los datos del usuario no se borran; simplemente no se usan. `escala()` está en `analisis.js`.

### Nuevo análisis
- Local automático: el primer equipo de la tabla es el local (así lo copia MZ; coincide con el partido de ejemplo). El nombre de cada equipo es la línea anterior al encabezado «Po Min Gs…» (`parseStats`); si no está, se usa la fila «Equipo». Hay un botón «Invertir local y visita».
- Su equipo: por el nombre del club (sin espacios ni puntos) o por la cantidad de jugadores reconocidos.
- Lado del XML y de los eventos (`js/orden-crudos.js`, sin DOM; pedido del usuario, dic. 2026: el equipo de la izquierda no siempre es el local de MZ): `ordenarCrudos()` intercambia los dos XML si el de su equipo no coincide con una táctica suya (tipo «mia», distancia ≤ 4) y el otro sí; intercambia los eventos si sus nombres (inicial + apellidos, porque la tabla abrevia «T. Donovan») coinciden mejor con el equipo contrario. Si no puede decidir, no cambia nada y avisa. El resultado queda en `analysis.orden = {xml, eventos}` ('ok' | 'invertido' | 'sin_dato') y se muestra en «Formaciones del partido».
- Los XML de táctica local y visitante son obligatorios. Los eventos 2D no se pueden copiar desde MZ (comprobado por el usuario, dic. 2026): el formulario ya no los pide; el campo solo aparece al editar un análisis antiguo que los trae. Sin eventos, la Nota SS usa los minutos de la tabla (goles recibidos proporcionales) y no hay «Dominio por tramos».
- El XML de la vista 2D es una foto fija (comprobado por el usuario: el XML copiado al inicio y al final del partido es idéntico, aunque hubo cambios `preset50'/60'/70'`): no sirve para detectar cambios de formación durante el partido.
- Competición: lista `Liga, Liga Mundial, Copa Oficial, Amistoso` + las que agregue el usuario en «Otra…» (`S.set.comps`; `js/vistas/competicion.js`). Se usa también en el historial.

### Mis tácticas (`js/tacticas-lib.js`, sin DOM; tarjeta 4 de la pestaña Tácticas)
- `S.set.tacticas = [{id, name, formation, pos:[{pos,x,y}]}]` (viaja en el respaldo y la sincronización). Se agregan pegando el XML exportado de MZ o con «Guardar con nombre» desde un partido.
- Cada táctica guarda `tipo:'mia'|'rival'` (sin tipo = mía), la formación inicial (x, y), las alternativas 1 y 2 (x1/y1, x2/y2) y su estilo (`estilo`). Las reglas (`<TacticRule>`) no se guardan, por decisión del usuario; `cargar()` borra las que hubieran quedado.
- Identificación: asignación óptima de los 10 jugadores de campo entre el XML del partido y la formación inicial y cada alternativa de cada táctica (también reflejada izquierda ↔ derecha); se reconoce si la distancia media es ≤ 4 unidades (criterio propio; el XML del partido trae las coordenadas exactas y entre tácticas distintas del usuario la menor distancia es 7,7). Ante la misma distancia gana la formación inicial: varias alternativas son copia de otra táctica (alternativa 1 de PANAL = SUECA, alternativa 2 = MATANZA). Prioridad (dic. 2026): 1) coincidencia exacta (< 0,5; p. ej. un partido corregido a mano), 2) una formación inicial reconocida (≤ 4), aunque la alternativa de otra táctica quede más cerca (vs Hungarian Olympic: SUECA inicial a 2,2 y MATANZA alternativa 1 a 1,0; el usuario confirmó SUECA), 3) la menor distancia. En el partido de ejemplo, SOTOSOLIS jugó SUECA (distancia 0).
- Orientación (observado por el usuario, dic. 2026, Copa vs Hungarian Olympic): en algunos partidos el XML trae los jugadores de campo invertidos de arriba abajo (el arquero sigue en y = 315). `orientar()` (en `applyRaw` y `ordenarCrudos`) los voltea (se decide probando y' = c − y con c entre 318 y 334, pero siempre se voltea con `ESPEJO` = 326, ajustado con los datos del usuario) si así coinciden mejor con una táctica guardada por el usuario (no las genéricas automáticas); si no coincide ninguna, voltea cuando hay más jugadores en ataque (y < 110) que en defensa (y ≥ 200). La táctica genérica se crea ya volteada. `cargar()` relee una vez los análisis guardados (`S.set.orientacion`, `reorientarAnalisis()`): voltea las genéricas que habían quedado invertidas y las une con la táctica que coincida.
- Corregir una táctica guardada por el usuario («¿No era X?», `reasignarTactica`): solo cambia el partido (a otra táctica guardada o a una genérica nueva) y quita de las demás tácticas las posiciones de ese XML; nunca une ni renombra la táctica del usuario. Unir y renombrar solo se ofrecen para las genéricas automáticas. `cargar()` corrige una vez (`S.set.orientacion` = 2, `reidentificarPartidos`) los partidos que la corrección anterior había unido con la táctica equivocada.
- La formación de «Mis tácticas» se nombra por zonas (defensa y ≥ 200, ataque y < 110), como en MZ; comprobado con las 7 tácticas del usuario (PANAL 3-4-3, 5-3-2, CABILDO 5-4-1, SUECA 4-3-3, ANTI SUECA 4-3-3, MATANZA 5-3-2, LADEADA 4-4-2). La formación de los partidos sigue usando `formationOf` (sin cambios).
- `TACTICAS_INICIALES` (en `datos.js`): las 7 tácticas entregadas por el usuario. `cargar()` agrega las que falten por nombre, una vez por versión de precarga (`S.set.tacPre`, hoy 2), para que una táctica borrada no vuelva.

### Historial por jugador (`js/historial-jugador.js`, sin DOM)
- `perfOf(p)` (en `analisis.js`) da los partidos del jugador con su equipo (`an.mine`): `{an, st, n (puntaje), r (R MZ), opp, gf, gc, res:'V'|'E'|'D'}`.
- Rendimiento: `tacDe()` guarda en memoria la táctica identificada de cada análisis (se invalida con una firma de «Mis tácticas») y `norm()` memoriza sus resultados; sin esto, «Por jugador» tardaba unos 23 s con 15 partidos.
- `resumen()` suma minutos, goles, asistencias, remates, pases, entradas, intercepciones, atajadas y tarjetas; promedio y mejor Nota SS; por 90' solo desde 90 minutos jugados; porcentajes sin intentos quedan vacíos.
- Tendencia (criterio de presentación, no regla de MZ): promedio de los 3 partidos más recientes contra el de los anteriores; requiere 4 partidos con puntaje; «En alza»/«En baja» desde ±0,3.
- Interfaz: tarjeta «Rendimiento en partidos» de la ficha (totales, por 90', tendencia, gráfico de una serie con las líneas Alto/Bajo de `escala()` y tabla) y el modo «Por jugador» de la pestaña Partidos (tabla ordenable; tocar una fila abre la ficha). Las columnas usan nombres completos (Posición, Pases, Intercepciones…).

### Historial táctico (`js/historial-tacticas.js`, sin DOM)
- El formulario elige «Mi táctica» y «Táctica del rival» de la lista de tácticas guardadas, o «Nueva: pegar XML…» (se guarda con nombre y tipo). Al elegir la propia se completan ataque, estilo y agresión desde su `estilo`.
- Valor de ambos equipos (millones USD en el formulario; se guarda en USD). Rival «más caro» / «más barato» = más de 10 % sobre o bajo el valor propio (criterio propio, `MARGEN`).
- Tablas: mis tácticas (G-E-P total y contra más caros, similares y más baratos), tácticas rivales (ordenadas por cuántos puntos nos quitan, mejor respuesta propia, «nos ganó siendo más barato», «le ganamos siendo más caro») y la matriz mi táctica vs táctica rival.
- El nuevo análisis también pide el valor de ambos equipos (opcional) y lo pasa al historial.
- Ficha del jugador: tabla «Según la táctica del equipo» (nota promedio por táctica identificada en el XML del partido).

### Registro automático (`js/auto-historial.js`, sin DOM; pedido del usuario, dic. 2026)
- Al procesar un análisis se crea solo su partido del historial (`registrarAnalisis`): fecha, competición, rival, tácticas, valores, goles, posesión y remates a puerta. El nivel del rival no se deduce (queda vacío; el usuario puede editarlo). Si el partido ya estaba registrado a mano, se respeta y no se crean tácticas.
- Táctica de un equipo que no coincide con ninguna guardada: se guarda sola como «Rival 5-2-1-1-1» o «Propia …» (`nombreGenerico`, `auto:true`), para acumular datos.
- Corregir (tarjeta «Formaciones del partido»): «Es la misma que…» une la táctica con otra (`unirTacticas`: sus posiciones pasan a `extra` de la elegida, los partidos se corrigen y la genérica se elimina) o «Cambiar nombre» (`renombrarTactica`). En un partido registrado a mano con táctica sin reconocer, «Asignar esa táctica» (`asignarTactica`). Las posiciones en `extra` se comparan igual que las alternativas.
- `cargar()` pasa una vez al historial los análisis antiguos sin `hist`.
- Los nombres del historial salen de la táctica guardada (`tid`/`rtid`), así un cambio de nombre o una unión se refleja en todas las tablas.
- Historial abre con «¿Qué táctica conviene?»: su táctica más efectiva y, contra cada táctica rival, la propia con mejor efectividad.

### Interfaz general
- Hojas modales: si el usuario escribió o eligió algo, cerrar tocando fuera, con ✕ o deslizando pide confirmación (`cerrarHoja`, `ui.js`).
- Partidos abre en «Por jugador» (decisión del usuario; `U.anaModo` = 'jugador'), con «+ Nuevo partido» en ambas vistas. En «Por partido», el partido se elige en una lista desplegable (`#anaSel`), no en botones horizontales.

### Historial ↔ Partidos (`js/seleccion.js`, sin DOM; `js/vistas/filtros.js`)
- Dos pestañas enlazadas (decisión del usuario). Cada partido del historial se une a su análisis (`anaId` o misma fecha y rival) y despliega «Mejores jugadores» (Nota SS de mayor a menor) y «Ver análisis completo»; el análisis muestra «Ver en historial».
- Filtros compartidos `U.fil` (competición, nivel del rival, mi táctica, rival, desde, hasta). El nivel sale del partido del historial enlazado.
- Rendimiento de jugadores: por defecto los 15 análisis más recientes según los filtros; con casillas se eligen a mano (`U.sel`, parte de la selección actual). La ficha, la comparación y la tabla por jugador usan esa selección. `U.fil` y `U.sel` se guardan en `localStorage` (`sotosolis-vista`, por equipo; no van en el respaldo ni en la nube) con `guardarVista()` y se leen al abrir con `cargarVista()`.

### Cómo vienen los jugadores (`evolucion()` en `historial-jugador.js`; primera tarjeta de Partidos → «Por jugador», pedido del usuario)
- Listas «En alza» y «En baja» (misma tendencia de la ficha: últimos 3 contra los anteriores, desde 4 partidos, ±0,3).
- Tabla: jugador, promedio de los últimos 3, tendencia y la Nota SS de cada uno de los últimos 8 partidos de la selección (del más reciente al más antiguo; «·» = no jugó; minutos si jugó menos de 45). Ordenada por el promedio de los últimos 3.

### Comparar jugadores (`js/comparar.js`, sin DOM; tarjeta en Partidos → «Por jugador»)
- Filtro por posición habitual y hasta 4 jugadores (al inicio, los 2 con más minutos). Botón «Comparar con otros jugadores» en la ficha.
- Filas: Nota SS promedio, partidos, minutos, resultados, goles, asistencias, G+A por 90', remates a puerta, pases %, entradas %, entradas ganadas e intercepciones por 90', atajadas (si hay arquero), tarjetas (gana el menor) y tendencia; luego afinidad con su puesto y las habilidades del ideal de su posición (Ar→ARQ, De→DEF, Me→MPC o MED Sub-21, At→DPC).
- ▲ marca el mejor valor solo si hay 2 o más valores y no son todos iguales.

### Posiciones: plantilla recomendada (`js/plantilla.js`, sin DOM; pedido del usuario)
- Cupos: 4 arqueros, 6 defensores, 5 mediocampistas (pases cortos o extremos, el mejor de los dos para el jugador), 4 extremos, 4 delanteros de pases cortos y 3 cabeceadores.
- Cada jugador puede aparecer hasta en 2 roles (`MAX_ROLES`), nunca dos veces en el mismo; solo entran jugadores con afinidad ≥ 65 % (`UMBRAL`); arqueros ≥ 60 % (`UMBRAL_ARQUERO`, pedido del usuario). Ambos son criterio propio. Si un rol no se completa se muestra «Faltan N» (no se rellena por descarte).
- Reparto de mayor a menor valoración (el umbral es de afinidad); todos se miden con el estándar Senior (decisión del usuario), sin importar el modo elegido.

### Evaluar jugador del mercado (`js/mercado.js`, sin DOM; `js/vistas/mercado.js`; Posiciones; pedido del usuario)
- Se pega la ficha de transferencias de MZ. `parseMercado()` lee las 11 habilidades por el valor entre paréntesis («Velocidad1 … (8)»; la cifra pegada al nombre es la marca H/L de la extensión), o «Habilidad 8» por línea; edad, valor, sueldo, experiencia, estado físico, «Total de atributos» (valida la suma) y el encabezado del ojeador con `parsePotencial`. Lo que no encuentra queda vacío y se avisa; los valores se pueden corregir a mano.
- `evaluar()`: afinidad Senior en cada rol y su lugar entre los jugadores propios (se muestran los roles de los grupos donde entraría y su mejor rol; el resto, plegado en «Ver los otros roles»); lista completa del grupo con él incluido y quién queda fuera; «Comparar con un jugador de su plantel» (elegir rol y jugador); plantilla recomendada con y sin él (mismas reglas: umbral y 2 roles) para decir dónde entraría y a quién dejaría fuera; tabla de habilidades del ideal contra ese jugador. Desde 30 años avisa del declive de Velocidad y Resistencia. No considera precio ni sueldo. No guarda al jugador.

### Comparación con equipos top (`js/referencia-top.js`, sin DOM; `js/vistas/top.js`; tarjeta plegada en Plantel; pedido del usuario, dic. 2026)
- `TOP`: valor y edad de los jugadores de 7 equipos top entregados por el usuario (Plantilla Resumida, 31-12-2026). Estándar = mediana de los 7 equipos, con mínimo y máximo (criterio propio).
- Indicadores: jugadores por categoría (hasta 18, 19–21, 22 o más), total, jugadores de 1,2 M o más (`ELITE`, criterio propio), valor de los 16 más valiosos, promedio de los 11 más valiosos, edad media de los 16 más valiosos y valor por categoría. «Valor para su edad»: valor de cada jugador contra el valor mediano de los top a su misma edad.
- Observado: los 7 equipos tienen exactamente 23 jugadores de 18 años o menos (posible límite del juego, sin confirmar). No usa habilidades. Para actualizar la referencia, reemplazar `TOP` y `TOP_FECHA` (y el test).

### Orientación de entrenamiento (`js/entrenamiento.js`, sin DOM; ficha y «Desarrollo de juveniles» en Posiciones)
- Informe del ojeador: se pega la página «Perfiles de Jugadores» (`1. Nombre[H4 Hab,Hab] [L2 Hab,Hab] S1` + `id: …`); se une por pid o nombre y completa el pid si falta. Las habilidades al máximo (rojo) se leen del formato al pegar la Plantilla Resumida (abajo); también se pueden marcar a mano en «Editar datos».
- Habilidades al máximo al importar (pedido del usuario, dic. 2026, para actualizar el plantel a diario con un solo pegado): el evento `paste` de `#impTxt` guarda el HTML del portapapeles (`U.impHtml`); `maxDesdeHtml()` (`parsers.js`, sin DOM) recorre las filas y marca las celdas de habilidad con color de texto rojo (`style color` o `<font color>`; el fondo no cuenta). Comprobado en Chromium: al copiar, el color puesto por clase CSS llega escrito en el HTML. Solo reemplaza `max` si hay al menos una celda roja; si no, conserva lo marcado y ofrece descargar el formato pegado para revisarlo. Pendiente: confirmar con un pegado real de MZ.
- Sus 3 mejores opciones (ficha → Posiciones; `opcionesRol()`, criterio propio, pedido del usuario): afinidad alcanzable si cada habilidad sube hasta su techo (`techo()`), salvo las marcadas al máximo, las L (se consideran sin subir) y Ve/Res desde los 30 años; orden por el promedio entre la afinidad actual y la alcanzable, luego H clave, luego afinidad actual. Sin informe ni máximos, por afinidad actual. Se muestran 3; el resto, plegado.
- S = velocidad de entrenamiento (1 muy lento … 4 muy rápido).
- Plan hacia el ideal Senior de su mejor rol: no recomienda habilidades al máximo ni Ve/Res desde los 30 años (declinan); orden H → resto → L, y dentro de cada grupo faltante × peso.
- Techo estimado según el estudio de potencial entregado por el usuario (no oficial): el ojeador califica las 4 mejores habilidades; H4 suman 37–40 (con al menos un 10), H3 34–36, H2 ≤ 33 (hipótesis); ninguna habilidad no H supera a una H que llegó a su máximo.
- Color de la línea de cada habilidad (`estadoHab`): rojo si está marcada al máximo (tiene prioridad, pedido del usuario dic. 2026), verde si alcanza el ideal de su mejor rol, amarillo si puede subir. En tarjeta y ficha, las habilidades del ideal de su rol se resaltan con su ideal y las demás se atenúan (clases `clave`/`otra`).
- Ficha → «De un vistazo» (`resumenFicha`): principales de su rol con estándar Senior (valor de ideal), al máximo, por subir para su rol, las que no llegarán al ideal y la proyección. La tarjeta muestra la proyección (veredicto y pelotitas a los 23) de los jugadores de 23 años o menos.
- Jugadores de 23 años o menos (`evaluarJoven`, pedido del usuario, dic. 2026): pelotitas esperadas para la edad (`DISCOS_EDAD`, tabla del usuario: 16 → 25, 17 → 30, 18 → 35, 19 → 40, 20 → 45, 21 → 50, 22 → 55, 23 → 60; es la meta al terminar esa edad: al cumplirla se exige la de la edad anterior, 20 para los 16 años por el patrón de +5, pedido del usuario dic. 2026; estados meta / en camino / atrasado; la cifra exacta cuenta como cumple), velocidad de entrenamiento 3–4, H clave (ideal ≥ 8) en un rol Senior y L que no sea clave en ese rol. Cada criterio: cumple, no cumple o sin dato; se muestra «cumple N de M» y «Hacia dónde va» (mejor rol Senior donde sus H son clave). Se usa en Evaluar jugador del mercado, en la ficha y en «Desarrollo de jugadores de 23 años o menos» (Posiciones).
- Proyección de 16 a 23 años (`proyeccion()`, criterio del usuario, dic. 2026; reemplaza al anterior de velocidad + H clave): pelotitas al cumplir 23 = total + lo que sube cada temporada; de 16 a 18 según la velocidad (`CRECE_VEL`: 1 → 4, 2 → 5, 3 → 6, 4 → 7; sin informe, 5) y desde los 19, 5 (`CRECE_BASE`, pendiente de la tabla), sin superar lo que les queda a las habilidades que no están al máximo. Velocidad, H y L solo cuentan de 16 a 18 (de 19 a 23 la afinidad alcanzable ignora H y L). Rol: el primero de «Sus 3 mejores opciones» que pueda alcanzar el umbral (65 %, arquero 60 %). Veredicto: «Primer equipo» con 65 o más (`META_23`; el usuario indicó que los titulares llegan con 70 o más y luego fijó el umbral en 65), «En observación» con 55–64 (`MIN_OBSERVACION`), «Para vender» con menos o si las habilidades al máximo le impiden el umbral en todos los roles. Arquero (pedido del usuario, dic. 2026: Atajando e Inteligencia son las que más lento suben): «Primer equipo» desde 50 (`META_23_ARQ`; observación 40–49; `MARGEN_OBSERVACION` = 10 para todos) y Atajando 10 sí o sí: el rol de arquero solo se considera si ya tiene 10 en Atajando o aún puede llegar (no está al máximo bajo 10 y le quedan temporadas) y si Atajando es su habilidad más alta (empates incluidos) o una H del informe (elegido por el usuario: con la meta de 50, juveniles con Atajando 1 a 6 salían arqueros); si no, se avisa «Atajando quedó en N y se exige 10». `evaluarJoven` muestra velocidad, H y L solo hasta los 18; de 19 a 23, «Habilidades clave al máximo»; siempre, «Pelotitas al cumplir 23 años».

## Datos de prueba
`samples/` tiene el plantel de 53 jugadores y el partido vs Yerber FC (estadísticas, ratings, XML local/visita y eventos). Cualquier cambio en un parser debe seguir procesando estos archivos con los mismos resultados:
- 53 jugadores, todos con T cuadrado.
- Yerber 1 – 2 SOTOSOLIS; validación de la fila Equipo OK en ambos equipos.
- Formaciones: local 4-1-3-2, visita 4-2-1-3.
- Atajadas por eventos: Donovan 16, Lung 13 (coincide con Par).
- Cambios al 86': Marchesani y Festuccia (Res 7 → −2 pelotitas). Ojo: la tabla de MZ registra 82 min para Marchesani; el minuto del cambio sale de los eventos.

Tests en `tests/*.test.js` (`node --test`, sin dependencias). Mientras no existan los archivos de `samples/`, usan los mismos datos precargados en `js/datos.js`. El test de la Nota SS fija los valores actuales: si se recalibra la fórmula (con autorización del usuario), se actualiza ese test.

## Convenciones
- Interfaz y textos en español (Chile), formales y breves.
- Sin abreviaturas en la interfaz (pedido del usuario): nombres completos de habilidades, roles, columnas y resultados. Solo se mantienen las columnas originales de MZ donde se explica el formato que se pega (ayuda del importador y CSV).
- Los cálculos propios se marcan como «Cálculo estimado»; no presentarlos como datos oficiales de MZ.
- No inventar datos: si algo no se puede deducir (por ejemplo, el pid de cada jugador), se pide al usuario que lo asigne.
- Antes de modificar parsers o fórmulas, agregar o actualizar los tests (`node --test`).
