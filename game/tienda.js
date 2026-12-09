// Kioscos: acércate a pie a un kiosco y aprieta E para comprar café, bebida, cigarros o el diario.
// Los kioscos existen en la vista 3D (ciudad_extra.js y el quiosco de la Plaza); sus posiciones quedan en window.KIOSCOS.
"use strict";
(() => {
  const T = window.TIENDA = { cafe: 0, humo: 0 };
  const PROD = [
    { k: "1", n: "Café", p: 1500, f: () => { T.cafe = 90; return "Café caliente: corres más rápido por un rato."; } },
    { k: "2", n: "Bebida", p: 1200, f: () => "Una bebida bien helada... como el día." },
    { k: "3", n: "Cigarros", p: 4500, f: () => { T.humo = 25; return "Cajetilla de cigarros."; } },
    { k: "4", n: "Diario", p: 800, f: () => "Titular: \"" + TITULARES[Math.random() * TITULARES.length | 0] + "\"" },
  ];
  const TITULARES = ["Ráfagas de 110 km/h: vuelan tres quitasoles y una gaviota confundida", "Vecinos piden más cuerdas en las esquinas del centro",
    "Colectiveros en alerta por nueva aplicación de viajes", "Centolla: comienza la veda y sube el precio", "Récord: cuatro estaciones antes del almuerzo", "Crucero recala con 2.000 turistas y ninguno trajo parka"];
  const $av = document.createElement("div"), $m = document.createElement("div");
  $av.style.cssText = "position:fixed;left:50%;bottom:210px;transform:translateX(-50%);z-index:5;display:none;background:#0d0f12dd;border-radius:6px;padding:6px 12px;font:bold 15px Arial;color:#fff";
  $av.innerHTML = `<span style="background:#ffd84a;color:#111;border-radius:4px;padding:1px 7px;margin-right:6px">E</span>Comprar en el kiosco`;
  $m.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:7;display:none;background:linear-gradient(90deg,#0d0f12f4,#0d0f12d0);border-left:4px solid #9fe07a;border-radius:6px;padding:12px 16px;font:bold 16px Arial;color:#fff;min-width:240px";
  document.body.append($av, $m);
  let cerca = false;
  const abierto = () => $m.style.display === "block";
  function cerrar() { $m.style.display = "none"; window.MENU_ABIERTO = false; }
  function abrir() {
    if (document.pointerLockElement) document.exitPointerLock();
    $m.innerHTML = `<div style="color:#9fe07a;margin-bottom:6px">KIOSCO <span style="color:#aaa;font-weight:normal">· tienes ${fmt(dinero)}</span></div>` +
      PROD.map(p => `<div data-k="${p.k}" style="padding:6px 8px;cursor:pointer;border-radius:6px;color:${dinero >= p.p ? "#fff" : "#777"}" onmouseover="this.style.background='#222'" onmouseout="this.style.background=''">${p.k}. ${p.n} <span style="float:right;color:#ffd84a;margin-left:24px">${fmt(p.p)}</span></div>`).join("") +
      `<div style="color:#888;font:12px Arial;margin-top:6px">Esc para salir</div>`;
    $m.style.display = "block"; window.MENU_ABIERTO = true;
  }
  function comprar(k) {
    const p = PROD.find(q => q.k === k); if (!p) return;
    if (dinero < p.p) { sub("No te alcanza la plata.", 2.5); return; }
    dinero -= p.p; guardar(); if (window.SND) SND.caja();
    sub(`<b class="am">${p.n}</b> · −${fmt(p.p)}<br><small>${p.f()}</small>`, 4); cerrar();
  }
  // en fase de captura: si hay kiosco cerca, la E es del kiosco (no del menú de peatones)
  addEventListener("keydown", e => {
    if (abierto()) { if (e.code === "Escape" || e.code === "KeyE") cerrar(); else if (/^Digit[1-4]$/.test(e.code)) comprar(e.code.slice(-1)); e.stopImmediatePropagation(); return; }
    if (e.code === "KeyE" && cerca && !player.car) { e.stopImmediatePropagation(); abrir(); }
  }, true);
  $m.addEventListener("mousedown", e => { e.stopPropagation(); const k = e.target.closest("[data-k]")?.dataset.k; if (k) comprar(k); });
  let humoT = 0;
  setInterval(() => {
    const K = window.KIOSCOS || []; cerca = false;
    if (!player.car) for (const [x, z] of K) if (Math.abs(x - player.x) < 5.5 && Math.abs(z - player.y) < 5.5 && Math.hypot(x - player.x, z - player.y) < 5.5) { cerca = true; break; }
    $av.style.display = cerca && !abierto() ? "block" : "none";
    if (abierto() && !cerca) cerrar();
    if (T.cafe > 0) T.cafe -= 0.2;
    if (T.humo > 0) { T.humo -= 0.2; humoT += 0.2; if (humoT > 1.2 && !player.car) { humoT = 0; parts.push({ x: player.x + Math.cos(player.a) * 0.3, y: player.y + Math.sin(player.a) * 0.3, life: 1.2, kind: "humo" }); } }
  }, 200);
})();
