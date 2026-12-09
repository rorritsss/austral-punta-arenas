# Investigación de lugares — fichas de modelado (Punta Arenas)

Estado: COMPLETO (fichas 1-12). Al final hay una lista de lo que quedó sin confirmar.

## Cómo leer estas fichas

- **[C]** = confirmado por una fuente (URL al lado) o medido sobre la geometría OSM que ya está en `data/osm_raw.json` / `data/pois_raw.json`.
- **[E]** = estimación mía (conocimiento general de fotos del lugar, proporciones típicas). NO está verificado con una fuente en esta sesión: revisar con la tecla **V** (Street View) antes de darlo por bueno. **Todos los códigos hex son [E]** salvo que diga lo contrario: ninguna fuente escrita publica colores; son aproximaciones para partir.
- Coordenadas de juego: metros, x=este, y=sur, origen Plaza Muñoz Gamero (-53.1626, -70.9081), igual que PLAN.md. Conversión usada: x=(lon+70.9081)·66 741; y=(−53.1626−lat)·111 320.
- En esta zona la trama de calles del sector norte está girada ~42-45° respecto del norte; los polígonos OSM ya vienen girados.

---

## Muelle Arturo Prat

**Ubicación.** Pie de Av. Independencia con Costanera/O'Higgins. Polígono OSM `man_made=pier, name=Muelle Arturo Prat` [C]. Arranque en tierra ≈ juego (-23, 550) → lat -53.16754, lon -70.90844; cabezo original ≈ juego (151, 887); extremo de las obras nuevas ≈ juego (175, 957) → lat -53.17120, lon -70.90548.

**Forma y medidas.**
- Muelle de penetración recto sobre pilotes, perpendicular a la costa, **373 m de largo x 18 m de ancho** [C] (resolución Directemar 2024 y documento BID Invest; el artículo de Revista de Marina 1991 da ~372 m tras la ampliación de 1930). https://prontus.directemar.cl/directemar/site/docs/20240318/20240318092205/12600_90__150324__c_p__punta_arenas.pdf · https://revistamarina.cl/revistas/1991/6/otorresc.pdf
- **Orientación 154°–334°** [C] (misma resolución). La geometría OSM da exactamente eso: el eje va de (-16, 546) a (151, 887) = 380 m con rumbo 154° (hacia el SSE). Ancho medido en OSM ≈ 18 m [C].
- Dos frentes de atraque (lado norte y lado sur). Número de sitios: la resolución 2024 dice 3 por lado (6); un estudio MOP dice 4 sitios y 542 m lineales de atraque. **Discrepancia no resuelta.** https://planeamiento.mop.gob.cl/Carpeta/sites/3/2023/06/Cap_19_Sistema_Portuario_XII_Region.pdf
- **Prolongación con dolphins (duques de alba):** obra 2017-2018 + Etapa II terminada en diciembre 2025: ahora hay **3 dolphins + 1 poste de amarre unidos por pasarela** más allá del cabezo, con bitas de 100 t y defensas [C]. En OSM se ven como 3 salientes cuadrados de ~10-12 m en el costado, entre (140, 892) y (182, 953), o sea ~75 m más allá del cabezo [C medido]. https://mundomaritimo.cl/noticias/epaustral-culmina-obras-de-mejoramiento-del-muelle-arturo-prat-en-punta-arenas-en-el-extremo-sur-de-chile
- Altura de la cubierta sobre el agua: ~4-5 m [E]. Pilotes de acero tubulares cada ~6 m en 3-4 filas [E].

**Uso / naves [C].** Carga general, embarque y desembarque de pasajeros, y también funciona como caleta pesquera (Directemar 2024). Dueño: Empresa Portuaria Austral (EPAustral). Cruceros hasta 258 m atracaban antes; desde fines de 2025 hasta 300 m; los más grandes fondean "a la gira" (anclados en la rada) y bajan pasajeros en lanchas (tenders).

**OJO — el ferry a Porvenir NO sale de aquí.** El transbordador *Pathagon* de TABSA sale del **Terminal Tres Puentes** (ver ficha "Terminal Tres Puentes / ferry" más abajo), ~5 km al norte [C]. https://mundomaritimo.cl/noticias/ferry-pathagon-acorto-viaje-entre-punta-arenas-y-porvenir-a-casi-la-mitad-de-tiempo

**Barcos típicos para poner atracados** (medidas de conocimiento general, [E] salvo indicación):
| Tipo | Eslora x manga | Colores |
|---|---|---|
| Crucero de expedición antártico (tipo Hurtigruten/Ponant/Silversea) | 100-140 x 18-22 m, 6-8 cubiertas | casco negro `#1b1d22` o azul marino `#16264a`, superestructura blanca `#f2f2ee`; algunos con casco rojo `#b3202a` |
| Crucero Australis (*Stella/Ventus Australis*), local de PA a Ushuaia | 89 x 14,6 m, 4-5 cubiertas | casco azul oscuro `#1d2f55`, superestructura blanca, chimenea azul |
| Crucero grande (fondeado afuera, a 800-1500 m del muelle) | 240-300 x 32 m, 12+ cubiertas | blanco con franja azul |
| Buque científico/logístico antártico (PA es puerta a la Antártica) | 70-110 m | casco naranja `#e2571e` o rojo `#c22a22`, superestructura crema `#efe6c8` o blanca, grúas en popa |
| Rompehielos Armada *Almirante Óscar Viel* (AGB-46, base PA, 2024) | ~111 x 21 m | casco rojo `#b8262b`, superestructura blanco-crema, cubierta de vuelo en popa |
| Patrullero OPV Armada (clase *Piloto Pardo*, p.ej. *Marinero Fuentealba* OPV-83) | ~80 x 13 m | gris naval `#8a9197` completo, numeral blanco en la proa |
| Remolcador de puerto | 25-30 x 9 m | casco negro, caseta blanca o naranja, defensas de neumáticos |
| Lancha pesquera artesanal (centolla/erizo) | 12-18 x 4-5 m | casco de colores vivos: amarillo `#e8b923`, rojo `#c0392b`, azul `#1f5fa8`, verde `#2e7d4f`; caseta blanca; se abarloan 2-4 juntas al costado norte cerca de la raíz |
- Naves de la Armada usan además su propio molo en ASMAR/Base Naval (Tercera Zona Naval), más al sur; en el Prat aparecen de visita. [E]

**Sobre la cubierta [E].** Losa de hormigón gris `#9a9a94` con rieles/parches; bitas (bolardos) de fierro negras o amarillas `#e0b400` cada ~20 m; defensas de goma negra cilíndricas colgando en ambos costados; postes de luz altos tipo estadio (12-15 m) grises; baranda solo en zona peatonal; grúas móviles ocasionales, contenedores apilados (rojo óxido `#8c3b2a`, azul `#27507a`, verde `#2f6b4a`), camiones. En el cabezo, balizas roja/verde.

**En la raíz (lado tierra) [E].** Recinto portuario cerrado con reja metálica y portería con barrera; edificio bajo de EPAustral / terminal de pasajeros de 1-2 pisos (blanco/gris con franja azul), bodegas-galpón de zinc de 1 nave (≈ 20 x 50 m, 8 m de alto, gris claro `#b9bcbb` o verde `#3f6b55`, que coincide con los "galpones de techo verde" anotados en PLAN.md). Está aprobado el financiamiento de un **nuevo terminal de pasajeros** en el muelle (sin diseño publicado que yo haya visto) [C]. https://mundomaritimo.cl/noticias/aprueban-financiamiento-para-construccion-de-nuevo-terminal-de-pasajeros-en-el-muelle-prat-en-punta-arenas
- Frente al acceso, sobre la Costanera, estatua de Arturo Prat (POI OSM "Arturo Prat" está en -53.16269, -70.89926, eso es otra plaza, no la raíz del muelle).

**No confirmado.** Largo de cada sitio, número exacto de galpones y su color, aspecto del edificio de acceso.

## Muelle Loreto (ruinas) y Muelle Stubenrauch (ruinas)

Dos muelles antiguos en ruinas quedan en el agua entre el centro y el Muelle Prat; ambos están como polígonos OSM `historic=ruins, man_made=pier` [C]:

| Muelle | Arranque (juego) | Extremo (juego) | Largo x ancho (OSM) | Rumbo |
|---|---|---|---|---|
| **Loreto** | (470, 254) → lat -53.16488, lon -70.90106 | (543, 400) | **≈ 163 m x 5-11 m** | ≈ 153° |
| **Stubenrauch** | (301, 301) → lat -53.16530, lon -70.90359 | (352, 538) | **≈ 242 m x 4-10 m** | ≈ 168° |

- El Loreto era el muelle de exportación del carbón de la Mina Loreto, a donde llegaba el ferrocarril de la mina (línea de ~8,5-9 km) [C]. Foto de 1906: https://www.memoriachilena.gob.cl/602/w3-article-53559.html · ferrocarril: https://railwaysofthefarsouth.co.uk/09bminaloreto.html
- Figura como parada patrimonial en la guía "Muelle de Carga o Blanchard y Muelle Loreto": https://www.curriculumnacional.cl/614/articles-338223_recurso_pdf.pdf
- Justo al lado están las letras "Punta Arenas" (POI OSM "Letras Punta Arenas 500 años", -53.16472, -70.90091) [C].
- **Aspecto [E]:** no queda cubierta transitable. Es un bosque de **pilotes de madera negra/gris** (`#3a3530`, `#5b554c`) de 25-35 cm de diámetro que sobresalen 2-4 m del agua, en filas de 3-4 pilotes cada 3-4 m, con algunas vigas transversales y restos de tablero podridos; el tramo pegado a la playa está más completo y el extremo más ralo y ladeado. Encima se posan **cormoranes imperiales** (blanco y negro) y gaviotas: decenas, es la gracia del lugar. Manchas blancas de guano sobre las vigas. Cerrado al paso con una reja baja en la raíz.
- Modelado sugerido: cilindros delgados instanciados a lo largo del polígono OSM con altura aleatoria 1,5-4 m e inclinación ±5°, vigas (cajas 0,3 x 0,3) uniendo ~40 % de las filas, y aves como siluetas blancas/negras.
- **No confirmado por fuente escrita:** presencia de cormoranes, material y estado de los pilotes, año de abandono. No pude confirmar si es Monumento Histórico.

## Terminal Tres Puentes / ferry a Porvenir

- El ferry **Pathagon** (TABSA, Transbordadora Austral Broom) zarpa del **Terminal Marítimo Tres Puentes** hacia Bahía Chilota (Porvenir) [C]. Capacidad 380 pasajeros y 120 vehículos, construido en Grecia en 2011, ~1/3 más largo que el anterior *Crux Australis* [C]. https://mundomaritimo.cl/noticias/ferry-pathagon-acorto-viaje-entre-punta-arenas-y-porvenir-a-casi-la-mitad-de-tiempo
- Ubicación: sector Tres Puentes, ≈ lat -53.119, lon -70.875 (nodo OSM "Tres Puentes" -53.11915, -70.87520) → juego ≈ (2200, -4840) [C nodo; la rampa exacta E].
- Eslora exacta no confirmada (el PDF de Directemar con la tabla no se pudo leer). [E]: ~85-115 m x 17-20 m, tipo ro-ro de doble rampa (proa y popa abatibles), cubierta de autos abierta, superestructura de 3 niveles a popa/centro.
- Colores [E, sin verificar]: casco y superestructura blancos con franjas/logotipo azul y rojo de TABSA; cubierta de vehículos verde o gris. Verificar con fotos.
- El terminal: explanada de hormigón, **rampa** inclinada al mar (no muelle alto), edificio pequeño de boletería de 1 piso, fila de autos y camiones esperando, reja [E].

## Cementerio Municipal Sara Braun

**Ubicación y tamaño.** Av. Bulnes 029, sector norte del centro. Coordenadas Wikipedia 53°9′10,18″S 70°53′51,2″O (= -53.15283, -70.89756) [C]. Superficie 4 ha según Wikipedia [C], pero el polígono OSM actual (`landuse=cemetery`) mide ≈ 500 m N-S x 400 m E-O de caja envolvente, o sea bastante más (incluye ampliaciones hacia el este) [C medido]. https://es.wikipedia.org/wiki/Cementerio_municipal_de_Punta_Arenas
- Frente a Av. Bulnes: un tramo recto de **≈ 467 m** entre juego (537, -913) y (751, -1328), con el muro perimetral [C medido].
- Estacionamiento del cementerio (OSM): juego ≈ (628, -1165), 28 x 32 m, sobre Av. Bulnes frente al acceso [C]. De ahí deduzco el **pórtico en ≈ juego (665, -1160) → lat -53.1522, lon -70.8981** [E].

**Historia [C].** Inaugurado el 18-04-1894. Trazado del ingeniero Carlos Prieto con "trama octogonal": la entrada desemboca en una **plaza central que distribuye las avenidas**; los "cuarteles" (manzanas) entre avenidas contienen los mausoleos. Pórtico y muros perimetrales construidos en 1919 bajo dirección del ingeniero Fortunato Circutti, donados por Sara Braun (otra fuente fecha la inauguración del portal en 1923). Monumento Histórico por Decreto 499 del 26-11-2012. https://www.bcn.cl/leychile/navegar?idNorma=1046722
- En la plaza central hay una **gran cruz blanca** donada por Alfonso Menéndez [C]. https://www.meteored.cl/noticias/actualidad/cementerio-municipal-sara-braun-conoce-su-historia-y-como-visitar-este-importante-atractivo-de-punta-arenas.html
- Leyenda [C]: la **puerta central del pórtico está cerrada** desde la muerte de Sara Braun; se entra por una puerta lateral. https://en.wikipedia.org/wiki/Cemetery_of_Punta_Arenas

**Pórtico [E — de fotos conocidas, verificar].**
- Cuerpo central tipo arco de triunfo neoclásico de ~12-14 m de alto, ~10 m de ancho y ~6 m de fondo, con un gran arco de medio punto (vano ~4 m ancho x 7 m alto) cerrado con **reja de fierro negra** de dos hojas (siempre cerrada). Pilastras/columnas adosadas a cada lado del arco, cornisa y frontón; rematado por una **cúpula** pequeña sobre tambor con una **cruz** arriba (altura total con cruz ~16-18 m).
- A cada lado, alas bajas simétricas de ~4,5 m de alto y ~12-15 m de largo con una puerta menor en arco cada una (la del lado derecho mirando desde Bulnes es la de uso diario) y oficinas/capilla detrás.
- Colores: estuco **blanco/crema** `#efece2`, zócalo y molduras gris claro `#c9c7bf`, cúpula gris plomo/verdoso `#7c8683`, rejas negras `#1c1c1c`. Letras "CEMENTERIO MUNICIPAL" en el friso.
- Muro perimetral: estuco blanco `#e9e6dc`, ~2,5-3 m de alto, con pilares cada ~4 m y remate superior; hacia adentro el muro lleva nichos.
- Fuera, sobre la vereda de Bulnes: **kioscos/puestos de flores** (cajas de 2,5 x 2,5 m verdes o blancas con baldes de flores de colores).

**Avenidas de cipreses (lo más distintivo).**
- Avenidas principales "flanqueadas por dos corridas de cipreses" *Cupressus macrocarpa* [C]. Se llega a ellas desde la plaza de entrada, en abanico.
- Forma [E]: cada ciprés está podado como **cilindro alto de punta redondeada (bala/supositorio)**, verde muy oscuro `#23402a` (sombra `#17301f`, brotes `#3b5e3a`), **6-8 m de alto x 2-2,5 m de diámetro**, follaje compacto desde el suelo (no se ve tronco), separados 3-4 m entre ejes, formando muros verdes continuos a ambos lados de una calle peatonal de 5-6 m. Varios centenares en total.
- Modelado: cilindro (r=1,1 m, h=5,5 m) + semiesfera estirada arriba (h=1,5 m), instanciado a ambos lados de cada avenida; variar altura ±10 %. Con viento casi no se mueven (son rígidos).
- Piso de las avenidas: hormigón/baldosa gris claro `#bdbab2`; entre tumbas, pasto y gravilla.

**Mausoleos y tumbas [E salvo cita].**
- La declaratoria destaca "arquitectura rica en estilos y ornamentos, tanto en los mausoleos como en el edificio de acceso" [C, BCN].
- Mausoleos familiares tipo **capilla** de 3 x 4 m a 6 x 8 m y 4-8 m de alto, en mármol blanco `#e8e6e1`, granito gris `#8d8f90` o estuco crema, con frontón, columnas, cúpulas pequeñas, puertas de bronce/fierro con vidrio, ángeles y cruces arriba. Los más grandes son los de las familias pioneras (Braun, Menéndez, Blanchard, Kusanovic, etc.); el de José Menéndez es de los más monumentales (granito oscuro con columnata).
- Mausoleos colectivos de colonias y sociedades (croata, española, italiana, bomberos, Carabineros, Armada): edificios más anchos (10-15 m) con nichos en fachada y bandera/escudo.
- **"Indio Desconocido" (Indiecito):** estatua de bronce de un joven selk'nam de pie, tamaño natural (~1,7 m) sobre pedestal bajo, rodeada de un muro lleno de **placas de agradecimiento** de bronce/mármol y flores; la gente le toca la mano (brilla dorada). Ubicado hacia el sector nor-oriente. (No confirmado por fuente escrita en esta sesión.)
- Bloques de **nichos** blancos de 4-5 filas (2,8-3,5 m de alto) en los bordes y en la parte nueva al este, con floreros de colores: da un punteado multicolor sobre blanco.
- Tumbas de tierra con reja baja de fierro, cruces blancas de madera/fierro, flores plásticas.

**Alrededor.** Av. Bulnes (doble calzada con bandejón central arbolado) al oeste; Monumento al Ovejero ~270 m al norte por el mismo bandejón; Hospital de las FF.AA. al otro lado de Bulnes (-53.14938, -70.89828) [C OSM].

## Zona Franca de Punta Arenas (Zonaustral)

**Datos generales [C].** Inaugurada en 1977. Recinto de 51 ha, casi 42 urbanizadas (otras fuentes: 53 ha + 11 ha compradas en 2011). ~1.400 operadores (usuarios). Concesionaria: Sociedad de Rentas Inmobiliarias (SRI), marca **Zonaustral**, hasta 2030. ~880 mil visitas al mes. Contiene cine, bowling, **pista de patinaje**, zona de videojuegos "Peterland", supermercados, automotoras, sucursales bancarias (Banco de Chile, BCI, Santander Work/Café), restaurantes y el "Mercado Zonaustral" (18 emprendimientos locales). https://chocale.cl/2025/09/zona-franca-de-punta-arenas-la-historia-del-corazon-comercial-del-extremo-austral-de-chile/ · https://www.df.cl/empresas/zona-franca-de-punta-arenas-eleva-ventas-en-37-y-parte-etapa-clave
- La fachada del módulo central se remodeló desde noviembre 2010, junto con un nuevo acceso por Av. Costanera [C, DF]. Dirección habitual: Av. Bulnes km 3,5 norte.

**Geometría que ya está en OSM [C medido]** (trama girada ~45°):
| Elemento | Centro lat, lon | Centro juego | Caja envolvente |
|---|---|---|---|
| **Módulo Central** (`shop=mall`, name "Modulo Central") | -53.13397, -70.87685 | (2086, -3186) | 139 x 146 m (≈ cuadrado de ~100 m de lado girado 45°) |
| Estacionamiento "Mall ZonAustral" | -53.13281, -70.87875 | (1959, -3315) | pentágono ~90 x 90 m |
| Estacionamiento central "Zona Franca" (forma de cruz/calles con estacionamiento en batería) | -53.13173, -70.87466 | (2232, -3435) | 294 x 266 m |
| Supermercado Sánchez & Sánchez | -53.13229, -70.87732 | (2055, -3373) | 150 x 105 m |
| MEGA STORE | -53.13079, -70.87493 | (2214, -3540) | 100 x 102 m |
| NEW-ARK (electrónica) | -53.13169, -70.87352 | (2308, -3440) | 69 x 69 m |
| Galpones sin nombre (≥ 10, `building=yes/warehouse`) | alrededor | — | de 45 x 45 a 130 x 130 m de caja |
| 4 estacionamientos lado costa | ≈ -53.1332, -70.8720 | (2410, -3270) | ~80 x 80 m c/u |
- Al oeste, cruzando Av. Bulnes: "Plaza de las Banderas" y Universidad de Magallanes / Instituto de la Patagonia [C OSM].

**Aspecto [E — verificar en Street View; ninguna fuente escrita describe colores].**
- Es un **barrio de galpones**, no un mall cerrado: naves industriales de 1 piso alto (7-10 m al alero, techo a dos aguas de poca pendiente o curvo), revestidas en plancha metálica acanalada. Paleta: blanco sucio `#dcdcd6`, gris `#a9adb0`, azul `#2a5c9a`, rojo `#b5332b`, verde `#3f7a57`, amarillo `#e3b62b`; techos de zinc gris `#8f9496`. Cada galpón es una tienda grande con **letrero propio enorme en la fachada** (cajas de luz de 8-15 m de ancho) y vitrinas solo junto a la puerta.
- Tipos de tienda para letreros: electrónica, perfumería, licores, ropa/outdoor, neumáticos y repuestos, juguetes, ferretería, automotoras con autos nuevos en fila afuera y banderas tipo vela.
- **Módulo Central:** edificio más grande y más "mall", 1-2 pisos (~10-12 m), fachada remodelada con paneles lisos claros y accesos vidriados con marquesina; adentro pasillos con locales chicos (perfumes, electrónica, chocolates), patio de comidas, cine, bowling y la pista de patinaje. Letrero corporativo "ZONAUSTRAL" (colores de marca no confirmados).
- **Estacionamientos** gigantes de asfalto/hormigón con líneas blancas, sin árboles, muy ventosos; autos estacionados en batería frente a cada galpón; carros de supermercado; mástiles con banderas.
- **Accesos:** pórtico de entrada sobre Av. Bulnes con casetas de control (por régimen aduanero hay control de salida) y otro por la Costanera; rejas perimetrales metálicas.

**No confirmado.** Pisos y altura del Módulo Central, colores corporativos, forma del pórtico de acceso.

## Mall Espacio Urbano Pionero

**Datos [C].** Av. Presidente Eduardo Frei Montalva 01110. Inaugurado en 2008. Anclas históricas: Líder (hipermercado), Falabella, Ripley y La Polar (cerró a fines de 2022; sus 8.500 m² se remodelaron). Renovación 2024 de ~US$ 16,5 millones: +7.000 m² arrendables, **fachada renovada por completo**, patio de comidas rehecho y nueva zona de restaurantes. H&M abrió el 03-09-2026 (1.722 m²); también Casaideas (2025) y Skechers. https://www.df.cl/empresas/retail/espacio-urbano-invierte-mas-de-us-100-millones-para-remodelar-tres-de · https://americaretail-malls.com/malls/chile-malls/mall-espacio-urbano-pionero-inaugura-nuevos-locales/ · https://www.df.cl/regiones/magallanes/h-m-se-expande-a-punta-arenas-con-su-tienda-mas-austral-del-mundo-y-la

**Geometría OSM [C medido].** `building=commercial`, centro -53.13051, -70.90940 → juego (-87, -3573). Caja envolvente 226 x 245 m; el edificio es un **bloque en L/escalonado girado 45°**, de unos **250 m de largo x 115-130 m de ancho** (lados medidos: 115 m y 131 m en el extremo norte). El polígono completo de 25 vértices está en `osm_raw.json`. El POI "Lider" está en el mismo edificio (-53.13044, -70.90921).

**Aspecto [E — verificar; la fachada cambió en 2024-2025].**
- Caja grande de **2 niveles comerciales** (~12-14 m de alto) + volúmenes más altos sin ventanas para las tiendas ancla y el cine (~16-18 m). Techo plano con equipos.
- Muros de panel/hormigón liso en tonos claros: blanco `#eceae4`, gris `#b8babb`, con paños de acento gris oscuro `#4a4d52`; accesos con muro cortina de vidrio azulado `#7fa3b8` y marquesina.
- **Letreros** (lo que más identifica): "espacio urbano" corporativo; **Lider** (azul `#0071ce` con chispa amarilla `#ffc220`), **Falabella** (letras verdes `#aad500` sobre blanco/gris), **Ripley** (letras negras/moradas sobre blanco; morado `#6b2d8b`), **H&M** (rojo `#e50010`), cine. Tótem publicitario alto (~15-18 m) hacia Av. Frei con los logos apilados.
- **Estacionamiento** de superficie grande hacia Av. Frei (asfalto, líneas blancas, islas con soleras amarillas, carros), más estacionamiento en nivel inferior/subterráneo; paradero de colectivos y taxis en la entrada.
- Vecinos: Sodimac Homecenter (caja blanca con franja roja/naranja) en el sector [E].

**No confirmado.** Número exacto de niveles, superficie total, colores de la nueva fachada.

## Monumento al Ovejero

**Datos [C].** Bandejón central de **Av. Bulnes**. Coordenadas Wikipedia 53°08′59″S 70°53′48″O; nodo OSM -53.14976, -70.89657 → juego (770, -1429). Grupo escultórico de **12 figuras de bronce a escala natural: el ovejero, su caballo, 2 perros y 8 ovejas**. Primera versión de granito inaugurada en 1944 (escultor Germán Montero Carvallo; esa versión se donó a Coyhaique); la versión actual de **bronce se inauguró el 01-04-1962**. Iniciativa del general Ramón Cañas Montalva, donado por Francisco Campos Torreblanca. Modelo: el ovejero Abel Oyarzún (estancia Mina Rica); inspirado en el poema "El ovejero de mi tierra" de José Grimaldi. El ovejero "sostiene las riendas del caballo en una mano y un látigo en la otra, mientras resiste el viento". https://es.wikipedia.org/wiki/Monumento_al_Ovejero · https://www.cultura.gob.cl/actualidad/representacion-teatral-para-conmemorar-ochenta-anos-del-monumental-al-ovejero/

**Composición [E — de fotos conocidas].**
- Las figuras van **en fila, caminando contra el viento**, sobre un **montículo alargado de rocas y pasto** (no pedestal formal) de ~25-30 m de largo x 6-8 m de ancho x 1-1,5 m de alto en el bandejón.
- Orden desde adelante: el rebaño de **8 ovejas** apiñadas (cada una ~1,1 m largo x 0,7 m alto, lanudas), los **2 perros** ovejeros a los costados (~0,6 m alto), luego el **ovejero** a pie (~1,8 m), inclinado hacia adelante, con sombrero/boina, manta o poncho y botas, tirando de las riendas; detrás el **caballo** ensillado con la cabeza gacha (~1,6 m a la cruz, 2,4 m largo) con aperos y pilchas.
- Color: bronce oscuro `#4a3b2a` con pátina verdosa `#5e6b55` en zonas; partes brillantes por el roce `#8a6a3a`.
- Base: rocas grises `#7d7a72`, pasto corto `#6f8a4a` (verano) / `#9a8f5a` (seco); placa de bronce con el poema en un monolito bajo; iluminación con focos al piso.
- Modelado simple: ovejas = elipsoide + 4 cilindros + cabeza; caballo y hombre con cajas/cilindros inclinados ~10° hacia adelante; todo de un solo material bronce.

**Alrededor [C/E].** Bandejón de Av. Bulnes con pasto y árboles; ~270 m al norte del frente del cementerio. Enfrente, el Hospital de las FF.AA. y a ~500 m al NE el Club Hípico (OSM).

---
## Estadio Fiscal Antonio Ríspoli Díaz

**Datos [C].** Dirección Enrique Abello s/n. Construcción iniciada en 1969, detenida en 1973 (fue centro de detención hasta dic. 1974), inaugurado en 1976. **Capacidad 5.000** (Wikipedia en inglés: 4.500). **Cancha 105 x 68 m de pasto sintético**. Remodelación etapa 1: césped sintético, **pista atlética con carpeta VERDE** (no roja), **3.855 butacas plásticas** en vez de bancas de madera, **torres de iluminación nuevas** y **marcador electrónico LED**. Graderías **sin techo** (hubo un proyecto 2017-2018 de estadio totalmente techado para 8.000 que no consta como ejecutado). En 2023 el CMN aprobó declarar Monumento Histórico el Sitio de Memoria. https://www.ecured.cu/Estadio_Fiscal_Antonio_R%C3%ADspoli_D%C3%ADaz · https://en.wikipedia.org/wiki/Estadio_Municipal_Antonio_R%C3%ADspoli_D%C3%ADaz · https://www.alairelibre.cl/polideportivo/punta-arenas-tendra-moderno-estadio-techado/

**Geometría OSM [C medido].** Nodo del estadio -53.14110, -70.88494 → juego (1546, -2393). Cancha principal (`leisure=pitch soccer`) centro -53.14184, -70.88563 → juego (1500, -2311), caja 106 x 124 m (girada). **Gradería** (`building=stands`) centro -53.14179, -70.88649 → juego (1442, -2316), caja 65 x 106 m: o sea **una tribuna principal en el costado oeste** de ~100 m de largo x ~15-20 m de fondo. Hay además 3 canchas de fútbol menores al norte (~85 x 85 de caja c/u), fosos de salto y zonas de lanzamiento de atletismo marcados, el Gimnasio CORDENAP (-53.13898, -70.88584, 1 piso) y el "Centro Deportivo Integral" (71 x 24 m; judo, karate, taekwondo, esgrima, tenis de mesa).

**Aspecto [E].** Tribuna de hormigón gris `#9c9c98` de ~8-10 m de alto con butacas en bloques de color (azul `#1f4fa0`, amarillo `#e8c21a`, blanco: colores de Magallanes; no confirmado), caseta de transmisión arriba; pasto sintético verde intenso `#2f8f3a` con líneas blancas; pista verde `#3f7d4c`; 4 torres de luz de ~25 m de celosía/tubo gris; cierre perimetral de muro bajo + reja; marcador LED en una cabecera. Alrededor: explanada de estacionamiento de ripio/hormigón y pasto seco.

## Gimnasio Fiscal

**Geometría OSM [C medido].** `Gimnasio Fiscal Antonio Ríspoli Díaz` (así figura en OSM), centro -53.14068, -70.88226 → juego (1721, -2444). Planta **cuadrada de ~75 m de lado girada 45°, con las 4 esquinas achaflanadas** (octógono irregular; caja 98 x 99 m). Vértices en juego: (1721,-2493) (1760,-2451) (1755,-2446) (1765,-2435) (1721,-2394) (1710,-2405) (1705,-2400) (1666,-2442). Estacionamiento propio al sur (87 x 72 m). Está ~170 m al este de la cancha del estadio.

**Aspecto [E — no encontré fuente].** Gran nave deportiva de ~14-16 m de alto, muros de hormigón/panel en tonos claros (blanco `#e6e4dc`, franja de color), techo metálico de gran luz a varias aguas `#8a9092`; accesos con marquesina en un chaflán. Capacidad y año no confirmados.

## Mirador Cerro de la Cruz

**Ubicación [C OSM].** `tourism=viewpoint "Cerro de la Cruz"` en -53.16011, -70.91581 → juego (-515, -277) (hay otro nodo homónimo en -53.15985, -70.91530). Unos 650 m al oeste-noroeste de la plaza, subiendo por calle Fagnano / Señoret. Es el mirador más popular: vista a los techos de colores del centro, el Estrecho y Tierra del Fuego. https://www.gpsmycity.com/attractions/mirador-cerro-de-la-cruz-(hill-of-the-cross-viewpoint)-64221.html
- Existe otro mirador distinto en OSM ("Mirador", -53.15651, -70.91544 → juego (-490, -678)).

**Elementos [E — de fotos conocidas; ninguna fuente escrita los describe, verificar con V].**
- **Terraza** alargada (~40 x 8 m) al borde de la calle Señoret, sobre un talud empinado de pasto que cae hacia el este; piso de baldosa/hormigón.
- **Baranda** metálica de tubos (pasamanos + 2-3 travesaños), ~1,1 m, pintada verde oscuro `#2f5d46` o blanca; suele estar llena de **candados** de enamorados.
- **Poste de distancias:** un mástil de ~3,5-4 m con **15-25 flechas de madera/latón de colores** apuntando en distintas direcciones con nombre de ciudad y kilómetros (p. ej. Santiago ~2.200 km en línea recta, Ushuaia ~250, Puerto Natales ~200, Antártica/Polo Sur ~4.100, Buenos Aires ~2.200, Zagreb/Split ~13.500 por la colonia croata, Madrid, Londres, Tokio, Sídney). Los km exactos pintados no los confirmé: generarlos calculando la distancia geodésica real desde -53.16, -70.92.
- **La cruz:** cruz latina blanca `#f0f0ec` de ~6-8 m sobre un pedestal, un poco más arriba/atrás del mirador (ya modelada según PLAN.md).
- **Escalera:** escalinata de hormigón de varios tramos (~80-100 peldaños) con pasamanos, que sube desde calle Fagnano por el talud; con murales/pintura de colores en contrahuellas en algunos tramos.
- Puestos de artesanía (2-4 kioscos de madera), bancas, un par de catalejos/placas panorámicas, basureros; buses de turismo y taxis estacionados en Señoret. Casas de tinglado de colores con techos rojos/verdes/azules al pie.

## Costanera del Estrecho (monumentos y equipamiento)

Todo lo siguiente está en OSM con posición [C]; el aspecto es [E] salvo cita. La costa aquí corre de SO a NE.

| Elemento | lat, lon | juego (x, y) | Datos |
|---|---|---|---|
| **Monumento a Tripulantes Goleta Ancud** | -53.16372, -70.89650 | (774, 124) | Costanera con Av. Colón. Escultor **Guillermo Merino Pedrero**, por encargo del Gobierno Regional; **~6 m de alto, hecho en cemento y fierro** (no bronce); inaugurado 2014 (estaba previsto para sept. 2013). [C] |
| **Letras "Punta Arenas" (500 años)** | -53.16472, -70.90091 | (480, 236) | junto al Muelle Loreto; mirador "Costanera" a 30 m. Ya modeladas (PLAN.md). |
| Monumento a Shackleton | -53.16501, -70.90184 | (418, 268) | `historic=monument` |
| **"Circunnavegación"** (Gazitúa) | -53.16328, -70.89093 | (1146, 76) | **17 m de alto, 12 m de diámetro**, ~25 t; ver abajo. [C] |
| Bustos de Magallanes y Elcano | -53.1632, -70.8910 | (1134, 70) / (1141, 63) | al pie de la escultura |
| **Parque de los Dinosaurios** (juegos) | -53.16290, -70.89216 | (1064, 34) | `leisure=playground`, caja 103 x 101 m |
| Estacionamiento "Parque Costanera" | -53.16166, -70.88953 | (1239, -105) | 131 x 214 m de caja |
| **Skatepark** | -53.16151, -70.88894 | (1279, -122) | hormigón, 31 x 27 m |
| **4 canchas de básquetbol** en fila | -53.1619…-53.1623, -70.8890 | (1265…1274, -38…-97) | hormigón, 29 x 19 m de caja c/u, separadas ~20 m |
| 3 plazas de juegos chicas | — | (1293,-167) (1326,-264) (1360,-351) | 8-15 m c/u |
| **9 "Barca de Vela"** (`tourism=artwork`) | de -53.1626 a -53.1533 | (1273, 1) → (1525, -1040) | una cada ~120-150 m a lo largo del paseo norte |
| Café Parque Costanera | -53.16382, -70.89690 | (747, 135) | |
| Monumento "Abrazo del Estrecho" | -53.16387, -70.91711 | (-601, 141) | **OJO: en OSM NO está en la costanera sino ~600 m al oeste de la plaza, cerro arriba** |
| Pontón *Muñoz Gamero* / casco *Lord Lonsdale* | -53.17676, -70.91893 / -53.18238, -70.92446 | (-723, 1576) / (-1092, 2202) | cascos históricos varados en la playa sur |

**Monumento Goleta Ancud [C salvo colores].** Réplica escultórica de la goleta con la **proa emergiendo de una base de rocas** que representa la costa; sobre cubierta, **los 23 tripulantes** de la expedición de 1843 en poses dinámicas: el capitán **Juan Williams al timón señalando hacia Punta Santa Ana y sujetando la bandera chilena**; el naturalista **Bernardo Philippi con un mapa**; Benancia Elgele con una gallina; el niño Horacio Williams; además **cabras y ovejas** (3 animales de granja según otra fuente) y los seres mitológicos chilotes **la Pincoya y el Millalobo** (figuras a los costados/proa, emergiendo del "agua"). https://gpsmycity.com/attractions/monumento-a-tripulantes-goleta-ancud-(monument-to-the-crew-of-the-schooner-ancud)-64232.html · https://www.bcn.cl/leychile/navegar?idNorma=76221
- Colores [E]: todo en un tono metálico/bronceado oscuro pintado `#5a4a38`–`#6e5b40` con brillos dorados (aunque es cemento y fierro); base de rocas grises; mástil con bandera chilena real. Dimensión en planta [E]: ~12-14 m de largo x 4 m de ancho; con mástiles llega a los ~6 m confirmados. Plazoleta de hormigón con placas de los nombres de la tripulación, focos y bancas.
- Modelado: casco extruido en cuña saliendo de un montón de rocas (icosaedros deformados), 2 mástiles, ~20 figuras humanoides de baja poligonización de un solo material.

**"Circunnavegación" [C].** De Francisco Gazitúa (con Marcial Cortés), inaugurada el 21-10-2020 por los 500 años. Inspirada en una **esfera armilar**: anillos metálicos que forman un globo de **12 m de diámetro**, y dentro una **Nao Victoria navegando hacia el oeste, con el palo mayor en el eje de la Tierra, inclinado 23°**; altura total **17 m**; visible a más de 200 m. https://www.cultura.gob.cl/agendacultural/presidente-pinera-y-ministra-de-las-culturas-inauguran-escultura-en-el-estrecho-de-magallanes/ · https://www.chilevision.cl/noticias/reportajes/cronicas/500-anos-del-estrecho-de-magallanes-escultor-chileno-trabaja-en-mega
- Material no declarado en las fuentes; [E] acero (gris plata/inox `#b4b8bb` o acero oxidado). Modelado: 4-6 toros (anillos) de r=6 m en distintos planos + eje inclinado 23° + nave simple con velas de placa, todo sobre un pedestal de ~5 m.

**"Barca de Vela" [E].** No encontré descripción; por el nombre y la repetición son esculturas/refugios con forma de vela o barquito a intervalos regulares del paseo (posiblemente los cortavientos del paseo). Verificar en Street View antes de modelar.

**Paseo [ya descrito en PLAN.md]:** calzada doble de hormigón, ciclovía rojo ladrillo, paseo ancho, parapeto blanco ondulado. Agregar [E]: máquinas de ejercicio amarillo/azul, bancas de hormigón, playa de arena gris oscura `#6b675f` y bolones, algas (huiros) en la línea de marea, gaviotas y cormoranes.

**"Abrazo del Estrecho".** El nombre recuerda el encuentro de los presidentes Errázuriz (Chile) y Roca (Argentina) en Punta Arenas en febrero de 1899 [E, historia general]. No encontré descripción física del monumento ni confirmé que esté en la costanera; OSM lo ubica en -53.16387, -70.91711 como `memorial=statue`. **No confirmado.**

## Hospital Clínico de Magallanes "Dr. Lautaro Navarro Avaria"

**Datos [C].** Av. Los Flamencos 01364 (sector norte). **44.277,84 m² construidos en un terreno de 6,4 ha**, 416 camas; edificio nuevo inaugurado ~2010-2011 (la Superintendencia hablaba en 2012 de "45 mil m² … inaugurado hace poco más de un año"); Hospital Clínico desde el 15-12-2010. https://www.ecured.cu/Hospital_cl%C3%ADnico_de_Magallanes · https://www.superdesalud.gob.cl/noticias/2012/08/superintendencia-de-salud-visita-hospital-regional-de-punta-arenas/

**Geometría OSM [C medido].** Nodo -53.12212, -70.89633 → juego (785, -4506). Edificio principal: caja 188 x 158 m (centro -53.12225, -70.89611), más 3 cuerpos anexos de ~75-100 m de caja (-53.1218,-70.8969; -53.1214,-70.8958; -53.1224,-70.8973); 10 estacionamientos alrededor (el mayor 114 x 102 m al NE); "Casa de Acogida" al norte; un **edificio en construcción** al SO (-53.1237, -70.8981, ~91 x 101 m). También un "Aula Hospitalaria".

**Aspecto [E].** Conjunto moderno de bloques rectangulares de **4-5 pisos (~18-22 m)** unidos por un cuerpo bajo; fachadas claras (blanco `#ecebe6`, gris `#bfc3c5`) con paños de color (azul `#2b6ca3`, verde agua, naranja) y franjas horizontales de ventanas; acceso principal con marquesina y letras grandes "HOSPITAL CLÍNICO MAGALLANES"; acceso de Urgencia aparte con ambulancias; helipuerto (círculo con H) en superficie; base SAMU cercana. Entorno: pampa abierta con pasto seco, estacionamientos de asfalto, muy expuesto al viento.

## Universidad de Magallanes (campus central)

**Datos [C].** Av. Bulnes 01855. 5 facultades, 32 carreras de pregrado (documento institucional UMAG citado en resultados de búsqueda; ficha general: https://en.wikipedia.org/wiki/University_of_Magallanes).
**Geometría OSM [C].** Nodo -53.13629, -70.87875 → juego (1959, -2929). Seis estacionamientos nombrados "Universidad de Magallanes" (de 47 x 48 a 80 x 112 m) repartidos por el campus; **Gimnasio UMAG** (52 x 69 m, -53.13412, -70.88045); **Estadio UMAG** (cancha 98 x 118 m de caja, -53.13611, -70.87710, hacia la costa); Casino UMAG (-53.13514, -70.88095). Al norte, el **Instituto de la Patagonia** con el **Museo del Recuerdo** (-53.13267, -70.88267: museo al aire libre con maquinaria, carretas y casas pioneras). Al frente por Bulnes: "Plaza de las Banderas" (233 x 259 m de caja) y el Monumento al Cuerpo de Bomberos (-53.13491, -70.88371).
**Aspecto [E].** Campus abierto de pabellones bajos de **2-3 pisos** dispersos entre pasto y estacionamientos; mezcla de bloques de hormigón de los 60-80 (gris/crema `#d8d2c0`) con techos metálicos inclinados rojos `#a8322a` o verdes, y edificios nuevos de panel metálico y vidrio; letrero/tótem "UMAG" azul `#003a70` con amarillo en el acceso por Bulnes; mástiles con banderas; cortinas de cipreses y álamos como cortaviento.

## INACAP Punta Arenas

**Datos [C].** Nodo OSM `amenity=university "Inacap"` -53.13130, -70.87993 → juego (1880, -3484), sobre Av. Bulnes, inmediatamente al oeste de la Zona Franca (el estacionamiento "Mall ZonAustral" queda ~170 m al SE). Tiene una **planta fotovoltaica a nivel de suelo en el estacionamiento** y un Centro de Entrenamiento en Energías Renovables. https://energia.gob.cl/node/21721 · https://energia.gob.cl/node/23854
- Edificios OSM cercanos sin nombre que probablemente son la sede: (-53.13127, -70.87904; 76 x 81 m de caja) y (-53.13065, -70.87840; 49 x 44 m) [E la atribución].
**Aspecto [E].** Edificio institucional de **2-3 pisos**, volúmenes rectos, muros gris claro/blanco `#dedcd6` con paños **rojo INACAP `#d52b1e`** y burdeo `#8c1c13`, logotipo "INACAP" en letras blancas sobre rojo en la fachada y en un tótem; talleres tipo galpón atrás (mecánica, electricidad); filas de paneles solares azul oscuro inclinados ~50° hacia el norte en el estacionamiento.

## Museo Nao Victoria

**Datos [C].** Museo privado abierto el 01-10-2011, a orillas del Estrecho, **km 7,5 norte, Ruta Y-565 camino a Río Seco**. Coordenadas **53°06′28″S 70°52′47″O (-53.10768, -70.87983)** → juego (1887, -6114) (queda fuera/al borde norte del mapa: comprobar extensión). https://en.wikipedia.org/wiki/Museo_Nao_Victoria
- Réplicas a tamaño real, construidas con técnicas tradicionales, puestas **en tierra sobre la playa**, se puede subir a bordo:
  - **Nao Victoria** (carraca de Magallanes): **27 m de eslora x 7 m de manga** [C].
  - **HMS Beagle**: tamaño real, construido nov. 2012 – nov. 2016 [C]. Dimensiones históricas [E]: ~27,5 m de eslora de cubierta (≈ 38 m con bauprés) x 7,5 m, 3 palos.
  - **Goleta Ancud**: abierta el 05-09-2012 [C]. Históricas [E]: ~16 m x 3,8 m, 2 palos.
  - **James Caird** (bote de Shackleton): [E] 6,9 m x 2 m, un palo; está junto al agua.
- Además: taller de carpintería de ribera al aire libre, réplicas de armas e instrumentos.
**Aspecto [E].** Cascos de madera oscura alquitranada `#3b2a1c` con franjas ocre `#b08a3c`/negro; la Nao con castillo de proa y alcázar altos, 3 palos sin velas (o velas crema `#e6dcc0` aferradas) y cruces rojas en el velamen si está desplegado; Beagle negro con franja blanca; Ancud blanca/negra. Se ven de lejos desde la ruta sobre un terreno plano de coirón y ripio junto a la playa; caseta de boletería de madera, cerco de estacas, banderas.

## Club Hípico de Punta Arenas

**Datos [C].** Predio histórico de **20 ha**; sociedad constituida en 1911 (un hipódromo existía desde 1896). El Serviu lo expropió para un proyecto urbano y en marzo de 2026 el ministro de Vivienda ordenó **desistir de la expropiación**; sigue en disputa judicial. https://www.df.cl/empresas/construccion/ministro-poduje-instruye-desistimiento-de-millonaria-expropiacion-de-club · https://www.meganoticias.cl/nacional/517884-gobierno-desiste-de-expropiacion-del-club-hipico-de-punta-arenas-24-03-2026.html
**Geometría OSM [C].** `leisure=stadium "Club Hípico"` -53.14690, -70.89112 → juego (1133, -1748); área de pasto asociada con caja de 448 x 587 m (centro -53.14712, -70.89103). Queda entre Av. Bulnes y la Costanera, ~500 m al NE del Monumento al Ovejero; Parque Croacia al NO.
**Aspecto [E].** Óvalo de carreras de arena/tierra `#8f7f63` de ~1.000-1.200 m de cuerda con baranda blanca interior y exterior; interior de pasto/pampa amarillenta; **tribuna antigua de madera y zinc** de 1-2 niveles (blanca con techo rojo/verde) en la recta, pequeño partidor, caballerizas-galpones; cerco perimetral de planchas y álamos/cipreses. Aire de abandono parcial. Medidas de pista no confirmadas.

## Humedal Tres Puentes

**Datos [C].** Límite norte de la ciudad. Cifras de superficie: ~42 ha en estudios de 2008-2009; **decreto de Humedal Urbano reconoce 104,93 ha** (ampliando 73,6 ha); 19 ha son Bien Nacional Protegido en concesión a la Agrupación Ecológica Patagónica. 31 especies de aves acuáticas registradas; especie emblemática: **caiquén** (*Chloephaga picta*). https://www.diariooficial.interior.gob.cl/publicaciones/2021/12/13/43126/01/2054657.pdf · https://es.hispanopedia.com/wiki/Humedal_Tres_Puentes
**Ubicación [C OSM].** "Mirador Humedal Tres Puentes" -53.11608, -70.88101 → juego (1808, -5178); sector "Tres Puentes" -53.11915, -70.87520. Está entre Av. Frei y Av. Bulnes, al norte del hospital.
**Aspecto [E].** Terreno plano con **lagunas someras** de agua oscura `#3d4a4f` de bordes irregulares, juncos y pastos altos ocre/verde `#8c8a4a`, vegas verdes `#5f7f3f` en verano y pardo-amarillas `#a3925a` en invierno (lagunas con hielo en julio); sin árboles. **Mirador** = plataforma/caseta de madera de ~3 x 4 m con baranda y paneles informativos junto a la avenida; cerco bajo de postes y alambre. Aves para sprites: caiquenes (macho blanco con barras negras, hembra café-rojiza), canquenes, patos jergón, cisnes de cuello negro, taguas, bandurrias, queltehues, gaviotas. Rodeado de avenidas, bodegas y poblaciones nuevas.

## Reserva Nacional Magallanes / Cerro Mirador (Club Andino, andarivel)

**Datos [C].** Centro de ski del **Club Andino Punta Arenas** (fundado en 1938), ~9 km al oeste de la ciudad, en el Cerro Mirador (Monte Fenton), dentro de la Reserva. 11 pistas, ~18 ha esquiables, temporada junio-septiembre; además de la silla hay un arrastre y un baby lift. https://www.chileanski.com/esp/cerro-mirador/ · https://www.interpatagonia.com/puntaarenas/c26845.html
- **Telesilla (andarivel) [C]:** silla **doble de pinza fija, Poma, 1969**; **~1.500 m** de largo (otras fuentes: 1.200 m); estación inferior a **357 m**, superior a **576 m** (desnivel 219 m); **11 torres, 56 sillas**; línea recta; ~2 m/s, ~12,5 min de viaje, ~270 pers/h. Estación inferior motriz con la maquinaria al aire libre **bajo un techo de plancha acanalada**; estación superior **sobre pilotes**, con contrapeso, caseta de vigía y rampa de desembarque; estación intermedia en la torre 5 (solo para bajar). https://www.remontees-mecaniques.net/bdd/reportage-3583.html
- Coordenadas [E]: base ≈ -53.157, -71.02 (fuera del mapa jugable; sirve para el horizonte de `lejano.js`: una **franja despejada recta** de ~1,5 km x 30-40 m que sube por el bosque de lenga, blanca en invierno y verde claro en verano).
**Aspecto [E].** Refugio del club: construcción de madera y piedra de 2 pisos con techo a dos aguas muy inclinado, rojo `#9c2f26` o verde; torres de la silla tubulares en T (gris/verde), sillas dobles sin barra pintadas; bosque de **lenga** achaparrada por el viento (verde en verano, **rojo-anaranjado en abril-mayo**, pelado en invierno) y turbales; desde arriba se ve toda la ciudad, el Estrecho y Tierra del Fuego.

---

## Elementos urbanos: señalética, mobiliario y vehículos

Casi nada de esto tiene fuente escrita con medidas halladas en esta sesión: son valores de la normativa chilena tal como la recuerdo y de fotos; **todo [E] salvo marca [C]**. Lo observado directamente por Street View en PLAN.md manda sobre esto.

**Señales (Manual de Señalización de Tránsito, DS 78/2012 MTT; tipografía "Ruta CL" desde 2012 [C]).** https://en.wikipedia.org/wiki/Road_signs_in_Chile · https://www.bcn.cl/leychile/navegar?idNorma=7643
- **PARE:** octágono rojo `#c8102e` con orla y letras blancas "PARE"; 60 cm entre lados opuestos en calles urbanas (75-90 cm en avenidas); borde inferior a ~2,0 m del suelo; poste omega o tubo galvanizado gris `#8c9094` de 5 cm. En el mapa hay 24 PARE de OSM [C].
- **CEDA EL PASO:** triángulo invertido blanco con orla roja ancha y texto negro "CEDA EL PASO", 75-90 cm de lado.
- **Velocidad máxima:** círculo blanco con anillo rojo y número negro [C]; 50 km/h es el límite urbano.
- **Preventivas:** rombo amarillo `#ffcd00` con símbolo y orla negros [C], 60-75 cm de lado.
- **Informativas de dirección (urbanas):** rectángulo **verde `#006b3f`** con orla, letras y flecha blancas; típico 1,5-2,5 m x 0,4-0,6 m en poste doble o en brazo/pórtico sobre avenidas (Bulnes, Frei, Costanera): "CENTRO", "AEROPUERTO", "ZONA FRANCA", "PTO. NATALES", "RUTA 9", "HOSPITAL". Las de **atractivo turístico** son **café `#6b3e1f`** con letras blancas (Cerro de la Cruz, Museo, Reserva); las de servicios, azules `#00529b`.
- **Nombre de calle:** placa horizontal de ~70-90 cm x 18-22 cm en poste propio de ~2,8-3 m en la esquina (2 placas cruzadas) o adosada al muro; en Punta Arenas **fondo negro con letras blancas, flecha de sentido de tránsito y numeración de la cuadra** (así lo anotó PLAN.md desde Street View [C]). La norma nacional genérica permite fondo negro o verde con texto blanco.
- **Paradero:** señal rectangular azul con pictograma de bus blanco.
- **Semáforos:** caja negra (ya en PLAN.md), poste con brazo; en esquinas céntricas, semáforo peatonal con contador.

**Mobiliario.**
- **Paradero de micro:** refugio de estructura metálica (verde oscuro `#2e4a3a`, gris o negro) de ~4 m x 1,5 m x 2,5 m con **paneles de vidrio/policarbonato en 3 lados** (por el viento), techo curvo o plano, banca; panel publicitario lateral. En poblaciones hay casetas cerradas más antiguas de albañilería o plancha.
- **Kiosco:** caja metálica de ~2 x 2 x 2,5 m con alero abatible y persiana, verde botella `#1f4d3a` o según auspiciador (rojo/azul de bebida); diarios, dulces. En la Plaza hay kioscos de artesanía de madera.
- **Grifo:** tipo columna de fierro fundido de ~0,8-0,9 m, **amarillo `#f2c300`** (algunos rojos o grises), con 2 bocas laterales y tapa superior pentagonal; en la vereda cerca de esquinas.
- **Basureros:** en el centro, cilíndricos negros en poste (PLAN.md [C]); en barrios, canastos metálicos elevados sobre un pie (para que los perros no rompan las bolsas) y contenedores plásticos verdes/grises de 240-1.100 L.
- **Postes:** de hormigón con luminaria cobra (PLAN.md [C]); muchos cables aéreos.
- Otros típicos: **perros callejeros** grandes y lanudos echados en veredas; mástiles con bandera chilena y **bandera de Magallanes** (azul `#0033a0` arriba con Cruz del Sur blanca, franja dentada blanca y campo amarillo ocre `#f2b600` abajo); cercos de estacas de madera pintada y rejas de fierro en casas; "animitas" a orilla de camino.

**Micros urbanas.**
- [C] El sistema urbano regulado tiene **77 máquinas** (ficha DTPR 2026) y se le llama sistema de buses "Red de Punta Arenas"; en julio 2025 entraron **10 buses "estándar RED"**: carrocería **Bepo sobre chasis Agrale MT9000, 9,2 m de largo, 25 asientos**, diésel Euro V, piso bajo en la entrada, espacio para silla de ruedas, **letrero LED de recorrido**, cabina de conductor segregada (licitante Inversiones Trans Alerce SpA). https://portalinnova.cl/incorporan-10-nuevos-buses-estandar-red-al-transporte-publico-de-punta-arenas/ · https://dtpr.gob.cl/wp-content/uploads/2026/05/Ficha-Magallanes-2026v2.pdf
- [C] Una flota anterior de buses a gas natural importados de China llevaba **los colores de la bandera de Magallanes** (azul y amarillo). https://vlex.cl/vid/nuevos-buses-gas-transporte-693790485
- [C] Anunciados **130 buses eléctricos** en 9 servicios, operación prevista para fines de 2028 (aún no circulan). https://www.cnnchile.com/pais/transportes-anuncio-la-llegada-de-130-buses-electricos-a-punta-arenas-autoridades-destacaron-mejora-en-trazados-y-cobertura/
- **Color actual [E, no confirmado]:** el "estándar RED" nacional es **rojo `#e1251b` con frente/franjas blancas y logotipo "Red"**; lo más probable es que convivan buses rojo-blanco nuevos con buses más antiguos blancos con franjas azul `#0033a0` y amarillo `#f2b600`. Verificar en Street View antes de fijar.
- Forma: midibús de 9-10 m x 2,4 m x 3,0 m, 2 puertas al costado derecho, parabrisas grande de una pieza, letrero LED ámbar arriba con número y destino.
- Hay terminal "Estación Buses Municipales" en OSM (-53.15829, -70.90735) y terminales interurbanos: Bus Sur (-53.16036, -70.90365), Buses Fernández (-53.15843, -70.90879), Pacheco, Barría [C].

**Colectivos [E, normativa nacional].** Sedán **negro completo** (carrocería y techo), con **letrero luminoso en el techo** (caja de ~90 x 25 cm, normalmente amarilla o blanca con número de línea negro grande y recorrido en chico), franjas/adhesivos con el número de línea en puertas y patente naranja de transporte público (fondo naranja `#f47b20` con letras negras). Modelos típicos: Nissan V16/Versa, Hyundai Accent, Toyota Yaris, Chevrolet Sail. (El taxi básico, en cambio, es negro con techo amarillo `#f6c700`.) PLAN.md ya los tiene negros con letrero amarillo.

**Carabineros.**
- [C] Radiopatrullas **blanco y verde** desde 1996; patente negra con letras blancas. https://www.meganoticias.cl/nacional/444803-que-significan-los-colores-de-las-patentes-en-chile-naranja-celeste-negra-evg-11-4-2024.html
- [E] Esquema: carrocería blanca `#f4f4f0` con capó, maletero y/o franja lateral ancha **verde institucional `#00693c`** (verde oscuro `#0b4a2f` en furgones antiguos), leyenda "CARABINEROS DE CHILE" en verde/blanco, escudo de carabinas cruzadas en puertas, número de unidad "RP-xxxx" o "Z-xxxx" y "133" atrás; barra de luces en el techo rojo+verde (las nuevas LED rojo+azul). Tipos: sedán/SUV patrulla (Dodge Charger, Ford Explorer, Nissan; recién licitados BMW), camioneta 4x4 doble cabina (muy común en Magallanes), **furgón "Z"** (Mercedes Sprinter/Peugeot Boxer) y retén móvil (furgón blanco-verde grande). Motos todo terreno verdes.

**Ambulancias SAMU [E].** Furgón tipo Mercedes Sprinter/Renault Master **blanco** con franjas reflectantes **naranja-rojo `#e8501e`** y azul `#00529b` (las más nuevas amarillo-lima `#d7e021` con damero verde tipo europeo), "SAMU" y "131" grandes en los costados y "AMBULANCIA" invertido en el capó, estrella de la vida azul, barra de luces roja (o roja+blanca). Base junto al hospital.

**Bomberos [C nombres / E aspecto].** Compañías de Punta Arenas en OSM: 1ª "Bomba Magallanes", 3ª "Bomba Alemana", 4ª "Bomba Croata", 5ª "Pompe France", 7ª, 8ª y Cuartel General (-53.1598, -70.90865). Carros **rojos `#c8102e`** con franjas blancas/amarillas reflectantes, número de compañía en puertas ("B-1", "Q-5", "RX-…"), escalas y mangueras arriba, luces rojas; algunas compañías de colonia usan detalles propios (blanco, negro-rojo-amarillo, tricolor). Tamaño carro bomba ~8 x 2,5 x 3,2 m. Teléfono 132. Cuarteles: galpón con 2-3 portones altos rojos o blancos y torre de mangueras.

## Vegetación urbana y paisaje según estación

Todo [E] (botánica general de Magallanes y fotos); PLAN.md ya confirmó por Street View cipreses grandes oscuros en la plaza, álamos, notros y pasto seco amarillento.

| Especie | Dónde | Forma para modelar | Colores |
|---|---|---|---|
| **Ciprés macrocarpa** (*Cupressus macrocarpa*) | Plaza Muñoz Gamero, bandejones (Colón, Bulnes, España), cementerio (podados), cortavientos de parcelas | Libre: árbol grande de **12-20 m**, tronco grueso corto (0,8-1,5 m Ø) y **copa ancha aplanada e irregular, ladeada hacia el este** por el viento del oeste; follaje en masas. En cercos: muro verde podado de 2-4 m. En el cementerio: cilindro-bala de 6-8 m | verde muy oscuro `#1f3b28` / `#2c4a30`, tronco gris-café `#5a4a3c`. **Perenne: no cambia en invierno.** |
| **Lenga** (*Nothofagus pumilio*) | Reserva Magallanes, cerros del oeste; pocas en la ciudad | 10-20 m en bosque, copa en pisos horizontales; achaparrada en altura | verano `#3f6b2e`; **otoño (abril-mayo) rojo `#b5391f`, naranja `#d2691e`, amarillo `#d9a520`**; invierno sin hojas, ramas grises `#6b625a` |
| **Ñirre** (*Nothofagus antarctica*) | Bordes de bosque, quebradas, humedales, parques | arbolito/arbusto **3-8 m**, tronco retorcido, copa rala e irregular | verano `#55772f`; otoño amarillo-naranja `#d4912a`; caduco |
| **Notro / ciruelillo** (*Embothrium coccineum*) | Jardines, plazas, bordes de camino | arbolito 3-6 m, varios troncos delgados | hoja verde oscuro brillante `#2f5a2c`; **flores rojo escarlata `#d21f1f` en racimos, octubre-diciembre** (parece que arde) |
| **Álamo** (*Populus nigra* 'Italica') | Cortavientos de parcelas, Club Hípico, salidas norte y sur, patios | columna muy angosta **15-25 m x 3-4 m**, en hileras apretadas, inclinados al este | verano `#5c8a35`; **otoño amarillo oro `#e3b520`**; invierno escobas grises peladas |
| Otros comunes | calles y jardines | **serbal** (5-7 m, bayas naranjo-rojas en otoño), abedul (tronco blanco), sauce, pino, **calafate** y **mata negra** (arbustos 1-1,5 m), **lupinos/chochos** (matas de 0,8 m con espigas violeta `#6a4fb0`, rosadas y blancas en diciembre-enero en bordes de camino y sitios eriazos: muy característico), **diente de león** amarillo en todos los pastos en noviembre-diciembre | |

**Árboles con viento:** casi todos los árboles expuestos crecen "en bandera", inclinados 10-25° hacia el este-sureste. Buen detalle barato: rotar la copa.

**Pasto y estepa por estación (clima: ~6 °C media anual, viento O fuerte sobre todo en primavera-verano, ~400 mm de lluvia, nieve ocasional jun-ago; luz de día ~17 h en diciembre y ~7,5 h en junio).**
| Estación | Pasto urbano / bandejones | Estepa de coirón y sitios eriazos | Otros |
|---|---|---|---|
| Verano (dic-feb) | verde `#5f8a3a` con manchones secos `#a69a55`; flores amarillas | coirón (champas de 30-50 cm) amarillo-verdoso `#b3a35c` sobre suelo café `#6e5c44`; lupinos | días muy largos, mucho viento |
| Otoño (mar-may) | verde apagado `#6f7f45`, hojas amarillas en el suelo | pajizo `#c2ac66` | lengas rojas en los cerros, álamos amarillos |
| Invierno (jun-ago) | **amarillo-pardo `#9a8a56`** a café `#77684a`, escarcha blanca en las mañanas, **nieve intermitente** (no permanente en la ciudad), charcos con hielo | pajizo grisáceo `#a89a6e` con parches de nieve | árboles caducos pelados; cerros del oeste nevados; calles con hielo ("escarcha") |
| Primavera (sep-nov) | reverdece `#6f9440`, dientes de león | verdea entre champas | notros en flor roja; el período más ventoso |
- La estepa/pampa aparece en los bordes norte (Tres Puentes, hacia el aeropuerto) y en sitios sin urbanizar; hacia el oeste y sur domina matorral y bosque. El pasto "seco amarillento" que anotó PLAN.md es el estado normal de bandejones poco regados gran parte del año.

---

## Resumen de lo NO confirmado (para revisar con Street View, tecla V)

1. Todos los códigos hex (ninguna fuente escrita da colores).
2. Aspecto del pórtico del cementerio (cúpula, proporciones) y ubicación exacta del Indio Desconocido.
3. Colores y forma del Módulo Central de Zona Franca y de la nueva fachada del Mall Pionero; número de pisos de ambos.
4. Color real de las micros hoy (rojo-blanco "Red" vs. azul-amarillo) y modelos.
5. Eslora y colores del ferry Pathagon; edificio de acceso y galpones del Muelle Prat; número de sitios (4 o 6).
6. Elementos del mirador Cerro de la Cruz (baranda, poste de flechas, escalera) y los km de cada flecha.
7. Qué son exactamente las 9 "Barca de Vela" de la Costanera y cómo es el monumento "Abrazo del Estrecho" (OSM lo sitúa cerro arriba, no en la costa).
8. Aspecto del Gimnasio Fiscal, tribuna del Club Hípico, edificios UMAG/INACAP, medidas reglamentarias exactas de señales.

Estado: COMPLETO (fichas 1-12).
