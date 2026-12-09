// Peleas: vida del jugador y de la gente, combos, bloqueo y gente que se defiende.
// - Cada persona tiene vida (100; flaites 120). Un golpe la aturde (retrocede); con 0 queda K.O. en el suelo un rato.
// - Combo: golpes seguidos (< 0,7 s entre uno y otro) pegan más fuerte; el 3º es un golpe de remate que la bota.
// - Según su carácter (ia.js: "valor") y si es flaite, la persona arranca o te pelea: se te acerca y te pega.
// - Q (con el celular cerrado): bloquear. Reduce el daño un 75 %; si bloqueas justo cuando te pega, la deja abierta.
// - Tu vida se ve abajo a la izquierda y se recupera sola fuera de pelea. Con 0: te llevan al hospital (cuesta plata).
"use strict";
(() => {
  const P = window.PELEA = { vida: 100, bloquea: false, rival: null };
  let combo = 0, comboT = 0, regenT = 0, golpeadoT = 0;
  const $v = document.createElement("div");
  $v.style.cssText = "position:fixed;left:150px;bottom:21px;z-index:4;width:150px;height:9px;background:#0008;border-radius:5px;overflow:hidden;pointer-events:none;box-shadow:0 0 0 2px #0006";
  $v.innerHTML = `<div style="height:100%;width:100%;background:#6fd36a;transition:width .2s"></div>`;
  const $r = document.createElement("div"); // vida del rival
  $r.style.cssText = "position:fixed;left:50%;top:90px;transform:translateX(-50%);z-index:4;display:none;font:bold 13px Arial;color:#fff;text-align:center;text-shadow:0 0 3px #000;pointer-events:none";
  const $rojo = document.createElement("div");
  $rojo.style.cssText = "position:fixed;inset:0;z-index:3;pointer-events:none;background:radial-gradient(transparent 55%,#c0000066);opacity:0;transition:opacity .25s";
  document.body.append($v, $r, $rojo);
  const pinta = () => { const b = $v.firstChild; b.style.width = P.vida + "%"; b.style.background = P.vida > 50 ? "#6fd36a" : P.vida > 25 ? "#e6c03a" : "#e0483a"; $v.style.display = player.car ? "none" : "block"; };

  function vidaDe(p) { if (p.hp === undefined) p.hp = p.ropa && p.ropa.flaite ? 120 : 100; return p.hp; }
  // lo llama combate.js cuando un golpe tuyo alcanza a una persona. w = arma (ARMAS.DEF)
  P.golpear = (p, w) => {
    vidaDe(p);
    combo = comboT > 0 ? combo + 1 : 1; comboT = 0.7;
    const remate = combo >= 3, base = 10 + w.dano * 4, abierto = p.abiertoT > 0;
    let dano = base * (1 + (combo - 1) * 0.3) * (abierto ? 1.5 : 1) * (p.estado === "pelea" && p.guardia > 0 ? 0.4 : 1);
    p.hp -= dano; p.fall = Math.atan2(p.y - player.y, p.x - player.x);
    if (p.hp <= 0 || remate) { // al suelo: K.O. si no le queda vida, si no, se para y sigue
      p.estado = "caido"; p.timer = p.hp <= 0 ? 12 : 2.2; p.base = null; combo = 0;
      if (p.hp <= 0) { sub(`<b class="az">${p.nombre || "Peatón"}</b> quedó K.O.`, 2.5); if (P.rival === p) P.rival = null; }
      else p.pelear = true; // se para y sigue peleando
    } else { // aturdido: retrocede un poco
      p.x += Math.cos(p.fall) * 0.5; p.y += Math.sin(p.fall) * 0.5; p.aturdT = 0.45;
      if (p.estado !== "pelea") decidir(p);
    }
    P.rival = p.hp > 0 ? p : P.rival;
  };
  function decidir(p) { // ¿pelea o arranca?
    const f = window.IA ? IA.conocer(p) : { valor: 0.4 }, flaite = p.ropa && p.ropa.flaite;
    const pelea = flaite ? Math.random() < 0.85 : Math.random() < f.valor * 0.6;
    if (pelea) { p.estado = "pelea"; p.base = null; p.atkT = 0.8 + Math.random() * 0.6; p.guardia = 0; p.timer = 30;
      sub(`<b class="az">${p.nombre || "Peatón"}:</b> "${["¡¿Y querís pelear?! ¡Ven!", "¡Ahora vai a ver!", "¡Te equivocaste de persona, loco!", "¡Ya, po! ¡Vamos!"][Math.random() * 4 | 0]}"`, 2.5); }
    else { p.estado = "huye"; p.timer = 6 + Math.random() * 3; p.base = null; }
  }
  // estado "pelea" de una persona (lo llama vida.js): se acerca, se cubre a ratos y pega
  P.peaton = (p, dt) => {
    p.timer -= dt; p.atkT -= dt; p.aturdT = (p.aturdT || 0) - dt; p.abiertoT = (p.abiertoT || 0) - dt; p.guardia = Math.max(0, (p.guardia || 0) - dt); p.mov = false; p.golpeT = Math.max(0, (p.golpeT || 0) - dt);
    const dx = player.x - p.x, dy = player.y - p.y, d = Math.hypot(dx, dy);
    if (player.car || d > 25 || p.timer <= 0) { p.estado = "huye"; p.timer = 3; return; } // te fuiste: deja la pelea
    if (vidaDe(p) < 25 && Math.random() < dt * 0.5) { p.estado = "huye"; p.timer = 8; sub(`<b class="az">${p.nombre || "Peatón"}:</b> "¡Ya, ya, para!"`, 2); return; }
    p.a = Math.atan2(dy, dx); P.rival = p;
    if (p.aturdT > 0) return;
    if (d > 1.25) { const v = d > 6 ? 4.2 : 2.4; p.x += dx / d * v * dt; p.y += dy / d * v * dt; p.walk += dt * v * 4.5; p.mov = true;
      const h = collideWorld(p.x, p.y, 0.4); if (h) { p.x += h[0]; p.y += h[1]; } return; }
    if (Math.random() < dt * 0.6) p.guardia = 0.7; // se cubre a ratos
    if (p.atkT <= 0) { // pega
      p.atkT = 1.3 + Math.random() * 0.9; p.golpeT = 0.35;
      setTimeout(() => { if (p.estado !== "pelea" || Math.hypot(player.x - p.x, player.y - p.y) > 1.8 || player.car) return;
        const flaite = p.ropa && p.ropa.flaite, dano = (flaite ? 7 : 5) + Math.random() * 3;
        if (P.bloquea) { herir(dano * 0.25); p.abiertoT = 0.8; if (window.SND) SND.golpe(); flash("¡BLOQUEADO!", "#9fd3ff"); } // lo dejaste abierto: el próximo golpe pega más
        else { herir(dano); player.x -= Math.cos(p.a) * -0.4; player.y -= Math.sin(p.a) * -0.4; } }, 220);
    }
  };
  function herir(n) {
    P.vida = Math.max(0, P.vida - n); golpeadoT = 4; regenT = 0; pinta();
    $rojo.style.opacity = 1; setTimeout(() => $rojo.style.opacity = 0, 180); if (window.SND) SND.golpe();
    if (P.vida <= 0) hospital();
  }
  P.herir = herir;
  function hospital() {
    const h = pois.find(q => q.c === "hospital") || { x: START.x, y: START.y, n: "el hospital" };
    const n = nearestNode(h.x, h.y, 300), costo = Math.min(Math.floor(dinero), 15000);
    dinero -= costo; guardar(); P.vida = 100; P.rival = null; combo = 0; pinta();
    for (const q of gente) if (q.estado === "pelea") { q.estado = "huye"; q.timer = 2; }
    if (n >= 0) { player.x = GN[n][0] + 3; player.y = GN[n][1]; } else { player.x = h.x; player.y = h.y; }
    flash("HOSPITALIZADO", "#e0483a"); sub(`Despertaste en <b class="am">${h.n || "el hospital"}</b>. La atención costó <b class="am">${fmt(costo)}</b>.`, 6);
  }
  addEventListener("keydown", e => { if (e.code === "KeyQ" && !e.repeat && !celAbierto && !window.MENU_ABIERTO && !player.car) P.bloquea = true; });
  addEventListener("keyup", e => { if (e.code === "KeyQ") P.bloquea = false; });

  function update(dt) {
    comboT -= dt; golpeadoT -= dt;
    if (golpeadoT <= 0 && P.vida < 100) { regenT += dt; if (regenT > 1) { regenT = 0; P.vida = Math.min(100, P.vida + 2); } }
    const r = P.rival;
    if (r && (r.estado === "pelea" || r.aturdT > 0) && gente.includes(r) && Math.hypot(r.x - player.x, r.y - player.y) < 20) {
      const pc = Math.max(0, vidaDe(r)) / (r.ropa && r.ropa.flaite ? 120 : 100);
      $r.style.display = "block"; $r.innerHTML = `${r.nombre || (r.ropa && r.ropa.flaite ? "Flaite" : "Peatón")}<div style="width:160px;height:7px;background:#0008;border-radius:4px;margin-top:3px;overflow:hidden"><div style="height:100%;width:${pc * 100}%;background:#e0483a"></div></div>`;
    } else $r.style.display = "none";
    pinta();
  }
  if (window.VIDA) { const u = VIDA.update; VIDA.update = (dt) => { u(dt); update(dt); }; }
  // también recuperan vida los que quedaron vivos (y pierden las ganas de pelear)
  setInterval(() => { for (const q of gente) if (q.hp !== undefined && q.hp < 100 && q.estado !== "pelea") q.hp = Math.min(q.ropa && q.ropa.flaite ? 120 : 100, q.hp + 5); }, 2000);
})();
