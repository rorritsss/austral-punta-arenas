// Pegar con clic izquierdo (a pie) a lo que tengas enfrente: gente, autos, casas, edificios, árboles, postes.
// Cada material tiene su sonido (Web Audio procedural, ver sonido.js). Sin violencia gráfica.
"use strict";
(() => {
  // --- sonidos de golpe por material (se agregan a SND)
  const ctxA = () => window.SND && window.SND._ctx && window.SND._ctx();
  function sonar(tipo) {
    const S = window.SND; if (!S || !S._ctx) return;
    const A = S._ctx(); if (!A) return;
    const out = S._master(), t = A.currentTime;
    const env = (g, v, dur, ataque = 0.005) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); };
    const ruido = (dur, v, tipoF, f, q = 1) => { const s = A.createBufferSource(); s.buffer = S._ruido(); const fl = A.createBiquadFilter(); fl.type = tipoF; fl.frequency.value = f; fl.Q.value = q; const g = A.createGain(); env(g, v, dur); s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.05); };
    const osc = (f, dur, v, tipoO = "sine", f2) => { const o = A.createOscillator(); o.type = tipoO; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); const g = A.createGain(); env(g, v, dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05); };
    if (tipo === "aire") { const s = A.createBufferSource(); s.buffer = S._ruido(); const fl = A.createBiquadFilter(); fl.type = "bandpass"; fl.Q.value = 2; fl.frequency.setValueAtTime(400, t); fl.frequency.exponentialRampToValueAtTime(1800, t + 0.15); const g = A.createGain(); env(g, 0.18, 0.18, 0.03); s.connect(fl); fl.connect(g); g.connect(out); s.start(t); s.stop(t + 0.25); }
    if (tipo === "carne") { osc(110, 0.14, 0.5, "sine", 55); ruido(0.08, 0.35, "lowpass", 700); }
    if (tipo === "metal") { for (const [f, v] of [[420, 0.25], [1065, 0.16], [1730, 0.1], [2610, 0.06]]) osc(f * (0.95 + Math.random() * 0.1), 0.9, v, "sine"); ruido(0.05, 0.3, "highpass", 2500); }
    if (tipo === "poste") { for (const [f, v] of [[880, 0.2], [2210, 0.12], [3480, 0.07]]) osc(f, 1.3, v, "sine"); }
    if (tipo === "madera") { osc(190, 0.12, 0.45, "triangle", 150); ruido(0.07, 0.4, "bandpass", 900, 2); osc(380, 0.06, 0.15, "square"); }
    if (tipo === "concreto") { ruido(0.1, 0.5, "lowpass", 380); osc(70, 0.1, 0.35, "sine", 45); }
    if (tipo === "vidrio") { for (const f of [2600, 3900, 5200]) osc(f, 0.35, 0.06, "sine"); ruido(0.06, 0.2, "highpass", 4000); }
    if (tipo === "corte") { ruido(0.12, 0.35, "highpass", 3200); osc(2400, 0.08, 0.06, "sine", 1800); }
    if (tipo === "arbol") { ruido(0.45, 0.25, "highpass", 2500); osc(140, 0.1, 0.3, "triangle", 90); }
  }

  // --- qué hay enfrente
  const tmp = [];
  const arma = () => (window.ARMAS && ARMAS.DEF[ARMAS.actual]) || { alcance: 1, dano: 2, son: null };
  function objetivo() {
    const ax = Math.cos(player.a), ay = Math.sin(player.a), k = arma().alcance;
    const fx = player.x + ax * 1.2, fy = player.y + ay * 1.2;
    const delante = (x, y, r) => { const dx = x - player.x, dy = y - player.y, d = Math.hypot(dx, dy); return d < r && (d < 0.6 || (dx * ax + dy * ay) / d > 0.5); };
    // gente
    let mejor = null, bd = 9;
    for (const p of window.gente || []) { if (p.estado === "caido" || p.perro) continue; if (delante(p.x, p.y, 1.8 * k)) { const d = Math.hypot(p.x - player.x, p.y - player.y); if (d < bd) { bd = d; mejor = { tipo: "persona", p }; } } }
    if (mejor) return mejor;
    // autos
    for (const c of cars) { if (c.sunk) continue; if (delante(c.x, c.y, 2.9 + (k - 1) * 1.2)) return { tipo: "auto", c }; }
    // edificios (punto delante dentro de un polígono)
    gQuery(bGrid, bSt, fx - 1, fy - 1, fx + 1, fy + 1, tmp);
    for (const i of tmp) { const b = blds[i]; if (pip(fx, fy, b.p) || pushOut(fx, fy, 0.5, b.p)) return { tipo: b.x ? "casa" : "edificio", b }; }
    // árboles
    for (const t of trees) { if (Math.abs(t[0] - fx) > 3 || Math.abs(t[1] - fy) > 3) continue; if (Math.hypot(t[0] - fx, t[1] - fy) < 1.3) return { tipo: "arbol" }; }
    // semáforos / postes cercanos
    for (const sg of window.SIG || []) for (const [px, py] of sg.poles || []) if (delante(px, py, 1.6)) return { tipo: "poste" };
    return { tipo: "aire" };
  }

  let enfriar = 0;
  const FRASES = ["¡Auch! ¿Qué le pasa?", "¡Oiga! ¡Carabineros!", "¡Loco! ¡Ayuda!"];
  function pegar() {
    if (player.car || enfriar > 0) return;
    if (document.getElementById("menuP")?.style.display === "block") return;
    const w = arma(), pesada = ARMAS && (ARMAS.actual === "pala" || ARMAS.actual === "palo");
    enfriar = pesada ? 0.65 : 0.4; golpeT = pesada ? 0.5 : 0.35;
    const o = objetivo();
    setTimeout(() => {
      switch (o.tipo) {
        case "persona": {
          sonar("carne"); if (w.son === "metal" || w.son === "madera") sonar(w.son);
          const p = o.p, primera = !p.peleado; p.peleado = true;
          if (window.PELEA) PELEA.golpear(p, w); else { p.estado = "caido"; p.timer = 3 + w.dano * 0.4; p.fall = Math.atan2(p.y - player.y, p.x - player.x); }
          if (window.IA && primera) IA.recordar(p, "le pegó"); if (window.EVENTO && primera) EVENTO(ARMAS && ARMAS.actual !== "mano" ? "arma" : "pelea", player.x, player.y);
          if (!primera) break; // el resto de la pelea no suma estrellas ni frases
          if (window.viajeActual && window.viajeActual()?.pasajero === p) cancelarViaje("Le pegaste a tu pasajero. Viaje cancelado.");
          sub(`<b class="az">Peatón:</b> "${FRASES[Math.random() * FRASES.length | 0]}"`, 3);
          buscado = Math.min(5, buscado + (w.dano >= 6 || ARMAS.actual === "cuchillo" ? 2 : 1)); buscadoT = 30 + w.dano * 4;
          if (ARMAS.actual !== "mano") for (const q of window.gente || []) if (q !== p && q.estado === "camina" && Math.hypot(q.x - player.x, q.y - player.y) < 25) { q.estado = "huye"; q.timer = 6; } // la gente arranca al ver el arma
          break;
        }
        case "auto": {
          sonar("metal");
          const c = o.c; c.hp = Math.max(1, c.hp - w.dano); // a golpes no se destruye un auto (ni baja de 0 %)
          if (w.son === "madera") sonar("madera");
          if (c.serv === "carab" && c.npc && !c.dead) { buscado = Math.min(5, Math.max(buscado, 1)); buscadoT = 30; } // pegarle a una patrulla
          if (c.npc) { c.stun = Math.max(c.stun || 0, 1.5); if (Math.random() < 0.5 && window.SND) window.SND.bocina(); }
          else if (Math.random() < 0.35 && window.SND) window.SND.alarma();
          break;
        }
        case "casa": sonar(w.son === "metal" ? "metal" : "madera"); break;          // casas de tinglado de madera
        case "edificio": sonar(Math.random() < 0.25 ? "vidrio" : "concreto"); break;
        case "arbol": sonar("arbol"); break;
        case "poste": sonar("poste"); break;
        default: sonar("aire");
      }
    }, 120);
  }
  addEventListener("mousedown", e => {
    if (e.button !== 0 || (window.CASINO && CASINO.dentro)) return; // en el casino no se pega
    if (view && !document.pointerLockElement) return;            // este clic solo captura el mouse
    if (performance.now() - (window.__menuCerradoT || 0) < 250) return; // este clic solo cerró el menú
    if (e.target.closest && (e.target.closest("#cel") || e.target.closest("#menuP") || e.target.closest("#mapa"))) return;
    pegar();
  });
  setInterval(() => { enfriar = Math.max(0, enfriar - 0.05); }, 50);
})();
