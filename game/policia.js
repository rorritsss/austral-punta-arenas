// Policía estilo GTA VI: después de un delito NO te persiguen solos. Solo si te ve Carabineros o si un testigo te denuncia
// (lo ves sacar el celular y llamar; si lo detienes antes, no hay denuncia). La denuncia deja un RASTRO: la zona donde te
// vieron y tu descripción (auto: tipo, color y patente; a pie: color de la parka y si ibas con la cara tapada).
// Las patrullas recorren esa zona; cada una que te tiene a la vista intenta reconocerte con esa descripción:
// - en el mismo auto: te reconocen al tiro; en otro del mismo tipo y color: puede ser; en otro distinto: no.
// - a pie: con la misma ropa, muy probable; con otra ropa, solo si te ven la cara (o si andas tapado: eso es sospechoso).
// U: taparse la cara (bufanda/cuello hasta la nariz). Ropa nueva: en los supermercados (super.js agrega la parka/gorro).
"use strict";
(() => {
  const pick = (a) => a[Math.random() * a.length | 0];
  const RJ = window.ROPA_JUGADOR = Object.assign({ jacket: "#2c4a7a", pants: "#2b3442", beanie: "#b33a2e", cara: false, v: 0 }, JSON.parse(localStorage.getItem(LS + "ropa") || "{}"));
  RJ.cara = false; RJ.v = (RJ.v || 0) + 1;
  const guardarRopa = () => localStorage.setItem(LS + "ropa", JSON.stringify({ jacket: RJ.jacket, pants: RJ.pants, beanie: RJ.beanie }));
  const NOMBRE_COLOR = (h) => { const c = parseInt(h.slice(1), 16), r = c >> 16, g = (c >> 8) & 255, b = c & 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx < 60) return "negra"; if (mn > 200) return "blanca"; if (mx - mn < 30) return mx > 150 ? "gris clara" : "gris";
    if (r === mx && g > 150 && b < 100) return "amarilla"; if (r === mx && g < 120 && b < 120) return r > 150 ? "roja" : "burdeo"; if (r === mx && g >= 120) return "café";
    if (g === mx) return b > 120 ? "turquesa" : "verde"; if (b === mx && r > 110) return "morada"; return "azul"; };
  const AUTO_N = { sedan: "sedán", hatch: "hatchback", van: "furgón", flatbed: "camión", pickup: "camioneta", suv: "SUV", chico: "auto chico", coupe: "coupé", station: "station wagon", bus: "micro" };
  const descTxt = (d) => !d ? "" : d.auto ? `${AUTO_N[d.auto.tipo] || "auto"} ${NOMBRE_COLOR(d.auto.col).replace(/a$/, "o")}${d.auto.patente ? " patente " + d.auto.patente : ""}` : `parka ${NOMBRE_COLOR(d.jacket)}${d.cara ? ", cara tapada" : ""}`;

  const T = window.TESTIGOS = { pend: null };
  POLI.conoce = false; POLI.zona = null; POLI.desc = null; POLI.vistoT = 0;
  function describir() { const c = player.car; return { auto: c ? { ref: c, tipo: c.tipo, col: c.col, patente: c.patente } : null, jacket: RJ.jacket, cara: RJ.cara }; }
  function patrullaTeVe() { const f = player.car || player; for (const c of cars) { if (c.serv !== "carab" || c.dead || !c.npc) continue; const d = Math.hypot(c.x - f.x, c.y - f.y); if (d < 55 && aLaVista(c.x, c.y, f.x, f.y)) return c; } return null; }

  // lo llama updatePolicia (vida.js) cuando sube "buscado". true = Carabineros lo vio (persecución inmediata).
  T.delito = (nuevo, prev) => {
    const f = player.car || player, desc = describir();
    if (patrullaTeVe()) { POLI.conoce = true; POLI.vistoT = 0; POLI.zona = { x: f.x, y: f.y }; POLI.desc = desc; return true; }
    if (T.pend) { T.pend.estrellas = Math.max(T.pend.estrellas, nuevo); return false; }
    // testigos: gente a la vista (≤ 35 m) y conductores cerca (≤ 25 m)
    let llamador = null, bd = 99, conductores = 0;
    for (const p of window.gente || []) { if (p.perro || p.estado === "caido" || p.estado === "llama" || p === (window.viajeActual && viajeActual()?.pasajero)) continue;
      const d = Math.hypot(p.x - f.x, p.y - f.y); if (d < 35 && d < bd && aLaVista(p.x, p.y, f.x, f.y)) { bd = d; llamador = p; } }
    for (const c of cars) if (c.npc && !c.dead && c !== player.car && Math.hypot(c.x - f.x, c.y - f.y) < 25) conductores++;
    if (!llamador && !conductores) { sub("Nadie te vio.", 2); return false; }
    T.pend = { estrellas: nuevo, desc, x: f.x, y: f.y, t: llamador ? 6 + Math.random() * 3 : 9 + Math.random() * 4, p: llamador };
    if (llamador) { llamador.estado = "llama"; llamador.a = Math.atan2(f.y - llamador.y, f.x - llamador.x); }
    sub(llamador ? `📱 Un testigo está llamando a Carabineros…` : `📱 Alguien desde un auto anotó tu patente y está llamando…`, 3.5);
    return false;
  };
  function denunciar() {
    const pd = T.pend; T.pend = null; const f = player.car || player;
    if (pd.p && pd.p.estado === "llama") { pd.p.estado = "huye"; pd.p.timer = 5; pd.p.base = null; }
    // el rastro: si sigues cerca te ubican donde estás; si no, donde cometiste el delito (y para allá van)
    POLI.zona = Math.hypot(f.x - pd.x, f.y - pd.y) < 120 ? { x: f.x, y: f.y } : { x: pd.x, y: pd.y };
    POLI.conoce = false; POLI.desc = pd.desc; POLI.denunciado = true; buscado = Math.max(buscado, pd.estrellas); buscadoT = 30;
    flash("DENUNCIADO", "#ff4a3a"); sub(`Te denunciaron. Carabineros busca: <b class="am">${descTxt(pd.desc)}</b>`, 5);
  }
  // cada patrulla que persigue mira si te tiene a la vista y te reconoce (la llama updatePolicia)
  let mirarT = new WeakMap();
  T.mirar = (c, d) => {
    if (!c.persigue || buscado <= 0 || d > 45) return;
    const t = (mirarT.get(c) || 0) - 1; mirarT.set(c, t); if (t > 0) return; mirarT.set(c, 30); // ~cada medio segundo
    const f = player.car || player; if (!aLaVista(c.x, c.y, f.x, f.y)) return;
    if (POLI.conoce) { POLI.vistoT = 0; POLI.zona = { x: f.x, y: f.y }; return; }
    const D = POLI.desc || describir(); let p = 0;
    if (player.car) { const a = D.auto;
      if (a && a.ref === player.car) p = 1; else if (a && a.tipo === player.car.tipo && a.col === player.car.col) p = 0.5; else if (d < 12 && !a && RJ.jacket === D.jacket && !RJ.cara) p = 0.3; }
    else { const misma = RJ.jacket === D.jacket; p = misma ? 0.7 : RJ.cara ? 0.25 : !D.cara && d < 20 ? 0.12 : 0; if (D.auto && !misma) p *= 0.5; }
    if (Math.random() < p) { POLI.conoce = true; POLI.vistoT = 0; POLI.zona = { x: f.x, y: f.y }; POLI.contacto = false; flash("¡TE RECONOCIERON!", "#6ea8ff"); sub(`<b class="az">Carabineros:</b> "¡Es él! ¡${player.car ? "Ese auto" : "El de la parka " + NOMBRE_COLOR(RJ.jacket)}!"`, 3); }
  };
  function update(dt) {
    const f = player.car || player;
    if (T.pend) { const pd = T.pend; pd.t -= dt;
      if (pd.p && (pd.p.estado !== "llama" || !gente.includes(pd.p))) { T.pend = null; sub("El testigo no alcanzó a llamar.", 2.5); }
      else if (pd.t <= 0) denunciar(); }
    if (buscado <= 0) { POLI.conoce = false; POLI.zona = null; POLI.desc = null; return; }
    if (POLI.conoce) { POLI.vistoT += dt; POLI.zona = { x: f.x, y: f.y };
      if (POLI.vistoT > 6) { POLI.conoce = false; POLI.zona = { x: f.x, y: f.y }; sub(`Te perdieron de vista. Te buscan por la zona: <b class="am">${descTxt(POLI.desc)}</b>`, 4); } }
    else if (POLI.zona) { // buscan: la zona se mueve un poco cada tanto (recorren cuadras)
      T.zonaT = (T.zonaT || 0) - dt; if (T.zonaT <= 0) { T.zonaT = 10; POLI.zona = { x: POLI.zona.x + (Math.random() - 0.5) * 160, y: POLI.zona.y + (Math.random() - 0.5) * 160 }; } }
  }
  if (window.VIDA) { const u = VIDA.update, h = VIDA.hud; VIDA.update = (dt) => { u(dt); update(dt); };
    VIDA.hud = () => h() + (T.pend ? `<span style="color:#ffb347">📱 Te están denunciando…</span><br>` : "") +
      (buscado > 0 ? (POLI.conoce ? `<span style="color:#6ea8ff">👁 TE TIENEN A LA VISTA</span><br>` : `<span style="color:#bbb">🔍 Te buscan: ${descTxt(POLI.desc)}</span><br>`) : "") +
      (RJ.cara ? `<span style="color:#ccc">🧣 Cara tapada (U)</span><br>` : ""); }

  // ---------------------------------------------------------------- taparse la cara y cambiarse ropa
  addEventListener("keydown", e => { if (e.code !== "KeyU" || e.repeat || window.MENU_ABIERTO) return;
    RJ.cara = !RJ.cara; RJ.v++; sub(RJ.cara ? "Te tapaste la cara. Más difícil reconocerte… pero se ve sospechoso." : "Te destapaste la cara.", 2.5); });
  T.cambiarRopa = (que) => { if (que === "parka") { let c; do c = pick(["#2c4a7a", "#7a2a2a", "#1d1d1f", "#3b5a3a", "#c9b48a", "#5a3a6a", "#8a8a8a", "#b8462e", "#0f4a5a", "#e6e0d0"]); while (c === RJ.jacket); RJ.jacket = c; }
    if (que === "gorro") RJ.beanie = pick(["#b33a2e", "#1d1d1f", "#2c4a7a", "#c9b48a", "#3b5a3a", null]);
    RJ.v++; guardarRopa(); return `Ahora andas con parka ${NOMBRE_COLOR(RJ.jacket)}.`; };
})();
