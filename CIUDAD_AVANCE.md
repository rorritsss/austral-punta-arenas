# Avance del agente de ciudad — `game/ciudad_extra.js`

Fecha: 2026-12-09. Único archivo de código tocado: `game/ciudad_extra.js` (no se editó vista3d.js, game.js, index.html ni PLAN.md).

## Cómo está armado
- `window.CIUDAD_EXTRA(ctx)` construye todo una vez; `window.CIUDAD_EXTRA_FRAME(dt, camera)` anima banderas, barcos y el ferry.
- Cada lugar es una "etapa" con su propio try/catch: si una falla, las demás igual se construyen.
- Depuración en la consola del navegador: `CIUDAD_EXTRA_INFO.etapas` (ok / ERROR por etapa, con ms),
  `CIUDAD_EXTRA_INFO.lugares` (coordenadas de juego de cada cosa) y contadores (cipreses, tumbas, paraderos, etc.).
- Pocos draw calls: clase `Batch` (une cajas/cilindros/esferas en un mesh con color por vértice), `InstancedMesh` para
  cipreses, tumbas y postes de cartel, y atlas de canvas para todos los textos. Total medido fuera del navegador:
  ~45 draw calls y ~340 mil triángulos (150 mil son el cementerio, que solo se dibuja cuando está en pantalla).
- Sin recursos externos: solo geometría y texturas de canvas. Todo se apoya con `H(x,z)`; cada POI se busca por nombre y,
  si no existe, esa parte simplemente no se construye.
- Fuentes: `data/investigacion_lugares.md` (fichas del otro agente) + geometría OSM que ya viene en el mapa.

## Qué hay y dónde (coordenadas de juego x, z)
| Cosa | Dónde | Notas |
|---|---|---|
| Muelle Arturo Prat | raíz (-25, 547) → cabezo (176, 949) | Cubierta de hormigón a 3,2 m sobre pilotes, bitas amarillas, defensas, torres de luz, contenedores, grúa móvil, portería con letrero y bandera |
| Barcos atracados | crucero azul (104, 761), buque antártico naranja (76, 789), patrullero gris (27, 688), remolcador (55, 674), 3 lanchas (13, 596) | Se mecen con el viento |
| Barcos en la rada | crucero grande (977, 1611), granelero (43, 2693), 5 lanchas frente a la Costanera (≈395, 405) | |
| Ferry a Porvenir | sale de (2750, -4640) hacia el este | Va y vuelve; según la ficha sale de Tres Puentes, no del Muelle Prat |
| Muelle Loreto / Stubenrauch | (517, 343) y (334, 455) | Ruinas: pilotes de madera inclinados, vigas con guano, cormoranes |
| Cementerio Sara Braun | pórtico (650, -1112), cruz (667, -1104), centro (770, -1035) | Pórtico blanco con arco cerrado, columnas, frontón y cúpula; muro perimetral con nichos y flores; 1.705 cipreses "bala" instanciados; 1.200 tumbas con cruz; ~43 capillas-mausoleo + caparazón blanco sobre las 21 casitas existentes |
| Monumento al Ovejero | (769, -1419) | Montículo de roca y pasto; ovejero con manta, caballo, 2 perros, 8 ovejas |
| Monumento Goleta Ancud | (774, 124) | Casco saliendo de rocas, 2 mástiles, tripulantes, Pincoya y Millalobo, bandera |
| Circunnavegación (Gazitúa) | (1146, 75) | Esfera armilar de 12 m, eje inclinado 23°, nao adentro; bustos de Magallanes y Elcano |
| Barcas de Vela (9) | de (1273, 1) a (1525, -1032) | Forma inventada (la ficha no encontró descripción) |
| Pontones varados | Lord Lonsdale (-1092, 2186), Muñoz Gamero (-723, 1565) | Cascos oxidados escorados |
| Reloj histórico | (-58, 472) | Columna verde con 4 esferas |
| Cerro de la Cruz | (-515, -275), poste (-512, -269) | Baranda verde con candados, poste con 17 flechas (rumbo y km geodésicos reales), catalejos, bancas, banderas, letrero café turístico |
| Plaza de Armas | mástil (-32, -16) | Bandera de Chile (15 m) + 2 de Magallanes flameando, 8 bancas, 4 kioscos en las esquinas |
| Otras banderas | letras Costanera (472, 242), Zona Franca, portería del muelle, Goleta Ancud | 12 banderas en total; se animan solo a menos de 450 m de la cámara |
| Estatuas y bustos | Bulnes (437, -768), Prat (590, 10), Shackleton (418, 267), O'Higgins (-207, 392), Globo (-1392, -364), Abrazo del Estrecho (-601, 140), etc. | Pedestal + figura genérica; no son retratos |
| Carteles de calle | 1.137 esquinas, del centro hacia afuera (~2 km) | Placa negra, letras blancas, nombre real con abreviaturas (AV., PDTE., PJE.…); 384 nombres distintos (atlas lleno) |
| Paraderos | 150, cada ~430 m en avenidas | Refugio verde cerrado por 3 lados, banca, señal azul PARADA. El más cercano a la plaza: (-104, 17) |
| Kioscos y grifos | 35 kioscos (centro; uno en la plaza en (-57, 21)), 349 grifos amarillos | |
| Señales verdes | Bulnes (≈720, -1330), (≈560, -1010), (≈1330, -2520); Costanera (≈250, 330); Independencia (≈-330, 320); Frei (≈150, -3650); café en Señoret | Se omiten si el lugar no está libre |
| Zona Franca | pórtico (1942, -3387), Módulo Central (2092, -3166) | Pórtico azul/blanco sobre las dos calzadas con casetas y 3 banderas; caparazón claro con franja azul y letrero ZONAUSTRAL |
| Mall Espacio Urbano | fachada (26, -3524), tótem (20, -3505) | Caparazón de ~12 m, letrero "espacio urbano", acceso vidriado, tótem con logos |
| Letreros de locales | 120 edificios con nombre | Nombre real sobre la fachada (Unimarc rojo, Banco Estado naranja, UMAG azul…) |

## Cómo se probó
- Sintaxis: `node -e "new Function(...)"` después de cada cambio.
- Prueba de humo fuera del navegador: Three.js mínimo escrito a mano + el `map.js` real + alturas reales. Corre las 19
  etapas y 200 frames sin errores ni NaN. Sirve para pillar errores de ejecución y posiciones absurdas, **no** para ver cómo queda.
- **Nada se vio en pantalla** (el navegador estaba ocupado). Falta revisar a ojo todo lo de la tabla.

## Qué revisar primero al mirar
1. Orientación de textos y banderas (que no salgan espejados ni cabeza abajo).
2. Pórtico del cementerio: se monta sobre el bloque genérico de 9,7 m; por eso el cuerpo central quedó de ~19,5 m con cruz
   (la ficha estima 16-18 m). Si se ve el bloque viejo por los bordes, subir `sal` del caparazón.
3. Mall y Módulo Central: caparazón sobre terreno inclinado (el mall tiene 10 m de desnivel); puede quedar alto en la parte baja.
4. Cerro de la Cruz: el DEM de 25 m es casi plano ahí, así que la baranda sigue un arco de 9,5 m mirando al centro, no un talud real.
5. Rendimiento con el cementerio en pantalla (cipreses 85 mil triángulos + tumbas 43 mil).
6. Barcos: el Muelle Prat no es caminable (el juego lo trata como mar), es solo escenografía.

## Pendiente / ideas
- Collisiones: nada de lo agregado bloquea al jugador ni a los autos (no hay acceso al motor de colisiones desde este archivo).
- Nieve: los materiales nuevos no entran a `MATS_NIEVE`; luces de noche: los letreros solo tienen un emisivo leve.
- No hechos: Indio Desconocido, puestos de flores frente al cementerio (no hay vereda suficiente en el mapa), Parque de los
  Dinosaurios, skatepark, flechas de sentido en los carteles de calle, micros.
- Colores y formas marcados [E] en la ficha (pórtico de Zona Franca, tótem del mall, Barcas de Vela) son aproximaciones.
