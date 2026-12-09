// Marcas de derrape (frenazos, freno de mano y cruzadas) y carreras callejeras: un flaite se pone a tu lado y te reta.
// Marcas: window.MARCAS = { seg: Float32Array [x0,z0,x1,z1,ancho] * N, n, ver } (vista3d.js las dibuja; 2D aquí).
"use strict";
(() => {
  const N = 3000, seg = new Float32Array(N * 5);
  const MK = window.MARCAS = { seg, N, n: 0, ver: 0 };
  const prev = new Map(); // auto -> [[x,z] rueda izq, [x,z] rueda der] del frame anterior que dejó marca
  function marcar(c, dt) {
    const v = Math.hypot(c.vx, c.vy); if (v < 3) { prev.delete(c); return; }
    const fx = Math.cos(c.a), fy = Math.sin(c.a), sx = -fy, sy = fx;
    const lat = Math.abs(c.vx * sx + c.vy * sy), lon = c.vx * fx + c.vy * fy;
    const derrapa = lat > 2.6 || (c.frenando && lon > 7) || (c === player.car && K("Space") && v > 5);
    if (!derrapa || c.sunk) { prev.delete(c); return; }
    const ancho = (c.mod && c.mod.llanta) ? 0.3 : 0.24, bx = c.x - fx * 1.35, by = c.y - fy * 1.35; // ruedas traseras
    const ruedas = [[bx + sx * 0.78, by + sy * 0.78], [bx - sx * 0.78, by - sy * 0.78]];
    if (lat > 4) ruedas.push([c.x + fx * 1.35 + sx * 0.78, c.y + fy * 1.35 + sy * 0.78], [c.x + fx * 1.35 - sx * 0.78, c.y + fy * 1.35 - sy * 0.78]); // cruzado: las 4
    const pv = prev.get(c);
    if (pv) for (let i = 0; i < ruedas.length && i < pv.length; i++) {
      const [x0, z0] = pv[i], [x1, z1] = ruedas[i]; if (Math.hypot(x1 - x0, z1 - z0) > 6) continue;
      const k = (MK.n % N) * 5; seg[k] = x0; seg[k + 1] = z0; seg[k + 2] = x1; seg[k + 3] = z1; seg[k + 4] = ancho; MK.n++;
    }
    prev.set(c, ruedas); MK.ver++;
    if (c === player.car && window.SND && SND.chirrido) SND.chirrido(Math.min(1, lat / 8));
  }
  // 2D: se dibujan bajo los autos (se llama desde VIDA.draw2D, que corre después del mundo)
  function dibujar2D() {
    const n = Math.min(MK.n, N); if (!n) return;
    ctx.strokeStyle = "rgba(20,20,20,.55)"; ctx.lineCap = "round";
    for (let i = 0; i < n; i++) { const k = i * 5; ctx.lineWidth = seg[k + 4] * Z; ctx.beginPath(); ctx.moveTo(SX(seg[k]), SY(seg[k + 1])); ctx.lineTo(SX(seg[k + 2]), SY(seg[k + 3])); ctx.stroke(); }
  }

  // ---------------------------------------------------------------- carreras callejeras
  const R = window.CARRERA = { estado: null, rival: null, meta: null, apuesta: 0, t: 0 };
  let ofertaT = 20;
  R.ofrecer = (o) => ofrecer(o); R.aceptar = () => aceptar(); // para pruebas
  const $c = document.createElement("div");
  $c.style.cssText = "position:fixed;left:50%;top:26%;transform:translateX(-50%);z-index:6;font:900 64px 'Arial Black',Arial;color:#ffd84a;text-shadow:0 0 8px #000,3px 3px 0 #000;pointer-events:none;display:none";
  document.body.appendChild($c);
  function buscarRival() { // un flaite que va a tu lado, en tu misma dirección
    const c = player.car; if (!c || Math.hypot(c.vx, c.vy) > 14) return null;
    for (const o of cars) { if (!o.flaite || o.dead || o.stun > 0 || o.reclamo) continue;
      const dx = o.x - c.x, dy = o.y - c.y, d = Math.hypot(dx, dy); if (d > 13 || d < 2) continue;
      if (Math.cos(o.a - c.a) > 0.7) return o; }
    return null;
  }
  function ofrecer(o) {
    R.estado = "oferta"; R.rival = o; R.t = 9; R.apuesta = [5000, 10000, 20000][Math.random() * 3 | 0];
    o.stun = 10;
    sub(`<b>Flaite</b>: ¡Wena! ¿Echamos una carrerita? Por <b class="am">${fmt(R.apuesta)}</b>... <br><small><b>Y</b> aceptar · <b>N</b> pasar</small>`, 9);
  }
  function aceptar() {
    if (dinero < R.apuesta) { sub("<b>Flaite</b>: ¡Ni plata tenís, loco! Vuelve cuando tengai.", 3); terminar(); return; }
    const c = player.car, o = R.rival;
    // meta: un punto a 1-2 km por las calles, que el GPS te marca
    let meta = null; for (let k = 0; k < 40 && !meta; k++) { const i = Math.random() * GN.length | 0, d = Math.hypot(GN[i][0] - c.x, GN[i][1] - c.y); if (d > 900 && d < 1900 && OUT[i].length) meta = { x: GN[i][0], z: GN[i][1] }; }
    if (!meta || !window.GPS || !GPS.calc) { terminar(); return; }
    const ruta = GPS.calc(o.x, o.y, meta.x, meta.z); if (!ruta) { terminar(); return; }
    R.meta = meta; R.ruta = ruta.pts; R.ri = 1; R.estado = "cuenta"; R.t = 3.5; R.v = 0;
    o.carrera = true; o.vx = o.vy = 0; o.stun = 0;
    GPS.ir(meta.x, meta.z, "META de la carrera");
    sub(`Carrera por <b class="am">${fmt(R.apuesta)}</b>. Sigue el GPS hasta la meta.`, 3);
  }
  function terminar(msg) { if (R.rival) { R.rival.carrera = false; R.rival.stun = 0.5; } if (msg) sub(msg, 4); R.estado = null; R.rival = null; $c.style.display = "none"; if (R.meta && window.GPS) GPS.quitar(); R.meta = null; ofertaT = 45; }
  // el rival sigue la ruta (lo llama updateNPC de game.js cuando c.carrera)
  R.mover = (o, dt) => {
    if (R.estado === "cuenta") { o.vx = o.vy = 0; return; }
    if (R.estado !== "corre") return;
    const P = R.ruta; if (R.ri >= P.length) return;
    const [tx, tz] = P[R.ri], dx = tx - o.x, dz = tz - o.y, d = Math.hypot(dx, dz);
    if (d < 6) { R.ri++; return; }
    let a = Math.atan2(dz, dx), da = Math.atan2(Math.sin(a - o.a), Math.cos(a - o.a));
    const curva = R.ri + 1 < P.length ? Math.abs(Math.atan2(Math.sin(Math.atan2(P[R.ri + 1][1] - tz, P[R.ri + 1][0] - tx) - a), Math.cos(Math.atan2(P[R.ri + 1][1] - tz, P[R.ri + 1][0] - tx) - a))) : 0;
    const vmax = d < 30 && curva > 0.6 ? 11 : 27 + (o.mod && o.mod.motor || 0) * 2; // frena antes de doblar
    R.v += Math.max(-14, Math.min(7, (vmax - R.v) * 2)) * dt;
    o.a += Math.max(-2.2 * dt, Math.min(2.2 * dt, da)); o.vx = Math.cos(o.a) * R.v; o.vy = Math.sin(o.a) * R.v; o.x += o.vx * dt; o.y += o.vy * dt;
    o.steerVis = Math.max(-1, Math.min(1, da * 3)); o.frenando = R.v > vmax + 2;
    const h = collideWorld(o.x, o.y, 1.0); if (h) { o.x += h[0]; o.y += h[1]; R.v *= 0.6; }
    for (const q of cars) { if (q === o || q.sunk) continue; const ex = o.x - q.x, ey = o.y - q.y, e = Math.hypot(ex, ey); // choca con los demás autos (y contigo)
      if (e < 3.4 && e > 0.01) { const p = 3.4 - e; o.x += ex / e * p * 0.6; o.y += ey / e * p * 0.6; if (q.npc) { q.stun = Math.max(q.stun || 0, 1); q.x -= ex / e * p * 0.4; q.y -= ey / e * p * 0.4; } else { q.vx -= ex / e * R.v * 0.2; q.vy -= ey / e * R.v * 0.2; }
        if (R.v > 8 && window.SND) SND.choque(R.v); R.v *= 0.55; } }
  };
  addEventListener("keydown", e => {
    if (R.estado !== "oferta") return;
    if (e.code === "KeyY") { e.stopImmediatePropagation(); aceptar(); }
    if (e.code === "KeyN") { e.stopImmediatePropagation(); terminar("<b>Flaite</b>: ¡Gallina! Jajaja."); }
  }, true);

  // ---------------------------------------------------------------- bucle (enganchado a VIDA.update / VIDA.draw2D)
  function update(dt) {
    for (const c of cars) if (c === player.car || c.flaite || c.persigue) marcar(c, dt);
    if (R.estado === "oferta") { R.t -= dt; if (R.t <= 0 || !player.car || !R.rival || R.rival.dead) terminar(); return; }
    if (R.estado === "cuenta") { R.t -= dt; $c.style.display = "block"; $c.textContent = R.t > 0.5 ? Math.ceil(R.t - 0.5) : "¡YA!";
      if (R.t <= 0.5) { R.estado = "corre"; dinero -= R.apuesta; guardar(); setTimeout(() => { if (R.estado !== "cuenta") $c.style.display = "none"; }, 800); }
      return; }
    if (R.estado === "corre") {
      const c = player.car, o = R.rival;
      if (!c || !o || o.dead) { terminar(o && o.dead ? "Le reventaste el auto al rival. Nadie gana, nadie paga." : "Te bajaste del auto: pierdes la carrera."); return; }
      if (Math.hypot(c.x - R.meta.x, c.y - R.meta.z) < 22) { dinero += R.apuesta * 2; guardar(); if (window.SND) SND.caja(); flash("¡GANASTE LA CARRERA!", "#9fe07a"); terminar(`<b>Flaite</b>: ¡Ya, ya, ganaste! Toma tus ${fmt(R.apuesta)}, choro.`); return; }
      if (Math.hypot(o.x - R.meta.x, o.y - R.meta.z) < 22 || R.ri >= R.ruta.length) { flash("PERDISTE LA CARRERA", "#ff4a3a"); terminar(`<b>Flaite</b>: ¡Jajaja, te gané, perkin! Me debíai ${fmt(R.apuesta)}.`); return; }
      return;
    }
    ofertaT -= dt; if (ofertaT <= 0) { ofertaT = 3; const o = buscarRival(); if (o) ofrecer(o); }
  }
  if (window.VIDA) { const u = VIDA.update, d2 = VIDA.draw2D; VIDA.update = (dt) => { u(dt); update(dt); }; VIDA.draw2D = () => { dibujar2D(); d2(); }; }
})();
