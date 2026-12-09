// Casino Dreams: entrada en la Costanera (frente al hotel), interior 3D (casino3d.js, lo dibuja vista3d.js) y juegos
// clásicos con la plata del juego: tragamonedas, ruleta europea y blackjack. Todo es plata ficticia del juego.
"use strict";
(() => {
  const C = window.CASINO = { dentro: false, x: 3, z: 18, a: 0, walk: 0, mov: false, obst: [], puntos: [], LX: 56, LZ: 36, cerca: null };
  // --- entrada: al costado del hotel Dreams que da a la calle más cercana
  const hotel = pois.find(p => /Dreams/i.test(p.n)) || { x: 159.5, y: 354 };
  let ent = { x: hotel.x, z: hotel.y };
  { const tmp = []; gQuery(roadGrid, roadSt, hotel.x - 80, hotel.y - 80, hotel.x + 80, hotel.y + 80, tmp); let best = null;
    for (const j of tmp) { const r = roads[j]; if (!r.d) continue; for (let k = 1; k < r.p.length; k++) { const q = nearestOnSeg(hotel.x, hotel.y, r.p[k - 1][0], r.p[k - 1][1], r.p[k][0], r.p[k][1]); const d = Math.hypot(q[0] - hotel.x, q[1] - hotel.y); if (!best || d < best.d) best = { d, q, w: r.w }; } }
    if (best) { const ux = (hotel.x - best.q[0]) / best.d, uz = (hotel.y - best.q[1]) / best.d; ent = { x: best.q[0] + ux * (best.w / 2 + 2.6), z: best.q[1] + uz * (best.w / 2 + 2.6), a: Math.atan2(uz, ux) }; } }
  C.entrada = ent;
  (window.MARCADORES = window.MARCADORES || []).push({ x: ent.x, z: ent.z, col: "#c86bff", txt: "🎰 CASINO DREAMS" });

  // --- avisos y panel de juego
  const $av = document.createElement("div"), $p = document.createElement("div");
  $av.style.cssText = "position:fixed;left:50%;bottom:210px;transform:translateX(-50%);z-index:5;display:none;background:#0d0f12dd;border-radius:6px;padding:6px 12px;font:bold 15px Arial;color:#fff";
  $p.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:8;display:none;background:radial-gradient(#1a0f24f6,#09060cf6);border:2px solid #c9a03a;border-radius:12px;padding:16px 20px;font:bold 15px Arial;color:#fff;min-width:460px;text-align:center;box-shadow:0 0 40px #c86bff55";
  document.body.append($av, $p);
  const aviso = (t) => { $av.innerHTML = t ? `<span style="background:#c86bff;color:#111;border-radius:4px;padding:1px 7px;margin-right:6px">E</span>${t}` : ""; $av.style.display = t ? "block" : "none"; };
  let juego = null; // "slot" | "ruleta" | "blackjack" | "bar"
  const abierto = () => $p.style.display === "block";
  function cerrar() { $p.style.display = "none"; juego = null; window.MENU_ABIERTO = false; }
  function abrir(tipo) { if (document.pointerLockElement) document.exitPointerLock(); juego = tipo; window.MENU_ABIERTO = true; $p.style.display = "block"; PINTA[tipo](); }
  const plata = () => `<div style="color:#9fe07a;margin:6px 0">Tienes ${fmt(dinero)}</div>`;
  const pie = `<div style="color:#888;font:12px Arial;margin-top:10px">Esc para salir de la mesa · Juega con la plata del juego</div>`;
  const boton = (id, txt, col = "#c86bff") => `<button data-b="${id}" style="margin:3px;padding:7px 12px;border:0;border-radius:6px;background:${col};color:#111;font:bold 14px Arial;cursor:pointer">${txt}</button>`;
  const cobrar = (n) => { if (dinero < n) { sub("No te alcanza la plata.", 2); return false; } dinero -= n; guardar(); return true; };
  const pagar = (n) => { dinero += n; guardar(); if (n > 0 && window.SND) SND.caja(); };
  let apuesta = 1000;
  const apuestas = () => `<div>Apuesta: ${[500, 1000, 5000, 10000].map(v => `<button data-ap="${v}" style="margin:2px;padding:4px 9px;border:2px solid ${v === apuesta ? "#ffd84a" : "#444"};border-radius:14px;background:#222;color:#fff;font:bold 13px Arial;cursor:pointer">${fmt(v)}</button>`).join("")}</div>`;

  // ---------------------------------------------------------------- tragamonedas
  const SIMB = ["🍒", "🍋", "🔔", "⭐", "🐧", "🦀", "7️⃣", "💎"], PESO = [30, 25, 18, 12, 8, 4, 2, 1], PAGA = [5, 8, 12, 20, 35, 60, 150, 500];
  const tirar = () => { let r = Math.random() * PESO.reduce((a, b) => a + b); for (let i = 0; i < 8; i++) { r -= PESO[i]; if (r < 0) return i; } return 0; };
  let rod = [0, 3, 6], girando = false, msgSlot = "Tres iguales pagan. Dos 🍒 devuelven el doble.";
  const PINTA = {};
  PINTA.slot = () => { $p.innerHTML = `<div style="color:#ffd84a;font-size:20px">🎰 TRAGAMONEDAS · PINGÜINO DE ORO</div>${plata()}
    <div style="display:flex;justify-content:center;gap:10px;margin:12px 0">${rod.map(i => `<div style="width:86px;height:86px;background:#f4f4f4;border-radius:10px;font:58px 'Segoe UI Emoji';line-height:86px;box-shadow:inset 0 0 12px #0008">${SIMB[i]}</div>`).join("")}</div>
    <div style="min-height:20px;color:#e0b0ff">${msgSlot}</div>${apuestas()}${boton("girar", girando ? "..." : "GIRAR (Espacio)", "#ffd84a")}
    <div style="color:#aaa;font:12px Arial;margin-top:8px">${SIMB.map((s, i) => `${s}×3 = ${PAGA[i]}×`).join(" · ")}</div>${pie}`; };
  function girarSlot() {
    if (girando || !cobrar(apuesta)) return; girando = true; msgSlot = "";
    const fin = [tirar(), tirar(), tirar()]; let n = 0;
    const iv = setInterval(() => { n++; rod = rod.map((v, i) => n > 8 + i * 5 ? fin[i] : Math.random() * 8 | 0); if (window.SND) SND.paso && SND.paso();
      PINTA.slot(); if (n > 18) { clearInterval(iv); girando = false;
        let gana = 0; if (fin[0] === fin[1] && fin[1] === fin[2]) gana = apuesta * PAGA[fin[0]]; else if (fin.filter(v => v === 0).length === 2) gana = apuesta * 2;
        if (gana) { pagar(gana); msgSlot = `<span style="color:#9fe07a">¡GANASTE ${fmt(gana)}!</span>`; } else msgSlot = "Nada... otra vez será."; PINTA.slot(); } }, 70);
  }

  // ---------------------------------------------------------------- ruleta europea (0-36)
  const ROJOS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  const ORDEN = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  const OPR = [["rojo", "Rojo", 2, n => ROJOS.has(n)], ["negro", "Negro", 2, n => n && !ROJOS.has(n)], ["par", "Par", 2, n => n && n % 2 === 0], ["impar", "Impar", 2, n => n % 2 === 1],
    ["bajo", "1-18", 2, n => n >= 1 && n <= 18], ["alto", "19-36", 2, n => n >= 19], ["d1", "1ª docena", 3, n => n >= 1 && n <= 12], ["d2", "2ª docena", 3, n => n >= 13 && n <= 24], ["d3", "3ª docena", 3, n => n >= 25]];
  let elegida = "rojo", pleno = 17, ruedaAng = 0, ultimo = null, msgRul = "Elige a qué le apuestas y gira.", rulGira = false;
  PINTA.ruleta = () => { $p.innerHTML = `<div style="color:#ffd84a;font-size:20px">🎡 RULETA</div>${plata()}<canvas id="rulcv" width="220" height="220" style="margin:4px auto;display:block"></canvas>
    <div style="min-height:20px;color:#e0b0ff">${msgRul}</div>
    <div>${OPR.map(o => `<button data-op="${o[0]}" style="margin:2px;padding:4px 8px;border:2px solid ${elegida === o[0] ? "#ffd84a" : "#444"};border-radius:6px;background:${o[0] === "rojo" ? "#9a1515" : o[0] === "negro" ? "#111" : "#1d3a28"};color:#fff;font:bold 13px Arial;cursor:pointer">${o[1]} (×${o[2]})</button>`).join("")}
    <button data-op="pleno" style="margin:2px;padding:4px 8px;border:2px solid ${elegida === "pleno" ? "#ffd84a" : "#444"};border-radius:6px;background:#0d5a32;color:#fff;font:bold 13px Arial;cursor:pointer">Pleno al ${pleno} (×36)</button>
    <button data-b="menos" style="padding:3px 7px">−</button><button data-b="mas" style="padding:3px 7px">+</button></div>
    ${apuestas()}${boton("girar", rulGira ? "..." : "GIRAR (Espacio)", "#ffd84a")}${pie}`; dibujaRueda(); };
  function dibujaRueda() { const c = document.getElementById("rulcv"); if (!c) return; const g = c.getContext("2d"), R = 105, n = 37;
    g.clearRect(0, 0, 220, 220); g.save(); g.translate(110, 110); g.rotate(ruedaAng);
    for (let i = 0; i < n; i++) { const num = ORDEN[i]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, i / n * 6.283, (i + 1) / n * 6.283); g.fillStyle = num === 0 ? "#0d7a3a" : ROJOS.has(num) ? "#c81e1e" : "#111"; g.fill();
      g.save(); g.rotate((i + 0.5) / n * 6.283); g.fillStyle = "#fff"; g.font = "bold 10px Arial"; g.textAlign = "center"; g.fillText(num, R - 12, 4); g.restore(); }
    g.fillStyle = "#5a3418"; g.beginPath(); g.arc(0, 0, R * 0.6, 0, 7); g.fill(); g.fillStyle = "#c9a03a"; g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill(); g.restore();
    g.fillStyle = "#fff"; g.beginPath(); g.moveTo(110, 2); g.lineTo(103, -8 + 12); g.lineTo(117, 4); g.fill(); // indicador arriba
    if (ultimo !== null) { g.fillStyle = ultimo === 0 ? "#0d7a3a" : ROJOS.has(ultimo) ? "#c81e1e" : "#111"; g.beginPath(); g.arc(110, 110, 26, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = "bold 22px Arial"; g.textAlign = "center"; g.fillText(ultimo, 110, 118); } }
  function girarRuleta() {
    if (rulGira || !cobrar(apuesta)) return; rulGira = true; ultimo = null; msgRul = "No va más...";
    const sale = Math.random() * 37 | 0, idx = ORDEN.indexOf(sale), n = 37;
    const objetivo = -((idx + 0.5) / n * Math.PI * 2) - Math.PI / 2 + Math.PI * 2 * 6; // que el número quede bajo el indicador (arriba)
    const ini = ruedaAng % (Math.PI * 2), t0 = performance.now(), dur = 3500;
    const paso = () => { const k = Math.min(1, (performance.now() - t0) / dur), e = 1 - (1 - k) ** 3; ruedaAng = ini + (objetivo - ini) * e; dibujaRueda();
      if (k < 1 && juego === "ruleta") return requestAnimationFrame(paso);
      rulGira = false; ultimo = sale; const op = OPR.find(o => o[0] === elegida); let gana = 0;
      if (elegida === "pleno") { if (sale === pleno) gana = apuesta * 36; } else if (op && op[3](sale)) gana = apuesta * op[2];
      const color = sale === 0 ? "verde" : ROJOS.has(sale) ? "rojo" : "negro";
      if (gana) { pagar(gana); msgRul = `Salió el <b>${sale}</b> ${color}. <span style="color:#9fe07a">¡Ganas ${fmt(gana)}!</span>`; } else msgRul = `Salió el <b>${sale}</b> ${color}. Pierdes.`;
      if (juego === "ruleta") PINTA.ruleta(); };
    PINTA.ruleta(); requestAnimationFrame(paso);
  }

  // ---------------------------------------------------------------- blackjack (6 mazos, crupier se planta en 17, BJ paga 3:2, doblar)
  let zapato = [], mano = null, msgBJ = "Apuesta y reparte.";
  const PALOS = ["♠", "♥", "♦", "♣"], VAL = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  const nuevoZapato = () => { zapato = []; for (let m = 0; m < 6; m++) for (const p of PALOS) for (const v of VAL) zapato.push(v + p); for (let i = zapato.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [zapato[i], zapato[j]] = [zapato[j], zapato[i]]; } };
  const sacar = () => { if (zapato.length < 60) nuevoZapato(); return zapato.pop(); };
  const total = (cs) => { let t = 0, ases = 0; for (const c of cs) { const v = c.slice(0, -1); if (v === "A") { ases++; t += 11; } else t += /[JQK]/.test(v) ? 10 : +v; } while (t > 21 && ases--) t -= 10; return t; };
  const carta = (c, oculta) => oculta ? `<span style="display:inline-block;width:46px;height:66px;margin:2px;border-radius:6px;background:repeating-linear-gradient(45deg,#6a1a8a,#6a1a8a 5px,#3a0a5a 5px,#3a0a5a 10px);border:2px solid #fff"></span>`
    : `<span style="display:inline-block;width:46px;height:66px;margin:2px;border-radius:6px;background:#fff;color:${/[♥♦]/.test(c) ? "#c81e1e" : "#111"};font:bold 19px Georgia;line-height:66px">${c}</span>`;
  PINTA.blackjack = () => { const enJuego = mano && !mano.fin;
    $p.innerHTML = `<div style="color:#ffd84a;font-size:20px">🃏 BLACKJACK</div>${plata()}
    <div style="color:#aaa">Crupier ${mano ? (enJuego ? "" : "· " + total(mano.cr)) : ""}</div><div style="min-height:72px">${mano ? mano.cr.map((c, i) => carta(c, enJuego && i === 1)).join("") : ""}</div>
    <div style="color:#aaa">Tú ${mano ? "· " + total(mano.yo) : ""}</div><div style="min-height:72px">${mano ? mano.yo.map(c => carta(c)).join("") : ""}</div>
    <div style="min-height:20px;color:#e0b0ff">${msgBJ}</div>
    ${enJuego ? boton("pedir", "PEDIR (1)", "#9fe07a") + boton("plantarse", "PLANTARSE (2)", "#ffd84a") + (mano.yo.length === 2 && dinero >= mano.ap ? boton("doblar", "DOBLAR (3)", "#ff8a3b") : "") : apuestas() + boton("repartir", "REPARTIR (Espacio)", "#ffd84a")}${pie}`; };
  function repartir() { if (mano && !mano.fin) return; if (!cobrar(apuesta)) return;
    mano = { ap: apuesta, yo: [sacar(), sacar()], cr: [sacar(), sacar()], fin: false }; msgBJ = "";
    const by = total(mano.yo) === 21, bc = total(mano.cr) === 21;
    if (by || bc) { mano.fin = true; if (by && bc) { pagar(mano.ap); msgBJ = "Los dos con blackjack: empate."; } else if (by) { pagar(mano.ap * 2.5); msgBJ = `<span style="color:#9fe07a">¡BLACKJACK! Ganas ${fmt(mano.ap * 1.5)}</span>`; } else msgBJ = "El crupier tiene blackjack."; }
    PINTA.blackjack(); }
  function pedir() { if (!mano || mano.fin) return; mano.yo.push(sacar()); if (total(mano.yo) > 21) { mano.fin = true; msgBJ = "Te pasaste. Pierdes."; } else if (total(mano.yo) === 21) return plantarse(); PINTA.blackjack(); }
  function doblar() { if (!mano || mano.fin || mano.yo.length !== 2 || !cobrar(mano.ap)) return; mano.ap *= 2; mano.yo.push(sacar()); if (total(mano.yo) > 21) { mano.fin = true; msgBJ = "Doblaste y te pasaste."; PINTA.blackjack(); } else plantarse(); }
  function plantarse() { if (!mano || mano.fin) return; while (total(mano.cr) < 17) mano.cr.push(sacar());
    const y = total(mano.yo), c = total(mano.cr); mano.fin = true;
    if (c > 21 || y > c) { pagar(mano.ap * 2); msgBJ = `<span style="color:#9fe07a">¡Ganas ${fmt(mano.ap)}!</span>`; } else if (y === c) { pagar(mano.ap); msgBJ = "Empate: te devuelven la apuesta."; } else msgBJ = "Gana la casa.";
    PINTA.blackjack(); }

  // ---------------------------------------------------------------- bar
  PINTA.bar = () => { $p.innerHTML = `<div style="color:#ffd84a;font-size:20px">🍸 BAR DEL CASINO</div>${plata()}
    ${boton("pisco", "Piscola · $4.500")}${boton("cafe", "Café · $2.200")}${boton("agua", "Agua mineral · $1.800")}${boton("calafate", "Sour de calafate · $5.900")}${pie}`; };
  const BAR = { pisco: [4500, "Una piscola. Ojo, no manejes después."], cafe: [2200, "Café de máquina, pero caliente."], agua: [1800, "Agua con gas."], calafate: [5900, "Sour de calafate: el que lo come vuelve a la Patagonia."] };

  // ---------------------------------------------------------------- controles del panel
  $p.addEventListener("mousedown", e => { e.stopPropagation();
    const ap = e.target.closest("[data-ap]")?.dataset.ap; if (ap) { apuesta = +ap; PINTA[juego](); return; }
    const op = e.target.closest("[data-op]")?.dataset.op; if (op) { elegida = op; PINTA.ruleta(); return; }
    const b = e.target.closest("[data-b]")?.dataset.b; if (!b) return;
    if (juego === "slot" && b === "girar") girarSlot();
    if (juego === "ruleta") { if (b === "girar") girarRuleta(); if (b === "menos") { pleno = (pleno + 36) % 37; elegida = "pleno"; PINTA.ruleta(); } if (b === "mas") { pleno = (pleno + 1) % 37; elegida = "pleno"; PINTA.ruleta(); } }
    if (juego === "blackjack") ({ repartir, pedir, plantarse, doblar })[b]?.();
    if (juego === "bar" && BAR[b]) { if (cobrar(BAR[b][0])) { if (window.SND) SND.caja(); if (b === "cafe" && window.TIENDA) TIENDA.cafe = 90; sub(BAR[b][1], 3); } }
  });
  addEventListener("keydown", e => {
    if (abierto()) { e.stopImmediatePropagation(); e.preventDefault();
      if (e.code === "Escape" || (e.code === "KeyE" && juego !== "blackjack")) { cerrar(); return; }
      if (e.code === "Space") { if (juego === "slot") girarSlot(); if (juego === "ruleta") girarRuleta(); if (juego === "blackjack") repartir(); }
      if (juego === "blackjack") { if (e.code === "Digit1") pedir(); if (e.code === "Digit2") plantarse(); if (e.code === "Digit3") doblar(); if (e.code === "KeyE") cerrar(); }
      return; }
    if (e.code !== "KeyE") return;
    if (C.dentro && C.cerca) { e.stopImmediatePropagation(); if (C.cerca.tipo === "salida") salir(); else abrir(C.cerca.tipo); return; }
    if (!C.dentro && !player.car && Math.hypot(player.x - ent.x, player.y - ent.z) < 4.5) { e.stopImmediatePropagation(); entrar(); }
  }, true);

  function entrar() {
    if (!window.VISTA3D) return; if (!view) setView(1);
    if (typeof cerrarMenu === "function") try { cerrarMenu(); } catch (e) {} // el menú de la gente de la calle no entra al casino
    C.dentro = true; C.x = 2.2; C.z = C.LZ / 2; C.a = 0; look.yaw = 0; look.pitch = 0;
    flash("CASINO DREAMS", "#c86bff"); sub("Bienvenido al Casino Dreams. Acércate a una máquina o mesa y aprieta <b>E</b>.", 4);
  }
  function salir() { C.dentro = false; cerrar(); player.x = ent.x + Math.cos(ent.a || 0) * -1.5; player.y = ent.z + Math.sin(ent.a || 0) * -1.5; look.yaw = player.a = (ent.a || 0) + Math.PI; flash("COSTANERA", "#ffd84a"); }
  C.salir = salir;

  // ---------------------------------------------------------------- moverse adentro (lo llama game.js cada frame si C.dentro)
  C.update = (dt) => {
    if (abierto()) { C.mov = false; return; }
    const f = (K("KeyW", "ArrowUp") ? 1 : 0) - (K("KeyS", "ArrowDown") ? 1 : 0), s = (K("KeyD", "ArrowRight") ? 1 : 0) - (K("KeyA", "ArrowLeft") ? 1 : 0);
    C.a = look.yaw; const sp = 3.2 * (window.TIENDA && TIENDA.cafe > 0 ? 1.3 : 1);
    let nx = C.x + (Math.cos(C.a) * f - Math.sin(C.a) * s) * sp * dt, nz = C.z + (Math.sin(C.a) * f + Math.cos(C.a) * s) * sp * dt;
    nx = Math.max(0.6, Math.min(C.LX - 0.6, nx)); nz = Math.max(0.6, Math.min(C.LZ - 0.6, nz));
    const choca = (x, z) => C.obst.some(([x0, z0, x1, z1]) => x > x0 - 0.3 && x < x1 + 0.3 && z > z0 - 0.3 && z < z1 + 0.3);
    if (!choca(nx, C.z)) C.x = nx; if (!choca(C.x, nz)) C.z = nz;
    C.mov = !!(f || s); if (C.mov) C.walk += dt * sp * 4.5;
    C.cerca = null; let bd = 1.6; for (const p of C.puntos) { const d = Math.hypot(p.x - C.x, p.z - C.z); if (d < bd) { bd = d; C.cerca = p; } }
    aviso(C.cerca ? (C.cerca.tipo === "salida" ? "Salir a la Costanera" : "Jugar · " + C.cerca.n) : "");
  };
  // afuera: aviso de entrada
  setInterval(() => { if (C.dentro) return; const ok = !player.car && Math.hypot(player.x - ent.x, player.y - ent.z) < 4.5; if (ok) aviso("Entrar al Casino Dreams"); else if ($av.innerHTML.includes("Casino Dreams")) aviso(""); }, 200);
})();
