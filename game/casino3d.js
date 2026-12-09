// Interior del Casino Dreams Punta Arenas (escena 3D aparte; la carga vista3d.js la primera vez que entras).
// Basado en lo publicado del casino: sala de juego con cientos de tragamonedas en hileras, ~20 mesas (ruleta, blackjack,
// póker), bar, caja, alfombra estampada oscura, cielo raso negro con focos y lámparas, luces LED moradas en los muros.
// Escala reducida para el juego: sala de 56 × 36 m. Coordenadas locales: x = largo (salida en x = 0), z = ancho.
export function crear({ THREE, makeHuman }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#07050a");
  scene.fog = new THREE.Fog("#0b0710", 30, 75);
  const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 200);
  const LX = 56, LZ = 36;
  const obst = [], puntos = []; // obstáculos [x0,z0,x1,z1] y lugares para jugar {tipo, x, z, n}
  const cv = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const add = (geo, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };

  // ---------------------------------------------------------------- luces
  scene.add(new THREE.HemisphereLight("#6a4a8a", "#1a0f14", 0.9));
  scene.add(new THREE.AmbientLight("#ffffff", 0.25));
  for (const [x, z, c] of [[12, 9, "#ffcf8a"], [12, 27, "#ffcf8a"], [30, 18, "#ffd9a0"], [46, 9, "#c08aff"], [46, 27, "#c08aff"]]) {
    const l = new THREE.PointLight(c, 60, 30, 1.6); l.position.set(x, 5.5, z); scene.add(l); }

  // ---------------------------------------------------------------- piso, muros, cielo raso
  const alfombra = cv(256, 256, (g) => { g.fillStyle = "#2a0d1e"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 64 + 32, y = j * 64 + 32; // medallones dorados y morados
      g.strokeStyle = "#b8862e"; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 20, 0, 7); g.stroke();
      g.fillStyle = "#4a1a5a"; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); g.lineTo(x + Math.cos(a + 0.39) * 6, y + Math.sin(a + 0.39) * 6); } g.fill();
      g.fillStyle = "#c9302c"; g.fillRect(x + 28, y - 2, 8, 4); g.fillRect(x - 2, y + 28, 4, 8); } });
  alfombra.wrapS = alfombra.wrapT = THREE.RepeatWrapping; alfombra.repeat.set(LX / 4, LZ / 4);
  const piso = add(new THREE.PlaneGeometry(LX, LZ).rotateX(-Math.PI / 2), std({ map: alfombra, roughness: 0.95 }), LX / 2, 0, LZ / 2);
  const techo = add(new THREE.PlaneGeometry(LX, LZ).rotateX(Math.PI / 2), std({ color: "#0c0a10", roughness: 0.9 }), LX / 2, 6, LZ / 2);
  const muroM = std({ color: "#1d1420", roughness: 0.6 }), paneles = cv(256, 128, (g) => { g.fillStyle = "#24182a"; g.fillRect(0, 0, 256, 128); g.strokeStyle = "#3a2840"; g.lineWidth = 4; for (let i = 0; i < 4; i++) g.strokeRect(i * 64 + 6, 10, 52, 108); });
  paneles.wrapS = THREE.RepeatWrapping; paneles.repeat.set(10, 1);
  const muroP = std({ map: paneles, roughness: 0.6 });
  for (const [w, x, z, ry] of [[LX, LX / 2, 0, 0], [LX, LX / 2, LZ, Math.PI], [LZ, 0, LZ / 2, Math.PI / 2], [LZ, LX, LZ / 2, -Math.PI / 2]]) {
    add(new THREE.PlaneGeometry(w, 6), muroP, x, 3, z, ry);
    // franja LED morada arriba y zócalo dorado
    add(new THREE.PlaneGeometry(w, 0.12), std({ color: "#b04aff", emissive: "#b04aff", emissiveIntensity: 2.2 }), x + Math.sin(ry) * 0.02, 5.4, z + Math.cos(ry) * 0.02, ry);
    add(new THREE.PlaneGeometry(w, 0.25), std({ color: "#8a6a2a", metalness: 0.8, roughness: 0.3 }), x + Math.sin(ry) * 0.02, 0.125, z + Math.cos(ry) * 0.02, ry);
  }
  // focos del cielo raso (instanciados)
  { const g = new THREE.CircleGeometry(0.18, 12).rotateX(Math.PI / 2), m = new THREE.MeshBasicMaterial({ color: "#fff3d6" });
    const n = Math.floor(LX / 3) * Math.floor(LZ / 3), im = new THREE.InstancedMesh(g, m, n), M4 = new THREE.Matrix4(); let k = 0;
    for (let x = 1.5; x < LX; x += 3) for (let z = 1.5; z < LZ; z += 3) { if (k >= n) break; M4.makeTranslation(x, 5.98, z); im.setMatrixAt(k++, M4); } im.count = k; scene.add(im); }
  // lámparas colgantes (racimos de esferas luminosas)
  for (const [x, z] of [[14, 18], [30, 18], [44, 18]]) {
    const gm = std({ color: "#fff1c8", emissive: "#ffd98a", emissiveIntensity: 2 });
    add(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 4), std({ color: "#888" }), x, 5.4, z);
    for (let i = 0; i < 18; i++) { const a = i * 2.4, r = 0.3 + (i % 3) * 0.35; add(new THREE.SphereGeometry(0.11, 8, 6), gm, x + Math.cos(a) * r, 4.5 - (i % 4) * 0.22, z + Math.sin(a) * r); }
  }

  // ---------------------------------------------------------------- tragamonedas (hileras con taburete)
  const SIMB = ["🍒", "🍋", "🔔", "⭐", "🐧", "🦀", "7", "💎"];
  const pantallas = [0, 1, 2, 3, 4, 5].map(v => cv(128, 160, (g) => {
    const bg = ["#1a0b3a", "#0b2a3a", "#3a0b1a", "#0b3a1a", "#2a1a0b", "#1a1a1a"][v];
    g.fillStyle = bg; g.fillRect(0, 0, 128, 160);
    g.fillStyle = ["#ff3bd6", "#3bd6ff", "#ffd83b", "#3bff7a", "#ff8a3b", "#c03bff"][v]; g.font = "bold 20px Arial"; g.textAlign = "center";
    g.fillText(["MEGA ⭐", "PINGÜINO", "FORTUNA", "DRAGÓN", "CENTOLLA", "DIAMANTE"][v], 64, 26);
    g.fillStyle = "#f4f4f4"; g.fillRect(10, 42, 108, 64);
    g.font = "30px 'Segoe UI Emoji',sans-serif"; for (let i = 0; i < 3; i++) g.fillText(SIMB[(v * 3 + i * 5) % 8], 28 + i * 36, 86);
    g.fillStyle = "#ffd84a"; g.font = "bold 16px Arial"; g.fillText("$ " + (100000 + v * 73000).toLocaleString("es-CL"), 64, 132); }));
  const cuerpoM = std({ color: "#1b1b22", metalness: 0.6, roughness: 0.35 }), cromo = std({ color: "#c8c8c8", metalness: 1, roughness: 0.2 });
  const topes = ["#ff3bd6", "#3bd6ff", "#ffd83b", "#3bff7a", "#ff8a3b", "#c03bff"].map(c => std({ color: c, emissive: c, emissiveIntensity: 1.6 }));
  const scrM = pantallas.map(t => std({ map: t, emissiveMap: t, emissive: "#ffffff", emissiveIntensity: 0.9 }));
  const tabM = std({ color: "#5a1020", roughness: 0.6 });
  const maquinas = [];
  const maquina = (x, z, ry, v) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.75, 0.7), cuerpoM); b.position.y = 0.875; g.add(b);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.75), scrM[v]); s.position.set(0, 1.25, 0.352); g.add(s);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.28, 0.6), topes[v]); t.position.set(0, 1.92, 0); g.add(t);
    const bd = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.35), cromo); bd.position.set(0, 0.82, 0.5); g.add(bd);
    const ta = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.7, 12), tabM); ta.position.set(0, 0.35, 1.05); g.add(ta);
    maquinas.push({ s, v, t });
    const fx = Math.sin(ry), fz = Math.cos(ry);
    puntos.push({ tipo: "slot", x: x + fx * 1.1, z: z + fz * 1.1, mx: x, mz: z, n: "Tragamonedas" });
  };
  // bloques de máquinas espalda con espalda (zona izquierda y derecha de la sala)
  for (const z0 of [5, 13, 23, 31]) for (let i = 0; i < 9; i++) {
    const x = 6 + i * 0.8 + (i > 4 ? 1.2 : 0);
    maquina(x, z0 - 0.4, Math.PI, (i + z0) % 6); maquina(x, z0 + 0.4, 0, (i * 2 + z0) % 6);
    if (i === 0) obst.push([5.5, z0 - 0.9, 6 + 8 * 0.8 + 1.7, z0 + 0.9]);
  }
  for (const x0 of [44, 50]) for (let i = 0; i < 7; i++) { const z = 9 + i * 0.8 + (i > 3 ? 4 : 0);
    maquina(x0 - 0.4, z, -Math.PI / 2, (i + x0) % 6); maquina(x0 + 0.4, z, Math.PI / 2, (i * 3) % 6);
    maquina(x0 - 0.4, LZ - z, -Math.PI / 2, (i + 2) % 6); maquina(x0 + 0.4, LZ - z, Math.PI / 2, (i + 4) % 6); }
  for (const x0 of [44, 50]) { obst.push([x0 - 0.9, 8.5, x0 + 0.9, 17.2]); obst.push([x0 - 0.9, LZ - 17.2, x0 + 0.9, LZ - 8.5]); }

  // ---------------------------------------------------------------- mesas
  const pano = std({ color: "#0d5a32", roughness: 0.95 }), madera = std({ color: "#4a2412", roughness: 0.5 }), oro = std({ color: "#c9a03a", metalness: 1, roughness: 0.3 });
  const mirar = (h, tx, tz) => { h.rotation.y = -Math.atan2(tz - h.position.z, tx - h.position.x); return h; }; // makeHuman mira hacia +x
  const crupier = (x, z, ry) => { const h = makeHuman({ jacket: "#f2f2f2", pants: "#111", hair: "#1a120c", skin: "#d2a27c", scarf: "#111" }); h.position.set(x, 0, z); scene.add(h); return h; };
  const jugador = (x, z, ry, sentado) => { const h = makeHuman({ jacket: ["#3a2a4a", "#2a3a5a", "#5a2a2a", "#2a2a2a", "#4a4a3a"][Math.random() * 5 | 0], pants: "#222", hair: ["#2a1d14", "#888", "#111", "#5a3a20"][Math.random() * 4 | 0], skin: ["#e0b090", "#c99572", "#a8785a"][Math.random() * 3 | 0] });
    h.position.set(x, sentado ? -0.3 : 0, z); scene.add(h); return h; };
  // ruleta: mesa ovalada con rueda que gira
  const ruedas = [];
  const ruedaTex = cv(256, 256, (g) => { const n = 37, R = 128; for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(R, R); g.arc(R, R, R, i / n * 6.283, (i + 1) / n * 6.283); g.fillStyle = i === 0 ? "#0d7a3a" : i % 2 ? "#c81e1e" : "#111"; g.fill(); }
    g.fillStyle = "#5a3418"; g.beginPath(); g.arc(R, R, R * 0.55, 0, 7); g.fill(); g.fillStyle = "#c9a03a"; g.beginPath(); g.arc(R, R, R * 0.12, 0, 7); g.fill(); });
  const tapete = cv(256, 128, (g) => { g.fillStyle = "#0d5a32"; g.fillRect(0, 0, 256, 128); g.strokeStyle = "#e8e0c0"; g.lineWidth = 2;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) { const n = i * 3 + 3 - j; g.fillStyle = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36].includes(n) ? "#b01818" : "#111"; g.fillRect(40 + i * 17, 10 + j * 26, 16, 25); }
    g.fillStyle = "#0d7a3a"; g.fillRect(20, 10, 19, 77); g.strokeRect(20, 10, 225, 77); });
  const ruleta = (x, z) => {
    add(new THREE.BoxGeometry(4.2, 0.9, 1.9), madera, x, 0.45, z);
    add(new THREE.PlaneGeometry(4.0, 1.7).rotateX(-Math.PI / 2), std({ map: tapete, roughness: 0.95 }), x + 0.4, 0.905, z);
    add(new THREE.CylinderGeometry(0.85, 0.9, 0.2, 32), madera, x - 1.9, 0.95, z);
    const r = add(new THREE.CylinderGeometry(0.75, 0.75, 0.05, 37), [std({ map: ruedaTex }), std({ map: ruedaTex }), std({ color: "#5a3418" })], x - 1.9, 1.07, z);
    r.material = [std({ color: "#5a3418" }), std({ map: ruedaTex, roughness: 0.4 }), std({ color: "#5a3418" })]; ruedas.push(r);
    mirar(crupier(x - 1.9, z - 1.4), x - 1.9, z);
    for (let i = 0; i < 3; i++) if (Math.random() < 0.8) mirar(jugador(x - 0.6 + i * 1.1, z + 1.35), x - 0.6 + i * 1.1, z);
    obst.push([x - 2.9, z - 1.1, x + 2.2, z + 1.1]);
    puntos.push({ tipo: "ruleta", x: x + 0.4, z: z + 1.9, n: "Ruleta" });
  };
  // blackjack: media luna con 6 puestos
  const bjTex = cv(256, 128, (g) => { g.fillStyle = "#0d5a32"; g.fillRect(0, 0, 256, 128); g.strokeStyle = "#e8d8a0"; g.lineWidth = 3; g.beginPath(); g.arc(128, 0, 100, 0.25, Math.PI - 0.25); g.stroke();
    g.fillStyle = "#e8d8a0"; g.font = "bold 13px Georgia"; g.textAlign = "center"; g.fillText("BLACKJACK PAGA 3 A 2", 128, 60); g.font = "10px Georgia"; g.fillText("El crupier se planta en 17", 128, 76); });
  const blackjack = (x, z) => {
    const mesa = add(new THREE.CylinderGeometry(1.5, 1.5, 0.9, 24, 1, false, 0, Math.PI), madera, x, 0.45, z, -Math.PI / 2);
    const tp = add(new THREE.CircleGeometry(1.45, 24, 0, Math.PI).rotateX(-Math.PI / 2), std({ map: bjTex }), x, 0.905, z, -Math.PI / 2);
    mirar(crupier(x, z - 0.3), x, z + 1);
    for (let i = 0; i < 4; i++) { const a = 0.4 + i * 0.75; if (Math.random() < 0.6) mirar(jugador(x + Math.cos(a) * 1.9, z + Math.sin(a) * 1.9), x, z); }
    obst.push([x - 1.6, z - 0.6, x + 1.6, z + 1.6]);
    puntos.push({ tipo: "blackjack", x, z: z + 2.2, n: "Blackjack" });
  };
  ruleta(24, 10); ruleta(24, 26); blackjack(33, 9); blackjack(33, 25); blackjack(38.5, 17);
  // póker (decorativa)
  { const x = 20, z = 18; add(new THREE.CylinderGeometry(1.3, 1.3, 0.85, 24), madera, x, 0.42, z); add(new THREE.CircleGeometry(1.15, 24).rotateX(-Math.PI / 2), pano, x, 0.86, z);
    mirar(crupier(x, z - 1.7), x, z); for (let i = 1; i < 6; i++) { const a = i * 1.05; mirar(jugador(x + Math.sin(a) * 1.75, z - Math.cos(a) * 1.75), x, z); } obst.push([x - 1.4, z - 1.4, x + 1.4, z + 1.4]); }

  // ---------------------------------------------------------------- bar y caja
  add(new THREE.BoxGeometry(1, 1.1, 10), std({ color: "#1a1012", roughness: 0.3, metalness: 0.4 }), LX - 3, 0.55, LZ / 2);
  add(new THREE.BoxGeometry(1.1, 0.06, 10.1), oro, LX - 3, 1.12, LZ / 2);
  add(new THREE.PlaneGeometry(10, 2.2), std({ color: "#2a1a10", emissive: "#ffb060", emissiveIntensity: 0.35 }), LX - 0.05, 2.2, LZ / 2, -Math.PI / 2);
  { const bm = ["#2a6a2a", "#6a2a10", "#c8c8a0", "#3a2a6a", "#8a1a1a"].map(c => std({ color: c, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.85 }));
    for (let i = 0; i < 34; i++) add(new THREE.CylinderGeometry(0.05, 0.06, 0.32, 8), bm[i % 5], LX - 0.25, 1.75 + (i % 2) * 0.75, LZ / 2 - 4.6 + (i >> 1) * 0.55); }
  obst.push([LX - 3.6, LZ / 2 - 5.1, LX, LZ / 2 + 5.1]);
  puntos.push({ tipo: "bar", x: LX - 4.4, z: LZ / 2, n: "Bar" });
  for (let i = 0; i < 4; i++) mirar(jugador(LX - 4.1, LZ / 2 - 3 + i * 2), LX, LZ / 2 - 3 + i * 2);
  // caja (canje de fichas) junto a la entrada
  add(new THREE.BoxGeometry(1, 1.2, 5), std({ color: "#20141c" }), 4, 0.6, LZ - 4);
  const caja = cv(256, 64, (g) => { g.fillStyle = "#120a10"; g.fillRect(0, 0, 256, 64); g.fillStyle = "#ffd84a"; g.font = "bold 36px Arial"; g.textAlign = "center"; g.fillText("CAJA", 128, 46); });
  add(new THREE.PlaneGeometry(2.4, 0.6), std({ map: caja, emissiveMap: caja, emissive: "#fff", emissiveIntensity: 1 }), 4.52, 2.4, LZ - 4, Math.PI / 2);
  obst.push([3.4, LZ - 6.6, 4.6, LZ - 1.4]);

  // ---------------------------------------------------------------- entrada / salida y letrero
  const salida = cv(256, 64, (g) => { g.fillStyle = "#0a3a12"; g.fillRect(0, 0, 256, 64); g.fillStyle = "#7aff8a"; g.font = "bold 34px Arial"; g.textAlign = "center"; g.fillText("SALIDA ➜", 128, 45); });
  add(new THREE.PlaneGeometry(1.6, 0.4), std({ map: salida, emissiveMap: salida, emissive: "#fff", emissiveIntensity: 1.2 }), 0.03, 3.1, LZ / 2, Math.PI / 2);
  add(new THREE.PlaneGeometry(2.4, 2.6), std({ color: "#c9d6e0", metalness: 0.9, roughness: 0.1, emissive: "#405060", emissiveIntensity: 0.5 }), 0.02, 1.3, LZ / 2, Math.PI / 2);
  puntos.push({ tipo: "salida", x: 1.2, z: LZ / 2, n: "Salir a la calle" });
  const logo = cv(512, 128, (g) => { const gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, "#c03bff"); gr.addColorStop(1, "#3bd6ff"); g.fillStyle = gr; g.font = "italic 900 92px Georgia"; g.textAlign = "center"; g.fillText("Dreams", 256, 96); });
  add(new THREE.PlaneGeometry(8, 2), new THREE.MeshBasicMaterial({ map: logo, transparent: true }), LX / 2, 4.3, 0.04);
  add(new THREE.PlaneGeometry(8, 2), new THREE.MeshBasicMaterial({ map: logo, transparent: true }), LX / 2, 4.3, LZ - 0.04, Math.PI);

  // gente en las tragamonedas
  { const slots = puntos.filter(q => q.tipo === "slot"); for (let i = 0; i < 30; i++) { const p = slots[Math.random() * slots.length | 0]; if (p.ocupado) continue; p.ocupado = true;
    const h = mirar(jugador((p.x + p.mx) / 2 + (p.x - p.mx) * 0.1, (p.z + p.mz) / 2 + (p.z - p.mz) * 0.1, true), p.mx, p.mz); h.userData.sentado = true; h.userData.estado && h.userData.estado("sentado"); } }

  // ---------------------------------------------------------------- jugador
  const RJ = window.ROPA_JUGADOR || {}; const yo = makeHuman({ jacket: RJ.jacket || "#2c4a7a", pants: RJ.pants || "#2b3442", hair: "#2a1d14", skin: "#d6a07c", beanie: RJ.beanie || "#b33a2e" }); scene.add(yo);

  let t = 0;
  return {
    scene, camera, obst, puntos, LX, LZ,
    render(renderer, dt, st) { // st: {x, z, a, pitch, view, walk}
      t += dt;
      for (const r of ruedas) r.rotation.y += dt * 1.4;
      for (let i = 0; i < maquinas.length; i++) { const m = maquinas[i]; m.t.material.emissiveIntensity = 1.2 + Math.sin(t * 4 + i) * 0.6; }
      yo.position.set(st.x, 0, st.z); yo.rotation.y = -st.a; yo.userData.walk && yo.userData.walk(st.walk, st.mov ? 1 : 0); yo.visible = st.view !== 2;
      const fx = Math.cos(st.a), fz = Math.sin(st.a);
      if (st.view === 2) { camera.position.set(st.x, 1.65, st.z); camera.lookAt(st.x + fx * 10, 1.65 + Math.sin(st.pitch) * 10, st.z + fz * 10); }
      else { let d = 3.6; const cx = Math.max(0.4, Math.min(LX - 0.4, st.x - fx * d)), cz = Math.max(0.4, Math.min(LZ - 0.4, st.z - fz * d));
        camera.position.set(cx, 2.3 - st.pitch * 1.5, cz); camera.lookAt(st.x + fx * 3, 1.4 + st.pitch * 2, st.z + fz * 3); }
      if (camera.aspect !== innerWidth / innerHeight) { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
      renderer.render(scene, camera);
    },
  };
}
