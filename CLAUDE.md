# CLAUDE.md — Austral (juego de Punta Arenas)

Guía para Claude Code (y cualquiera) que trabaje en este proyecto.

## Qué es
Juego web de mundo abierto, **original** (no usar nombres, arte ni música de GTA ni de otros juegos), sobre el mapa
real de Punta Arenas. Vanilla JS + Three.js r170 (CDN, importmap en `game/index.html`). Sin build: se edita y se recarga.

## Cómo correrlo
- `abrir.bat` → `tools/servidor_juego.py` (estático, **sin caché**, 127.0.0.1:8765) + `tools/servidor_editor.py`
  (127.0.0.1:8766: modo editor y conversación con IA).
- Probar SIEMPRE en una pestaña aparte `http://127.0.0.1:8765/index.html?prueba=N`; respaldar/restaurar las claves
  `austral_*` de localStorage (son la partida del jugador). Las globales de `game.js` se pueden manejar desde la consola
  (`player`, `cars`, `gente`, `setView(n)`, `buscado`, `dinero`...).
- Después de cada edición, verificar sintaxis: `node -e "new Function(require('fs').readFileSync('game/X.js','utf8'))"`
  (para módulos, quitar las líneas `import`). Un `sed` mal hecho ya rompió el juego: verificar siempre.

## Coordenadas
Metros. x = este, y/z = sur, origen Plaza Muñoz Gamero (-53.16260, -70.90810).
`x = (lon - lon0) * cos(lat0) * 111320`, `z = -(lat - lat0) * 110540`.

## Archivos (game/)
- `map.js` (generado por `tools/armar_mapa.py`: calles, 57 mil edificios, POIs, barrios, árboles, DEM) y `lejano.js`.
- `game.js` núcleo 2D: grilla, tráfico (grafo `GN`/`OUT`), física del auto, cámaras, mapa. Scripts clásicos con
  globales compartidas; el orden de carga está en `index.html`.
- `vista3d.js` (módulo) toda la vista 3D: terreno, calles, edificios por material/barrio, autos (CAR_TYPES + tuning
  `c.mod`, `c.modV++` reconstruye), personas, cielo/clima, marcadores (`window.MARCADORES`), letreros
  (`window.LETREROS`), marcas de derrape (`window.MARCAS`), objetos de misiones (`window.OBJETOS_MISION`).
- `personajes.js` (módulo) personas Quaternius con ropa pintada en shader (zonas + "holgar") y animaciones.
- `vida.js` peatones, celular "Ruta Austral" (viajes), menú de interacción, Carabineros (persecución).
- `policia.js` testigos/denuncias/rastro estilo GTA VI · `pelea.js` vida, combos, bloqueo (Q) · `combate.js` golpes
  · `armas.js` palo/pala/martillo/cuchillo + rueda (Tab) · `ia.js` comportamiento y chat con IA de los NPC.
- `choques.js` conductores que reclaman · `derrape.js` marcas + carreras callejeras · `tuning.js` talleres y flaites
  · `pololos.js` app "Muro Austral" (fletes, leña, muralla) · `casino.js`/`casino3d.js` Casino Dreams
  · `super.js` supermercados · `tienda.js` kioscos · `radio.js` radios online · `mapa.js` mapa con zoom y GPS
  · `clima.js` · `sonido.js` (Web Audio procedural) · `editor.js` modo editor (O) · `ciudad_extra.js` detalles de la
  ciudad (monumentos, paraderos, placas, plazas) · `estilos_barrios.js` colores/materiales por barrio y
  `window.ESTILOS_ZONAS` (zonas puntuales pedidas desde el editor).

## Modo editor (flujo con el jugador)
En el juego: O → apuntar → G deja una nota (con Street View del punto) → `data/editor_pedidos.json`. En cada vuelta de
trabajo: leer las notas "pendiente", mirar su Street View, aplicar el cambio (zonas en `estilos_barrios.js`, detalles
en `ciudad_extra.js`, borrar con `game/ediciones.json`) y escribir `estado` y `respuesta`. Ese JSON no se sube a git.

## IA de los NPC
`tools/servidor_editor.py` → `POST /ia/hablar` usa el SDK de Python `anthropic` (modelo `claude-opus-5-5`, effort
low, salida estructurada `{texto, animo}`, fallbacks "default"). Credenciales: `ant auth login` o `ANTHROPIC_API_KEY`;
nunca en el navegador ni en el repo.

## Avance y pendientes
`PLAN.md` es la bitácora (leerla primero). `AUDITORIA.md` bugs, `HISTORIA.md` guion de misiones (sin aprobar),
`CIUDAD_AVANCE.md` detalles de la ciudad.

## Reglas
- Fidelidad a Punta Arenas: comparar con Street View antes de modelar un lugar.
- Rendimiento: medir fps (meta ≥ 50); usar InstancedMesh/fusión de geometrías; LOD por distancia.
- Nada de violencia gráfica (la gente cae y huye). Sin marcas ni personas reales imitadas.
