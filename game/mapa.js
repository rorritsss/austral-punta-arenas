// Mapa grande con zoom/arrastre y GPS con ruta por las calles (reemplaza el drawMapa simple de game.js).
// M abre/cierra · rueda = zoom · arrastrar = mover · clic = marcar destino (GPS) · clic derecho = quitar destino.
"use strict";
(() => {
  const $m = document.getElementById("mapa"), g = $m.getContext("2d");
  let zm = 1, cx = 0, cz = 0, seguir = true;           // zoom y centro (mundo)
  let destino = null, ruta = null, rutaT = 0, rutaDe = null; // GPS
  window.GPS = { get destino() { return destino; }, get ruta() { return ruta; }, ir(x, z, nombre) { destino = { x, z, n: nombre || "" }; rutaT = 0; }, quitar() { destino = null; ruta = null; }, calc: (...a) => calcRuta(...a) };

  // --- ruta más corta por el grafo de calles (Dijkstra con montículo; respeta el sentido de las calles)
  function calcRuta(x0, z0, x1, z1) {
    const a = nearestNode(x0, z0, 800), b = nearestNode(x1, z1, 800); if (a < 0 || b < 0) return null;
    const N = GN.length, dist = new Float64Array(N).fill(1e12), prev = new Int32Array(N).fill(-1), heap = [[0, a]]; dist[a] = 0;
    const push = (e) => { heap.push(e); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let s = i, c = 2 * i + 1; if (c < heap.length && heap[c][0] < heap[s][0]) s = c; if (c + 1 < heap.length && heap[c + 1][0] < heap[s][0]) s = c + 1; if (s === i) break; [heap[s], heap[i]] = [heap[i], heap[s]]; i = s; } } return t; };
    while (heap.length) { const [d, u] = pop(); if (u === b) break; if (d > dist[u]) continue;
      for (const v of OUT[u]) { const nd = d + Math.hypot(GN[v][0] - GN[u][0], GN[v][1] - GN[u][1]); if (nd < dist[v]) { dist[v] = nd; prev[v] = u; push([nd, v]); } } }
    if (prev[b] < 0 && a !== b) return null;
    const pts = [[x1, z1]]; for (let u = b; u >= 0; u = prev[u]) pts.push(GN[u]); pts.push([x0, z0]); pts.reverse();
    return { pts, largo: dist[b] };
  }
  function objetivoActual() { // destino manual o, si hay viaje en curso, su punto A/B
    if (destino) return destino;
    const o = window.objetivoViaje && window.objetivoViaje(); return o ? { x: o.x, z: o.y, n: o.tipo === "A" ? "Recoger pasajero" : "Destino del viaje", viaje: true } : null;
  }
  function actualizarRuta(dt) {
    const o = objetivoActual(), f = player.car || player;
    if (!o) { ruta = null; return; }
    if (Math.hypot(o.x - f.x, o.z - f.y) < 18 && !o.viaje) { destino = null; ruta = null; flash("LLEGASTE", "#c86bff"); return; }
    rutaT -= dt;
    // recorta lo ya recorrido: busca el tramo más cercano (entre los primeros 40) y borra todo lo anterior
    let lejos = true;
    if (ruta && ruta.pts.length > 1) { let mejor = -1, md = 1e9, mq = null;
      for (let i = 1; i < Math.min(ruta.pts.length, 40); i++) { const a = ruta.pts[i - 1], b = ruta.pts[i], q = nearestOnSeg(f.x, f.y, a[0], a[1], b[0], b[1]), d = Math.hypot(q[0] - f.x, q[1] - f.y); if (d < md) { md = d; mejor = i; mq = q; } }
      if (md < 40) { lejos = false; ruta.pts.splice(0, mejor - 1); ruta.pts[0] = [mq[0], mq[1]]; } }
    if (!ruta || rutaT <= 0 && lejos || !rutaDe || rutaDe.x !== o.x || rutaDe.z !== o.z) { ruta = calcRuta(f.x, f.y, o.x, o.z); rutaT = 3; rutaDe = { x: o.x, z: o.z }; }
    if (ruta) { if (Math.hypot(ruta.pts[0][0] - f.x, ruta.pts[0][1] - f.y) > 40) ruta.pts.unshift([f.x, f.y]); let L = Math.hypot(ruta.pts[0][0] - f.x, ruta.pts[0][1] - f.y); for (let i = 1; i < ruta.pts.length; i++) L += Math.hypot(ruta.pts[i][0] - ruta.pts[i - 1][0], ruta.pts[i][1] - ruta.pts[i - 1][1]); ruta.largo = L; }
  }

  // --- dibujo del mapa grande
  const tmp = [];
  function dibujar() {
    const W = innerWidth, H = innerHeight; if ($m.width !== W || $m.height !== H) { $m.width = W; $m.height = H; }
    const f = player.car || player, ang = player.car ? player.car.a : player.a;
    if (seguir) { cx = f.x; cz = f.y; }
    const k0 = Math.min(W / (BX1 - BX0), H / (BY1 - BY0)) * 0.96, k = k0 * zm;
    if (zm <= 1.001) { cx = (BX0 + BX1) / 2; cz = (BY0 + BY1) / 2; }
    const X = (x) => W / 2 + (x - cx) * k, Y = (z) => H / 2 + (z - cz) * k;
    window.__mapaT = { ox: X(BX0), oy: Y(BY0), k };
    g.fillStyle = "#0e1114"; g.fillRect(0, 0, W, H);
    if (mapaBase) { g.imageSmoothingEnabled = true; g.drawImage(mapaBase, X(BX0), Y(BY0), (BX1 - BX0) * k, (BY1 - BY0) * k); }
    g.lineCap = "round"; g.lineJoin = "round";
    const x0 = cx - W / 2 / k, x1 = cx + W / 2 / k, z0 = cz - H / 2 / k, z1 = cz + H / 2 / k;
    if (zm > 2.2) { // calles nítidas al acercarse
      gQuery(roadGrid, roadSt, x0, z0, x1, z1, tmp);
      for (const pasada of [0, 1]) for (const i of tmp) { const r = roads[i]; if (!r.d) continue; const gr = r.w >= 11;
        g.beginPath(); r.p.forEach(([x, z], j) => j ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z)));
        if (!pasada) { g.strokeStyle = "#2a2d31"; g.lineWidth = Math.max(2, r.w * k) + 2; } else { g.strokeStyle = gr ? "#e6c765" : "#f1f1ee"; g.lineWidth = Math.max(1.5, r.w * k * 0.85); }
        g.stroke(); }
      if (zm > 4.5) { // nombres de calles
        g.font = "bold 11px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; const puestos = [];
        for (const i of tmp) { const r = roads[i]; if (!r.d || !r.n || r.p.length < 2) continue; const m = r.p.length >> 1, a = r.p[m - 1] || r.p[0], b = r.p[m];
          const sx = X((a[0] + b[0]) / 2), sy = Y((a[1] + b[1]) / 2); if (sx < 40 || sy < 40 || sx > W - 40 || sy > H - 40) continue;
          if (puestos.some(q => Math.abs(q[0] - sx) < 90 && Math.abs(q[1] - sy) < 16 || q[2] === r.n && Math.hypot(q[0] - sx, q[1] - sy) < 260)) continue; puestos.push([sx, sy, r.n]);
          let an = Math.atan2(b[1] - a[1], b[0] - a[0]); if (an > Math.PI / 2 || an < -Math.PI / 2) an += Math.PI;
          g.save(); g.translate(sx, sy); g.rotate(an); g.lineWidth = 3; g.strokeStyle = "#fff"; g.strokeText(r.n, 0, 0); g.fillStyle = "#333"; g.fillText(r.n, 0, 0); g.restore(); } }
    }
    // barrios y lugares
    g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `italic ${zm > 3 ? 14 : 11}px Arial`; const usados = [];
    for (const b of barrios) { if (zm < 3 && /Condominio|Loteo|Etapa|Poblaci|Portal|Valle .* \d/.test(b.n)) continue; const sx = X(b.x), sy = Y(b.y); if (sx < 0 || sy < 0 || sx > W || sy > H) continue;
      const w = g.measureText(b.n).width / 2 + 4; if (usados.some(u => Math.abs(u[0] - sx) < u[2] + w && Math.abs(u[1] - sy) < 15)) continue; usados.push([sx, sy, w]);
      g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,.55)"; g.strokeText(b.n, sx, sy); g.fillStyle = "rgba(255,255,255,.8)"; g.fillText(b.n, sx, sy); }
    for (const p of pois) { const top = POI_TOP.has(p.c); if (!top && zm < 4) continue; const sx = X(p.x), sy = Y(p.y); if (sx < 0 || sy < 0 || sx > W || sy > H) continue;
      g.font = `${top ? 17 : 13}px "Segoe UI Emoji",sans-serif`; g.fillText(POI_ICON[p.c] || "•", sx, sy);
      if (zm > (top ? 2.5 : 6)) { g.font = "bold 11px Arial"; g.lineWidth = 3; g.strokeStyle = "#000"; g.strokeText(p.n, sx, sy + 15); g.fillStyle = top ? "#ffd84a" : "#fff"; g.fillText(p.n, sx, sy + 15); } }
    // ruta GPS y destino
    if (ruta) { g.beginPath(); ruta.pts.forEach(([x, z], i) => i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z))); g.strokeStyle = "#1a0f24"; g.lineWidth = 8; g.stroke(); g.strokeStyle = "#c86bff"; g.lineWidth = 5; g.stroke(); }
    const o = objetivoActual();
    if (o) { const sx = X(o.x), sy = Y(o.z); g.fillStyle = "#c86bff"; g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(sx, sy - 12, 8, Math.PI, 0); g.lineTo(sx, sy); g.closePath(); g.fill(); g.stroke(); }
    // jugador
    g.save(); g.translate(X(f.x), Y(f.y)); g.rotate(ang); g.beginPath(); g.moveTo(14, 0); g.lineTo(-9, -9); g.lineTo(-4, 0); g.lineTo(-9, 9); g.closePath();
    g.fillStyle = "#ff3b3b"; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke(); g.restore();
    // cabecera
    g.textAlign = "left"; g.font = "bold 20px Arial Black, Arial"; g.fillStyle = "#ffd84a"; g.lineWidth = 4; g.strokeStyle = "#000";
    g.strokeText("PUNTA ARENAS", 20, 28); g.fillText("PUNTA ARENAS", 20, 28);
    g.font = "13px Arial"; g.fillStyle = "#fff"; const ay = "Rueda: zoom · Arrastrar: mover · Clic: marcar destino (GPS) · Clic derecho: quitar destino · Espacio: centrar en mí · M: cerrar";
    g.strokeText(ay, 20, 52); g.fillText(ay, 20, 52);
    if (o && ruta) { const t = `GPS → ${o.n || "destino"} · ${(ruta.largo / 1000).toFixed(1)} km`; g.font = "bold 15px Arial"; g.fillStyle = "#e0b0ff"; g.strokeText(t, 20, 76); g.fillText(t, 20, 76); }
  }
  drawMapa = dibujar; // reemplaza la función de game.js (la llama el bucle cuando el mapa está abierto)

  // --- controles del mapa
  let arr = null, movido = false;
  const aMundo = (px, py) => { const t = window.__mapaT; return [BX0 + (px - t.ox) / t.k, BY0 + (py - t.oy) / t.k]; };
  $m.addEventListener("wheel", e => { e.preventDefault(); const [wx, wz] = aMundo(e.clientX, e.clientY), z2 = Math.max(1, Math.min(14, zm * (e.deltaY < 0 ? 1.25 : 0.8)));
    if (z2 === zm) return; seguir = false; const r = zm / z2; cx = wx + (cx - wx) * r; cz = wz + (cz - wz) * r; zm = z2; }, { passive: false });
  $m.addEventListener("mousedown", e => { if (e.button === 0) { arr = [e.clientX, e.clientY]; movido = false; } });
  addEventListener("mousemove", e => { if (!arr || !mapaOn) return; const dx = e.clientX - arr[0], dy = e.clientY - arr[1]; if (!movido && Math.hypot(dx, dy) < 6) return; movido = true; seguir = false;
    const k = window.__mapaT.k; cx -= dx / k; cz -= dy / k; arr = [e.clientX, e.clientY]; });
  addEventListener("mouseup", e => { if (!arr) return; arr = null; if (movido || !mapaOn || e.button !== 0) return;
    const [x, z] = aMundo(e.clientX, e.clientY); let nombre = ""; let bd = 60 / window.__mapaT.k * 0.3 + 25;
    for (const p of pois) { const d = Math.hypot(p.x - x, p.y - z); if (d < bd) { bd = d; nombre = p.n; } }
    window.GPS.ir(x, z, nombre || currentStreet(x, z) || "punto marcado"); flash("GPS: " + (nombre || "DESTINO MARCADO").toUpperCase(), "#c86bff"); });
  $m.addEventListener("contextmenu", e => { e.preventDefault(); e.stopPropagation(); window.GPS.quitar(); });
  addEventListener("keydown", e => { if (!mapaOn) return; if (e.code === "Space") { seguir = true; if (zm < 3) zm = 5; e.stopImmediatePropagation(); e.preventDefault(); }
    if (e.code === "NumpadAdd" || e.code === "Equal") zm = Math.min(14, zm * 1.3); if (e.code === "NumpadSubtract" || e.code === "Minus") zm = Math.max(1, zm / 1.3); }, true);

  // --- minimapa: ruta y destino; HUD: distancia
  if (window.VIDA) {
    const u = VIDA.update, mi = VIDA.mini, h = VIDA.hud;
    VIDA.update = (dt) => { u(dt); actualizarRuta(dt); };
    VIDA.mini = (px, py) => { const S = 0.14, R = 110;
      if (ruta) { mctx.save(); mctx.beginPath(); mctx.arc(R, R, R - 3, 0, Math.PI * 2); mctx.clip(); mctx.beginPath(); mctx.moveTo(R, R); ruta.pts.forEach(([x, z], i) => { const sx = (x - px) * S + R, sy = (z - py) * S + R; mctx.lineTo(sx, sy); }); mctx.strokeStyle = "#c86bff"; mctx.lineWidth = 4; mctx.lineCap = "round"; mctx.lineJoin = "round"; mctx.stroke(); mctx.restore(); }
      mi(px, py);
      if (destino) { let x = (destino.x - px) * S, y = (destino.z - py) * S; const d = Math.hypot(x, y); if (d > R - 8) { x = x / d * (R - 8); y = y / d * (R - 8); }
        mctx.fillStyle = "#c86bff"; mctx.strokeStyle = "#fff"; mctx.lineWidth = 2; mctx.beginPath(); mctx.arc(R + x, R + y, 6, 0, 7); mctx.fill(); mctx.stroke(); } };
    VIDA.hud = () => h() + (ruta && objetivoActual() ? `<span style="color:#e0b0ff">GPS: ${ruta.largo >= 1000 ? (ruta.largo / 1000).toFixed(1) + " km" : Math.round(ruta.largo / 10) * 10 + " m"}</span><br>` : "");
  }
})();
