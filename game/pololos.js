// App "Muro Austral" del celular (la red social del barrio): publicaciones de vecinos que buscan a alguien para un
// "pololo": flete, cortar leña, pintar una muralla rayada, palear nieve o llevar una encomienda. Con el celular abierto,
// Q cambia de app (Ruta Austral ↔ Muro Austral) y 1-3 toma un trabajo. Los objetos del trabajo (leña, muralla, refri)
// se dibujan en 3D desde window.OBJETOS_MISION (vista3d.js).
"use strict";
(() => {
  const pick = (a) => a[Math.random() * a.length | 0];
  const VECINOS = ["Sra. Ruth", "Don Juan Carlos", "Pamela", "Don Segundo", "Sra. Nelly", "Cristian", "Don Óscar", "Yasna", "Don Ivo", "Marisol", "Don Mirko", "Paola"];
  const OBJ = window.OBJETOS_MISION = window.OBJETOS_MISION || [];
  let app = "ruta", posts = [], trabajo = null, refrescoT = 0, presion = 0;

  // punto frente a una casa: edificio chico al azar a cierta distancia, en la vereda que da a la calle
  function casaAlAzar(dmin, dmax) {
    const f = player.car || player, tmp = [];
    for (let k = 0; k < 40; k++) {
      const ang = Math.random() * 6.283, d = dmin + Math.random() * (dmax - dmin), x = f.x + Math.cos(ang) * d, y = f.y + Math.sin(ang) * d;
      gQuery(bGrid, bSt, x - 40, y - 40, x + 40, y + 40, tmp); const cand = tmp.map(i => blds[i]).filter(b => b && b.h < 9 && !b.__borrado);
      if (!cand.length) continue; const b = pick(cand), cx = (b.bb[0] + b.bb[2]) / 2, cy = (b.bb[1] + b.bb[3]) / 2;
      const r2 = []; gQuery(roadGrid, roadSt, cx - 40, cy - 40, cx + 40, cy + 40, r2); let best = null;
      for (const j of r2) { const r = roads[j]; if (!r.d) continue; for (let i = 1; i < r.p.length; i++) { const q = nearestOnSeg(cx, cy, r.p[i - 1][0], r.p[i - 1][1], r.p[i][0], r.p[i][1]); const dd = Math.hypot(q[0] - cx, q[1] - cy); if (!best || dd < best.d) best = { d: dd, q, w: r.w }; } }
      if (!best || best.d < 3) continue;
      const ux = (cx - best.q[0]) / best.d, uy = (cy - best.q[1]) / best.d, off = best.w / 2 + 2.2;
      return { x: best.q[0] + ux * off, y: best.q[1] + uy * off, a: Math.atan2(uy, ux), calle: currentStreet(best.q[0], best.q[1]) || "una calle", barrio: currentBarrio(cx, cy) || "" };
    }
    return null;
  }
  const TIPOS = {
    flete: () => { const A = casaAlAzar(200, 900), B = casaAlAzar(900, 2200); if (!A || !B) return null; const cosa = pick(["un refri", "una lavadora", "un sillón", "unas cajas de mudanza", "una cama de 2 plazas", "una estufa a leña"]);
      return { tipo: "flete", A, B, cosa, pago: 9000 + Math.round(Math.hypot(B.x - A.x, B.y - A.y) / 100) * 600, txt: `Necesito flete urgente para llevar ${cosa} desde ${A.calle} hasta ${B.calle}. Pago al tiro 🙏`, req: "Camioneta o furgón" }; },
    lena: () => { const A = casaAlAzar(150, 1400); if (!A) return null; return { tipo: "lena", A, pago: 11000, golpes: 18, txt: `Se busca joven para partir leña en ${A.calle}${A.barrio ? ", " + A.barrio : ""}. Tengo el hacha. Pago ${fmt(11000)} + once 😊`, req: "A pie" }; },
    muralla: () => { const A = casaAlAzar(150, 1400); if (!A) return null; return { tipo: "muralla", A, pago: 13000, golpes: 24, txt: `Me rayaron la muralla 😡 ¿Alguien que la pinte hoy? ${A.calle}. Yo pongo la pintura.`, req: "A pie" }; },
    nieve: () => { if (!(window.CLIMA && (CLIMA.nevado > 0.2 || CLIMA.nieve > 0.2))) return null; const A = casaAlAzar(150, 1200); if (!A) return null;
      return { tipo: "nieve", A, pago: 8000, golpes: 16, txt: `Se necesita palear nieve de la entrada en ${A.calle}. No puedo sacar el auto ❄️`, req: "A pie" }; },
    encomienda: () => { const A = casaAlAzar(150, 700), B = casaAlAzar(700, 1800); if (!A || !B) return null;
      return { tipo: "encomienda", A, B, pago: 6000, txt: `¿Alguien que lleve una encomienda de ${A.calle} a ${B.calle}? Es chica, cabe en cualquier auto.`, req: "Cualquier auto" }; },
  };
  function nuevoPost() { for (let k = 0; k < 6; k++) { const t = TIPOS[pick(["flete", "flete", "lena", "lena", "muralla", "muralla", "nieve", "encomienda"])](); if (t) return { ...t, quien: pick(VECINOS), hace: 1 + (Math.random() * 50 | 0), likes: Math.random() * 30 | 0 }; } return null; }

  // ---------------------------------------------------------------- pantalla del celular
  const pintarRuta = window.pintarCel;
  window.pintarCel = function () {
    if (app === "ruta" || !celAbierto) { pintarRuta(); if (celAbierto) $cel.insertAdjacentHTML("beforeend", `<div style="position:absolute;top:8px;left:0;right:0;text-align:center;color:#666;font-size:11px">Q: Muro Austral</div>`); return; }
    $cel.style.display = "block";
    let h = `<div class="app" style="color:#4a8cff">MURO AUSTRAL <span>Pololos y trabajos PA</span></div><div style="color:#9fe07a;font-weight:bold;margin:6px 0">${fmt(dinero)}</div>`;
    if (trabajo) h += `<div class="card nuevo"><b>Trabajo en curso</b><br>${trabajo.quien}: ${trabajo.tipo === "flete" ? `flete de ${trabajo.cosa}` : trabajo.tipo === "lena" ? "partir leña" : trabajo.tipo === "muralla" ? "pintar muralla" : trabajo.tipo === "nieve" ? "palear nieve" : "llevar encomienda"}<br><small>${pasoTxt()}</small><br><br><small><b>N</b> abandonar</small></div>`;
    else { while (posts.length < 3) { const p = nuevoPost(); if (!p) break; posts.push(p); }
      h += posts.map((p, i) => `<div class="card" style="margin-bottom:7px;font-size:12px"><b style="color:#4a8cff">${p.quien}</b> <span style="color:#777">· hace ${p.hace} min</span><br>${p.txt}<br>
        <span style="color:#9fe07a">${fmt(p.pago)}</span> · <span style="color:#aaa">${p.req}</span> · 👍 ${p.likes}<br><b style="color:#ffd84a">${i + 1}</b> <small>tomar el trabajo</small></div>`).join(""); }
    h += `<div class="pie">Q cambiar app · T cerrar</div>`;
    $cel.innerHTML = h;
  };
  const pasoTxt = () => !trabajo ? "" : trabajo.fase === "ir" ? `Ve a ${trabajo.A.calle} (GPS)` : trabajo.fase === "cargar" ? "Detén el auto junto al marcador para cargar" : trabajo.fase === "llevar" ? `Lleva ${trabajo.cosa || "la encomienda"} a ${trabajo.B.calle} (GPS)` : trabajo.fase === "descargar" ? "Detén el auto para descargar" : "Aprieta E repetidamente para trabajar";

  addEventListener("keydown", e => {
    if (!celAbierto || e.repeat) return;
    if (e.code === "KeyQ") { app = app === "ruta" ? "muro" : "ruta"; pintarCel(); if (window.SND) SND.cel(); e.stopImmediatePropagation(); return; }
    if (app !== "muro") return;
    if (/^Digit[1-3]$/.test(e.code) && !trabajo) { const p = posts[+e.code.slice(-1) - 1]; if (p) tomar(p); e.stopImmediatePropagation(); }
    if (e.code === "KeyN" && trabajo) { terminar("Abandonaste el trabajo. El vecino te dejó un comentario feo en el Muro.", 0); e.stopImmediatePropagation(); }
    if (e.code === "KeyY") e.stopImmediatePropagation(); // en el Muro la Y no acepta viajes
  }, true);

  // ---------------------------------------------------------------- trabajos
  function marcador(P, col, txt) { const m = { x: P.x, z: P.y, col, txt }; (window.MARCADORES = window.MARCADORES || []).push(m); return m; }
  function tomar(p) {
    if (!p || trabajo) return;
    posts.splice(posts.indexOf(p), 1); trabajo = { ...p, fase: "ir", prog: 0, hp0: player.car ? player.car.hp : 100 };
    trabajo.mk = marcador(p.A, "#4a8cff", p.tipo === "flete" ? "📦 FLETE" : p.tipo === "lena" ? "🪓 LEÑA" : p.tipo === "muralla" ? "🖌 MURALLA" : p.tipo === "nieve" ? "❄ NIEVE" : "📦 ENCOMIENDA");
    if (p.tipo !== "encomienda") trabajo.obj = { x: p.A.x, z: p.A.y, a: p.A.a, tipo: p.tipo, prog: 0 }; if (trabajo.obj) OBJ.push(trabajo.obj);
    if (window.GPS) GPS.ir(p.A.x, p.A.y, p.A.calle);
    celAbierto = false; pintarCel(); if (window.SND) SND.cel();
    sub(`<b class="az">${p.quien}</b>: ¡Gracias! Te espero en <b class="am">${p.A.calle}</b>.`, 4);
  }
  function terminar(msg, pago) {
    if (!trabajo) return;
    if (trabajo.mk) trabajo.mk.oculto = true; if (trabajo.mk2) trabajo.mk2.oculto = true;
    if (trabajo.obj) { trabajo.obj.quitar = true; }
    if (window.GPS) GPS.quitar();
    if (pago > 0) { dinero += pago; guardar(); if (window.SND) SND.caja(); flash("TRABAJO LISTO  +" + fmt(pago), "#9fe07a"); }
    sub(msg, 5); trabajo = null; refrescoT = 0;
  }
  const esCarga = (c) => c && ["pickup", "flatbed", "van"].includes(c.tipo);
  function update(dt) {
    refrescoT += dt; if (refrescoT > 90 && !trabajo) { refrescoT = 0; posts.shift(); }
    if (!trabajo) return;
    const t = trabajo, c = player.car, f = c || player, v = c ? Math.hypot(c.vx, c.vy) : 0;
    const dA = Math.hypot(f.x - t.A.x, f.y - t.A.y);
    if (t.tipo === "flete" || t.tipo === "encomienda") {
      if (t.fase === "ir" && dA < 10) { if (!c) { aviso("Vuelve con un vehículo"); return; } if (t.tipo === "flete" && !esCarga(c)) { aviso("Para el flete necesitas camioneta, furgón o camión (F para robar uno)"); return; }
        t.fase = "cargar"; t.espera = 0; }
      if (t.fase === "cargar") { if (dA > 14) { t.fase = "ir"; return; } aviso("Detente para cargar"); if (v < 1) { t.espera += dt; aviso(`Cargando ${t.cosa || "la encomienda"}... ${Math.ceil(3 - t.espera)}`); }
        if (t.espera > 3) { t.fase = "llevar"; t.hp0 = c.hp; t.mk.oculto = true; if (t.obj) t.obj.quitar = true; t.obj = null; t.mk2 = marcador(t.B, "#4a8cff", "📍 ENTREGA"); GPS.ir(t.B.x, t.B.y, t.B.calle); aviso(""); sub("Cargado. Maneja con cuidado, que se rompe.", 3); } }
      if (t.fase === "llevar") { if (!c) { aviso("Súbete al auto con la carga"); return; } aviso(""); if (Math.hypot(c.x - t.B.x, c.y - t.B.y) < 12) { t.fase = "descargar"; t.espera = 0; } }
      if (t.fase === "descargar") { if (!c || Math.hypot(c.x - t.B.x, c.y - t.B.y) > 16) { t.fase = "llevar"; return; } if (v < 1) t.espera += dt; aviso(`Descargando... ${Math.max(0, Math.ceil(3 - t.espera))}`);
        if (t.espera > 3) { aviso(""); const dano = Math.max(0, t.hp0 - c.hp), pago = Math.max(1000, Math.round(t.pago * (1 - Math.min(0.8, dano / 40)) / 100) * 100);
          terminar(dano > 8 ? `<b class="az">${t.quien}</b>: Llegó medio machucado... te pago ${fmt(pago)} no más.` : `<b class="az">${t.quien}</b>: ¡Impeque! Muchas gracias, te voy a recomendar en el Muro.`, pago); } }
      return;
    }
    // trabajos a pie: leña, muralla, nieve
    if (dA < 4 && !c) { t.fase = "trabajo"; aviso(`E repetido para ${t.tipo === "lena" ? "partir leña 🪓" : t.tipo === "muralla" ? "pintar 🖌" : "palear nieve"} · ${Math.round(t.prog / t.golpes * 100)}%`); }
    else { if (t.fase === "trabajo") aviso(""); t.fase = "ir"; if (dA < 12 && c) aviso("Bájate del auto (F) para trabajar"); }
  }
  addEventListener("keydown", e => {
    if (!trabajo || trabajo.fase !== "trabajo" || e.code !== "KeyE" || e.repeat) return;
    e.stopImmediatePropagation(); const t = trabajo; t.prog++; if (t.obj) t.obj.prog = t.prog / t.golpes;
    player.a = look.yaw = Math.atan2(t.A.y - player.y + Math.sin(t.A.a) * 2, t.A.x - player.x + Math.cos(t.A.a) * 2); window.TRABAJANDO = 0.35;
    if (window.SND) t.tipo === "lena" ? SND.golpe() : SND.paso();
    if (t.prog >= t.golpes) { aviso(""); terminar(`<b class="az">${t.quien}</b>: ${t.tipo === "lena" ? "¡Quedó lista la leña para todo el invierno!" : t.tipo === "muralla" ? "¡Quedó como nueva! Ojalá no la rayen de nuevo." : "¡Ahora sí puedo sacar el auto! Gracias."}`, t.pago); }
  }, true);
  const $av = document.createElement("div");
  $av.style.cssText = "position:fixed;left:50%;bottom:250px;transform:translateX(-50%);z-index:5;display:none;background:#0d0f12dd;border-radius:6px;padding:6px 12px;font:bold 15px Arial;color:#fff;border-left:4px solid #4a8cff";
  document.body.appendChild($av);
  function aviso(t) { $av.innerHTML = t; $av.style.display = t ? "block" : "none"; }
  if (window.VIDA) { const u = VIDA.update; VIDA.update = (dt) => { u(dt); update(dt); if (window.TRABAJANDO > 0) window.TRABAJANDO -= dt; }; }
  window.POLOLOS = { get trabajo() { return trabajo; }, posts: () => posts, tomar };
})();
