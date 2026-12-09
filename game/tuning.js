// Tuning: talleres donde modificas tu auto (pintura, polarizado, neón, alerón, llantas, suspensión, LED, franjas, motor,
// parlante) y autos "flaites" en el tráfico: bajados, polarizados, con neón, alerón de fibra y el reggaetón a todo chancho.
// Las piezas se guardan en c.mod; c.modV++ hace que vista3d.js reconstruya el auto.
"use strict";
(() => {
  const pick = (a) => a[Math.random() * a.length | 0];
  const NEON = ["#00e5ff", "#ff2bd6", "#39ff14", "#8a2bff", "#ff1a1a", "#1a4bff", "#ffffff"];
  const PINTURA = ["#0b0b0d", "#f2f2f0", "#c8102e", "#1846c8", "#6a1fb5", "#7cdc1f", "#ff7a00", "#e8c400", "#00a3a3", "#ff4fa8", "#2b2f36", "#9aa0a6"];
  const LLANTAS = ["cromo", "negra", "dorada", "roja"];

  // ---------------------------------------------------------------- autos flaites en el tráfico
  function flaitear(c) {
    c.tipo = pick(["coupe", "coupe", "hatch", "sedan", "chico"]);
    c.col = pick(["#0b0b0d", "#f2f2f0", "#c8102e", "#1846c8", "#6a1fb5", "#7cdc1f", "#2b2f36"]);
    c.mod = { polar: 1, neon: pick(NEON), aleron: Math.random() < 0.6 ? 2 : 1, llanta: pick(LLANTAS), bajado: 1, led: 1,
      franja: Math.random() < 0.35 ? pick(["#ffffff", "#0b0b0d", "#e8c400"]) : null, parlante: 1, mate: Math.random() < 0.2 };
    c.flaite = true; if (c.spd) c.spd *= 1.25; c.modV = (c.modV || 0) + 1;
  }
  setInterval(() => {
    for (const c of cars) { if (c._fl) continue; c._fl = 1;
      if (c.npc && !c.serv && !c.colectivo && Math.random() < 0.08) flaitear(c); }
  }, 700);

  // ---------------------------------------------------------------- música de los flaites (dembow procedural, Web Audio)
  // Suena desde el auto flaite más cercano (o el tuyo si le pusiste parlante y la radio está apagada). Volumen por distancia;
  // con filtro pasa-bajos: de lejos solo se siente el bajo, como en la vida real.
  let mus = null;
  function iniciarMusica() {
    if (mus || !window.SND || !SND._ctx) return; const ctx = SND._ctx(); if (!ctx) return;
    const sal = ctx.createGain(); sal.gain.value = 0; const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 500;
    lp.connect(sal); sal.connect(SND._master() || ctx.destination);
    mus = { ctx, sal, lp, t: ctx.currentTime + 0.1, paso: 0 };
  }
  const BPM = 96, DEM_K = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], DEM_S = [0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0];
  const BAJO = [43.65, 43.65, 49, 41.2]; // fa, fa, sol, mi (Hz, graves)
  function golpe(tipo, t, f) {
    const { ctx, lp } = mus;
    if (tipo === "k") { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g); g.connect(lp); o.start(t); o.stop(t + 0.32); }
    if (tipo === "s") { const n = ctx.createBufferSource(); n.buffer = SND._ruido() || null; if (!n.buffer) return; const g = ctx.createGain(), bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1800;
      g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12); n.connect(bp); bp.connect(g); g.connect(lp); n.start(t, Math.random()); n.stop(t + 0.14); }
    if (tipo === "b") { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sawtooth"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.55); o.connect(g); g.connect(lp); o.start(t); o.stop(t + 0.6); }
  }
  function fuenteMusica() { // [distancia, es el mío]
    const f = player.car || player; let best = 1e9;
    for (const c of cars) if (c.flaite && !c.dead && c !== player.car) { const d = Math.hypot(c.x - f.x, c.y - f.y); if (d < best) best = d; }
    if (player.car && player.car.mod && player.car.mod.parlante && window.RADIO && RADIO.actual === "APAGADA") return [0, true];
    return [best, false];
  }
  setInterval(() => {
    iniciarMusica(); if (!mus) return;
    const [d, mio] = fuenteMusica(), ctx = mus.ctx, now = ctx.currentTime;
    const vol = mio ? 0.55 : d < 90 ? 0.5 * (1 - d / 90) ** 1.6 : 0;
    mus.sal.gain.setTargetAtTime(localStorage.getItem("austral_mudo") === "1" ? 0 : vol, now, 0.3);
    mus.lp.frequency.setTargetAtTime(mio ? 4000 : 250 + 2200 * Math.max(0, 1 - d / 35), now, 0.3);
    if (vol < 0.005) { mus.t = now + 0.05; return; }
    const sx = 60 / BPM / 4; // semicorchea
    while (mus.t < now + 0.3) { const p = mus.paso % 16, compas = (mus.paso / 16 | 0) % 4;
      if (DEM_K[p]) golpe("k", mus.t); if (DEM_S[p]) golpe("s", mus.t); if (p === 0 || p === 8) golpe("b", mus.t, BAJO[compas]);
      mus.t += sx; mus.paso++; }
  }, 100);

  // ---------------------------------------------------------------- talleres
  const TALLERES = [];
  function ubicar(nombre, x, z) { const n = nearestNode(x, z, 500); if (n < 0) return; const [nx, nz] = GN[n], nb = OUT[n][0] ?? n;
    const a = Math.atan2(GN[nb][1] - nz, GN[nb][0] - nx); let px = nx, pz = nz; // a la orilla de la calle, del lado sin edificio
    for (const off of [5, -5, 7, -7, 3.5, -3.5]) { const x = nx - Math.sin(a) * off + Math.cos(a) * 6, y = nz + Math.cos(a) * off + Math.sin(a) * 6;
      if (!collideWorld(x, y, 2.4)) { px = x; pz = y; break; } }
    TALLERES.push({ n: nombre, x: px, z: pz }); (window.MARCADORES = window.MARCADORES || []).push({ x: px, z: pz, col: "#ff8a1a", txt: "🔧 " + nombre.toUpperCase() }); }
  { const zf = roads.find(r => r.n === "Acceso Zona Franca"); if (zf) { const p = zf.p[zf.p.length >> 1]; ubicar("Tuning Zona Franca", p[0], p[1]); }
    const b18 = barrios.find(b => b.n === "18 de Septiembre"); if (b18) ubicar("Taller El Choro", b18.x, b18.y);
    ubicar("Taller Costanera", 520, 150); }
  window.TALLERES = TALLERES;

  const OPC = [
    { k: "1", n: "Pintura", p: 15000, d: (m, c) => "cambia el color", f: (c) => { const i = (PINTURA.indexOf(c.col) + 1) % PINTURA.length; c.col = PINTURA[i]; } },
    { k: "2", n: "Pintura mate / brillante", p: 8000, f: (c, m) => { m.mate = !m.mate; } },
    { k: "3", n: "Polarizado", p: 25000, f: (c, m) => { m.polar = !m.polar; } },
    { k: "4", n: "Neón bajo el auto", p: 35000, f: (c, m) => { const i = NEON.indexOf(m.neon); m.neon = i === NEON.length - 1 ? null : NEON[i + 1]; } },
    { k: "5", n: "Alerón (chico / de fibra / sin)", p: 20000, f: (c, m) => { m.aleron = ((m.aleron || 0) + 1) % 3; } },
    { k: "6", n: "Llantas", p: 30000, f: (c, m) => { const i = LLANTAS.indexOf(m.llanta); m.llanta = i === LLANTAS.length - 1 ? null : LLANTAS[i + 1]; } },
    { k: "7", n: "Bajar suspensión", p: 18000, f: (c, m) => { m.bajado = !m.bajado; } },
    { k: "8", n: "Focos LED", p: 12000, f: (c, m) => { m.led = !m.led; } },
    { k: "9", n: "Franjas racing", p: 14000, f: (c, m) => { const F = ["#ffffff", "#0b0b0d", "#e8c400", "#c8102e", null]; m.franja = F[(F.indexOf(m.franja ?? null) + 1) % F.length]; } },
    { k: "0", n: "Motor preparado (nivel)", p: 50000, f: (c, m) => { if ((m.motor || 0) >= 3) return "ya está al máximo"; m.motor = (m.motor || 0) + 1; } },
    { k: "P", n: "Parlante con bajo (suena con la radio apagada)", p: 40000, f: (c, m) => { m.parlante = !m.parlante; } },
  ];
  const estado = (c, m, o) => ({ "1": `<span style="display:inline-block;width:12px;height:12px;background:${c.col};border:1px solid #fff;vertical-align:middle"></span>`,
    "2": m.mate ? "mate" : "brillante", "3": m.polar ? "sí" : "no", "4": m.neon ? `<span style="color:${m.neon}">●</span>` : "no", "5": ["sin", "chico", "de fibra"][m.aleron || 0],
    "6": m.llanta || "originales", "7": m.bajado ? "bajado" : "original", "8": m.led ? "sí" : "no", "9": m.franja ? `<span style="color:${m.franja}">▮▮</span>` : "no",
    "0": "nivel " + (m.motor || 0), "P": m.parlante ? "sí" : "no" })[o.k];

  const $av = document.createElement("div"), $m = document.createElement("div");
  $av.style.cssText = "position:fixed;left:50%;bottom:210px;transform:translateX(-50%);z-index:5;display:none;background:#0d0f12dd;border-radius:6px;padding:6px 12px;font:bold 15px Arial;color:#fff";
  $m.style.cssText = "position:fixed;right:30px;top:50%;transform:translateY(-50%);z-index:7;display:none;background:linear-gradient(90deg,#0d0f12f4,#0d0f12d8);border-left:4px solid #ff8a1a;border-radius:6px;padding:12px 16px;font:bold 15px Arial;color:#fff;min-width:380px";
  document.body.append($av, $m);
  let taller = null;
  const abierto = () => $m.style.display === "block";
  function cerrar() { $m.style.display = "none"; window.MENU_ABIERTO = false; }
  function pintar() {
    const c = player.car; if (!c) return cerrar(); const m = c.mod || {};
    $m.innerHTML = `<div style="color:#ff8a1a;font-size:18px">🔧 ${taller.n.toUpperCase()}</div><div style="color:#aaa;font-weight:normal;margin-bottom:8px">tienes ${fmt(dinero)} · cada vez que compras una opción cambia a la siguiente</div>` +
      OPC.map(o => `<div data-k="${o.k}" style="display:flex;justify-content:space-between;gap:14px;padding:5px 8px;cursor:pointer;border-radius:5px;color:${dinero >= o.p ? "#fff" : "#777"}" onmouseover="this.style.background='#222'" onmouseout="this.style.background=''">
        <span><span style="color:#ff8a1a">${o.k}</span> ${o.n}</span><span style="color:#ccc">${estado(c, m, o)} · <span style="color:#9fe07a">${fmt(o.p)}</span></span></div>`).join("") +
      `<div style="color:#888;font:12px Arial;margin-top:8px">Número o clic para comprar · Esc / E para salir</div>`;
  }
  function abrir() { if (document.pointerLockElement) document.exitPointerLock(); $m.style.display = "block"; window.MENU_ABIERTO = true; pintar(); }
  function comprar(k) {
    const c = player.car, o = OPC.find(q => q.k === k); if (!c || !o) return;
    if (dinero < o.p) { sub("No te alcanza la plata.", 2.5); return; }
    c.mod = c.mod || {}; const err = o.f(c, c.mod); if (err) { sub(err, 2); return; }
    dinero -= o.p; guardar(); c.modV = (c.modV || 0) + 1; if (window.SND) SND.caja();
    sub(`<b class="am">${o.n}</b> · −${fmt(o.p)}`, 2.5); pintar();
  }
  addEventListener("keydown", e => {
    if (abierto()) { const k = e.code.startsWith("Digit") ? e.code.slice(-1) : e.code === "KeyP" ? "P" : null;
      if (e.code === "Escape" || e.code === "KeyE") cerrar(); else if (k) comprar(k); e.stopImmediatePropagation(); e.preventDefault(); return; }
    if (e.code === "KeyE" && taller && player.car) { e.stopImmediatePropagation(); abrir(); }
  }, true);
  $m.addEventListener("mousedown", e => { e.stopPropagation(); const k = e.target.closest("[data-k]")?.dataset.k; if (k) comprar(k); });
  setInterval(() => {
    const c = player.car; taller = null;
    if (c && Math.hypot(c.vx, c.vy) < 4) for (const t of TALLERES) if (Math.hypot(t.x - c.x, t.z - c.y) < 9) { taller = t; break; }
    $av.innerHTML = taller ? `<span style="background:#ff8a1a;color:#111;border-radius:4px;padding:1px 7px;margin-right:6px">E</span>Entrar a ${taller.n}` : "";
    $av.style.display = taller && !abierto() ? "block" : "none";
    if (abierto() && !taller) cerrar();
  }, 200);
  window.TUNING = { flaitear, TALLERES };
})();
