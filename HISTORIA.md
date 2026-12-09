# AUSTRAL — "Contra el viento"

Guion y diseño narrativo. Historia, personajes, empresas y bandas son **ficticios**; cualquier parecido con
personas o empresas reales es coincidencia. Los lugares públicos (plazas, monumentos, barrios, muelles) son reales
y están escritos como aparecen en `data/pois_raw.json` para poder ubicarlos en el mapa.

Índice: 1. Premisa y tono · 2. Personajes · 3. Facciones · 4. Historia principal (15 misiones) ·
5. Secundarias y actividades · 6. DATOS PARA PROGRAMAR (JSON de las 3 primeras misiones)

---

## 1. Premisa y tono

**Bruno "Chulengo" Oyarzo Mimica** tiene 27 años y lleva ocho "en el norte" (para un magallánico, el norte es todo
lo que queda arriba de Puerto Natales). Se fue a Santiago jurando que no volvía, pero antes de irse, por si acaso,
tocó el pie del indio del monumento de la Plaza. Y el pie cobra. Vuelve en bus, con una mochila y sin un peso, porque
su papá, **don Tito**, colectivero de toda la vida, se quebró la cadera resbalando en la escarcha y la familia quedó
debiendo $18.000.000 a una financiera que tiene en prenda la casa de Barrio Prat y el colectivo. Bruno hereda lo
único que hay: el auto viejo del papá, apodado **"la Centolla"** (rojo, duro y camina de lado cuando hay viento), y un
celular con la app de viajes **Ruta Austral**. El plan es simple: manejar, juntar la plata, pagar la deuda y mandarse a
cambiar otra vez. La ciudad tiene otros planes.

El conflicto central: la financiera, la app y media Costanera pertenecen sin que nadie lo sepa al mismo dueño, el
**Grupo Barlovento**, un holding que les baja las tarifas a los colectiveros hasta ahogarlos, les compra las deudas
y se queda con sus casas y cupos para levantar "Puerto Polar", un terminal privado de cruceros antárticos con casino.
Bruno descubre que cada viaje que hace con la app ayuda a hundir a su propio papá, y tiene que elegir entre pagar
callado o juntar a colectiveros, pescadores, una mecánica, una periodista y una abuela croata para sacar la verdad a
la luz. El tono es comedia de barrio con corazón, más cerca de una sobremesa con mate que de una película de mafiosos:
nadie muere, los golpes son de dibujo animado, los "malos" hacen trampa con papeles y contrabando, y el verdadero
antagonista de todos, buenos y malos por igual, es **el viento**. El clima manda: hay misiones que solo existen con
escarcha, con temporal de 120 km/h y cuerdas en las esquinas, o en la noche larga de invierno. La historia de la ciudad
(la colonia penal, los palacios de la lana, los croatas del oro, el petróleo, la Zona Franca, el Puntarenazo, la
Antártica) no es decorado: es lo que la Nona le va contando a Bruno para que entienda por qué esta gente no se rinde.

**Reglas de tono para todo el texto del juego**
- Humor local, nunca burla: uno se ríe *con* la ciudad (del viento, del "norte", de los turistas con tres parkas).
- Sin violencia gráfica ni contenido sexual. El "BUSCADO" se resuelve con persecuciones, partes y sermones.
- Sin garabatos fuertes. Chilenismos suaves: *po, cachái, al tiro, fome, la dura, cabro, compadre, pega, luca, gamba*.
- Toque magallánico: *el norte / los nortinos*, *la escarcha*, *chulengo* (cría de guanaco, y también el tambor-parrilla),
  *capón*, *piño*, *ovejero*, *galpón*, *puestero*, *matear*, *"el que come calafate, vuelve"*, y un *che* de vez en cuando,
  herencia de tanta Patagonia compartida.
- El pie del monumento de la Plaza se nombra como lo nombra la gente ("el pie del indio"), con cariño; la figura
  representa a los pueblos originarios de la Patagonia y en el juego se la trata con respeto.

**Economía de referencia** (para calibrar recompensas): un viaje de Ruta Austral paga $2.500–$7.000; robarle a un
peatón da $1.500–$15.500 (ya existe); la deuda familiar es $18.000.000. Las misiones principales pagan de $20.000 a
$600.000 y la historia cancela el saldo al final, así que el jugador nunca queda obligado a "farmear".

---

## 2. Personajes

### 1) Bruno "Chulengo" Oyarzo Mimica — 27, chofer de Ruta Austral (protagonista)
- **Quién es:** hijo de colectivero chilote y nieto de croatas. Le dicen Chulengo desde chico por flaco y patilargo.
  Estudió y abandonó diseño en Santiago; volvió sin título, sin plata y sin parka decente.
- **Habla:** rápido, irónico, se le pegó el acento santiaguino y todos se lo sacan en cara. Lo va perdiendo acto a acto.
  - "Ocho años afuera y lo primero que me recibe es una ráfaga en la cara. Yo también te eché de menos, Punta Arenas."
  - "No soy nortino, soy de acá. Me fui a dar una vuelta larga, no más."
- **Dónde:** es el jugador. Punto de partida: **Terminal Bus Sur**. Casa: **Barrio Prat**.
- **Rol:** quiere pagar e irse; termina quedándose.

### 2) Don Tito Oyarzo — 63, colectivero de la Línea 33 (papá)
- **Quién es:** treinta y cinco años haciendo el mismo recorrido. Con la cadera recién operada maneja desde el sillón:
  da órdenes, ceba mate y pronostica el tiempo mirando el humo de la chimenea del vecino.
- **Habla:** dichos, pausas, un *che* cada tanto. Nunca dice "te quiero"; dice "abrígate".
  - "El viento no es malo, cabro. Es porfiado, que es distinto. Hay que manejar con él, no contra él."
  - "A la Centolla no se le pisa: se le conversa. Y abrígate, che, que andas vestido como para Viña."
- **Dónde:** casa familiar en **Barrio Prat**; más adelante, paradero de la Línea 33 junto al **Mercado Municipal de Punta Arenas**.
- **Rol:** da misiones del Acto I y II; es el corazón de la historia y la voz de los colectiveros.

### 3) Maite Oyarzo — 24, técnica en enfermería (hermana)
- **Quién es:** la que se quedó. Sostuvo la casa, los turnos de noche y los papeles de la deuda mientras Bruno "se encontraba a sí mismo".
- **Habla:** seca, práctica, sarcasmo fino. Cuando se enoja habla más bajo, no más fuerte.
  - "Bienvenido. La pieza es la misma, la deuda es nueva. Las llaves están en el auto y el auto está con un cuarto de estanque."
  - "No te estoy pidiendo que seas héroe, Bruno. Te estoy pidiendo que llegues a la hora."
- **Dónde:** **Hospital Clinico de Magallanes Doctor Lautaro Navarro** (turnos) y casa en **Barrio Prat**.
- **Rol:** da la primera misión, lleva las cuentas y organiza la misión de las Jornadas.

### 4) Nona Dinka Mimica — 81, jubilada, ex telefonista (abuela)
- **Quién es:** nieta de un dálmata que llegó buscando oro a Tierra del Fuego y terminó poniendo un almacén. Memoria
  viva de la ciudad: estuvo con su cacerola frente a la Catedral el día del Puntarenazo y lo cuenta cada vez que puede.
- **Habla:** dulce y mandona, le dice *sine* ("hijo") a Bruno, mezcla recetas con historia y no acepta un no.
  - "Mi abuelo vino por el oro y encontró viento. Se quedó igual. De ahí sales tú, *sine*, así que no me vengas con que te vas."
  - "Yo en el 84 estaba ahí, frente a la Catedral, con mi cacerola. Hacía frío, pero ese día nadie se fue para la casa."
- **Dónde:** su casa en el **Barrio Croata**; los domingos en el **Cementerio Municipal Sara Braun** y a veces en el **Gimnasio SOKOL**.
- **Rol:** narradora de la historia local; da los coleccionables de placas y lee cada una.

### 5) Yessenia "la Flaca" Cárcamo — 29, mecánica y desabolladora
- **Quién es:** dueña del taller "Fierro Austral" (ficticio). Corrió un tiempo con Los Escarcha y se salió cuando las
  carreras empezaron a servir para mover mercadería. Conoce cada hoyo y cada esquina con hielo de la ciudad.
- **Habla:** directa, técnica, tutea a todos, se ríe poco pero bien.
  - "Tu auto no tiene un problema, tiene una biografía. Déjalo acá y anda a dar una vuelta."
  - "En escarcha no se frena, se reza con el pie izquierdo. Te enseño una vez, no dos."
- **Dónde:** taller a un costado del **Estadio La Bombonera 18 de Septiembre**, barrio **18 de Septiembre**.
- **Rol:** aliada; desbloquea reparaciones, enseña a manejar con hielo, refugio en el Acto III.

### 6) Rigoberto "Centolla" Mansilla — 55, pescador artesanal
- **Quién es:** patrón de la lancha *Doña Hilda*, presidente de la Cofradía del Muelle. Chilote de Quellón, cuarenta
  temporadas en los canales. A él le deben el apodo del auto: le vendió el motor a don Tito.
- **Habla:** lento, con imágenes de mar, todo lo mide en mareas.
  - "La centolla tiene su veda y el hombre tiene su vergüenza. El que no respeta una, no tiene la otra."
  - "Con este viento no sale ni la gaviota. Siéntese, joven, que la tetera recién se puso."
- **Dónde:** raíz del **Muelle Arturo Prat** (el muelle está en `osm_raw.json` como *pier*), frente al **Reloj histórico**.
- **Rol:** da la misión de la veda; pone las lanchas y los testigos.

### 7) Ámbar Levicoy — 31, periodista de Radio Coirón (emisora ficticia)
- **Quién es:** conduce "La Mañana con Viento", el programa que suena en la radio de todos los autos del juego. Volvió
  de estudiar en Valdivia y lleva dos años juntando papeles sobre terrenos que cambian de dueño en la Costanera.
- **Habla:** en titulares, pregunta antes de saludar, siempre grabando.
  - "Dame un dato, una foto y un nombre. Con dos hago una nota; con los tres, un terremoto."
  - "Son las siete, hay cuatro grados, ráfagas de noventa, y usted está escuchando la única radio que no se vuela."
- **Dónde:** cafetín de la esquina del **Teatro Municipal**; la radio (ficticia) queda a pasos de la **Plaza de Armas Benjamín Muñoz Gamero**.
- **Rol:** da las misiones de investigación; es quien hace pública la verdad.

### 8) Gastón Ibarrola — 58, dueño del Grupo Barlovento (antagonista)
- **Quién es:** empresario llegado del norte hace veinte años "por seis meses". Se cree el heredero de los pioneros de
  la lana, pero no aguanta el viento: anda siempre con el pelo engominado y una camioneta blanca gigante que apenas sabe estacionar.
- **Habla:** corporativo, amable hasta que le dicen que no; llama "sinergia" a quedarse con las cosas.
  - "Yo no le quito la casa a nadie, joven. Yo optimizo activos subutilizados."
  - "Esta ciudad tiene un potencial enorme. Lo único que le sobra es el viento... y la gente que no quiere vender."
- **Dónde:** oficinas ficticias "Edificio Barlovento" sobre la **Costanera**, cerca de las **Letras Punta Arenas 500 años**; aparece en el **Modulo Central** de la Zona Franca.
- **Rol:** villano de papeles y contratos. Su castigo es legal (y climático).

### 9) Dagoberto "Témpano" Ulloa — 34, jefe de Los Escarcha
- **Quién es:** el mejor piloto sobre hielo de la ciudad. Empezó corriendo por gusto y terminó haciendo fletes
  nocturnos para Barlovento porque paga la kinesiología de su hermano chico, el Benja.
- **Habla:** poco, frío, con sobrenombres para todos; por dentro es un pan.
  - "Acá no gana el que tiene más motor. Gana el que sabe dónde está el hielo."
  - "Nortino, ¿ah? Tranquilo. En julio te cambiamos el apodo... si llegas a julio."
- **Dónde:** de noche en el estacionamiento del **Club Hípico** y en las rectas de la **Costanera** norte.
- **Rol:** rival de carreras; cambia de bando en el Acto III.

### 10) Sargento Wilson Paillán — 46, carabinero
- **Quién es:** veinte años de servicio, termo bajo el brazo, cansado de perseguir cabros que corren en la Costanera.
  Derecho y justo; no es enemigo, es el adulto responsable.
- **Habla:** formal de reglamento que se le desarma a la tercera frase.
  - "Buenas noches, documentos del vehículo... ¿Este es el auto del Tito Oyarzo? Ya, circule. Pero circule despacio."
  - "Yo no lo vi, usted no me vio, y el mate se enfría. ¿Estamos?"
- **Dónde:** controles frente a la **Primera Comisaría de Punta Arenas** y en la **Costanera**.
- **Rol:** cara humana del nivel de BUSCADO; al final es quien pone las esposas donde corresponde.

**Secundarios recurrentes (pasajeros y voces):** *Lucho Pizarro* (41, cobrador de "Créditos El Coirón", financiera
ficticia; da pena y rabia a partes iguales), *Dr. Lars Halvorsen* (60, glaciólogo noruego despistado, "el gringo de la
Antártica"), *Benja Ulloa* (11, hermano del Témpano, fanático de los colectivos), *doña Marta* (72, pasajera frecuente,
reparte calzones rotos y opiniones).

---

## 3. Facciones y grupos (todos ficticios)

| Grupo | Qué es | Zona real donde manda | Cómo se nota en el juego |
|---|---|---|---|
| **Grupo Barlovento** | Holding de Gastón Ibarrola: la financiera "Créditos El Coirón", la app Ruta Austral, bodegas y el proyecto "Puerto Polar". Hace trampa con contratos, contrabando de mercadería libre de impuestos y centolla en veda. | Un galpón propio ("Galpón 14") en el sector de la **Zona Franca** (el **Modulo Central** y los comerciantes reales NO son parte de la trama), la rampa de **Tres Puentes** y sus oficinas en la **Costanera**. | Camionetas blancas iguales, guardias de chaleco amarillo que solo llaman por radio, carteles "Puerto Polar: el futuro llega con viento a favor". |
| **Los Escarcha** | Club de carreras nocturnas que se volvió flota de fletes de Barlovento. No son matones: son cabros que manejan demasiado bien y preguntan demasiado poco. | De noche, la recta norte de la **Costanera**, el estacionamiento del **Club Hípico** y las avenidas anchas hacia el **Mall Espacio Urbano Pionero**. | Autos bajos con luces azul hielo; te desafían a carreras; en misiones te persiguen o te encierran (nunca disparan). |
| **Sindicato Línea 33 "Cruz del Sur"** | Colectiveros de don Tito. Tercos, puntuales, solidarios; se comunican por radio y bocinazos (un toque largo y dos cortos = "aquí estoy"). | **Barrio Prat**, **18 de Septiembre** y el paradero junto al **Mercado Municipal de Punta Arenas**. | Colectivos negros con banderita de Magallanes; si estás BUSCADO en sus barrios, se cruzan "sin querer" para tapar a los perseguidores. |
| **La Cofradía del Muelle** | Pescadores artesanales de centolla y erizo, portuarios jubilados y vecinos del zanjón. Saben todo lo que entra y sale por mar. | **Muelle Arturo Prat**, **Barrio Croata**, **Barrio Sur** y el **Zanjón Río de la Mano**. | Lanchas de colores, redes y jaulas en la vereda; dan datos, escondites y sopa. |

Regla de diseño: ningún barrio real "es malo". Las bandas se juntan en estacionamientos, rectas y galpones; los barrios
(Prat, 18 de Septiembre, Playa Norte, Río de la Mano, Croata) son siempre el lado de la gente común.

---

## 4. Historia principal — 3 actos, 15 misiones

**Convenciones para programar**
- *Texto en pantalla* = la línea de objetivo que aparece abajo (igual que hoy "Lleva a Doña Marta a...").
- *Seguir* = mantenerse entre 25 m y 120 m del auto objetivo; una barra de "sospecha" sube si estás muy cerca o tocas la bocina.
- *Carga frágil* = barra que baja con cada choque o derrape fuerte (reutiliza el daño del auto).
- *Requisito de clima/hora*: lo recomendado es que la misión **fuerce** ese clima y hora al aceptarla (ya existen las
  teclas L y P para cambiarlos), en vez de hacer esperar al jugador.
- Todas las misiones se pueden reintentar desde el último paso completado. Fallo común a todas: auto destruido o caer
  al Estrecho / al Río de las Minas con el objetivo a bordo.

### ACTO I — "La vuelta" (aprender la ciudad, conocer la deuda)

#### Misión 1 — "El pie cobra"
- **La da:** Maite, en el **Terminal Bus Sur**, cuando Bruno baja del bus.
- **Objetivo paso a paso:**
  1. Habla con Maite en el terminal (entrega las llaves de la Centolla).
  2. Súbete a la Centolla y lleva a Maite a su turno en el **Hospital Clinico de Magallanes Doctor Lautaro Navarro** antes de 5 minutos.
  3. Maneja solo hasta la **Plaza de Armas Benjamín Muñoz Gamero**.
  4. Bájate y acércate al monumento: toca el pie (mantener E 2 segundos). Se instala la app Ruta Austral.
- **Falla si:** se acaba el tiempo del paso 2, o destruyes la Centolla.
- **Texto en pantalla:** "Habla con Maite" → "Lleva a Maite al Hospital Clínico antes de que empiece su turno" → "Anda a la Plaza de Armas" → "Tócale el pie al monumento. Tú sabes por qué."
- **Diálogo:**
  - Maite: "Llegaste. Ocho años y la misma mochila."
  - Bruno: "Hola, hermanita. Yo también te eché de menos."
  - Maite: "El papá está bien, mañoso. La casa está en prenda. Entro a turno en cinco minutos y tú manejas."
  - Bruno: "¿La Centolla todavía anda?"
  - Maite: "Anda de lado, pero anda. Cuidado con la segunda, salta."
  - Bruno (en la Plaza): "Lo toqué para volver algún día. No dije *cuándo*, viejo."
  - Radio Coirón: "...y recuerde: si se le vuela el gorro, ya es del vecino. Ráfagas de ochenta en el centro."
- **Recompensa:** $20.000 ("para bencina", de Maite) + app Ruta Austral desbloqueada.
- **Clima/hora:** cualquiera. Se recomienda viento moderado de día para que el jugador sienta el empuje lateral sin castigo.

#### Misión 2 — "Cinco estrellas con viento"
- **La da:** don Tito, en la casa de **Barrio Prat**.
- **Objetivo paso a paso:**
  1. Habla con don Tito (te explica el auto y te manda a buscar a la Nona: "tu primera clienta").
  2. Recoge a la Nona Dinka en el **Barrio Croata**.
  3. Llévala al **Mercado Municipal de Punta Arenas** y espérala 20 segundos sin alejarte (el viento mueve el auto: hay que mantenerlo en la zona).
  4. Llévala al **Cementerio Municipal Sara Braun**; acompáñala a pie hasta el portal.
  5. Devuélvela al **Barrio Croata** con la barra de "paseo tranquilo" sobre la mitad.
- **Falla si:** la barra de paseo llega a cero (choques, frenazos, atropellos), o te alejas del Mercado mientras esperas.
- **Texto en pantalla:** "Anda a buscar a la Nona al Barrio Croata" → "Lleva a la Nona al Mercado Municipal" → "Espera a la Nona. Que el viento no te mueva el auto" → "Lleva a la Nona al Cementerio" → "Deja a la Nona en su casa. Despacito."
- **Diálogo:**
  - Don Tito: "Regla uno: con viento del oeste, las puertas se abren de a una y afirmándolas. Regla dos: a tu abuela no se le discute."
  - Nona: "¡*Sine*! Estás flaco. ¿Allá en el norte no comen?"
  - Bruno: "Comen, Nona. Caro, pero comen."
  - Nona: "Vamos al mercado por luche y después a dejarle flores al Tata. Y maneja como tu papá, no como taxista de teleserie."
  - Nona (en el Cementerio): "¿Ves la puerta grande, la del medio? Cerrada desde hace cien años. Acá hasta las puertas son porfiadas."
  - Nona: "Tu bisabuelo llegó de Dalmacia buscando oro. Encontró viento y a mi abuela. Salió ganando."
  - Bruno: "Cinco estrellas, Nona."
  - Nona: "Cuatro. Agarraste un hoyo en Bories."
- **Recompensa:** $35.000 (la Nona paga con billetes doblados y un frasco de mermelada de calafate; el frasco queda como objeto en la guantera).
- **Clima/hora:** **día con viento fuerte**. Las ráfagas empujan el auto de costado y es la lección de la misión.

#### Misión 3 — "La cuota"
- **La da:** Maite, en la casa de **Barrio Prat** (te entrega el sobre con la cuota del mes).
- **Objetivo paso a paso:**
  1. Habla con Maite y recibe el sobre.
  2. Llega a la oficina de Créditos El Coirón, frente al **Reloj histórico**, antes de que cierre (3 minutos).
  3. Habla con el cobrador, Lucho Pizarro. Paga. Lucho sale con la plata en un maletín y se sube a una camioneta blanca.
  4. Sigue la camioneta sin que te descubra hasta el **Modulo Central** de la Zona Franca.
  5. Te descubre un auto de Los Escarcha: escapa y piérdelo antes de llegar al **Monumento al Ovejero**.
- **Falla si:** se acaba el tiempo del paso 2, la barra de sospecha se llena, pierdes la camioneta (más de 150 m por 10 s) o el Escarcha te encierra 5 segundos.
- **Texto en pantalla:** "Lleva la cuota a Créditos El Coirón antes de que cierre" → "Habla con el cobrador" → "Sigue la camioneta blanca. No te acerques demasiado" → "¡Te vieron! Pierde al Escarcha y llega al Monumento al Ovejero"
- **Diálogo:**
  - Maite: "Ochocientas lucas. Es todo lo del mes. Si llegas tarde, corre multa. No llegues tarde."
  - Lucho: "Oyarzo, Oyarzo... acá está. Quedan diecisiete millones doscientos. Más reajuste. Firme aquí."
  - Bruno: "¿Reajuste de qué, si pagamos al día?"
  - Lucho: "Yo solo cobro, joven. Las preguntas se las hace al viento."
  - Bruno (solo): "Una financiera de barrio que lleva la plata a la Zona Franca en camioneta nueva. Qué raro, ¿no, Centolla?"
  - Témpano (por la ventana, al alcanzarte): "Lindo auto, nortino. Sería una pena que anduviera donde no lo llaman."
- **Recompensa:** $50.000 (viajes del día que la app "libera" al terminar) + se abre la pista de Barlovento.
- **Clima/hora:** cualquiera; ideal al **atardecer/noche**: con los focos encendidos la camioneta se ve de lejos y el jugador también.

#### Misión 4 — "Carga liviana"
- **La da:** Lucho Pizarro, por mensaje en el celular; se recoge en un galpón del sector **Zona Franca**, junto al **Modulo Central**.
- **Objetivo paso a paso:**
  1. Anda de noche al Galpón 14 y carga seis cajas (esperar 15 s).
  2. Lleva la carga al **Zanjón Río de la Mano** sin que la barra de carga frágil baje de 50 %.
  3. Evita los dos controles de Carabineros marcados en el minimapa (zonas rojas). Si entras a una, ganas BUSCADO ★★.
  4. Entrega las cajas. Bruno abre una: celulares y perfumes sin timbre de aduana.
  5. Decide no cobrar el "bono": vuelve a **Barrio Prat** con el BUSCADO en cero.
- **Falla si:** la carga baja de 50 %, te detienen (BUSCADO activo y auto detenido junto a un control 5 s), o amanece.
- **Texto en pantalla:** "Carga las cajas en el Galpón 14" → "Lleva la carga al Zanjón Río de la Mano. Es frágil" → "Evita los controles" → "Vuelve a casa sin que te sigan"
- **Diálogo:**
  - Lucho (mensaje): "Oyarzo: hay una peguita. Un flete. Descuenta 300 de la deuda. Sin preguntas."
  - Bruno: "Seis cajas, de noche, sin guía de despacho. Esto no es un flete, es un problema con ruedas."
  - Guardia: "Usted carga, usted maneja, usted no vio nada. Buenas noches."
  - Sargento Paillán (si te paran): "¿Cajas? ¿A esta hora? Joven, yo conozco a su papá. No me haga escribir."
  - Bruno (al abrir la caja): "Sin timbre. Todo esto salió de la Zona sin pagar un peso."
  - Don Tito (en casa): "Mi papá fue portuario. Decía: 'lo que entra de noche, sale caro'. Lávate las manos y siéntate a tomar once."
- **Recompensa:** $0 en efectivo; la deuda baja $300.000 (y Bruno jura que es la última vez). Desbloquea a Ámbar.
- **Clima/hora:** **solo de noche**. Con lluvia el pavimento mojado hace patinar y la carga sufre más.

#### Misión 5 — "Rezar con el pie izquierdo"
- **La da:** la Flaca Cárcamo, en su taller junto al **Estadio La Bombonera 18 de Septiembre**.
- **Objetivo paso a paso:**
  1. Lleva la Centolla al taller (se repara gratis la primera vez).
  2. Clase de hielo: completa el circuito de 8 conos en la cancha de tierra escarchada sin tocar más de 2.
  3. Carrera de prueba contra la Flaca: del estadio hasta la cruz del **Cerro de la Cruz**, cuesta arriba y con escarcha.
  4. Llega primero, o a menos de 5 segundos de ella.
- **Falla si:** tocas 3 conos, llegas a más de 5 s, o te sales del camino más de 10 s.
- **Texto en pantalla:** "Lleva la Centolla al taller de la Flaca" → "Pasa los conos sin botarlos. Suave con el freno" → "Carrera al Cerro de la Cruz"
- **Diálogo:**
  - Flaca: "¿Tú eres el hijo del Tito? Tu auto no tiene un problema, tiene una biografía."
  - Bruno: "¿Cuánto me sale?"
  - Flaca: "Hoy, nada. Tu papá me llevó gratis al liceo cuatro años. Pero te voy a enseñar a manejar, porque así no llegas a agosto."
  - Flaca: "En escarcha no se frena: se suelta, se mira lejos y se reza con el pie izquierdo."
  - Bruno (arriba, mirando el Estrecho): "Se ve hasta Tierra del Fuego."
  - Flaca: "Se ve todo. Por eso a algunos les gustaría ser dueños de la vista. Ojo con los Escarcha, yo corrí con ellos."
- **Recompensa:** $40.000 + taller desbloqueado (reparar y, más adelante, neumáticos con clavos = mejor agarre en hielo).
- **Clima/hora:** **madrugada o mañana con nieve/escarcha** (agarre reducido, ya existe en `clima.js`).

### ACTO II — "Barlovento" (descubrir quién está detrás)

#### Misión 6 — "Veda"
- **La da:** Rigoberto "Centolla" Mansilla, en la raíz del **Muelle Arturo Prat**, frente al **Reloj histórico**.
- **Objetivo paso a paso:**
  1. Habla con Mansilla en el muelle (de noche).
  2. Espera escondido con las luces apagadas hasta que salga el furgón frigorífico (30 s).
  3. Sigue el furgón por la Costanera hacia el norte sin que te vea, hasta **Tres Puentes**.
  4. Estaciónate en el **Mirador Humedal Tres Puentes** y saca 3 fotos de la descarga (mantener E mirando al furgón).
  5. Vuelve al muelle a entregarle las fotos a Mansilla.
- **Falla si:** la barra de sospecha se llena, pierdes el furgón, o enciendes las luces altas / tocas la bocina a menos de 60 m.
- **Texto en pantalla:** "Espera al furgón con las luces apagadas" → "Sigue el furgón frigorífico. De lejos" → "Fotografía la descarga desde el mirador del humedal" → "Llévale las fotos a Mansilla"
- **Diálogo:**
  - Mansilla: "Estamos en veda, joven. Ninguna lancha de la Cofradía sale. Y sin embargo todas las noches llega centolla al muelle."
  - Bruno: "¿Y de quién es?"
  - Mansilla: "En los papeles, nuestra. Usan nuestros nombres. Si esto revienta, la multa nos la comemos nosotros."
  - Bruno: "Déjeme adivinar: camioneta blanca."
  - Mansilla: "Furgón blanco. Con frío adentro y frescura afuera."
  - Bruno (en el mirador): "Perdón, patos. Es un minuto y me voy."
  - Mansilla (al volver): "La centolla tiene su veda y el hombre tiene su vergüenza. Ahora tenemos fotos de los que no tienen ninguna de las dos."
- **Recompensa:** $60.000 + una centolla cocida (cura todo el daño del auto una vez: "almuerzo de campeones").
- **Clima/hora:** **solo de noche, con lluvia**. La lluvia tapa el ruido del motor: la sospecha sube más lento, pero el auto patina.

#### Misión 7 — "Fotos para la radio"
- **La da:** Ámbar Levicoy, en el cafetín junto al **Teatro Municipal**.
- **Objetivo paso a paso:**
  1. Habla con Ámbar: te pasa una lista de cuatro terrenos que cambiaron de dueño en un año.
  2. Visita y fotografía los cuatro, en cualquier orden, antes de que se ponga el sol: **Playa Norte**, el **Pontón Lord Lonsdale**, el **Muelle Loreto** y el **Zanjón Río de la Mano**.
  3. En cada uno aparece el mismo cartel: "Puerto Polar — Grupo Barlovento".
  4. Vuelve a la **Plaza de Armas Benjamín Muñoz Gamero** y entrégale la cámara a Ámbar.
- **Falla si:** anochece antes de completar los cuatro puntos, o un guardia de chaleco amarillo te ve fotografiando más de 5 s (te quita esa foto: hay que repetirla).
- **Texto en pantalla:** "Fotografía los terrenos de la lista (0/4) antes de que oscurezca" → "Lleva las fotos a Ámbar en la Plaza"
- **Diálogo:**
  - Ámbar: "¿Tú eres el del furgón? Dame un dato, una foto y un nombre."
  - Bruno: "Tengo fotos de centollas y una financiera rara."
  - Ámbar: "Y yo tengo cuatro terrenos frente al mar comprados por cuatro sociedades distintas con la misma dirección. Anda a mirarlos."
  - Bruno (en el Pontón): "Un barco de fierro que lleva cien años varado acá, y ni a él lo dejan tranquilo."
  - Bruno (en el zanjón): "'El futuro llega con viento a favor'. El que escribió esto no ha cruzado la Plaza en agosto."
  - Ámbar: "Cuatro de cuatro. Mismo cartel. Barlovento compra las deudas, espera que la gente se caiga y se queda con la orilla."
  - Bruno: "Mi casa no está en la orilla."
  - Ámbar: "Tu casa no. El cupo de colectivo de tu papá, sí: el que maneja la gente, maneja la ciudad. ¿Para qué app trabajas tú?"
- **Recompensa:** $70.000 + se revela en el mapa que Ruta Austral es de Barlovento (la app ahora muestra, chiquito, "una empresa Barlovento").
- **Clima/hora:** **de día**, con reloj visible del atardecer. Con viento fuerte la cámara tiembla: hay que esperar entre ráfagas para sacar la foto.

#### Misión 8 — "El gringo de la Antártica"
- **La da:** oferta especial en la app Ruta Austral (pasajero: Dr. Lars Halvorsen), en el **Hotel Cabo de Hornos**.
- **Objetivo paso a paso:**
  1. Recoge al doctor en el hotel, frente a la Plaza. Su buque científico zarpa en 8 minutos.
  2. Llévalo al **Modulo Central** de la Zona Franca: perdió su parka (esperar 20 s).
  3. Llévalo al **Museo del Recuerdo**: "es una parada rápida", dice (esperar 15 s).
  4. Llega a la raíz del **Muelle Arturo Prat** antes de que termine el tiempo total.
- **Falla si:** el tiempo llega a cero, o la barra de "equipo delicado" (sus instrumentos) baja de 40 %.
- **Texto en pantalla:** "Recoge al Dr. Halvorsen" → "Llévalo a la Zona Franca. Rápido pero sin romperle los instrumentos" → "Parada en el Museo del Recuerdo" → "¡Al Muelle Prat antes de que zarpe el buque!"
- **Diálogo:**
  - Halvorsen: "¡Buen día! Yo voy Antártica. Barco sale pronto. Primero necesito... ¿cómo se dice? Chaqueta."
  - Bruno: "¿Va a la Antártica sin parka?"
  - Halvorsen: "Tenía. El viento la tomó en la esquina. Ahora es de una señora."
  - Bruno: "Sí, acá eso es legal."
  - Halvorsen: "Desde aquí salió el barco que rescató a los hombres de Shackleton, ¿sabía? Esta ciudad siempre salva gente tarde, pero la salva."
  - Halvorsen (al bajar): "Tome. Mi dron grabó la costa anoche, calibrando. Hay camiones en el humedal. A mí no me sirve; a usted, creo que sí."
- **Recompensa:** $90.000 (paga en coronas, dólares y un chocolate) + objeto "video del dron" (prueba n.º 2).
- **Clima/hora:** **nieve, de día**. El contrarreloj con poco agarre es el desafío; cada parada es un respiro para mirar el reloj.

#### Misión 9 — "Un toque largo y dos cortos"
- **La da:** don Tito, en el paradero de la Línea 33, junto al **Mercado Municipal de Punta Arenas**.
- **Objetivo paso a paso:**
  1. Habla con don Tito: Ruta Austral bajó las tarifas a la mitad y la Línea 33 decide hacer una caravana de bocinazos hasta la Plaza.
  2. Don Tito insiste en manejar su propio colectivo (con cojín para la cadera). Tú vas en la Centolla detrás.
  3. Protege el colectivo de don Tito durante el recorrido **Mercado Municipal → Barrio Prat → Monumento al Ovejero → Plaza de Armas**: tres autos de Los Escarcha intentan encerrarlo y frenarlo. Crúzate tú para bloquearlos.
  4. Llega con el colectivo a la **Plaza de Armas Benjamín Muñoz Gamero** con su barra de daño sobre cero.
- **Falla si:** el colectivo de don Tito queda detenido 15 s seguidos, su daño llega al máximo, o lo chocas tú más de 3 veces.
- **Texto en pantalla:** "Sigue al colectivo de don Tito" → "Protege el colectivo: bloquea a los Escarcha" → "Escolta la caravana hasta la Plaza"
- **Diálogo:**
  - Don Tito: "El 2011 paramos la región entera por el gas. Con frío, con barricadas y con mate. Y resultó. Ahora nos quieren quebrar con una aplicación."
  - Bruno: "Papá, usted tiene una cadera de titanio hace dos meses."
  - Don Tito: "Por eso mismo. Ya no me oxido."
  - Colectivero (radio): "Línea 33 saliendo. Un toque largo y dos cortos, compañeros."
  - Bruno: "¡Escarcha a la izquierda! ¡Yo lo tapo, usted siga!"
  - Don Tito (en la Plaza): "Bien manejado, che. Casi tan bien como yo."
  - Sargento Paillán: "Caravana autorizada hasta las ocho. Los de las luces azules, a mí, con documentos."
- **Recompensa:** $100.000 (vaca del sindicato) + los colectivos de la Línea 33 pasan a ayudarte cuando estás BUSCADO.
- **Clima/hora:** de día con **viento fuerte**: las ráfagas empujan a todos por igual, y un Escarcha mal parado se va solo contra el bandejón.

#### Misión 10 — "Jornadas"
- **La da:** Maite, en el **Hospital Clinico de Magallanes Doctor Lautaro Navarro**.
- **Objetivo paso a paso:**
  1. Habla con Maite: es la noche del cómputo final de las Jornadas por la Rehabilitación y faltan las alcancías de cinco puntos.
  2. Recoge las alcancías, en cualquier orden, en: **Barrio Croata** (la Nona), **Mercado Municipal de Punta Arenas** (colectiveros), **Muelle Arturo Prat** (Cofradía), **Estadio La Bombonera 18 de Septiembre** (la Flaca) y **Universidad de Magallanes** (estudiantes).
  3. En el último punto se te pincha una rueda: aparece el Témpano y, en vez de correr, te lleva él.
  4. Con el Témpano de copiloto (tú manejas su auto, más rápido y más nervioso), llega al **Gimnasio Fiscal Antonio Ríspoli Díaz** antes del cómputo final.
- **Falla si:** se acaba el tiempo (9 minutos en total), o pierdes una alcancía por chocar fuerte (hay que volver a buscarla).
- **Texto en pantalla:** "Recoge las alcancías (0/5) antes del cómputo final" → "Maneja el auto del Témpano hasta el Gimnasio Fiscal. Con cuidado: no es tuyo"
- **Diálogo:**
  - Maite: "Todos los años esta ciudad junta más plata de la que tiene. Hoy faltan cinco alcancías y tú tienes auto."
  - Nona: "Toma, *sine*. Están las monedas de todo el año y un botón. El botón no lo cuenten."
  - Bruno: "Rueda pinchada. Justo ahora. Gracias, universo."
  - Témpano: "Súbete, nortino. Maneja tú, yo cuido las alcancías. Si le rayas el auto, caminas."
  - Bruno: "¿Y tú por qué ayudas?"
  - Témpano: "Mi hermano chico aprendió a caminar en ese centro. Hay cosas con las que no se corre."
  - Ibarrola (en el escenario, con un cheque gigante): "Barlovento siempre con la comunidad. ¡Sinergia y rehabilitación!"
  - Maite (bajito): "Ese cheque es la plata de nuestras cuotas. Sonríe y aplaude, que mañana seguimos."
- **Recompensa:** $0 (todo va a las Jornadas) + respeto del Témpano: ya no te persigue fuera de las misiones. Bruno decide quedarse a pelear.
- **Clima/hora:** **solo de noche**, noche clara de fines de primavera austral: el cielo no termina de oscurecerse y el viento sopla parejo.

### ACTO III — "El Puntarenazo" (juntar a todos y soltar la verdad)

#### Misión 11 — "Galpón 14"
- **La da:** Ámbar Levicoy, en la **Plaza de Armas Benjamín Muñoz Gamero** (por teléfono si es de noche).
- **Objetivo paso a paso:**
  1. Anda de noche al Galpón 14, en el sector de la Zona Franca junto al **Modulo Central**.
  2. Entra a pie por el portón lateral cuando el guardia mira hacia otro lado (ciclo de 12 s) y toma el cuaderno de guías: el registro de todo lo que salió sin pagar.
  3. Suena la alarma: BUSCADO ★★★. Vuelve al auto.
  4. Escapa: pierde a los perseguidores hasta que el BUSCADO llegue a cero.
  5. Esconde la Centolla en el taller de la Flaca, junto al **Estadio La Bombonera 18 de Septiembre**.
- **Falla si:** el guardia te ve antes de tomar el cuaderno (reinicia el paso), te detienen, o llegas al taller todavía BUSCADO.
- **Texto en pantalla:** "Entra al Galpón 14 sin que te vea el guardia" → "Toma el cuaderno de guías" → "¡Escapa! Pierde a los que te siguen" → "Esconde el auto en el taller de la Flaca"
- **Diálogo:**
  - Ámbar: "Las fotos muestran qué hacen. El video muestra dónde. Me falta el cuánto y el quién: eso está en un cuaderno, en ese galpón."
  - Bruno: "Me estás pidiendo que me robe un cuaderno."
  - Ámbar: "Te estoy pidiendo que lo tomes prestado para la historia de Magallanes."
  - Guardia (radio): "Central, hay un auto rojo viejo en el 14. Sí, rojo. Sí, viejo. No, no es chiste."
  - Colectivero (radio, si pasas por Barrio Prat): "Chulengo, dobla en Zenteno, nosotros nos quedamos en pana aquí en el medio. Qué mala suerte, ¿no?"
  - Flaca: "Adentro, apaga todo. Yo le pongo una lona y un letrero de 'se vende'. Nadie mira un auto que se vende."
- **Recompensa:** $150.000 (Ámbar empeña el equipo de la radio, promete) + objeto "cuaderno de guías" (prueba n.º 3).
- **Clima/hora:** **solo de noche**. Con nieve, tus huellas delatan por dónde entraste: el guardia reacciona antes.

#### Misión 12 — "Hielo negro"
- **La da:** el Témpano, en el estacionamiento del **Club Hípico**, de madrugada.
- **Objetivo paso a paso:**
  1. Habla con el Témpano: sabe todo de los fletes y puede atestiguar, pero solo si le ganas "una vez, limpio".
  2. Carrera de 3 tramos con escarcha: **Club Hípico → Monumento al Ovejero** (recta de Av. Bulnes), **→ Costanera** (curvas con hielo y viento de costado), **→ Cerro de la Cruz** (subida).
  3. Llega primero a la cruz.
- **Falla si:** llegas segundo, te sales de la ruta más de 10 s o destruyes el auto. Chocar al Témpano a propósito anula la carrera ("limpio, dije").
- **Texto en pantalla:** "Carrera contra el Témpano: Av. Bulnes → Costanera → Cerro de la Cruz" → "¡Primero a la cruz!"
- **Diálogo:**
  - Témpano: "Si hablo, pierdo la pega y el Benja pierde al kinesiólogo. Dame una razón."
  - Bruno: "Te doy una carrera. Si gano, hablas. Si pierdo, te regalo la Centolla."
  - Témpano: "Nadie quiere tu Centolla."
  - Bruno: "Entonces no tienes nada que perder."
  - Témpano: "Acá no gana el que tiene más motor. Gana el que sabe dónde está el hielo."
  - Bruno (arriba): "Me enseñó la Flaca."
  - Témpano: "Se nota. Ya. Hablo. Pero al Benja le consigues un paseo en colectivo, que es fanático."
- **Recompensa:** $120.000 (apuesta) + testimonio del Témpano (prueba n.º 4) + neumáticos con clavos gratis en el taller.
- **Clima/hora:** **madrugada con escarcha/nieve**, obligatorio. El hielo negro no se ve: solo brilla un poco bajo los faroles.

#### Misión 13 — "Cuerdas en las esquinas"
- **La da:** Ámbar, por teléfono; parte en el taller de la Flaca, **18 de Septiembre**.
- **Objetivo paso a paso:**
  1. Temporal: ráfagas de 120 km/h. Lleva las cuatro pruebas en auto hasta el centro antes del noticiero de la una (5 minutos). El viento empuja el auto con fuerza y hay ramas y letreros cruzados.
  2. Las calles alrededor de la Plaza están cerradas por el temporal: estaciona en el **Teatro Municipal**.
  3. Cruza a pie hasta la **Catedral de Punta Arenas** y de ahí a la radio, pasando por los 5 puntos de cuerda de las esquinas. Entre cuerda y cuerda, avanza solo cuando baja la ráfaga (el HUD de viento ya existe); si te pilla una ráfaga lejos de una cuerda, retrocedes.
  4. Entrega las pruebas a Ámbar en la radio, frente a la **Plaza de Armas Benjamín Muñoz Gamero**.
- **Falla si:** se acaba el tiempo, o el viento te arrastra tres veces (se "vuela" el sobre y hay que volver por él a la última cuerda).
- **Texto en pantalla:** "Lleva las pruebas al centro antes del noticiero" → "Cruza la Plaza de cuerda en cuerda. Espera a que baje la ráfaga" → "Entrégale las pruebas a Ámbar"
- **Diálogo:**
  - Radio Coirón: "Alerta de viento: ráfagas de ciento veinte. Ya pusieron las cuerdas en las esquinas del centro. Si no tiene a qué salir, no salga."
  - Bruno: "Tengo a qué salir."
  - Don Tito (teléfono): "Con este viento, puertas de a una. Y no frenes en la esquina de la Plaza, que ahí da vuelta."
  - Bruno (agarrado a la cuerda): "Ocho años en Santiago quejándome del taco. ¡Del taco!"
  - Nona (teléfono): "En el 84 llegamos a esa misma Catedral con cacerolas. Tú llega con ese sobre, *sine*."
  - Ámbar (al aire): "Son la una en punto. Ráfagas de ciento veinte. Y esta radio tiene algo que contarle sobre su casa, su muelle y su colectivo."
- **Recompensa:** $200.000 (colecta de los oyentes de la radio) + la ciudad entera se entera: los peatones ahora saludan a Bruno por su nombre.
- **Clima/hora:** **de día, viento extremo obligatorio** (el máximo del sistema de clima). Es la misión insignia del juego.

#### Misión 14 — "El último transbordador"
- **La da:** el sargento Paillán, en la **Plaza de Armas Benjamín Muñoz Gamero**, apenas termina el noticiero.
- **Objetivo paso a paso:**
  1. Habla con Paillán: hay orden de detención, pero Ibarrola va rumbo a **Tres Puentes** para cruzar a Tierra del Fuego en el transbordador de la tarde.
  2. Llega a **Tres Puentes** antes de que zarpe el transbordador (6 minutos), por la Costanera o por Av. Bulnes.
  3. En el camino, alcanza la camioneta blanca de Ibarrola y mantente a su lado 10 segundos para que los colectivos de la Línea 33 la vayan encajonando (no hay que chocarla).
  4. Bloquea la rampa de embarque estacionando la Centolla atravesada.
  5. Habla con Ibarrola cuando se baje, despeinado por primera vez.
- **Falla si:** el tiempo se acaba, pierdes la camioneta más de 20 s, o destruyes cualquiera de los dos autos.
- **Texto en pantalla:** "Llega a Tres Puentes antes que el transbordador zarpe" → "Alcanza la camioneta de Ibarrola y aguántale el paso" → "Cruza la Centolla en la rampa"
- **Diálogo:**
  - Paillán: "Tengo la orden firmada y la patrulla en pana. Usted tiene auto. Yo no le estoy pidiendo nada; estoy pensando en voz alta."
  - Bruno: "Súbase, sargento. Y afírmese el gorro."
  - Colectivero (radio): "Línea 33 completa en Bulnes. Un toque largo y dos cortos."
  - Ibarrola: "¡Esto es un malentendido! ¡Yo vine a traer progreso!"
  - Bruno: "Trajo una camioneta que no sabe estacionar y una app que le cobra a mi papá por trabajar."
  - Ibarrola: "¡Esta ciudad no tiene futuro! ¡Tiene viento!"
  - Paillán: "Tiene las dos cosas, caballero. Las manos donde las vea. Y cuidado con la puerta, que con este viento se la lleva."
  - Don Tito (radio): "¿Lo pillaron? Ya. Entonces vénganse, que el cordero lleva cuatro horas al palo."
- **Recompensa:** $600.000 + **deuda anulada** (los contratos de El Coirón se declaran nulos) + la app Ruta Austral pasa a ser cooperativa de los choferes: los viajes pagan 25 % más.
- **Clima/hora:** de día, con el viento amainando de a poco durante la misión: empieza en temporal y termina con sol entre nubes sobre el Estrecho.

#### Misión 15 (epílogo) — "Chapuzón"
- **La da:** la Nona, en el **Barrio Croata**, un domingo de invierno.
- **Objetivo paso a paso:**
  1. Recoge a la Nona en el **Barrio Croata**, a Maite en **Barrio Prat** y a la Flaca en el **Estadio La Bombonera 18 de Septiembre**.
  2. Llévalas a la **Costanera**, a la playa junto a las **Letras Punta Arenas 500 años**, donde está toda la ciudad para el Chapuzón del Estrecho.
  3. Bájate y corre al agua. Esta vez, caer al Estrecho no te devuelve a la Plaza: te ganas una frazada y un chocolate caliente.
  4. Camina hasta la **Plaza de Armas Benjamín Muñoz Gamero** y decide: tocar el pie otra vez... o no hacerle falta.
- **Falla si:** no se puede fallar. Si chocas en el camino, la Nona te baja una estrella.
- **Texto en pantalla:** "Recoge a la familia (0/3)" → "Llévalas al Chapuzón, en la Costanera" → "¡Al agua! (sí, en serio)" → "Vuelve a la Plaza"
- **Diálogo:**
  - Nona: "Tu bisabuelo se bañaba en el Estrecho todos los años. Decía que era para acordarse de que estaba vivo."
  - Maite: "Dos grados afuera, cuatro en el agua. Técnicamente adentro hace menos frío. Técnicamente."
  - Bruno: "¡Está heeelaaadaaa!"
  - Témpano (desde la orilla, con el Benja): "¡Ahora sí te cambio el apodo, nortino! ¡Desde hoy eres Pingüino!"
  - Flaca: "Chulengo le queda mejor."
  - Bruno (en la Plaza, frente al monumento): "Esta vez no te toco para volver. Me quedo, no más."
  - Radio Coirón: "...cero grados, viento calmo, cosa rara. Aproveche. Mañana vuelve."
- **Recompensa:** $100.000 de premio del Chapuzón + traje "bata y chalas" + créditos. Se desbloquea el juego libre con todas las secundarias.
- **Clima/hora:** **invierno, de día, con nieve suave y sin viento**: el único momento de calma de todo el juego. De noche siguen los carros del Carnaval de Invierno (ver secundaria 10).

**Resumen de la curva:** Acto I enseña a manejar con viento, pasajeros, tiempo, seguir y escarcha (M1–M5).
Acto II usa cada mecánica con historia: sigilo con lluvia, fotos, contrarreloj con nieve, proteger, recoger en varios
puntos (M6–M10). Acto III las combina: infiltración + BUSCADO, carrera, viento extremo a pie, persecución final (M11–M14).

---

## 5. Misiones secundarias y actividades

1. **Pasajeros con historia (app Ruta Austral).** Ofertas especiales marcadas con una estrella; cada pasajero tiene 3 viajes que cuentan una mini historia.
   - *Doña Marta y los calzones rotos:* del **Barrio Sur** al **Hospital Clinico de Magallanes Doctor Lautaro Navarro**, con una fuente caliente en la falda (carga frágil). "Si frena fuerte, mijo, se queda sin el suyo." Paga $6.000 y un calzón roto.
   - *El hincha:* del **Barrio Prat** al **Estadio Fiscal Antonio Ríspoli Díaz** antes del pitazo (contrarreloj de 3 min). Canta todo el camino; si llegas tarde, canta peor.
   - *La novia del viento:* de **18 de Septiembre** a la **Catedral de Punta Arenas** con viento fuerte. Al bajar se le vuela el velo: hay que perseguirlo a pie por 4 puntos de la Plaza. $25.000 y un pedazo de torta.
2. **Turno de noche.** Maite te pide llevar a tres colegas a sus casas después del turno (**Hospital → Playa Norte → Barrio Croata → 18 de Septiembre**), de noche y con nieve. Cada una cuenta algo del hospital. Sin límite de tiempo; se pierde con dos frenazos fuertes ("vienen de doce horas de pie, Bruno"). $30.000.
3. **La lista de la tía (encargos de Zona Franca).** Una vecina distinta cada vez te manda al **Modulo Central** con una lista (termo, yerba, chocolates, un televisor "que quepa"). Esperar 15 s, cargar y entregar en su barrio antes del tiempo sin dañar la carga. La dificultad sube con el tamaño del encargo; el televisor con viento lateral es el jefe final. $8.000–$40.000.
4. **La Vuelta de la 33 (carreras de colectivos).** Carrera amistosa contra tres colectiveros por el recorrido de la línea: **Mercado Municipal → Barrio Prat → Monumento al Ovejero → Club Hípico → Plaza de Armas**. La gracia: hay que detenerse en 4 paraderos a recoger pasajeros (2 s detenido) y gana quien llega primero *con todos arriba*. Premio: $20.000 y el derecho a poner el letrero amarillo de la línea en el techo.
5. **Desafíos de Los Escarcha.** Carreras nocturnas punto a punto en la **Costanera** y alrededor del **Club Hípico**. Tres dificultades: seco, lluvia y escarcha. Apuesta de $10.000 a $80.000. Después de la misión 12, el Témpano narra las carreras por radio con apodos para todos.
6. **Mate para el sargento.** Paillán está de punto fijo en tres lugares según la hora (**Primera Comisaría de Punta Arenas**, **Costanera**, **Monumento al Abrazo del Estrecho**). Llévale un termo con agua caliente desde tu casa antes de que se enfríe (2 min). Recompensa: no hay plata, pero tu BUSCADO baja el doble de rápido durante un día de juego. "Yo no lo vi, usted no me vio."
7. **Cordero para el domingo.** Don Tito encarga un cordero en una parcela al final de la **Ruta 9** (borde norte del mapa). Tráelo en la caja de una camioneta prestada hasta el quincho de la familia en **Barrio Prat** sin que se suelte (carga frágil) y antes de que se apague el fuego (6 min). Al llegar: escena de asado al palo con todo el elenco que hayas conocido hasta ese momento. $15.000 y "la mejor parte".
8. **Coleccionable — Los 15 piecitos de bronce.** Un artesano (ficticio) escondió quince réplicas chicas del famoso pie por la ciudad "para que la gente camine". Brillan de dorado y suenan como campanita al acercarse. Algunos lugares: la cruz del **Cerro de la Cruz**, el **Mirador del Estrecho**, el **Pontón Lord Lonsdale**, el **Muelle Loreto**, el **Parque María Behety**, el **Mirador Humedal Tres Puentes**, el **Monumento al Petróleo**, la **Estación Buses Municipales**, el **Parque Croacia**. Cada 5: +5 % de propinas. Los 15: la Centolla recibe un pie de bronce colgado del espejo.
9. **Coleccionable — Placas de la Nona (20 placas históricas).** Párate frente a un hito y la Nona te lo cuenta por teléfono en dos frases. Cada placa da $2.000 y llena un álbum en el celular. Lista sugerida, con su frase:
   - **Monumento a Tripulantes Goleta Ancud** — "En 1843 llegaron en una goleta chilota a tomar posesión del Estrecho. Un día antes que los franceses, *sine*. Un día."
   - **Penitenciaría local de Punta Arenas** — "Esta ciudad partió como colonia penal. Nos mandaron para acá de castigo y nos quedamos de porfiados."
   - **Palacio Sara Braun** — "La fiebre de la lana. Las ovejas pagaron estos palacios; la mayoría de la gente solo los miraba de afuera."
   - **Monumento al Ovejero** — "Mira cómo camina: inclinado. Así caminamos todos acá."
   - **Monumento al Emigrante Yugoslavo** y **Museo de la Inmigración Croata en Magallanes** — "Vinieron de Dalmacia por el oro. Por eso media ciudad termina en *-ic*."
   - **Gimnasio SOKOL** — "Aquí bailé con tu abuelo. Bailaba pésimo. Me casé igual."
   - **Monumento al Petróleo** y **Enapolis** — "En el 45 salió petróleo en Tierra del Fuego y media región se fue a trabajar a los pozos. Tu Tata también."
   - **Modulo Central** — "La Zona Franca llegó en el 77. Antes un televisor era cosa de ricos; después fue cosa de hacer fila."
   - **Catedral de Punta Arenas** — "Febrero del 84. Le gritamos al que mandaba, aquí mismo. Le pusieron Puntarenazo. Yo llevé la cacerola buena."
   - **Sir Ernest Shackleton** — "El inglés llegó desesperado a pedir un barco para rescatar a su gente del hielo. Se lo dimos: la Yelcho, con el piloto Pardo."
   - **Muelle Loreto** — "Por aquí salía el carbón de la mina, en trencito. Ahora es de los cormoranes, y está bien."
   - **Pontón Lord Lonsdale** — "Un velero de fierro que dio la vuelta al mundo y vino a jubilarse acá. Como varios."
   - **Cementerio Municipal Sara Braun** y **Mausoleo Familia Braun** — "La puerta del medio no se abre. Y al Indiecito se le agradece calladito, con respeto."
   - **Reloj histórico**, **Mástil Anglo-Chileno**, **Monumento al Abrazo del Estrecho**, **Museo Regional Salesiano Maggiorino Borgatello**, **Museo Naval Marítimo de Punta Arenas**, **Letras Punta Arenas 500 años**, **Teatro Municipal** — frases breves del mismo estilo.
10. **Carnaval de Invierno (actividad de temporada).** Solo de noche y con nieve. La murga de la Línea 33 necesita chofer para su carro alegórico (un colectivo disfrazado de centolla gigante). Recorre la **Costanera** manteniendo la velocidad entre 8 y 15 km/h: muy rápido y se caen los bailarines, muy lento y el público pifea. Hay que tocar la bocina al ritmo en 6 puntos marcados. $50.000 y el traje de murguero.

**Actividades libres de ambiente (sin misión):**
- *Radio Coirón* suena en todos los autos: pronóstico del viento (adelanta el clima que viene), saludos, avisos de "se perdió un gorro azul en Bories" y comentarios sobre lo que hizo el jugador ("un auto rojo viejo anda dando la hora en la Costanera").
- *Tocar el pie:* una vez por día de juego, tocar el pie del monumento guarda la partida y da "suerte" (primera propina del día doble).
- *Calafate:* en verano aparecen matas de calafate en el **Cerro de la Cruz** y el **Parque María Behety**. Comer uno fija un punto de reaparición ahí: "el que come calafate, vuelve".
- *Las cuerdas:* cuando el clima marca viento máximo aparecen cuerdas en las esquinas del centro; a pie, mantenerse cerca evita que la ráfaga te arrastre. Saludar a alguien afirmado a la misma cuerda siempre funciona.

---

## 6. DATOS PARA PROGRAMAR

Las tres primeras misiones en JSON válido, con el esquema pedido. Los valores de `"poi"` y `"destino"` están copiados
tal cual de los nombres en `data/pois_raw.json` (ojo: "Hospital Clinico" va sin tilde y "Modulo Central" también, así
están en OSM).

Notas de implementación (no forman parte del JSON):
- `hablar`: llegar al punto y mostrar el diálogo; termina al pasar la última línea.
- `recoger` / `llevar`: igual que un viaje de Ruta Austral (marcador azul A / amarillo B).
- `esperar`: quedarse dentro de un radio de ~12 m del destino durante `tiempo_s`.
- `seguir`: aparece un auto objetivo en el punto actual y maneja hasta `destino`; se falla si la distancia supera 150 m por 10 s o baja de 25 m por 5 s.
- `escapar`: aparece un perseguidor; se completa al llegar a `destino` con el perseguidor a más de 120 m (o BUSCADO en cero).
- `tiempo_s` en `ir`/`llevar` es límite (fallo al llegar a cero); en `esperar` es duración.
- `requisito`: se recomienda forzar hora/clima al aceptar la misión.

```json
[
  {
    "id": "m01_el_pie_cobra",
    "titulo": "El pie cobra",
    "da": {
      "nombre": "Maite Oyarzo",
      "lugar": "Andén del terminal de buses, recién bajado del bus",
      "poi": "Terminal Bus Sur"
    },
    "pasos": [
      {
        "tipo": "hablar",
        "destino": "Terminal Bus Sur",
        "texto": "Habla con Maite",
        "dialogo": [
          {"quien": "Maite", "linea": "Llegaste. Ocho años y la misma mochila."},
          {"quien": "Bruno", "linea": "Hola, hermanita. Yo también te eché de menos."},
          {"quien": "Maite", "linea": "El papá está bien, mañoso. La casa está en prenda. Entro a turno en cinco minutos y tú manejas."},
          {"quien": "Bruno", "linea": "¿La Centolla todavía anda?"},
          {"quien": "Maite", "linea": "Anda de lado, pero anda. Cuidado con la segunda, salta."}
        ],
        "tiempo_s": null
      },
      {
        "tipo": "llevar",
        "destino": "Hospital Clinico de Magallanes Doctor Lautaro Navarro",
        "texto": "Lleva a Maite al Hospital Clínico antes de que empiece su turno",
        "dialogo": [
          {"quien": "Maite", "linea": "Con viento del oeste el auto se te va a la izquierda. No pelees con el volante, acompáñalo."},
          {"quien": "Bruno", "linea": "En Santiago el problema era el taco. Acá es el aire."},
          {"quien": "Radio Coirón", "linea": "Ráfagas de ochenta en el centro. Si se le vuela el gorro, ya es del vecino."},
          {"quien": "Maite", "linea": "Bienvenido. La pieza es la misma, la deuda es nueva. Hablamos a la noche."}
        ],
        "tiempo_s": 300
      },
      {
        "tipo": "ir",
        "destino": "Plaza de Armas Benjamín Muñoz Gamero",
        "texto": "Anda a la Plaza de Armas",
        "dialogo": [
          {"quien": "Bruno", "linea": "Dieciocho millones. Manejo, pago y me voy. Ese es el plan."},
          {"quien": "Bruno", "linea": "Pero primero tengo una conversación pendiente con un monumento."}
        ],
        "tiempo_s": null
      },
      {
        "tipo": "hablar",
        "destino": "Plaza de Armas Benjamín Muñoz Gamero",
        "texto": "Tócale el pie al monumento. Tú sabes por qué.",
        "dialogo": [
          {"quien": "Bruno", "linea": "Lo toqué para volver algún día. No dije cuándo, viejo."},
          {"quien": "Celular", "linea": "Ruta Austral instalada. ¡Bienvenido, conductor! Tu primer viaje te espera."},
          {"quien": "Bruno", "linea": "Ya. A trabajar, Centolla."}
        ],
        "tiempo_s": null
      }
    ],
    "recompensa": 20000,
    "requisito": {"hora": "cualquiera", "clima": "cualquiera"}
  },
  {
    "id": "m02_cinco_estrellas_con_viento",
    "titulo": "Cinco estrellas con viento",
    "da": {
      "nombre": "Don Tito Oyarzo",
      "lugar": "Casa de la familia Oyarzo, en el sillón junto a la estufa",
      "poi": "Barrio Prat"
    },
    "pasos": [
      {
        "tipo": "hablar",
        "destino": "Barrio Prat",
        "texto": "Habla con don Tito",
        "dialogo": [
          {"quien": "Don Tito", "linea": "Regla uno: con viento del oeste, las puertas se abren de a una y afirmándolas."},
          {"quien": "Don Tito", "linea": "Regla dos: a tu abuela no se le discute. Anda a buscarla, es tu primera clienta."},
          {"quien": "Bruno", "linea": "¿Y la regla tres?"},
          {"quien": "Don Tito", "linea": "Abrígate, che, que andas vestido como para Viña."}
        ],
        "tiempo_s": null
      },
      {
        "tipo": "recoger",
        "destino": "Barrio Croata",
        "texto": "Anda a buscar a la Nona al Barrio Croata",
        "dialogo": [
          {"quien": "Nona", "linea": "¡Sine! Estás flaco. ¿Allá en el norte no comen?"},
          {"quien": "Bruno", "linea": "Comen, Nona. Caro, pero comen."},
          {"quien": "Nona", "linea": "Vamos al mercado por luche y después a dejarle flores al Tata. Y maneja como tu papá, no como taxista de teleserie."}
        ],
        "tiempo_s": null
      },
      {
        "tipo": "llevar",
        "destino": "Mercado Municipal de Punta Arenas",
        "texto": "Lleva a la Nona al Mercado Municipal",
        "dialogo": [
          {"quien": "Nona", "linea": "Mi abuelo vino de Dalmacia por el oro y encontró viento. Se quedó igual."},
          {"quien": "Bruno", "linea": "¿Y nunca quiso volver?"},
          {"quien": "Nona", "linea": "¿Volver a dónde? Si aquí puso el almacén."}
        ],
        "tiempo_s": null
      },
      {
        "tipo": "esperar",
        "destino": "Mercado Municipal de Punta Arenas",
        "texto": "Espera a la Nona. Que el viento no te mueva el auto",
        "dialogo": [
          {"quien": "Bruno", "linea": "Freno de mano arriba y el auto igual camina. Tranquila, Centolla, tranquila."}
        ],
        "tiempo_s": 20
      },
      {
        "tipo": "llevar",
        "destino": "Cementerio Municipal Sara Braun",
        "texto": "Lleva a la Nona al Cementerio",
        "dialogo": [
          {"quien": "Nona", "linea": "¿Ves la puerta grande, la del medio? Cerrada desde hace cien años. Acá hasta las puertas son porfiadas."},
          {"quien": "Nona", "linea": "Hola, viejo. Mira quién volvió. Flaco, pero volvió."}
        ],
        "tiempo_s": null
      },
      {
        "tipo": "llevar",
        "destino": "Barrio Croata",
        "texto": "Deja a la Nona en su casa. Despacito.",
        "dialogo": [
          {"quien": "Bruno", "linea": "Cinco estrellas, Nona."},
          {"quien": "Nona", "linea": "Cuatro. Agarraste un hoyo en Bories."},
          {"quien": "Nona", "linea": "Toma, mermelada de calafate. El que come calafate, vuelve. Tú ya volviste, así que es para que te quedes."}
        ],
        "tiempo_s": null
      }
    ],
    "recompensa": 35000,
    "requisito": {"hora": "dia", "clima": "viento"}
  },
  {
    "id": "m03_la_cuota",
    "titulo": "La cuota",
    "da": {
      "nombre": "Maite Oyarzo",
      "lugar": "Cocina de la casa de la familia Oyarzo",
      "poi": "Barrio Prat"
    },
    "pasos": [
      {
        "tipo": "hablar",
        "destino": "Barrio Prat",
        "texto": "Habla con Maite",
        "dialogo": [
          {"quien": "Maite", "linea": "Ochocientas lucas. Es todo lo del mes."},
          {"quien": "Maite", "linea": "La oficina cierra en tres minutos. Si llegas tarde, corre multa. No llegues tarde."},
          {"quien": "Bruno", "linea": "¿Dónde queda?"},
          {"quien": "Maite", "linea": "Frente al reloj del muelle. Créditos El Coirón. El letrero es más grande que la oficina."}
        ],
        "tiempo_s": null
      },
      {
        "tipo": "ir",
        "destino": "Reloj histórico",
        "texto": "Lleva la cuota a Créditos El Coirón antes de que cierre",
        "dialogo": [
          {"quien": "Bruno", "linea": "Ochocientas lucas en un sobre y yo con la segunda que salta. Vamos, Centolla."}
        ],
        "tiempo_s": 180
      },
      {
        "tipo": "hablar",
        "destino": "Reloj histórico",
        "texto": "Habla con el cobrador",
        "dialogo": [
          {"quien": "Lucho", "linea": "Oyarzo, Oyarzo... acá está. Quedan diecisiete millones doscientos. Más reajuste. Firme aquí."},
          {"quien": "Bruno", "linea": "¿Reajuste de qué, si pagamos al día?"},
          {"quien": "Lucho", "linea": "Yo solo cobro, joven. Las preguntas se las hace al viento."},
          {"quien": "Bruno", "linea": "Una financiera de barrio que se lleva la plata en camioneta nueva. Qué raro, ¿no, Centolla?"}
        ],
        "tiempo_s": null
      },
      {
        "tipo": "seguir",
        "destino": "Modulo Central",
        "texto": "Sigue la camioneta blanca. No te acerques demasiado",
        "dialogo": [
          {"quien": "Bruno", "linea": "Por Bulnes hacia el norte. Va para la Zona Franca."},
          {"quien": "Bruno", "linea": "Despacito. Soy un auto rojo viejo más. Hay como mil."}
        ],
        "tiempo_s": null
      },
      {
        "tipo": "escapar",
        "destino": "Monumento al Ovejero",
        "texto": "¡Te vieron! Pierde al Escarcha y llega al Monumento al Ovejero",
        "dialogo": [
          {"quien": "Témpano", "linea": "Lindo auto, nortino. Sería una pena que anduviera donde no lo llaman."},
          {"quien": "Bruno", "linea": "¡Me perdí buscando el baño!"},
          {"quien": "Bruno", "linea": "Ya, ovejero, guárdame el secreto. Aquí pasa algo y mi papá está al medio."}
        ],
        "tiempo_s": 240
      }
    ],
    "recompensa": 50000,
    "requisito": {"hora": "noche", "clima": "cualquiera"}
  }
]
```

**Orden sugerido de implementación después de estas tres:** M5 (conos + carrera, reutiliza checkpoints), M8
(contrarreloj con paradas, reutiliza `llevar` + `esperar`), M9 (proteger), M13 (viento extremo a pie) y M14 (final).
