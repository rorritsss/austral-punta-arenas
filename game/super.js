// Supermercados reales del mapa (OSM: Unimarc, Líder, El Ahorro, etc.): letrero iluminado en la vereda (vista3d.js lee
// window.LETREROS) y, a pie, E para comprar. Productos y precios de supermercado de Punta Arenas (aprox., pesos chilenos).
"use strict";
(() => {
  const MARCA = (n) => /unimarc/i.test(n) ? ["#e30613", "#ffffff"] : /l[ií]der/i.test(n) ? ["#0071ce", "#ffc220"] : /ahorro/i.test(n) ? ["#1f8a3b", "#ffffff"]
    : /santa isabel/i.test(n) ? ["#d7262e", "#ffffff"] : ["#2b3a8a", "#ffe14d"];
  const SUPERS = [], tmp = [];
  for (const p of pois) {
    if (p.c !== "super") continue;
    // punto de la calle más cercana: el letrero va en la vereda, mirando a la calle
    gQuery(roadGrid, roadSt, p.x - 60, p.y - 60, p.x + 60, p.y + 60, tmp); let best = null;
    for (const j of tmp) { const r = roads[j]; if (!r.d) continue; for (let k = 1; k < r.p.length; k++) { const q = nearestOnSeg(p.x, p.y, r.p[k - 1][0], r.p[k - 1][1], r.p[k][0], r.p[k][1]); const d = Math.hypot(q[0] - p.x, q[1] - p.y); if (!best || d < best.d) best = { d, q, w: r.w }; } }
    let x = p.x, z = p.y, a = 0;
    if (best && best.d > 0.5) { const ux = (p.x - best.q[0]) / best.d, uz = (p.y - best.q[1]) / best.d, off = Math.min(best.d, best.w / 2 + 2.4);
      x = best.q[0] + ux * off; z = best.q[1] + uz * off; a = Math.atan2(-uz, -ux); }
    const [bg, fg] = MARCA(p.n);
    SUPERS.push({ n: p.n, x, z, px: p.x, pz: p.y });
    (window.LETREROS = window.LETREROS || []).push({ x, z, a, txt: p.n.toUpperCase(), bg, fg });
  }
  window.SUPERS = SUPERS;

  const PROD = [
    { k: "1", n: "Marraqueta (1 kg)", p: 2400, f: () => "Pan calentito. Te comiste una en el camino." },
    { k: "2", n: "Palta (1 kg)", p: 4500, f: () => "Para el completo italiano. Cara, como siempre." },
    { k: "3", n: "Cerveza Austral (6-pack)", p: 7900, f: () => "La cerveza de acá. Para después, no se maneja con trago." },
    { k: "4", n: "Bebida 3 L", p: 2900, f: () => "Para la once." },
    { k: "5", n: "Carne para asado (1 kg)", p: 12900, f: () => "Cordero magallánico... bueno, es vacuno, pero algo es algo." },
    { k: "6", n: "Bebida energética", p: 1600, f: () => { if (window.TIENDA) TIENDA.cafe = 120; return "Energía: corres más rápido un buen rato."; } },
    { k: "7", n: "Chocolate", p: 1300, f: () => "Pa'l frío." },
    { k: "8", n: "Yerba mate", p: 3200, f: () => "Para el mate con la familia." },
    { k: "9", n: "Parka nueva (otro color)", p: 19990, f: () => window.TESTIGOS ? TESTIGOS.cambiarRopa("parka") + " Si te andan buscando, cuesta más reconocerte." : "Parka nueva." },
    { k: "0", n: "Gorro de lana", p: 5990, f: () => { if (window.TESTIGOS) TESTIGOS.cambiarRopa("gorro"); return "Gorro nuevo, pa'l viento."; } },
  ];
  const $av = document.createElement("div"), $m = document.createElement("div");
  $av.style.cssText = "position:fixed;left:50%;bottom:210px;transform:translateX(-50%);z-index:5;display:none;background:#0d0f12dd;border-radius:6px;padding:6px 12px;font:bold 15px Arial;color:#fff";
  $m.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:7;display:none;background:linear-gradient(90deg,#0d0f12f4,#0d0f12d0);border-left:4px solid #e30613;border-radius:6px;padding:12px 16px;font:bold 15px Arial;color:#fff;min-width:340px";
  document.body.append($av, $m);
  let cerca = null;
  const abierto = () => $m.style.display === "block";
  function cerrar() { $m.style.display = "none"; window.MENU_ABIERTO = false; }
  function abrir() {
    if (document.pointerLockElement) document.exitPointerLock();
    $m.style.borderLeftColor = MARCA(cerca.n)[0];
    $m.innerHTML = `<div style="margin-bottom:6px">🛒 ${cerca.n.toUpperCase()} <span style="color:#aaa;font-weight:normal">· tienes ${fmt(dinero)}</span></div>` +
      PROD.map(p => `<div data-k="${p.k}" style="display:flex;justify-content:space-between;gap:16px;padding:5px 8px;cursor:pointer;border-radius:5px;color:${dinero >= p.p ? "#fff" : "#777"}" onmouseover="this.style.background='#222'" onmouseout="this.style.background=''"><span><span style="color:#ffd84a">${p.k}</span> ${p.n}</span><span style="color:#9fe07a">${fmt(p.p)}</span></div>`).join("") +
      `<div style="color:#888;font:12px Arial;margin-top:6px">Número o clic para comprar · Esc para salir</div>`;
    $m.style.display = "block"; window.MENU_ABIERTO = true;
  }
  function comprar(k) {
    const p = PROD.find(q => q.k === k); if (!p) return;
    if (dinero < p.p) { sub("No te alcanza la plata.", 2.5); return; }
    dinero -= p.p; guardar(); if (window.SND) SND.caja();
    sub(`<b class="am">${p.n}</b> · −${fmt(p.p)}<br><small>${p.f()}</small>`, 4); cerrar();
  }
  addEventListener("keydown", e => {
    if (abierto()) { if (e.code === "Escape" || e.code === "KeyE") cerrar(); else if (/^Digit[0-9]$/.test(e.code)) comprar(e.code.slice(-1)); e.stopImmediatePropagation(); return; }
    if (e.code === "KeyE" && cerca && !player.car) { e.stopImmediatePropagation(); abrir(); }
  }, true);
  $m.addEventListener("mousedown", e => { e.stopPropagation(); const k = e.target.closest("[data-k]")?.dataset.k; if (k) comprar(k); });
  setInterval(() => {
    cerca = null;
    if (!player.car) for (const s of SUPERS) if (Math.hypot(s.x - player.x, s.z - player.y) < 7 || Math.hypot(s.px - player.x, s.pz - player.y) < 9) { cerca = s; break; }
    $av.innerHTML = cerca ? `<span style="background:#ffd84a;color:#111;border-radius:4px;padding:1px 7px;margin-right:6px">E</span>Comprar en ${cerca.n}` : "";
    $av.style.display = cerca && !abierto() ? "block" : "none";
    if (abierto() && !cerca) cerrar();
  }, 200);
})();
