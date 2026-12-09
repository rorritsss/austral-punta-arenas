// Hora del día y clima patagónico. Estado compartido en window.CLIMA (lo usan vista3d.js, sonido.js y la física).
// L = adelantar 3 horas · P = cambiar el clima.
"use strict";
(() => {
  const TIPOS = {
    despejado: { nombre: "Despejado", nubes: 0.22, lluvia: 0, nieve: 0 },
    nublado: { nombre: "Nublado", nubes: 0.8, lluvia: 0, nieve: 0 },
    lluvia: { nombre: "Lluvia", nubes: 0.95, lluvia: 1, nieve: 0 },
    nieve: { nombre: "Nieve", nubes: 0.92, lluvia: 0, nieve: 1 },
  };
  const ORDEN = ["despejado", "nublado", "lluvia", "nieve"];
  const C = window.CLIMA = { hora: 11.5, tipo: "despejado", nubes: 0.22, lluvia: 0, nieve: 0, mojado: 0, nevado: 0, noche: 0, dia: 1, grip: 1,
    sol: [0, 1, 0] };
  let cambio = 180 + Math.random() * 120;
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function update(dt) {
    C.hora = (C.hora + dt / 75) % 24;                    // 1 hora de juego = 75 s (día completo = 30 min)
    // Sol: sale por el este, pasa por el NORTE (hemisferio sur) con ~45° de altura máxima, se pone por el oeste
    const th = (C.hora - 6) / 12 * Math.PI;
    const x = Math.cos(th), y = Math.sin(th) * 0.707, z = -Math.sin(th) * 0.707, l = Math.hypot(x, y, z);
    C.sol = [x / l, y / l, z / l];
    C.dia = ss(-0.1, 0.16, C.sol[1]); C.noche = 1 - C.dia;
    const T = TIPOS[C.tipo], k = Math.min(1, dt * 0.25);
    C.nubes += (T.nubes - C.nubes) * k; C.lluvia += (T.lluvia - C.lluvia) * k; C.nieve += (T.nieve - C.nieve) * k;
    C.mojado += ((C.lluvia > 0.3 ? 1 : 0) - C.mojado) * Math.min(1, dt * (C.lluvia > 0.3 ? 0.08 : 0.015));
    C.nevado += ((C.nieve > 0.3 ? 1 : 0) - C.nevado) * Math.min(1, dt * (C.nieve > 0.3 ? 0.03 : 0.01));
    C.grip = 1 - 0.3 * C.mojado - 0.55 * C.nevado;
    cambio -= dt;
    if (cambio <= 0) { // cambia solo: "las cuatro estaciones en un día"
      cambio = 150 + Math.random() * 200;
      const r = Math.random(); poner(r < 0.36 ? "despejado" : r < 0.72 ? "nublado" : r < 0.93 ? "lluvia" : "nieve", false);
    }
    // vista 2D: oscurecer de noche
    const cv = document.getElementById("c");
    if (cv && cv.style.display !== "none") cv.style.filter = C.noche > 0.02 ? `brightness(${(1 - 0.62 * C.noche).toFixed(2)}) saturate(${(1 - 0.35 * C.noche).toFixed(2)})` : "";
  }
  function poner(t, avisar = true) { C.tipo = t; if (avisar && window.flash) window.flash(TIPOS[t].nombre.toUpperCase(), "#ffd84a"); }
  addEventListener("keydown", e => {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.code === "KeyL") { C.hora = (Math.floor(C.hora) + 3) % 24; if (window.flash) window.flash(String(Math.floor(C.hora)).padStart(2, "0") + ":00", "#ffd84a"); }
    if (e.code === "KeyP") { poner(ORDEN[(ORDEN.indexOf(C.tipo) + 1) % ORDEN.length]); cambio = 240; }
  });
  const hud = () => { const h = Math.floor(C.hora), m = Math.floor((C.hora - h) * 60);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")} · ${TIPOS[C.tipo].nombre}${C.nevado > 0.3 ? " · calles con nieve" : C.mojado > 0.4 ? " · calles mojadas" : ""}<br>`; };
  if (window.VIDA) { const u = VIDA.update, h = VIDA.hud; VIDA.update = (dt) => { u(dt); update(dt); }; VIDA.hud = () => hud() + h(); }
})();
