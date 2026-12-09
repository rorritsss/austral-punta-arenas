# Austral — Punta Arenas (juego top-down estilo años 90)

Juego original de mundo abierto visto desde arriba, sobre el mapa REAL de Punta Arenas (OpenStreetMap).
Nombre de trabajo: "Austral". (No usar nombre/logo/arte de GTA: inspiración de género, identidad propia.)

## Cómo correrlo
- Doble clic en `abrir.bat` (levanta servidor local en 127.0.0.1:8765 y abre el navegador).
- Regenerar mapa: `python tools/bajar_mapa.py` (Overpass, ~5 MB) y luego `python tools/armar_mapa.py` (~4 s) -> `game/map.js`.

## Estado actual (fase 1 — prototipo) ✅
- Mapa: 4.609 calles, 3.033 edificios reales OSM + ~36.700 casas procedurales para rellenar manzanas
  (OSM tiene pocos edificios en Punta Arenas), parques, canchas, ríos, Estrecho de Magallanes, muelle.
- Edificios con perspectiva desde arriba (muros + techo), techos de zinc de colores, casas a dos aguas.
- A pie (WASD, Shift correr) y en auto (física arcade, derrape con freno de mano).
- Robar autos con F (el conductor sale arrancando). Daño, humo, autos que se queman.
- Tráfico: ~55 autos NPC siguiendo el grafo de calles real, por la derecha, respetan sentido único, frenan ante obstáculos.
- Caer al Estrecho = respawn en la Plaza. Viento austral con ráfagas que empuja peatones y autos.
- HUD: nombre de la calle actual, velocidad, daño, viento, minimapa circular.

## Fase 1.5 — fidelidad y cámaras ✅ (2026-12-09)
- Investigación: "la ciudad de los techos rojos" (techos metálicos rojos, más colores desde 1970), casas de madera
  con tinglado y dos aguas, centro con palacios neoclásicos de piedra, galpones de zinc en la zona industrial.
  -> techos ~50% rojos, muros pastel de tinglado, piedra + mansarda en el centro, galpones grises.
- 11.238 árboles: plazas, bandejones (Colón, Bulnes, España, Independencia, que ya son parques en OSM) y cipreses del cementerio.
- 440 puntos de interés con ícono (`tools/bajar_pois.py`): museos, palacios, monumentos, iglesias, hospitales,
  bomberos, malls, estadios, etc. 188 barrios: el HUD muestra la calle + el barrio.
- **M** mapa completo · **V** abre el Street View real de Google donde estás · **C** cámara:
  desde arriba (2D) / tercera persona / primera persona (3D con Three.js, `game/vista3d.js`, mouse para mirar).
- 3D: Monumento a Magallanes en la plaza, cruz del Cerro de la Cruz, carteles flotantes de lugares.

## Loop de mejora continua (desde 2026-12-09)
Cada iteración: 1 lugar real investigado con fotos/Street View + mejoras de realismo. Probar en pestaña aparte
(`index.html?prueba=1`) para no reiniciar la partida del usuario.

### Iteración 1 ✅
- Autos PBR con reflejos (clearcoat + mapa de entorno de cielo patagónico), carrocerías perfiladas: sedán, hatch,
  pickup, furgón (Hiace/H100), camioncito plano (Porter); llantas metálicas que giran, focos, parachoques cromados.
- Colores de autos como en Street View: mayoría blanco/plata/gris/negro.
- Personaje humano articulado (caderas, torso, brazos/piernas con codos/rodillas, gorro) con animación de caminar/correr.
- Sombras dinámicas, tone mapping ACES, cielo nublado.
- Monumento a Magallanes (desde fotos de Wikimedia): escalinata octogonal de granito, figuras sentadas,
  pedestal de bronce, proa con cañón y Magallanes arriba; 8 faroles negros alrededor.
- RELIEVE REAL: tiles Terrarium (AWS Open Data, SRTM) -> grilla 25 m (`tools/bajar_relieve.py`); 0 m costa -> ~300 m cerros oeste.
  Terreno 3D, calles/edificios/árboles siguen la pendiente, autos se inclinan, la pendiente frena/acelera,
  HUD muestra altura y % de subida/bajada; sombreado de relieve en la vista 2D.
- SEMÁFOROS reales de OSM (142) + PARE (24) + pasos de cebra (276). Ciclo de 20 s por eje; NPC paran en rojo.
  Postes ubicados en la franja de vereda (búsqueda alrededor del nodo; 308/308 fuera de calzada).
- Mobiliario de Street View: postes de concreto con luminaria tipo cobra + 3 cables en barrios; faroles negros de
  fierro y basureros cilíndricos negros en el centro; semáforos de caja negra.

### Arreglos reportados por el usuario
- Calles "bugueadas" en 3D (vereda sobre asfalto, manchas negras, pasto tapando la calle): las cintas de calle ahora
  toman la altura en cada borde (pendiente lateral), áreas subdivididas a ~8 m para seguir el relieve, orden de
  profundidad con polygonOffset (terreno < áreas < vereda < asfalto < líneas).
- Cámara 3ª persona se metía dentro de casas: ahora se acerca si hay un edificio entre jugador y cámara.
- 1ª persona en furgón/camioneta mostraba ruedas/focos flotando: se oculta el auto propio en esa vista.

### Ríos en su cauce (pedido del usuario)
- Investigación: Río de las Minas canalizado con muros de hormigón armado y fondo enlosado entre puentes Frei y
  Zenteno (~1 km, obras MOP/DOH tras el desborde de 2012 que inundó 97 ha del centro). La ciudad la cruzan 5 cauces:
  estero La Mano (barrio en el zanjón), río Las Minas, esteros Pitet/D'Agostini, Llau-Llau y Bitsch.
  Street View (puente Lautaro Navarro): cauce ~11 m, ~2.5-3 m bajo la calle, baranda metálica verde, agua turbia.
- Implementado: `armar_mapa.py` guarda ancho/profundidad/tipo por cauce (canal Las Minas 11 m x 2.8 m; zanjones
  La Mano 6 x 3.0; ríos 7 x 2.0; esteros 3 x 1.3) y marca tramos entubados (culvert) y calles-puente (bridge).
  3D: muros + fondo + agua reflectante, taludes de pasto en zanjones, baranda verde (salvo sobre puentes),
  parapetos en los 47 puentes, terreno rebajado y franjas de orilla a nivel de calle; riberas OSM omitidas.
  2D: canal con bordes de hormigón y baranda. Caer al cauce = "¡AL RÍO DE LAS MINAS!" y respawn.
- Pendiente: unión entre tramos del río deja un trozo de talud vertical; cascada/rejas en tramos entubados;
  datos más finos de relieve (curvas de nivel municipales / IDE Chile) para mejorar el DEM de 25 m.

### Gente + celular con viajes (pedido del usuario) — `game/vida.js`
- 45 peatones caminando por las veredas con ropa de Punta Arenas (clima: viento casi constante, frío todo el año):
  parkas/cortavientos mayormente oscuros (algunos colores), gorros, bufandas, abrigos largos, jeans/pantalón oscuro,
  pelo y piel variados (incluye personas mayores con canas). Si los chocas caen y luego se levantan y arrancan.
- Celular (T) con app propia "Ruta Austral": ofertas de viaje (Y aceptar / N rechazar). Recoger al pasajero en el
  punto A (marcador azul), se sube al auto, llevarlo al punto B (marcador amarillo; POIs reales: malls, hospitales,
  museos, restoranes…). Texto abajo estilo GTA ("Lleva a Doña Marta a Mall Espacio Urbano"), charla local del pasajero,
  flecha en el borde de pantalla, letra A/B en el minimapa, columna de luz en 3D. Pago CLP según km + propina por
  5 estrellas; se descuentan estrellas por daño, atropellos o demora. Dinero/viajes/estrellas guardados (localStorage).
- Ideas siguientes: tipos de pasajero (turista con mochila hacia el Muelle, estudiante hacia la UMAG), viajes
  nocturnos, colectivos de línea, ranking de conductor, comprar autos con lo ganado.

### Costanera, mar y horizonte (pedido del usuario)
- Bugs: el polígono del mar fallaba al triangular (no había mar en 3D) -> plano de agua + parche de olas animado
  (amplitud según el viento) + espuma en la orilla. La altura de calles (heightAt) ahora usa la MISMA triangulación
  que la malla del terreno. SRTM tosco en la orilla daba "subida 22%" en la Costanera: el DEM cerca del mar se
  limita a una rampa suave (2 m + 4.5 % por metro desde el agua, distancia chamfer en armar_mapa.py).
- Street View (Costanera frente a la plaza): calzada doble de HORMIGÓN gris claro, bandejón con soleras amarillas,
  franja de pasto seco, ciclovía ROJO LADRILLO con línea blanca segmentada, paseo ancho de hormigón claro, hilera de
  pilares cuadrados de hormigón, faroles delgados oscuros, parapeto blanco ondulado; torre de vidrio Dreams y galpones
  de techo verde hacia la ciudad. Implementado en `buildCostanera()` (solo en la calzada que da al mar, por votación).
- Calles 3D en gris hormigón (como Punta Arenas) en vez de asfalto oscuro.
- Horizonte: `tools/armar_lejano.py` -> `game/lejano.js` (Terrarium z11, 94x61 km, máx 856 m): cerros del oeste
  (Reserva Nacional Magallanes / Cerro Mirador ~600 m, bosque de lenga en tonos oscuros) y Tierra del Fuego con bruma
  propia por distancia; cúpula de cielo; niebla exponencial; bloques de edificios > 1.7 km se ocultan.
- Pendiente: torre Dreams (cilindro de vidrio), letras "PUNTA ARENAS", Muelle Prat con barcos, 2D de la Costanera.

### Autos v2 + interacción con peatones
- Autos: pilares B/C, costuras de puertas, manillas, espejos, parrilla, tapabarros negros, llantas de 6 rayos con
  maza, patentes chilenas aleatorias (BBBB·12, canvas), parachoques; ruedas delanteras giran con la dirección;
  suspensión (cabeceo al frenar/acelerar, balanceo en curvas); luces de freno (jugador y NPC).
  Tipos: sedán, hatch, furgón, camioncito, camioneta 4x4 doble cabina con caja; colectivos negros con letrero amarillo
  de línea en el techo (14 % del tráfico).
- Clic derecho cerca de un peatón: menú 1 Saludar / 2 Molestar / 3 Pegar / 4 Robar (mouse o teclas, Esc cierra).
  Animación de golpe/saludo; el peatón cae y se levanta o arranca (sin violencia gráfica). Robar da $1.500-$15.500
  (65 % de éxito). Pegar/robar suben "BUSCADO ★" (baja con el tiempo). Pendiente: carabineros que persiguen.
- Terreno 3D ahora casi a ras (-0.1 m): ya no flotan autos ni gente sobre el pasto.

### Sonido ✅ (idea 7) — `game/sonido.js`
- Web Audio procedural (sin archivos): motor con 5 marchas (tono según velocidad/acelerador), viento según ráfagas
  (fuerte a pie, apagado en el auto), oleaje y gaviotas cerca del mar, chirrido al derrapar, choques, explosión,
  bocina (B), pasos, tráfico cercano, alarma al robar auto, celular/aviso de viaje/caja registradora. K silencia.

### Pegar con clic izquierdo ✅ — `game/combate.js`
- A pie, clic izquierdo golpea lo que está enfrente: persona (cae, grita, BUSCADO+1), auto (golpe metálico, -2 hp,
  bocina del conductor o alarma si está estacionado), casa de tinglado (madera hueca), edificio (concreto o vidrio),
  árbol (hojas), poste/semáforo (metal agudo), aire (zumbido). Sonidos procedurales por material.

### Interacción estilo GTA VI ✅
- Al acercarte (<6 m, se mantiene hasta 7.5 m) aparece sobre la persona "Clic der. Interactuar · E"; la persona se
  detiene y te mira; el menú (con su nombre) sale al lado. Antes fallaba por radio de 3.5 m sin aviso.

### COLA APROBADA POR EL USUARIO (hacer en este orden en las próximas iteraciones del loop)
1. ✅ Huellas reales de edificios: usuario autorizó; `pip install duckdb`; `tools/bajar_edificios.py` (Overture release
   2026-11-18.0: 59.239 plantas = Google Open Buildings 33.987 + Microsoft ML 22.250 + OSM 3.002, 12 MB) ->
   armar_mapa.py usa estas plantas en vez del relleno procedural (40.240 casas 4 lados con techo a dos aguas +
   14.382 otros; 42 descartadas sobre calzadas). Total 57.655 edificios, map.js 8.6 MB. 3D ~37 fps medido con la
   pestaña del usuario también en 3D (pendiente optimizar: LOD de bloques lejanos / sombras solo cerca).
2. (en curso) Emblemáticos — HECHOS: Hotel Cabo de Hornos (1962, 8 pisos, piedra beige, galería de arcos; sobre su
   planta OSM), Torre Dreams (cilindro de vidrio azul r=14 m, 42 m, losas marcadas, basamento claro), letras
   PUNTA ARENAS en la Costanera. Sistema: `emblematicos()` reemplaza el bloque genérico de la planta que contiene el POI;
   `extruirConFachada()` + texturas canvas (texFachada/texArcos) reutilizables para la idea 3.
   + Palacio Sara Braun / Palacio Braun-Menéndez / Palacio José Menéndez (beige-amarillo, 2 pisos, mansarda oscura con
   buhardas), Catedral (blanca con arcos, campanario de 30 m con cúpula de pizarra y cruz), Teatro Municipal (crema,
   ventanales en arco), Palacio de Gobierno (piedra gris). Colores tomados de Street View de la plaza.
   ✅ Arreglado: el paseo de la Costanera ya no se construye del lado donde hay edificios (tramo Dreams).
   PENDIENTES:
   Gobernación, Mall Espacio Urbano, Zona Franca, Muelle Prat con barcos, letras PUNTA ARENAS.
3. ✅ Materiales (Fable, 2026-12-09): texMuro() 5 tipos (T tinglado, E estuco, P piedra centro con vitrinas, L ladrillo,
   G galpón zinc) 4x4 módulos con ventanas/cortinas/puertas + emissiveMap de ventanas encendidas; techos zinc
   acanalado; calles con textura de losas de hormigón (MeshStandard, se mojan). Un mesh por material por bloque.
4. ✅ Clima y hora (`game/clima.js` + buildCielo/updateAmbiente en vista3d.js): día de 30 min, sol por el NORTE,
   cielo con shader (sol/luna, estrellas, nubes fbm movidas por el viento), atardecer, noche con ventanas, faroles
   (pozos de luz aditivos), faros (SpotLight del jugador + luz en el suelo por auto), lluvia/nieve con partículas,
   calles mojadas, nieve acumulada (emissive blanco), menos agarre, sonido de lluvia. L = +3 h, P = clima.
   Rendimiento: LOD de autos (detalles <55 m), gente <130 m, postes sin sombra -> 52 fps (antes 37).
   PENDIENTE de 4: árboles/banderas con viento. PEDIDO NUEVO: más realismo en modelos de gente y autos
   (límite de lo procedural: proponer modelos GLTF libres CC0 — requiere permiso de descarga).
5. Señalética chilena: carteles de calle negros con nombre real, señales verdes, paraderos, kioscos.
6. Transporte: micros con recorridos, colectivos por línea, carabineros (verde/blanco) que persiguen si BUSCADO.

### Ideas para que se parezca más a Punta Arenas (propuestas al usuario)
1. Huellas reales de edificios (Microsoft/Overture building footprints) en vez de casas procedurales.
2. Edificios emblemáticos modelados con fotos: Palacio Sara Braun, Catedral, Torre Dreams, Hotel Cabo de Hornos,
   Teatro Municipal, Gobernación, Mall Espacio Urbano, galpones de Zona Franca, Muelle Prat con barcos.
3. Texturas por material: tinglado de madera, zinc acanalado, ladrillo, estuco; techos de zinc con brillo.
4. Clima patagónico: nubes rápidas, lluvia/aguanieve, nieve en julio (menos agarre), árboles/banderas con viento,
   días largos en verano y cortos en invierno, noche con luces.
5. Señalética chilena: carteles de calle negros, señales verdes, paraderos, kioscos.
6. Transporte real: micros con recorridos, colectivos por línea, carabineros (verde/blanco) con persecución.
7. Sonido: viento, gaviotas en la Costanera, motores, radio local inventada.

### Observaciones Street View pendientes de modelar
- Centro: edificios de piedra beige con arcos en planta baja (Hotel Cabo de Hornos en la plaza), neoclásico blanco.
- Carteles de calle negros con letras blancas y flecha; carteles verdes de dirección.
- Barrios: departamentos con techo a 2 aguas muy inclinado (rojo/verde), galpones de zinc verde, muros de contención
  de piedra, rejas negras, pasto seco amarillento, calles de concreto agrietado.
- Gente: parkas/chaquetas oscuras, gorros (viento y frío) -> variar ropa de peatones.
- Árboles: cipreses macrocarpa grandes y oscuros (plaza), álamos, notros; pocos árboles en poblaciones.
- Próximos lugares: Palacio Sara Braun, Catedral, Muelle Prat, Cementerio Sara Braun (cipreses recortados),
  Costanera (letras PUNTA ARENAS, monumento Abrazo del Estrecho), Zona Franca, Teatro Municipal,
  Monumento al Ovejero, Estadio Fiscal, Mall Espacio Urbano, Nao Victoria.
- Técnico: agrupar instancias (postes/árboles) por bloques para culling si baja el fps en equipos lentos.

## Opción foto-realista (investigada, no hecha)
- Google Photorealistic 3D Tiles + 3d-tiles-renderer (three.js): requiere API key con facturación y hay que
  confirmar cobertura en Punta Arenas. Manejar "sobre" el mesh es difícil (colisiones con malla fotogramétrica).
- Simuladores tipo Street View (saltan entre panoramas) se ven reales pero no son mundo abierto.

## Fase 2 — afinar
- [ ] Peatones caminando por veredas (atropellos, huyen).
- [ ] Semáforos en avenidas principales (Bulnes, Colón, Independencia, España, Costanera).
- [ ] Mejor relleno: segunda fila de casas / patios, edificios por tipo (galpones en zona franca, poblaciones).
- [ ] Hitos reconocibles a mano: Plaza de Armas con el monumento, Muelle Prat, Zona Franca, Cerro de la Cruz, Costanera, Cementerio, Estadio Fiscal, Mall Espacio Urbano.
- [ ] Sprites pixel-art propios para autos (micros, colectivos negros/amarillos, camionetas 4x4, Lada Niva).
- [ ] Sonido: motor, choques, viento, radio local inventada.
- [ ] Nieve/hielo en invierno (menos grip), día/noche.

## Fase 3 — juego
- [ ] Misiones con teléfonos públicos / encargos, dinero, nivel de "buscado" y carabineros persiguiendo.
- [ ] Guardar partida, tienda de pintura/taller.
- [ ] Mapa completo con zonas (Barrio Prat, Río de la Mano, 18 de Septiembre, Zona Franca, Playa Norte).

## Notas técnicas
- Coordenadas en metros, x=este, y=sur, origen Plaza Muñoz Gamero (-53.1626, -70.9081).
- Grilla espacial de 50 m para culling y colisiones. 60 fps con ~80-300 edificios visibles.
- El grafo de tráfico une calles por coordenadas idénticas de nodos OSM.

### Equipo de agentes (2026-12-09, pedido del usuario) y estado
- Auditor de bugs -> AUDITORIA.md (3 críticos, 11 importantes, 20 menores). ARREGLADOS: pasajero invisible, destinos
  inalcanzables, partículas sin límite en 3D, tráfico bloqueado por estacionados, clic que pegaba sin querer.
  PENDIENTES: resto de AUDITORIA.md (NPC destruidos siguen manejando, dispose() en vista3d, respawn en puentes/muelle...).
- Investigador de lugares -> data/investigacion_lugares.md (geometría confirmada; colores casi todos estimados).
- Investigador visual (con Chrome, autorizado por el usuario) -> data/diseno_vehiculos.md (micros RED, Carabineros, SAMU...).
- Encargado de ciudad -> game/ciudad_extra.js (gancho window.CIUDAD_EXTRA(ctx) en vista3d.js) + CIUDAD_AVANCE.md.
- Guionista -> HISTORIA.md ("Austral — Contra el viento", Bruno "Chulengo" Oyarzo; 15 misiones + 10 secundarias;
  3 primeras en JSON). ESPERA visto bueno del usuario antes de programar misiones.
- Modelos Kenney CC0 descargados en game/modelos (NO usados: estilo caricatura). Autos y gente se mejoran por código:
  carrocería con esquinas redondeadas y pasos de rueda, humanos con ojos/cuello/pelo largo/mochila/tallas.
- SIGUIENTE: integrar diseno_vehiculos.md (micro RED, Carabineros con persecución si BUSCADO, ambulancia), revisar en
  pantalla ciudad_extra.js, programar misión 1 cuando el usuario apruebe la historia.
- (04:55) Estilos por barrio: `estilos` en vista3d.js (auto por nombre/tamaño; manda game/estilos_barrios.js del agente de
  barrios con Street View; lista en data/barrios_lista.json). BUG arreglado: `h >> 4` daba índice negativo -> pantalla negra en 3D.
- Vehículos de servicio (data/diseno_vehiculos.md): c.serv = micro (bus Red 9 m), carab (camioneta blanca con frente
  verde, damero, baliza roja/verde), samu (furgón amarillo, chevrones azules), taxi (negro techo amarillo); colectivos
  con cartel fucsia/rojo. Balizas parpadean de noche o con c.sirena. PENDIENTE: persecución de Carabineros con BUSCADO,
  Bomberos, recorridos de micros, dibujo 2D propio de estos vehículos.
- (05:00) Plaza de Armas: armar_mapa.py descarta plantas Overture dentro de parques/canchas (114 falsas); en vista3d
  todo edificio a <62 m del centro de la plaza se reemplaza por el quiosco octogonal vidriado de techo verde; árboles
  de la plaza x1.9; bancas rojas en senderos. PENDIENTE plaza: pavimento beige perimetral, bolardos negros, rejas bajas
  de los prados, puestos de artesanía, troncos gruesos de macrocarpa.
- (05:10) Costanera sin casas: armar_mapa.py descarta plantas Overture entre "Costanera del Estrecho" y el mar (33).
  Veredas: 3,2 m por lado con textura de pastelones y solera. buildRejas(): rejas de antejardín (8 colores, 1,1-1,5 m,
  con entradas, solo donde hay casa detrás y fuera del centro), por bloques de 400 m visibles a <600 m.
  Parque María Behety (-1402, 1814): reja perimetral verde oscuro de 2 m con accesos.
  ciudad_extra.js revisado en pantalla (muelle, cementerio, placas de calle OK). PENDIENTE: quitar bancas/kiosco
  duplicados de la plaza; rejas en otros parques cerrados; medir fps en limpio.

### MODO EDITOR (pedido del usuario, 2026-12-09) — game/editor.js + tools/servidor_editor.py (127.0.0.1:8766)
- Tecla O: mira en pantalla que identifica lo apuntado (casa/edificio con nombre/árbol/suelo, calle, barrio).
  X elimina (game/ediciones.json, se aplica al cargar; en 3D al recargar), Z deshace, G escribe nota para la IA.
- Notas -> data/editor_pedidos.json: {id, texto, x, z, lat, lon, rumbo, calle, barrio, objeto, streetview, estado, respuesta}.
- **EN CADA VUELTA DEL LOOP**: leer data/editor_pedidos.json; para cada pedido "pendiente": abrir su `streetview`
  (pestaña propia; miniatura streetviewpixels con el panoid), comparar con el juego, aplicar el cambio, y escribir en el
  mismo JSON `estado` ("hecho" / "no se pudo" / "duda") y `respuesta` (1-2 frases; el jugador las ve en el panel del editor).
- abrir.bat levanta ambos servidores. En esta sesión el 8766 corre en segundo plano.
- (05:25) Saltar (Espacio a pie; player.jz), kioscos (game/tienda.js: E cerca de window.KIOSCOS -> café $1.500 corre
  +30 % 90 s, bebida $1.200, cigarros $4.500 humo, diario $800 con titulares). Vida ambiental en vista3d.js: 40 gaviotas
  cerca de la costa (7 tierra adentro), humo de chimeneas de ~60 casas cercanas arrastrado por el viento, perros quiltros
  (13 % de los peatones, makePerro). Plaza: explanada beige + bolardos. Nota #1 del editor respondida.
  PENDIENTE "más vida": gente sentada en bancas, conversando en grupos, gente esperando en paraderos, hojas/papeles con
  el viento, pájaros en el suelo, luces en vitrinas, sonidos de ciudad (ladridos, voces), kioscos también en 2D.
- (05:40) Editor: J teletransporta a la mira; con M abierto, clic en el mapa teletransporta (window.__mapaT).
  Vida: grupos de 2-3 conversando (estado "charla"), hojas/papeles con el viento (160 puntos), ladridos de quiltros.
  Agente de barrios TERMINÓ: game/estilos_barrios.js con 79 barrios desde Street View (24 de casas iguales); 52 sin
  cobertura en su punto y 57 sin revisar (data/estilos_barrios_notas.md). Colores estimados a ojo.
  PENDIENTE: reintentar barrios sin cobertura con puntos sobre avenidas; bloques de departamentos (Cardenal Silva
  Henríquez 3 pisos, Población Naval 4-5 pisos); gente sentada en bancas y en paraderos; Carabineros persiguiendo.
- (06:20) game/mapa.js NUEVO: mapa grande con zoom (rueda, 1x-14x), arrastre, nombres de calles al acercar, y GPS
  estilo GTA (clic = destino, clic derecho = quitar; Dijkstra sobre GN/OUT respetando sentidos; ruta morada en mapa y
  minimapa; distancia en HUD; también traza la ruta de los viajes Ruta Austral). window.GPS = {ir, quitar, destino, ruta}.
  Notas del editor: #5 zona ladrillo 2 pisos (window.ESTILOS_ZONAS en estilos_barrios.js), #8 sin árboles
  (ediciones.json "sin_arboles"); #2,3,4,6,7,9 delegadas al agente del sector. 3 agentes corriendo: sector/notas,
  lógica (bugs+Carabineros), motor 3D (rendimiento). PENDIENTE GPS: línea de ruta dibujada sobre la calle en 3D.
- (radio) game/radio.js: 13 emisoras reales online (3 de Punta Arenas), ruedita cambia en el auto. SIN PROBAR en navegador. Agentes cortados por créditos: revisar su trabajo a medias.

## 2026-12-09 (Opus 5.5) — autos, tuning, flaites, supermercados, Casino Dreams
- BUGS: gente en la calzada (esquinas) → vida.js fueraDeCalzada() empuja a la vereda (11→0 en prueba); window.enCalzada(x,y)
  la usan faroles/postes (vista3d buildStreetFurniture) para no quedar en la calle que cruza; parpadeo del piso → near
  dinámico (0.6 a pie / 1.2 en auto en 3ª persona); GPS del radar: recorte por proyección + clip al círculo.
- Servidor sin caché: tools/servidor_juego.py (abrir.bat lo usa). Antes el navegador servía JS viejos.
- AUTOS: tipos nuevos chico, suv, coupe, station. Tuning en c.mod {polar, neon, aleron 1|2, llanta, bajado, led, franja,
  motor 0-3, parlante, mate}; c.modV++ reconstruye la malla (vista3d). game.js: motor sube vel/acel.
- tuning.js: 3 talleres (Zona Franca, 18 de Septiembre, Costanera) con marcador 3D; menú E en el auto. 8 % de NPC son
  flaites (bajados, polarizados, neón, alerón de fibra) con dembow procedural que se oye según distancia.
- window.MARCADORES [{x,z,col,txt}] y window.LETREROS [{x,z,a,txt,bg,fg}] → vista3d los construye solos.
- Gente flaite (11 %): buzo con franjas, jockey (a veces al revés), zapatillas blancas, banano, cadena.
- super.js: 22 supermercados OSM con letrero iluminado y compras (marraqueta, palta, Austral, energética...).
- casino.js + casino3d.js: Casino Dreams (entrada en la Costanera frente al hotel, marcador morado). Interior 56×36 m,
  ~150 tragamonedas, 2 ruletas, 3 blackjack, póker decorativa, bar, caja, crupieres y jugadores. Juegos: tragamonedas,
  ruleta europea (colores, par/impar, mitades, docenas, pleno), blackjack (3:2, doblar; SIN dividir), bar.
- PENDIENTE (pedidos del usuario 09-12): marcas de derrape; autos más realistas; carreras callejeras (flaite te reta al
  ponerse al lado); choques: el otro conductor se baja y te grita ("te voy a funar..."); celular con app social de
  "pololos" (fletes, cortar leña, pintar muralla rayada); notas del editor 13-18; bacará/póker jugables.
- choques.js: chocar fuerte un auto → el conductor se baja, camina hacia ti con los brazos en alto y reclama (3 frases:
  "te voy a funar en el grupo de Facebook / en el matinal", seguro, pacos...). Si te vas, grita tu patente. Flaites y
  señoras tienen frases propias. Carabineros: sube BUSCADO. Estado "reclama" de vida.js.
- derrape.js: marcas de derrape (window.MARCAS, 3000 segmentos; vista3d updateSkid + 2D) y CARRERAS: un flaite junto a
  ti (≤13 m, misma dirección) te reta por $5-20 mil; Y acepta → cuenta 3-2-1, meta a 0,9-1,9 km con GPS, el rival sigue
  la ruta de Dijkstra (GPS.calc) frenando en curvas. Ganas el doble o pierdes la apuesta.
- pololos.js: app "Muro Austral" en el celular (Q cambia de app): fletes (piden camioneta/furgón; pago baja si dañas la
  carga), partir leña, pintar muralla rayada, palear nieve (solo con nieve), encomiendas. Objetos 3D en
  window.OBJETOS_MISION (leña que se parte, grafiti que se borra, refri y cajas, montón de nieve).
- armas.js: palo, pala, martillo y cuchillo tirados en veredas (6 cerca, pasar encima para tomar; se guardan en
  LS+"armas"). Rueda de objetos: mantener Tab (mouse o 1-5), ruedita a pie cambia. combate.js: alcance/daño/sonido por
  arma, la gente huye al verte armado, más BUSCADO. vista3d: modeloArma() en el suelo (anillo amarillo) y en la mano
  (userData.antebrazo). Chasis oscuro bajo todos los autos (se veía la calle: "auto flotando").
- OJO: un sed rompió vista3d.js (comentario // tragándose el resto de la línea) ~6:38; corregido. Verificar SIEMPRE con
  node después de cada sed. Pestaña del usuario se congeló (probablemente cargó un archivo a medio editar) → F5.
- PENDIENTE: ver el arma en la mano de cerca (no verificado en captura); notas del editor 13-18; autos más realistas
  (perfil/proporciones, retrovisores, manillas mejores); modelos de personas realistas (preguntado por el usuario).
- policia.js (estilo GTA VI): el delito ya NO trae patrullas solo. TESTIGOS.delito() (llamado desde updatePolicia al
  subir "buscado"): si una patrulla te ve (≤55 m, a la vista) → persecución; si no, un testigo a la vista (≤35 m) saca
  el celular (estado "llama", 6-9 s; si lo botas antes no hay denuncia) o un conductor anota la patente (9-13 s).
  Denuncia = POLI.zona (rastro) + POLI.desc (auto tipo/color/patente o parka/cara). Patrullas van a la zona y la
  recorren; TESTIGOS.mirar() las hace reconocerte: mismo auto 100 %, mismo tipo+color 50 %, a pie misma parka 70 %,
  otra parka 12 % (cara visible) / 25 % si andas tapado. Te pierden de vista 6 s → vuelven a buscar. U = taparse la cara;
  parka/gorro nuevos en supermercados (ROPA_JUGADOR, LS+"ropa"). Probado: testigo→denuncia→búsqueda; misma ropa
  reconocido, otra ropa no.
- Autos: parabrisas y luneta como paneles propios fuera de la carrocería (+marco de goma); vidrio lateral más visible.
  NPC chocados quedan donde los empujas (stun 0,7 s); flaites: van pegados, aceleran/frenan brusco, 60 % se pasa la
  roja, tocan la bocina; el rival de carrera ahora choca con los autos.
- Quaternius descargado (CC0) en descargas/quaternius: personajes.zip (versión gratis: SOLO 2 cuerpos base "Superhero"
  hombre/mujer sin ropa + pelos) y animaciones.zip (UAL1_Standard.glb, ~120 animaciones). Falta decidir con el usuario.
- PERSONAS QUATERNIUS (opción 1 elegida por el usuario): game/personajes.js (módulo) carga modelos/q/ (cuerpos
  Superhero hombre/mujer CC0, texturas pesadas reemplazadas por blanco.png, + animaciones.glb UAL1 con 43 clips; mismos
  nombres de huesos). La ropa se pinta en el shader por zonas de la pose T (zapatos, pantalón, parka con mangas,
  bufanda, pelo/gorro, máscara, franjas de buzo) evaluadas por píxel, e infladas por normal. Cuerpo angostado (x0,9).
  vista3d: humano(o) usa crearPersona cuando cargó (si falla, makeHuman de antes); actualizarPersonas() en render y en
  el casino (mixer solo < 90 m). Estados: idle/walk/jog/sprint/talk (charla, saluda, llama, reclama)/sit/punch.
  importmap agrega "three/addons/". fps medido: plaza 55, barrio 60 con 45 personas. Arma en la mano (hand_r) sin
  verificar orientación.
- Personas v2 (pedido: "se ven musculosos y la piel sobrepasa la ropa"): personajes.js holgar() empuja la tela de la
  pose T hasta formas lisas (elipse de torso/cadera, cilindros de mangas y piernas, medidos del modelo) y suaviza la
  normal → tapa músculos y piel. Estampados al azar: parka lisa / acolchada (42 %) / cuadrillé / polar; pantalón jeans
  (50 %) con costura; buzo flaite con franjas. Hombros y parte de arriba de brazos ahora con parka; cejas ocultas (eran
  tarjeta con alfa); línea del pelo sobre los ojos. Backup: personajes.v1.bak.js. Las sombras siguen con el cuerpo
  original (material de sombra sin la ropa) — detalle menor.
- IA DE NPC (ia.js): (1) comportamiento sin internet: window.EVENTO(tipo,x,y) desde combate.js (pelea/arma) y
  choques.js (choque) → según carácter (valor/curiosidad) huyen, se acercan a mirar ("mira") o graban con el celular
  ("graba"); memoria p.ia.recuerdos (saludó/molestó/pegó/robó/conversó) → te reconocen después ("¡Ese es el que me
  pegó!"), saludan si los saludaste; lluvia/nieve = caminan apurados; de noche menos gente (14 entre 1-6 am).
  (2) "5. Conversar" en el menú de una persona: chat de texto. tools/servidor_editor.py POST /ia/hablar llama a la API
  de Claude (SDK Python, claude-opus-5-5, effort low, structured output {texto, animo}, fallbacks "default") con la
  ficha del NPC (nombre, edad, carácter, barrio, hora, clima, recuerdos, cómo te ve). GET /ia/estado. Sin credenciales
  responde con frases simples. Credenciales: `ant auth login` o ANTHROPIC_API_KEY (no hay ninguna configurada hoy).
  Filtro de teclas en index.html (window.ESCRIBIENDO + __teclaTexto) para escribir sin mover al personaje.
- Loop 09-12 (notas del editor): #17 zona casas blancas teja roja (Los Jazmines NO), #16 zona techos de colores (Los
  Gladiolos), zona ladrillo de #5 reducida a r=60 (tapaba las otras). #4/#9/#10 los había terminado el agente (plazas con
  juegos en Lomas del Estrecho, El Ovejero) → verificados y marcados hechos. #18: edificio con medio cuerpo en la calle;
  además 53 edificios con el centro en plena calzada borrados vía ediciones.json (lista generada con enCalzada).
  #14: Circunnavegación naranja (corten) sobre loma. PENDIENTES: notas 2, 3, 6, 7, 11, 12, 13, 15.
- PELEAS (pelea.js): vida del jugador (barra abajo, se recupera sola; 0 = HOSPITALIZADO, cobra hasta $15.000) y de
  la gente (100; flaite 120). Golpe = aturde (retrocede); combo de 3 = remate al suelo; 0 vida = K.O. 12 s. Según
  valor/flaite la persona arranca o pelea (estado "pelea": se acerca, se cubre, pega c/1,3-2,2 s, 5-10 de daño).
  Q = bloquear (75 % menos; bloqueo deja al rival "abierto" → +50 % daño). Barra del rival arriba. Solo el 1er golpe
  a una persona suma estrellas/testigos.
- CRUCE DE CALLES (vida.js empezarCruce/cruzar): al final de la cuadra el peatón sigue por otra calle de esa esquina
  cruzando la calzada (estado "cruza"); 25 % se devuelve. Los autos NPC frenan ante el que cruza (game.js check).
- OJO: la pestaña del usuario seguía con la versión vieja (sin recargar): varias quejas (farol en la calle, autos
  viejos) ya estaban corregidas → pedir Ctrl+F5.
