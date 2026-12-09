// Objetos para pegar: palo, pala, martillo y cuchillo. Aparecen tirados en las veredas (pasa por encima para tomarlos),
// se eligen con la RUEDA DE OBJETOS (mantén Tab, mueve el mouse o aprieta 1-5, suelta Tab) o con la ruedita del mouse a
// pie. combate.js usa ARMAS.actual para el alcance, el daño y el sonido. vista3d.js modela los objetos (en el suelo y en
// la mano). Sin violencia gráfica: la gente cae y huye, igual que con los puños.
"use strict";
(() => {
  const DEF = {
    mano: { n: "Puños", ico: "✊", alcance: 1, dano: 2, son: null },
    palo: { n: "Palo", ico: "🏏", alcance: 1.6, dano: 6, son: "madera" },
    pala: { n: "Pala", ico: "⛏️", alcance: 1.8, dano: 8, son: "metal" },
    martillo: { n: "Martillo", ico: "🔨", alcance: 1.15, dano: 7, son: "metal" },
    cuchillo: { n: "Cuchillo", ico: "🔪", alcance: 1.05, dano: 4, son: "corte" },
  };
  const ORDEN = ["mano", "palo", "pala", "martillo", "cuchillo"];
  const A = window.ARMAS = { DEF, ORDEN, inv: new Set(["mano"]), actual: "mano" };
  try { const g = JSON.parse(localStorage.getItem(LS + "armas") || "[]"); for (const k of g) if (DEF[k]) A.inv.add(k); } catch (e) {}
  const guardarArmas = () => localStorage.setItem(LS + "armas", JSON.stringify([...A.inv]));

  // ---------------------------------------------------------------- objetos tirados en la vereda
  const R = window.RECOGIBLES = [];
  let spawnT = 0;
  function poblar() {
    const f = player.car || player;
    for (let k = R.length - 1; k >= 0; k--) if (R[k].tomado || Math.hypot(R[k].x - f.x, R[k].z - f.y) > 260) { R[k].quitar = true; R.splice(k, 1); }
    let n = R.length;
    for (let tries = 0; n < 6 && tries < 12; tries++) {
      const p = spawnPeaton(f, 40, 200); if (!p) continue; quitarPeaton(p); // reutiliza la búsqueda de veredas de vida.js
      const tipo = ["palo", "palo", "pala", "martillo", "martillo", "cuchillo"][Math.random() * 6 | 0];
      R.push({ x: p.x, z: p.y, a: Math.random() * 6.283, tipo }); n++;
    }
  }
  function equipar(k, avisar = true) { if (!A.inv.has(k)) return; A.actual = k; actualizarChip(); if (avisar) flash(DEF[k].ico + " " + DEF[k].n.toUpperCase(), "#ffd84a"); }
  function update(dt) {
    spawnT -= dt; if (spawnT <= 0) { spawnT = 4; poblar(); }
    if (player.car) return;
    for (const o of R) if (!o.tomado && Math.abs(o.x - player.x) < 1.4 && Math.abs(o.z - player.y) < 1.4 && Math.hypot(o.x - player.x, o.z - player.y) < 1.3) {
      o.tomado = true; o.quitar = true; const nuevo = !A.inv.has(o.tipo); A.inv.add(o.tipo); guardarArmas();
      if (window.SND) SND.paso(); sub(`Recogiste ${o.tipo === "pala" ? "una pala" : o.tipo === "palo" ? "un palo" : o.tipo === "martillo" ? "un martillo" : "un cuchillo"}${nuevo ? ". Mantén <b>Tab</b> para la rueda de objetos." : "."}`, 3);
      if (nuevo) equipar(o.tipo, false);
    }
  }
  if (window.VIDA) { const u = VIDA.update; VIDA.update = (dt) => { u(dt); update(dt); }; }

  // ---------------------------------------------------------------- chip del objeto en la mano
  const $chip = document.createElement("div");
  $chip.style.cssText = "position:fixed;left:24px;bottom:14px;z-index:4;font:bold 15px Arial;color:#fff;background:#0d0f12cc;border-radius:8px;padding:4px 10px;pointer-events:none";
  document.body.appendChild($chip);
  function actualizarChip() { const d = DEF[A.actual]; $chip.innerHTML = `${d.ico} ${d.n} <span style="color:#888;font-size:11px">· Tab</span>`; $chip.style.display = player.car ? "none" : "block"; }
  setInterval(actualizarChip, 500); actualizarChip();

  // ---------------------------------------------------------------- rueda de objetos (mantener Tab)
  const $r = document.createElement("div");
  $r.style.cssText = "position:fixed;left:50%;top:50%;width:360px;height:360px;transform:translate(-50%,-50%);z-index:9;display:none;pointer-events:none";
  document.body.appendChild($r);
  let abierta = false, sel = "mano", mx = 0, my = 0;
  function pintarRueda() {
    const n = ORDEN.length;
    let h = `<div style="position:absolute;inset:0;border-radius:50%;background:radial-gradient(#0d0f12cc 35%,#0d0f1299 36%,#0d0f12aa 70%,transparent 71%)"></div>`;
    ORDEN.forEach((k, i) => { const ang = -Math.PI / 2 + i / n * Math.PI * 2, x = 180 + Math.cos(ang) * 118, y = 180 + Math.sin(ang) * 118, tiene = A.inv.has(k), s = k === sel;
      h += `<div style="position:absolute;left:${x - 42}px;top:${y - 42}px;width:84px;height:84px;border-radius:50%;background:${s ? "#ffd84a" : "#1b1f26"};opacity:${tiene ? 1 : 0.3};
        display:flex;flex-direction:column;align-items:center;justify-content:center;border:3px solid ${s ? "#fff" : "#333"};color:${s ? "#111" : "#fff"};font:bold 12px Arial">
        <span style="font:34px 'Segoe UI Emoji'">${DEF[k].ico}</span>${i + 1} · ${DEF[k].n}</div>`; });
    h += `<div style="position:absolute;left:0;right:0;top:165px;text-align:center;color:#ffd84a;font:bold 16px Arial">${DEF[sel].n}</div>`;
    $r.innerHTML = h;
  }
  addEventListener("keydown", e => {
    if (e.code !== "Tab" && !(abierta && /^Digit[1-5]$/.test(e.code))) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.code === "Tab") { if (e.repeat || abierta || player.car || window.MENU_ABIERTO) return; abierta = true; sel = A.actual; mx = my = 0; $r.style.display = "block"; pintarRueda(); return; }
    const k = ORDEN[+e.code.slice(-1) - 1]; if (A.inv.has(k)) { sel = k; pintarRueda(); }
  }, true);
  addEventListener("keyup", e => { if (e.code !== "Tab" || !abierta) return; e.preventDefault(); abierta = false; $r.style.display = "none"; if (sel !== A.actual) equipar(sel); });
  addEventListener("mousemove", e => { if (!abierta) return; mx += e.movementX || 0; my += e.movementY || 0; const d = Math.hypot(mx, my); if (d < 25) return;
    if (d > 120) { mx = mx / d * 120; my = my / d * 120; }
    let ang = Math.atan2(my, mx) + Math.PI / 2; if (ang < 0) ang += Math.PI * 2; const i = Math.round(ang / (Math.PI * 2) * ORDEN.length) % ORDEN.length;
    if (A.inv.has(ORDEN[i]) && ORDEN[i] !== sel) { sel = ORDEN[i]; pintarRueda(); } });
  // a pie, la ruedita del mouse cambia de objeto (en el auto cambia la radio)
  addEventListener("wheel", e => { if (player.car || mapaOn || window.MENU_ABIERTO || (window.CASINO && CASINO.dentro)) return;
    const tengo = ORDEN.filter(k => A.inv.has(k)); if (tengo.length < 2) return;
    const i = tengo.indexOf(A.actual); equipar(tengo[(i + (e.deltaY > 0 ? 1 : -1) + tengo.length) % tengo.length]); }, { passive: true });
})();
