# Auditoría de bugs — Austral (2026-12-09)

Auditoría de solo lectura. No se modificó ningún archivo del juego ni se usó el navegador.

**Qué se revisó:** `index.html`, `game.js`, `vida.js`, `clima.js`, `sonido.js`, `combate.js`, `ciudad_extra.js` completos.
De `vista3d.js` se leyó completo `build()` (104-319), cielo/ambiente (447-562), mar (701-737) y todo desde
`buildSignals` hasta el final (1012-1389: humanos, autos, `render`, `show`, `proyectar`). Los constructores
estáticos intermedios (texturas, emblemáticos, costanera, ríos, mobiliario: 321-446, 565-700, 740-1011) **no** se
auditaron línea por línea; solo se verificó por grep que no registran listeners ni tocan estado por frame.

**Cómo se confirmó cada cosa:**
- *Confirmado (código)*: se deduce directamente de leer el código.
- *Confirmado (datos)*: además se comprobó con un script de `node` que carga `map.js` sin leerlo a mano.
- *Confirmado (simulación)*: se replicó la función en `node` y se ejecutó.
- *Sospecha*: plausible, pero depende del navegador o de algo que no se puede ver leyendo.

`node --check` pasa en los 7 archivos (vista3d.js como módulo).

---

## CRÍTICO

### C1. El pasajero ofrecido se borra antes de que aceptes el viaje (pasajero invisible)
- **Dónde:** `vida.js:74` (junto con `vida.js:133`).
- **Qué pasa:** `generarOferta()` crea al pasajero con `spawnPeaton(f, 150, 600)`, o sea entre 150 y 600 m. En el
  frame siguiente `updateGente()` borra a todo peatón a más de 280 m que no sea `viaje.pasajero`. Mientras es solo
  una *oferta* todavía no es `viaje.pasajero`, así que si salió a más de 280 m (aprox. 7 de cada 10 ofertas) se
  elimina de `gente`. El viaje sigue funcionando por coordenadas, pero el pasajero ya no se dibuja en 2D ni en 3D.
- **Reproducir:** en auto, T, esperar la oferta, Y. Ir al marcador azul A: la mayoría de las veces no hay nadie,
  igual aparece "se está subiendo…" y el viaje continúa con un pasajero que nunca se vio.
- **Estado:** confirmado (código).
- **Arreglo:** `vida.js:74`
  ```js
  // antes
  if (p !== viaje?.pasajero && Math.hypot(p.x - f.x, p.y - f.y) > 280) { gente.splice(k, 1); continue; }
  // después
  if (p !== viaje?.pasajero && p !== oferta?.pas && Math.hypot(p.x - f.x, p.y - f.y) > 280) { gente.splice(k, 1); continue; }
  ```
  Y en `vida.js:137`, para no dejar un peatón pegado en "espera" cuando no hay destinos:
  ```js
  if (!dests.length) { const i = gente.indexOf(pas); if (i >= 0) gente.splice(i, 1); return null; }
  ```

### C2. Hay destinos de viaje a los que es imposible llegar
- **Dónde:** `vida.js:136-140` (elección del destino) y `vida.js:205-206` (llegada: `d < 25 && v < 1.5`).
- **Qué pasa:** el destino es la coordenada cruda del POI. Si el POI está al centro de un edificio grande o en el
  mar, el auto nunca puede quedar a menos de 25 m. La única salida es cancelar (N), que cuesta 0,3 estrellas.
- **Estado:** confirmado (datos). De 373 destinos posibles, 16 no tienen ningún punto libre a 23 m:
  Lider, Unimarc, Falabella, Ripley, La Polar, Mall Espacio Urbano Pionero, Modulo Central, Pavilion Entertainment,
  Hotel Casino Dreams, Teatro Municipal, Revive Restoran, Big Sandwich, Café Kran-Kreen, Telepizza Express,
  Muelle Loreto y Muelle Stubenrauch. Además 5 POI de categoría "hito" están dentro del polígono del mar
  (Antiguo muelle, Pontón Lord Lonsdale, Muñoz Gamero, Muelle Loreto, Muelle Stubenrauch): acercarse hunde el auto.
- **Reproducir:** aceptar viajes hasta que toque "Lider" o "Falabella"; dar vueltas alrededor del edificio, el
  viaje nunca se completa.
- **Arreglo:** llevar el destino al nodo de calle más cercano (todos los destinos tienen uno a menos de 220 m,
  comprobado). En `vida.js:138-140`:
  ```js
  // antes
  const dest = dests[Math.random() * dests.length | 0];
  // después
  const poi = dests[Math.random() * dests.length | 0];
  const nd = nearestNode(poi.x, poi.y, 400);
  if (nd < 0) { const i = gente.indexOf(pas); if (i >= 0) gente.splice(i, 1); return null; }
  const dest = { ...poi, x: GN[nd][0], y: GN[nd][1] };   // punto de bajada sobre la calle
  ```
  El marcador 3D, la flecha y el minimapa usan `viaje.dest.x/y`, así que se corrigen solos.

### C3. En vista 3D las partículas se acumulan sin límite; al volver a 2D el juego se congela
- **Dónde:** se crean en `game.js:414-417` (polvo del viento, unas 10-15 por segundo), `game.js:477` (humo de
  derrape), `game.js:516` (chispas), `game.js:850-851` (fuego y humo de autos dañados, hasta 18 por segundo por
  auto). Solo se les descuenta vida y se eliminan dentro de `drawParts()` (`game.js:729-748`), que **solo se llama
  en la vista 2D** (`game.js:879-891`). `vista3d.js` no toca `parts` (0 apariciones).
- **Qué pasa:** en 3D el arreglo `parts` crece para siempre. Al volver a 2D todas las partículas siguen "vivas":
  se dibujan de golpe y luego vencen todas juntas con `parts.splice(i, 1)` uno por uno (costo cuadrático).
- **Reproducir:** jugar 10-20 minutos en tercera persona (más rápido si hay un auto echando humo cerca) y apretar C
  hasta volver a la vista de arriba: tirón fuerte o congelamiento de varios segundos y una nube de polvo/humo viejo.
- **Estado:** confirmado (código). La duración exacta del congelamiento es estimación.
- **Arreglo:** separar la actualización del dibujo.
  1. Nueva función en `game.js` (junto a `drawParts`):
     ```js
     function updateParts(dt) { let n = 0; for (const p of parts) { p.life -= dt; if (p.life > 0) parts[n++] = p; } parts.length = n; }
     ```
  2. En `frame()`, antes de `// cámara` (`game.js:870`): `updateParts(dt);`
  3. En `drawParts` (`game.js:730-732`):
     ```js
     // antes
     const p = parts[i]; p.life -= dt;
     if (p.life <= 0) { parts.splice(i, 1); continue; }
     // después
     const p = parts[i];
     ```
  4. No generar polvo en 3D, `game.js:414`: `if (!view && Math.random() < dt * (4 + wind.s * 0.5)) {`

---

## IMPORTANTE

### I1. Un auto estacionado o abandonado bloquea el tráfico NPC para siempre
- **Dónde:** `game.js:319-323` (`check` dentro de `updateNPC`).
- **Qué pasa:** el NPC frena ante cualquier auto dentro de un cono de 37° y 12 m, con velocidad objetivo
  `(d - 6) * 1.5`. No mide la distancia lateral ni tiene forma de rodear. Los autos estacionados se ponen a 3,2 m
  del eje (`game.js:288` y `920`) y el carril NPC va a 1,8 m, así que quedan dentro del cono. El NPC se detiene a
  unos 5 m y no avanza nunca más; los que vienen detrás hacen fila.
- **Estado:** confirmado (simulación): tras 120 s el NPC sigue detenido con velocidad 0, tanto en calle de doble
  sentido como de sentido único. (El cruce de dos NPC de frente sí funciona: solo bajan a 7 m/s un instante.)
- **Reproducir:** al empezar, mirar el auto rojo de la plaza: los NPC de ese carril se paran detrás. O bajarse del
  auto en plena calle y esperar: se arma un taco que solo se deshace alejándose 600 m.
- **Arreglo:** medir en coordenadas del auto (adelante/lateral) y dar paciencia. Reemplazar `game.js:319-323` y
  `331`:
  ```js
  let obst = false;
  const check = (ox, oy, hw, fijo) => {
    const dx = ox - c.x, dy = oy - c.y, ade = dx * fx + dy * fy, lat = Math.abs(dy * fx - dx * fy);
    if (ade < 0.1 || ade > 12 || lat > 0.95 + hw) return;      // fuera de mi carril
    if (fijo) { obst = true; if (c.bloq > 6) return; }          // 6 s detenido: lo pasa
    want = Math.min(want, Math.max(0, (ade - 6) * 1.5));
  };
  for (const o of cars) if (o !== c && !o.dead) check(o.x, o.y, 0.95, !o.npc && o !== player.car);
  ...
  if (!player.car) check(player.x, player.y, 0.45, false);
  c.bloq = obst ? (c.bloq || 0) + dt : 0;
  ```
  Y estacionar más afuera para no invadir el carril: en `game.js:288` y `game.js:920` cambiar `3.2` por `3.9`.

### I2. El clic que captura el mouse en 3D, y el clic que cierra el menú, también dan un golpe
- **Dónde:** `combate.js:48-50` y `77-81`; `game.js:383`; `vida.js:334`.
- **Qué pasa (a):** en 3D hay que hacer clic para capturar el mouse (`game.js:383`). Ese mismo clic dispara
  `pegar()` porque `combate.js` no mira si el puntero está capturado. Pasa al entrar a 3D y después de cada menú
  (`abrirMenu` suelta el puntero, `vida.js:285`).
- **Qué pasa (b):** la protección `combate.js:50` (no pegar si el menú está abierto) nunca actúa cuando se hace clic
  fuera del menú: el listener de `vida.js:334` se registró antes, cierra el menú primero y cuando corre el de
  combate el menú ya está oculto.
- **Reproducir:** en 3D, clic derecho a una persona, 1 (Saludar), clic para volver a mirar con el mouse: le pegas a
  quien acabas de saludar y sube BUSCADO. En 2D: abrir el menú y hacer clic fuera para cerrarlo: golpe.
- **Estado:** confirmado (código; el orden de listeners sale del orden de `<script>` en `index.html:42-46`).
- **Arreglo:**
  `combate.js:49`
  ```js
  if (player.car || enfriar > 0) return;
  if (view && !document.pointerLockElement) return;   // en 3D el primer clic solo captura el mouse
  ```
  `vida.js:334`
  ```js
  addEventListener("mousedown", e => { if (e.button === 0 && $menu.style.display === "block" && !$menu.contains(e.target)) { cerrarMenu(); e.stopImmediatePropagation(); } });
  ```

### I3. Un auto NPC destruido sigue manejando
- **Dónde:** `game.js:849` (`if (c.npc) updateNPC(...)`), `game.js:315` y `game.js:514-521`.
- **Qué pasa:** `damage()` marca `dead = true` pero deja `npc = true`. `updateNPC` no mira `dead`: cuando se acaba
  el `stun` de 3 s, el auto quemado retoma su ruta. Los demás NPC lo ignoran (`!o.dead`) y lo atraviesan.
- **Reproducir:** chocar fuerte varias veces a un NPC hasta que se queme; a los 3 s el auto negro en llamas se va
  manejando.
- **Estado:** confirmado (código).
- **Arreglo:** `game.js:518`
  ```js
  c.dead = true; c.npc = false; c.burn = 6; c.vx = c.vy = 0;
  ```
  (Al dejar de contar como NPC, `game.js:861` repone uno nuevo; el quemado se borra a 400 m por `game.js:859`.)

### I4. Fuga en 3D: cada auto y cada peatón crea geometrías, materiales y texturas que nunca se liberan
- **Dónde:** `vista3d.js:1181-1242` (`carMesh`), `1066-1118` (`makeHuman`), y las bajas en `1277`, `1303`, `1312`.
  No hay ni un `dispose()` en todo el archivo.
- **Qué pasa:** por cada auto se crean unas 30 `BoxGeometry`/`PlaneGeometry` propias (pilares, costuras, manillas,
  espejos, focos, parachoques, patentes, luz de faros), 3-4 materiales (`paint`, `plateMat`, `tailMat`, letrero) y
  1-2 `CanvasTexture` (patente 256x84, letrero de colectivo). Por cada peatón, 5-7 `MeshStandardMaterial`. Al salir
  de rango solo se hace `scene.remove(m)`. Los NPC se reciclan todo el tiempo al manejar (se borran a 600 m y se
  repone uno por frame), así que el número de geometrías y texturas vivas en el renderer solo sube.
- **Reproducir:** manejar 15-20 minutos en 3D cruzando la ciudad; en la consola `renderer.info.memory` no es
  accesible, pero el síntoma es que los fps bajan y la memoria de la pestaña sube con el tiempo.
- **Estado:** confirmado (código) que no se libera nada. El impacto real en fps es estimación.
- **Arreglo:**
  1. Marcar lo compartido. Después de `vista3d.js:1161`:
     ```js
     for (const x of [tireGeo, rimGeo, hubGeo, archGeo, tireMat, rimMat, plasticMat, glassMat, headMat, chromeMat, seamMat]) x.userData.compartido = true;
     ```
     En `carGeos` (`1149`), antes del `return`: `body.userData.compartido = glass.userData.compartido = true;`
     En `geo()` (`1065`): `function geo(k, f) { if (!GEO[k]) { GEO[k] = f(); GEO[k].userData.compartido = true; } return GEO[k]; }`
     En `buildPozosDeLuz` (`495`), al final: `faroMat.userData.compartido = true;`
  2. Función de baja (junto a `render`):
     ```js
     function liberar(m) {
       scene.remove(m);
       m.traverse(o => {
         if (!o.isMesh) return;
         if (!o.geometry.userData.compartido) o.geometry.dispose();
         const mt = o.material;
         if (!mt.userData.compartido) { if (mt.map) mt.map.dispose(); mt.dispose(); }
       });
     }
     ```
  3. En `1277`, `1303` y `1312` cambiar `scene.remove(m)` / `scene.remove(mm)` por `liberar(m)` / `liberar(mm)`.

### I5. Caminar por la vereda de un puente, o por el muelle, cuenta como caer al agua
- **Dónde:** `game.js:96` (`enRio`) y `game.js:254-257` + `449` (`inSea`).
- **Qué pasa (puentes):** `enRio` te salva solo si estás a menos de `rd.w / 2 + 0.5` del eje de una calle. Pero la
  vereda se dibuja hasta `rd.w / 2 + 2.5` (2D: `game.js:578`; 3D: `vista3d.js:179`, y en puentes no se recorta).
  Los 2 m exteriores de la vereda de un puente son "río".
- **Qué pasa (muelles):** `inSea` no tiene excepción para muelles. Las 6 calles `pier` y las 3 áreas `pier` están
  sobre el polígono del mar.
- **Estado:** confirmado (datos). Muestreando la franja donde caminan los peatones (`w/2 + 1.5`), 949 de 1.061
  metros de vereda que pasan sobre un cauce abierto dan respawn según `enRio` (incluye puentes y calles pegadas al
  canal). 7 de 13 vértices de muelles están dentro del mar.
- **Reproducir:** a pie, cruzar el Río de las Minas por la vereda de cualquier puente: "¡AL RÍO DE LAS MINAS!" y
  apareces en la plaza. Caminar por el Muelle Prat: "¡AL ESTRECHO!".
- **Arreglo:** `game.js:96`, cambiar el margen:
  ```js
  if (Math.hypot(px - x, py - y) < rd.w / 2 + (rd.d ? 2.6 : 0.5)) return null;
  ```
  Y una excepción para muelles (nueva función junto a `inSea`, y usarla en `game.js:449`):
  ```js
  function enMuelle(x, y) {
    gQuery(roadGrid, roadSt, x - 1, y - 1, x + 1, y + 1, rdTmp);
    for (const j of rdTmp) { const rd = roads[j]; if (rd.k !== "pier") continue;
      for (let v = 1; v < rd.p.length; v++) { const [px, py] = nearestOnSeg(x, y, rd.p[v - 1][0], rd.p[v - 1][1], rd.p[v][0], rd.p[v][1]); if (Math.hypot(px - x, py - y) < 3.5) return true; } }
    return false;
  }
  // game.js:449
  if (inSea(player.x, player.y) && !enMuelle(player.x, player.y)) respawn("¡AL ESTRECHO!");
  ```
  Ojo: en 3D el muelle se dibuja a +1,2 m (`vista3d.js:195`) y `heightAt` devuelve el nivel del mar ahí; hay que
  sumar 1,2 m en `heightAt` cuando `enMuelle` es verdadero o el jugador caminará bajo la cubierta.

### I6. Pasajero pegado en "subiendo" si te bajas del auto mientras se sube
- **Dónde:** `vida.js:187` y `vida.js:85-90`.
- **Qué pasa:** en fase "subiendo", si `player.car` es null, `updateViaje` hace `return` sin tocar nada. El
  pasajero sigue caminando hacia `viaje.auto`, llega al centro del auto y se queda vibrando ahí (avanza 1,6 m/s
  hacia un punto que ya pasó). No se borra por distancia porque es `viaje.pasajero`. Además `dx / d` no protege
  `d = 0` (daría NaN en la posición).
- **Reproducir:** aceptar un viaje, frenar junto al pasajero y apretar F durante los 2 s de "se está subiendo…".
  El pasajero queda metido dentro del auto; el viaje no avanza hasta que vuelvas a subir.
- **Estado:** confirmado (código). El NaN es teórico (requiere distancia exactamente 0).
- **Arreglo:** `vida.js:187`
  ```js
  if (!c || c.dead) {
    if (viaje.fase === "llevar") cancelarViaje("Perdiste el auto con el pasajero. Viaje fallido.");
    else if (viaje.fase === "subiendo") { viaje.fase = "recoger"; viaje.auto = null; viaje.pasajero.estado = "espera"; sub(`Recoge a <b class="az">${viaje.nombre}</b> en <b class="am">${viaje.calle}</b>.`); }
    return;
  }
  ```
  `vida.js:87-88`
  ```js
  const dx = viaje.auto.x - p.x, dy = viaje.auto.y - p.y, d = Math.hypot(dx, dy);
  if (d > 0.5) { p.a = Math.atan2(dy, dx); p.x += dx / d * 1.6 * dt; p.y += dy / d * 1.6 * dt; p.walk += dt * 7; }
  ```

### I7. Teclas: mantener apretado repite la acción, y las teclas quedan pegadas al cambiar de pestaña
- **Dónde:** `game.js:352-361`, `vida.js:170-178`, `clima.js:38-41`, `sonido.js:93-97`.
- **Qué pasa (a):** ningún `keydown` mira `e.repeat`. Mantener F sube y baja del auto unas 30 veces por segundo
  (parpadeo); mantener C cicla cámaras; mantener V intenta abrir muchas pestañas de Street View; T, L, P, K, M, H
  también se repiten.
- **Qué pasa (b):** no hay listener de `blur`. Si aprietas V (abre otra pestaña) o Alt+Tab con W apretada, el
  `keyup` se pierde y `keys.KeyW` queda en `true`: al volver el auto acelera solo hasta que toques W de nuevo.
- **Qué pasa (c):** tampoco se filtran modificadores: Ctrl+F (buscar) te baja del auto, Ctrl+P (imprimir) cambia
  el clima, Ctrl+L adelanta la hora.
- **Estado:** confirmado (código).
- **Arreglo:** `game.js:352-354`
  ```js
  addEventListener("keydown", e => {
    if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    keys[e.code] = true;
    if (e.repeat) return;
    if (e.code === "KeyF" || e.code === "Enter") toggleCar();
    ...
  });
  addEventListener("blur", () => { for (const k in keys) keys[k] = false; });
  ```
  (quitar la línea 359, que ya quedó arriba) y agregar `if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;`
  como primera línea de los `keydown` de `vida.js:170`, `vida.js:327`, `clima.js:38` y `sonido.js:93`.

### I8. La pestaña de pruebas `?prueba=1` comparte y pisa la partida guardada
- **Dónde:** `vida.js:119-120` y `166-169`. Ningún archivo lee el parámetro `prueba` (grep: 0 apariciones).
- **Qué pasa:** `PLAN.md` dice que se prueba en `index.html?prueba=1` "para no reiniciar la partida del usuario",
  pero ambas pestañas usan las mismas claves `austral_dinero`, `austral_viajes`, `austral_estrellas`. Cada pestaña
  guarda su valor en memoria: la última que guarda gana. Un robo o viaje hecho en la pestaña de prueba pisa el
  dinero real, y viceversa.
- **Reproducir:** con la partida abierta, abrir `?prueba=1`, robarle a un peatón ahí y recargar la partida real:
  el saldo es el de la prueba.
- **Estado:** confirmado (código).
- **Arreglo:** `vida.js:119-120`
  ```js
  const LS = new URLSearchParams(location.search).has("prueba") ? "prueba_austral_" : "austral_";
  const leerNum = (k, def) => { const v = parseFloat(localStorage.getItem(LS + k)); return Number.isFinite(v) ? v : def; };
  let dinero = leerNum("dinero", 0), viajesHechos = leerNum("viajes", 0);
  let estrellas = Math.max(1, Math.min(5, leerNum("estrellas", 5)));
  ```
  `vida.js:167-168`
  ```js
  localStorage.setItem(LS + "dinero", dinero); localStorage.setItem(LS + "viajes", viajesHechos);
  localStorage.setItem(LS + "estrellas", estrellas.toFixed(2));
  ```
  De paso `leerNum` evita que un valor corrupto deje el saldo en "$NaN" para siempre.

### I9. Cualquier mensaje temporal borra la instrucción del viaje y no vuelve
- **Dónde:** `vida.js:181` (`if (subT <= 0 && !viaje) sub("")`), con los `sub(..., t)` de `vida.js:283`,
  `300-320` y `combate.js:58`.
- **Qué pasa:** el subtítulo "Recoge a X en Y" se reemplaza por cualquier texto temporal y, como hay viaje, al
  vencer el tiempo ni se borra ni se restaura. En fase "recoger" queda para siempre; en "llevar" hasta la próxima
  frase del pasajero (hasta 24 s).
- **Reproducir:** aceptar un viaje y hacer clic derecho desde el auto: queda fijo "No hay nadie cerca. Acércate a
  una persona y haz clic derecho." en lugar de la instrucción.
- **Estado:** confirmado (código).
- **Arreglo:** `vida.js:181`
  ```js
  function textoViaje() {
    if (!viaje) return "";
    if (viaje.fase === "recoger") return `Recoge a <b class="az">${viaje.nombre}</b> en <b class="am">${viaje.calle}</b>.`;
    if (viaje.fase === "subiendo") return `<b class="az">${viaje.nombre}</b> se está subiendo…`;
    return `Lleva a <b class="az">${viaje.nombre}</b> a <b class="am">${viaje.dest.n}</b>.`;
  }
  // en updateViaje:
  if (subT > 0) { subT -= dt; if (subT <= 0) sub(textoViaje()); }
  ```

### I10. El oleaje 3D se recalcula entero en cada frame aunque estés lejos del mar
- **Dónde:** `vista3d.js:723-737` (`updateMar`), llamado siempre desde `render` (`1369`).
- **Qué pasa:** por frame recorre 22.801 vértices con 3 senos cada uno y, la mitad de los frames
  (`(olaT * 20 | 0) % 2 === 0`), llama `computeVertexNormals()` sobre 45.000 triángulos. Se hace igual en el Cerro
  de la Cruz que en la Costanera.
- **Estado:** confirmado (código). El costo en milisegundos (estimado 2-3 ms por frame) no se midió.
- **Arreglo:** al inicio de `updateMar`, tras `if (!olas) return;`
  ```js
  marChk -= dt;
  if (marChk <= 0) { marChk = 1; const x = camera.position.x, z = camera.position.z;
    marCerca = window.inSea(x, z); for (let k = 0; k < 8 && !marCerca; k++) marCerca = window.inSea(x + Math.cos(k * 0.785) * 450, z + Math.sin(k * 0.785) * 450); }
  olas.visible = marCerca; if (!marCerca) return;
  ```
  con `let marChk = 0, marCerca = true;` junto a `let olas` (`702`), y cambiar `% 2` por `% 4` en la línea 735.

### I11. El motor y el viento siguen sonando con la pestaña en segundo plano
- **Dónde:** `sonido.js:111-148`; no hay `visibilitychange`.
- **Qué pasa:** al ocultar la pestaña se detiene `requestAnimationFrame`, las ganancias quedan en su último valor
  y el `AudioContext` sigue corriendo.
- **Reproducir:** manejando, apretar V (abre Street View en otra pestaña): el zumbido del motor sigue.
- **Estado:** confirmado (código).
- **Arreglo:** en `sonido.js`, después de la línea 44:
  ```js
  document.addEventListener("visibilitychange", () => { if (A) { if (document.hidden) A.suspend(); else A.resume(); } });
  ```

---

## MENOR

| # | Dónde | Qué pasa | Estado | Arreglo |
|---|---|---|---|---|
| M1 | `combate.js:64`, `game.js:459-460`, `471` | Pegarle a un auto hace `c.hp -= 2` sin pasar por `damage()`: el auto llega a 0 % y sigue andando. Bajo -66,7 hp, `MAX` se vuelve 0 o negativo y `10 * (1 - vf / MAX)` acelera más mientras más rápido vas (unos 84 golpes a un auto sano). | Confirmado (código) | `combate.js:64`: `c.hp = Math.max(1, c.hp - 2);` y `game.js:459`: `const MAX = 36 * (0.4 + 0.6 * Math.max(0, c.hp) / 100);` |
| M2 | `sonido.js:146` + `combate.js:51` | Cada clic izquierdo suena dos veces: `golpeT` dispara `SND.golpe()` (golpe sordo) y a los 120 ms suena el material. Pegarle al aire suena a golpe. | Confirmado (código) | Quitar la línea `sonido.js:146` y llamar `window.SND?.golpe()` en `vida.js:306` y `311` (pegar y robar del menú). |
| M3 | `vida.js:85` | El peatón que saluda sigue avanzando: "saluda" no está en la condición de quedarse quieto, y en 3D se anima con piernas quietas (`vista3d.js:1320`), así que se desliza. | Confirmado (código) | `if (p.estado === "espera" \|\| p.estado === "subiendo" \|\| p.estado === "saluda") {` |
| M4 | `vida.js:211`, `163` | Al llegar al destino (o cancelar en ruta) el pasajero pasa a "camina" y `posPeaton` lo devuelve a su vereda de origen, a más de 500 m; se borra en el frame siguiente. Nunca se ve bajarse. | Confirmado (código) | Tras `p.estado = "camina"` en `211`: `const gi = gente.indexOf(p); if (gi >= 0) gente.splice(gi, 1);` (o reasignarle `p.r/p.i/p.t` a una calle junto al destino). |
| M5 | `vida.js:79-81`, `163` | Atropellar al pasajero que espera: se pone "caido" y en la misma línea `cancelarViaje` lo vuelve a "camina". No cae. | Confirmado (código) | `vida.js:163`: `if (viaje.pasajero && viaje.pasajero.estado !== "caido") viaje.pasajero.estado = "camina";` |
| M6 | `vida.js:187` | Bajarse del auto con el pasajero a bordo cancela el viaje al instante y resta 0,3 estrellas. | Confirmado (código); puede ser decisión de diseño | Dar margen: cancelar solo si pasan más de 10 s a pie. |
| M7 | `vida.js:274`, `295-323` | "Pegar" y "Robar" del menú funcionan a 7,5 m: no hay chequeo de distancia en `hacer()`. | Confirmado (código) | En `hacer`, para `a === "3"` y `"4"`: `if (Math.hypot(p.x - player.x, p.y - player.y) > 2.5) { sub("Acércate más.", 2); return; }` |
| M8 | `vida.js:149`, `175` | La oferta no vence nunca: si cierras el celular sin responder, ese peatón queda en "espera" indefinidamente. Además el celular abierto no se repinta al terminar o cancelar un viaje (hasta 3 s con "Viaje en curso"). | Confirmado (código) | Guardar `oferta.t = simT` y descartar a los 40 s; llamar `pintarCel()` al final de `cancelarViaje` y tras `viaje = null` en `214`. |
| M9 | `vida.js:345` | Un peatón con oferta pendiente (`oferta.pas`) puede recibir el aviso "Interactuar" y, al alejarte, vuelve a "camina" y se va del punto A. | Confirmado (código) | Agregar `\|\| p === oferta?.pas` a las exclusiones de `345` y `276`. |
| M10 | `game.js:629-630` | Un auto hundido sigue dibujando su sombra rectangular sobre el mar en 2D hasta que te alejas 50 m. | Confirmado (código) | Mover `if (c.sunk) { ctx.restore(); return; }` antes de la línea 629. |
| M11 | `game.js:522-526` | Un auto estacionado que empujas al mar o al río no se hunde (solo se revisa el auto del jugador). | Confirmado (código) | En `updateParked`, tras `carCollide(c)`: `if (inSea(c.x, c.y) \|\| enRio(c.x, c.y)) { c.dead = true; c.sunk = true; }` |
| M12 | `vista3d.js:1044`, `game.js:327` | Las cabezas de semáforo 3D miran a los ejes del mundo (0°/90°), no a la calle (`sg.a`); la grilla de Punta Arenas está girada unos 30°. El eje del NPC se decide con `\|dy\| > \|dx\|`, ambiguo en calles cercanas a 45°. | Confirmado (código); efecto visual no visto | `const ang = (sg.a \|\| 0) + (ns ? Math.PI / 2 : 0) + (dir < 0 ? Math.PI : 0);` |
| M13 | `game.js:243-253` vs `vista3d.js` | Incoherencias 2D/3D: solo los edificios tienen colisión, así que en 3D se atraviesan el Monumento a Magallanes, árboles, postes, letras PUNTA ARENAS, pilares y parapetos de la Costanera y barandas del río. Humo, fuego y chispas solo existen en 2D (un auto en llamas en 3D solo se pone negro). Lluvia y nieve solo se ven en 3D. La física y el 2D usan 4,4 x 1,9 m para todos los autos, pero en 3D la camioneta mide 5,15 m y el furgón 4,66 m. | Confirmado (código) | Agregar círculos de colisión para monumento y árboles; partículas 3D como `THREE.Points`. |
| M14 | `game.js:373-379`, `vista3d.js:1375-1379` | Si `build()` lanza a medio camino, `view` ya cambió y el canvas 2D ya se ocultó: pantalla negra, y cada nuevo intento crea otro renderer. Si el CDN de Three.js no carga, queda "3D cargando…" para siempre sin explicación. | Sospecha (depende de que `build` falle) | En `setView`: `try { window.VISTA3D.show(v > 0); } catch (e) { console.error(e); view = 0; cv.style.display = ""; flash("ERROR 3D"); }` |
| M15 | `game.js:843-913` | `frame()` pide el siguiente `requestAnimationFrame` al final: cualquier excepción en un frame congela el juego para siempre. | Confirmado (código); no se encontró una excepción concreta | Mover `requestAnimationFrame(frame);` a la primera línea de `frame`. |
| M16 | `game.js:908`, `861`; `vista3d.js:1276`, `1302`, `1311`, `1352` | Trabajo por frame evitable: `$hud.innerHTML` se reescribe 60 veces por segundo; `cars.filter(...)` y tres `new Set(...)` más un `new THREE.Vector3` por frame; `carMesh(c)` construye unas 45 mallas por auto aunque esté a 600 m. | Confirmado (código); impacto pequeño | Actualizar el HUD cada 0,1 s (como el minimapa); reutilizar los `Set`; crear la malla solo si `dc < 420`. |
| M17 | `vida.js:46`, `game.js:299` | Peatones aparecen desde 60 m y autos desde 140 m del jugador: dentro del campo visual en 3D y, manejando rápido, dentro de la pantalla 2D (semiancho de unos 160 m con el zoom alejado). | Confirmado (código) | Subir `dmin` a 110 para peatones y a 200 para autos, o descartar puntos delante de la cámara. |
| M18 | `game.js:441-443` | El viento empuja al jugador a pie aunque esté quieto (0,3-0,9 m/s hacia el este). Dejar el juego solo termina, tras varios minutos, con el jugador arrastrado contra un muro o al Estrecho. | Confirmado (código); puede ser intencional | Aplicar el empuje solo si `l > 0` o si `wind.s > 15`. |
| M19 | `index.html:37`, `vida.js:327`, `game.js:354` | La ayuda no menciona E (interactuar), Enter (igual que F), 1-4 ni Esc. | Confirmado | Agregarlas al bloque `#ayuda`. |
| M20 | `game.js:383` | `requestPointerLock()` devuelve una promesa en Chrome reciente; si se rechaza (clic justo después de Esc) queda un error sin capturar en consola. | Sospecha | `document.body.requestPointerLock?.()?.catch?.(() => {});` |

---

## Tabla de teclas (todas las que escucha el código)

| Tecla | Archivo:línea | Acción | Conflicto |
|---|---|---|---|
| W A S D / flechas | `game.js:428-429`, `454-455` | mover / manejar | ninguno |
| Shift | `game.js:438` | correr | ninguno |
| Espacio | `game.js:456` | freno de mano | ninguno |
| F, Enter | `game.js:354` | subir/bajar del auto | se repite al mantener (I7) |
| H | `game.js:355` | ocultar ayuda | se repite |
| C | `game.js:356` | cámara | se repite |
| M | `game.js:357` | mapa | se repite |
| V | `game.js:358` | Street View | se repite; deja teclas pegadas (I7) |
| T | `vida.js:171` y `sonido.js:95` | celular + sonido | doble uso intencional |
| Y, N | `vida.js:172-173` | aceptar / rechazar (solo con celular abierto) | ninguno |
| E | `vida.js:327` | abrir menú de interacción | no documentada |
| 1-4, Esc | `vida.js:331-332` | opciones del menú (solo abierto) | ninguno |
| L, P | `clima.js:39-40` | hora / clima | se repiten; Ctrl+L y Ctrl+P también actúan |
| B | `sonido.js:94` | bocina | ninguno |
| K | `sonido.js:96` | silenciar | se repite |
| Clic izquierdo | `combate.js:77`, `game.js:383`, `vida.js:334`, `sonido.js:44` | pegar / capturar mouse / cerrar menú / activar audio | conflicto real (I2) |
| Clic derecho | `vida.js:326` | menú de interacción | pisa el subtítulo del viaje (I9) |

`vista3d.js` no registra teclas. No hay dos archivos que usen la misma tecla para cosas distintas; los problemas
son la repetición, los modificadores y el clic izquierdo.

---

## Revisado y sin problema

- **Orden de carga:** `map.js`, `lejano.js`, `game.js`, `vida.js`, `clima.js`, `sonido.js`, `combate.js`,
  `ciudad_extra.js`, y `vista3d.js` como módulo al final. Todas las variables cruzadas existen cuando se usan:
  `combate.js` usa `sub`, `buscado`, `buscadoT`, `golpeT` (declaradas con `let`/`function` a nivel superior en
  `vida.js`); `vista3d.js` usa `gQuery`, `bGrid`, `bSt`, `blds`, `pip`, `cars`, `peds`, `player`, `view`, `look`.
- **Envoltorios:** `flash` y `damage` (`sonido.js:80-92`) sí surten efecto: son declaraciones `function` a nivel
  superior, o sea propiedades de `window`, y `game.js` las llama por nombre global. `VIDA.update` y `VIDA.hud`
  se encadenan bien (base, luego acciones en `vida.js:357-359`, luego clima en `clima.js:44`) y `game.js` las llama
  siempre como `VIDA.update(...)` / `VIDA.hud()`, nunca por una referencia local.
- **Listeners duplicados:** no hay. El único que se registra dentro de una función es el `resize` de
  `vista3d.js:113`, y `build()` corre una sola vez (salvo el caso M14).
- **Pointer lock:** `show(false)` lo suelta al volver a 2D (`vista3d.js:1379`) y `abrirMenu` lo suelta para poder
  usar el menú con el mouse (`vida.js:285`). El único problema es I2.
- **Respawn:** al hundirse el auto se marca `dead` + `sunk`, se borra a 50 m, el viaje en fase "llevar" se cancela
  bien y la cámara 3D salta al nuevo punto (`vista3d.js:1352`). `START` (18, -6) no cae dentro de ningún edificio
  ni del mar y queda a 20 m del monumento (comprobado con datos). Los problemas son I5 y M11.
- **División por cero:** `lanePos`, `puntoVereda`, `nearestOnSeg`, `pushOut` y `animarAuto` están protegidos. El
  grafo no tiene aristas de largo 0 ni bucles (datos). Los únicos casos encontrados son I6 y M1.
- **Costo por frame:** nada recorre todos los edificios; `drawBuildings`, `collideWorld` e `insideBuilding` usan la
  grilla de 50 m. `updateNPC` es O(n²) pero con unos 60 autos son 3.600 comparaciones por frame. `inSea` recorre
  un polígono de solo 306 puntos. Lo caro de verdad es I10.
- **Tráfico de frente:** dos NPC que se cruzan en calle de doble sentido no se bloquean (simulación).
