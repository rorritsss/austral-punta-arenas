// IA de la gente.
// 1) Comportamiento (sin internet): la gente percibe lo que pasa (choques, peleas, armas) y reacciona según su forma de
//    ser: huye, se acerca a mirar o graba con el celular; se acuerda de lo que le hiciste (y te reconoce después); con
//    lluvia o nieve camina apurada; de noche hay menos gente; a veces te saluda al pasar.
// 2) Conversación con IA (opcional): "5. Conversar" en el menú de una persona abre un chat; el servidor local
//    (tools/servidor_editor.py, /ia/hablar) le pregunta a la API de Claude con la ficha del personaje y responde con
//    texto + ánimo (el NPC se va, se asusta o queda simpático). Sin credenciales, responde con frases locales.
"use strict";
(() => {
  const pick = (a) => a[Math.random() * a.length | 0];
  const API = "http://127.0.0.1:8766";
  const CARACTER = ["conversador y simpático", "desconfiado con los desconocidos", "apurado, siempre llega tarde", "pesimista con el clima",
    "orgulloso de ser magallánico", "copuchento, sabe todo lo que pasa en el barrio", "tímido, habla poco", "bromista", "jubilado con tiempo para conversar",
    "estudiante de la universidad", "trabaja en la Zona Franca", "colectivero en su día libre"];
  function conocer(p) { // ficha persistente del NPC (se crea la primera vez que hace falta)
    if (p.ia) return p.ia;
    const flaite = p.ropa && p.ropa.flaite;
    return p.ia = { caracter: flaite ? "flaite, choro, habla con harto coa y desconfía de los pacos" : pick(CARACTER), edad: flaite ? 17 + (Math.random() * 10 | 0) : 18 + (Math.random() * 60 | 0),
      valor: flaite ? 0.8 : Math.random(), curioso: Math.random(), recuerdos: [], historial: [] };
  }
  const recordar = (p, que) => { const f = conocer(p); f.recuerdos.push(que); if (f.recuerdos.length > 6) f.recuerdos.shift(); };

  // ---------------------------------------------------------------- percepción de eventos
  // tipo: "pelea" | "choque" | "arma" ; x, y: dónde pasó. Lo llaman combate.js y choques.js.
  window.EVENTO = (tipo, x, y) => {
    for (const p of window.gente || []) {
      if (p.perro || p.estado === "caido" || p.estado === "reclama" || p.estado === "llama" || p === (window.viajeActual && viajeActual()?.pasajero)) continue;
      const d = Math.hypot(p.x - x, p.y - y); if (d > 40 || d < 1.5 || !aLaVista(p.x, p.y, x, y)) continue;
      const f = conocer(p), r = Math.random();
      if (tipo !== "choque" && r > f.valor) { p.estado = "huye"; p.timer = 4 + Math.random() * 4; p.base = null; continue; }   // miedo: arranca
      if (r < 0.3 + f.curioso * 0.3) { p.estado = Math.random() < 0.45 ? "graba" : "mira"; p.base = null; p.evX = x; p.evY = y; p.timer = 10 + Math.random() * 8; } // a mirar o a grabar
    }
  };
  // estados "mira" y "graba": se acercan hasta ~8 m del evento y se quedan mirando (o grabando con el celular en alto)
  function peaton(p, dt) {
    p.timer -= dt; p.mov = false;
    if (p.timer <= 0) { if (!anclarPeaton(p, p.x, p.y)) quitarPeaton(p); else p.estado = "camina"; return; }
    const dx = p.evX - p.x, dy = p.evY - p.y, d = Math.hypot(dx, dy); p.a = Math.atan2(dy, dx);
    if (d > 8) { const v = 1.5; p.x += dx / d * v * dt; p.y += dy / d * v * dt; p.walk += dt * v * 4.5; p.mov = true;
      const h = collideWorld(p.x, p.y, 0.4); if (h) { p.x += h[0]; p.y += h[1]; } }
  }

  // ---------------------------------------------------------------- memoria, clima, hora, saludos
  let tickT = 0, saludoT = 0;
  function update(dt) {
    tickT -= dt; saludoT -= dt; if (tickT > 0) return; tickT = 0.5;
    const f = player.car || player, C = window.CLIMA || {}, mal = (C.lluvia || 0) > 0.3 || (C.nieve || 0) > 0.3, hora = C.hora ?? 12;
    // de noche la ciudad se vacía (entre 1 y 6 am queda poca gente)
    const tope = hora >= 1 && hora < 6 ? 14 : hora >= 23 || hora < 1 ? 26 : 99;
    if (gente.length > tope) { const p = gente.find(q => !q.ia && Math.hypot(q.x - f.x, q.y - f.y) > 60 && q !== (window.viajeActual && viajeActual()?.pasajero)); if (p) quitarPeaton(p); }
    for (const p of gente) {
      if (p.perro) continue;
      if (p.spd0 === undefined) p.spd0 = p.spd; p.spd = p.spd0 * (mal ? 1.35 : 1); // con lluvia o nieve, apurados
      if (player.car || p.estado !== "camina") continue;
      const d = Math.hypot(p.x - player.x, p.y - player.y); if (d > 14) continue;
      const fi = p.ia;
      // te reconoce: si le pegaste o le robaste, arranca y grita (y puede que te denuncie)
      if (fi && fi.recuerdos.some(r => /pegó|robó/.test(r)) && aLaVista(p.x, p.y, player.x, player.y) && !fi.yaTeVio) {
        fi.yaTeVio = true; p.estado = "huye"; p.timer = 6; sub(`<b class="az">${p.nombre || "Peatón"}:</b> "¡Ese es el que me ${fi.recuerdos.find(r => /pegó|robó/.test(r)).includes("robó") ? "robó" : "pegó"}! ¡Ayuda!"`, 3);
        if (typeof buscado !== "undefined" && Math.random() < 0.5) buscado = Math.max(buscado, 1); continue; }
      // saludo espontáneo al pasar (más si antes lo saludaste)
      if (d < 4 && saludoT <= 0 && Math.random() < (fi && fi.recuerdos.includes("lo saludó") ? 0.5 : 0.04)) {
        saludoT = 8; p.estado = "saluda"; p.timer = 1.5; sub(`<b class="az">${p.nombre || "Peatón"}:</b> "${pick(["¡Wena!", "¡Hola, vecino!", "Buenas…", "¿Cómo va?", "¡Qué viento, ah!"])}"`, 2.5); }
    }
  }
  if (window.VIDA) { const u = VIDA.update; VIDA.update = (dt) => { u(dt); update(dt); }; }

  // ---------------------------------------------------------------- conversación con IA
  const $c = document.createElement("div");
  $c.style.cssText = "position:fixed;left:50%;bottom:120px;transform:translateX(-50%);z-index:9;display:none;width:min(560px,92vw);background:#0d0f12ee;border-radius:12px;border-left:4px solid #4ab0ff;padding:12px 14px;font:15px Arial;color:#eee;box-shadow:0 8px 30px #000a";
  $c.innerHTML = `<div id="iaT" style="font-weight:bold;color:#4ab0ff;margin-bottom:6px"></div><div id="iaH" style="max-height:220px;overflow:auto;line-height:1.45"></div>
    <div style="display:flex;gap:8px;margin-top:8px"><input id="iaI" maxlength="200" placeholder="Escribe lo que le dices y aprieta Enter…" style="flex:1;background:#1b1f26;border:1px solid #333;border-radius:8px;color:#fff;padding:8px;font:15px Arial">
    <button id="iaX" style="background:#333;color:#ddd;border:0;border-radius:8px;padding:0 12px;cursor:pointer">Esc</button></div><div id="iaN" style="color:#777;font-size:11px;margin-top:6px"></div>`;
  document.body.appendChild($c);
  const $h = $c.querySelector("#iaH"), $i = $c.querySelector("#iaI"), $t = $c.querySelector("#iaT"), $n = $c.querySelector("#iaN");
  let charla = null, esperando = false, hayIA = null;
  fetch(API + "/ia/estado").then(r => r.json()).then(j => { hayIA = !!j.ok; }).catch(() => { hayIA = false; });
  const esc = (s) => String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  function linea(quien, txt, col) { $h.insertAdjacentHTML("beforeend", `<div><b style="color:${col}">${esc(quien)}:</b> ${esc(txt)}</div>`); $h.scrollTop = 1e6; }
  function abrir(p) {
    const f = conocer(p); charla = p; p.nombre = p.nombre || pick(["Javiera", "Don Hernán", "Doña Marta", "Matías", "Catalina", "Don Ramiro"]);
    p.estadoAntes = p.estado === "sentado" ? "sentado" : null; if (p.estado !== "sentado") { p.estado = "charla"; p.bx = p.x; p.by = p.y; } p.ba = p.a = Math.atan2(player.y - p.y, player.x - p.x);
    if (document.pointerLockElement) document.exitPointerLock();
    $t.textContent = `Conversando con ${p.nombre}`; $h.innerHTML = ""; for (const m of f.historial.slice(-6)) linea(m.rol === "user" ? "Tú" : p.nombre, m.texto, m.rol === "user" ? "#ffd84a" : "#9fe07a");
    $n.textContent = hayIA ? "Responde con IA (Claude)." : "IA sin configurar: responde con frases simples. Para activarla: `ant auth login` (o la variable ANTHROPIC_API_KEY) y vuelve a abrir el juego con abrir.bat.";
    $c.style.display = "block"; window.MENU_ABIERTO = true; window.ESCRIBIENDO = true; setTimeout(() => $i.focus(), 30);
  }
  function cerrar() { if (!charla) return; const p = charla; charla = null; $c.style.display = "none"; window.MENU_ABIERTO = false; window.ESCRIBIENDO = false; $i.blur();
    if (p.estado === "charla" && !p.base) { p.estado = "camina"; if (!anclarPeaton(p, p.x, p.y)) quitarPeaton(p); } }
  function ficha(p) {
    const f = conocer(p), C = window.CLIMA || {}, RJ = window.ROPA_JUGADOR || {};
    return { nombre: p.nombre, edad: f.edad, personalidad: f.caracter, barrio: currentBarrio(p.x, p.y), calle: currentStreet(p.x, p.y), hora: `${Math.floor(C.hora ?? 12)}:00`,
      clima: C.tipo || "", haciendo: p.estadoAntes === "sentado" ? "sentado en una banca" : p.base === "paradero" ? "esperando la micro" : "caminando por la vereda",
      ropa: p.ropa && p.ropa.flaite ? "buzo deportivo y jockey" : "parka y ropa de abrigo", recuerdos: f.recuerdos.join("; ") || "nada, no lo conoces",
      jugador: `persona con parka ${RJ.jacket || ""}${RJ.cara ? ", con la cara tapada" : ""}${window.ARMAS && ARMAS.actual !== "mano" ? ", con un " + ARMAS.DEF[ARMAS.actual].n.toLowerCase() + " en la mano" : ""}${typeof buscado !== "undefined" && buscado > 0 ? ", lo anda buscando Carabineros" : ""}` };
  }
  const OFFLINE = { tranquilo: ["Ya po, ¿y qué más?", "Mmm, puede ser.", "Hace frío pa' estar conversando en la calle, ¿no?", "Pucha, no sé qué decirte."],
    simpatico: ["¡Jaja, buena! Que te vaya bien.", "Oye, qué buena onda. ¡Cuídate del viento!"], molesto: ["Oye, no me molestí.", "¿Y qué querís conmigo?"] };
  async function enviar() {
    const txt = $i.value.trim(); if (!txt || !charla || esperando) return; const p = charla, f = conocer(p);
    $i.value = ""; linea("Tú", txt, "#ffd84a"); esperando = true; $n.textContent = `${p.nombre} está pensando…`;
    let r = null;
    if (hayIA) try { r = await fetch(API + "/ia/hablar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ personaje: ficha(p), historial: f.historial.slice(-10), mensaje: txt }) }).then(x => x.json()); } catch (e) { r = null; }
    if (!r || !r.ok) { const malo = f.recuerdos.some(x => /pegó|robó|molestó/.test(x)); r = { texto: pick(malo ? OFFLINE.molesto : Math.random() < 0.3 ? OFFLINE.simpatico : OFFLINE.tranquilo), animo: malo ? "molesto" : "tranquilo", offline: true, motivo: r && r.motivo }; }
    esperando = false; if (charla !== p) return;
    f.historial.push({ rol: "user", texto: txt }, { rol: "assistant", texto: r.texto }); if (f.historial.length > 20) f.historial.splice(0, 2);
    linea(p.nombre, r.texto, "#9fe07a"); recordar(p, "conversó contigo");
    $n.textContent = r.offline ? (r.motivo === "sin_clave" ? "La IA no tiene credenciales (ant auth login / ANTHROPIC_API_KEY)." : "Sin IA: respuesta simple.") : "";
    if (r.animo === "se_va" || r.animo === "asustado") { setTimeout(() => { if (charla === p) cerrar(); p.estado = "huye"; p.timer = r.animo === "asustado" ? 5 : 2.5; p.base = null; }, 1600); }
    else if (r.animo === "simpatico") { p.estado = p.estadoAntes || "charla"; }
  }
  window.__teclaTexto = (e) => { if (e.target !== $i) return; if (e.key === "Enter") { e.preventDefault(); enviar(); } if (e.key === "Escape") cerrar(); }; // lo llama el filtro de teclas de index.html
  $c.querySelector("#iaX").addEventListener("click", cerrar);
  $c.addEventListener("mousedown", e => e.stopPropagation());
  setInterval(() => { if (charla && (!gente.includes(charla) || Math.hypot(charla.x - player.x, charla.y - player.y) > 9 || charla.estado === "caido")) cerrar(); }, 300);
  window.IA = { recordar, abrir, cerrar, peaton, conocer };
})();
