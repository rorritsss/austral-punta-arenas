// Vista 3D (tercera y primera persona) con Three.js, construida desde los mismos datos de map.js.
// Mundo: x = este, z = sur (= y del juego 2D), y = altura.
import * as THREE from "three";
import { cargarPersonas, crearPersona, actualizarPersonas, personasListas } from "./personajes.js";
const humano = (o) => (personasListas() && !o.bronze ? crearPersona(o) : makeHuman(o)); // personas Quaternius (si ya cargaron)

const COL = (h) => new THREE.Color(h);
let renderer, scene, camera, sun, built = false, visible = false, skyDome = null;
const bChunks = []; // objetos estáticos con centro (userData.c) y distancia de visibilidad (userData.cerca)
const bloqueMeshes = new Map(), arbMeshes = new Map(); // bloque "i,j" de 400 m -> meshes de edificios / árboles
let construirBloque = null, construirArboles = null;
const carMeshes = new Map();
let pedMesh, labels = [];
const pedMeshes = new Map(), genteMeshes = new Map();
let marcador = null;

// textura de muro con ventanas (se multiplica por el color del vértice)
function wallTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, 64, 64);
  g.fillStyle = "#c8c8c8"; for (let y = 0; y < 64; y += 4) g.fillRect(0, y, 64, 1); // tinglado
  g.fillStyle = "#2c3640"; g.fillRect(20, 16, 24, 30);
  g.fillStyle = "#eee"; g.fillRect(31, 16, 2, 30); g.fillRect(20, 30, 24, 2);
  g.fillStyle = "#fff"; g.fillRect(0, 0, 8, 8); // zona lisa para techos
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter; t.anisotropy = 4;
  return t;
}

class Geo { // acumulador de triángulos no indexados con color y uv
  constructor() { this.p = []; this.c = []; this.uv = []; }
  tri(a, b, c, col, ua = [0.05, 0.05], ub = ua, uc = ua) {
    this.p.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) this.c.push(col.r, col.g, col.b);
    this.uv.push(...ua, ...ub, ...uc);
  }
  quad(a, b, c, d, col, uvs) {
    if (uvs) { this.tri(a, b, c, col, uvs[0], uvs[1], uvs[2]); this.tri(a, c, d, col, uvs[0], uvs[2], uvs[3]); }
    else { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals(); g.computeBoundingSphere();
    return new THREE.Mesh(g, mat);
  }
  // MOTOR: un mesh por celda de `celda` metros (frustum culling real + visibilidad por distancia `cerca`)
  trozos(mat, cerca, cfg, celda = CELDA) {
    const cells = new Map(), p = this.p, c = this.c, uv = this.uv, out = [];
    for (let i = 0, t = 0; i < p.length; i += 9, t += 6) {
      const k = Math.floor((p[i] + p[i + 3] + p[i + 6]) / 3 / celda) + "," + Math.floor((p[i + 2] + p[i + 5] + p[i + 8]) / 3 / celda);
      let g = cells.get(k); if (!g) cells.set(k, g = new Geo());
      for (let j = 0; j < 9; j++) { g.p.push(p[i + j]); g.c.push(c[i + j]); }
      for (let j = 0; j < 6; j++) g.uv.push(uv[t + j]);
    }
    for (const [k, g] of cells) { const [cx, cz] = k.split(",").map(Number), me = g.mesh(mat); if (cfg) cfg(me); registrar(me, (cx + 0.5) * celda, (cz + 0.5) * celda, cerca); out.push(me); }
    return out;
  }
}
// ------------------------------------------------------------------ MOTOR: troceo espacial, instancias por celda, fusión de geometrías
const CELDA = 400, _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p3 = new THREE.Vector3(), _s3 = new THREE.Vector3(), _e3 = new THREE.Euler(), _UNO = new THREE.Vector3(1, 1, 1), _EJEY = new THREE.Vector3(0, 1, 0);
// registra un objeto estático para mostrarlo solo si su centro (cx, cz) está a menos de `cerca` metros de la cámara
function registrar(obj, cx, cz, cerca, padre) { obj.userData.c = [cx, cz]; if (cerca) obj.userData.cerca = cerca; obj.matrixAutoUpdate = false; obj.updateMatrix(); bChunks.push(obj); (padre || scene).add(obj); return obj; }
// InstancedMesh por celdas: list = [[x, y, z, ...]]; fn(e) debe dejar la matriz de la instancia en _m4
function instTrozos(geom, mat, list, fn, cerca, cfg, padre, celda = CELDA) {
  const cells = new Map(), out = [];
  for (const e of list) { const k = Math.floor(e[0] / celda) + "," + Math.floor(e[2] / celda); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(e); }
  for (const [k, l] of cells) { const [cx, cz] = k.split(",").map(Number), im = new THREE.InstancedMesh(geom, mat, l.length);
    l.forEach((e, i) => { fn(e); im.setMatrixAt(i, _m4); }); im.computeBoundingSphere(); if (cfg) cfg(im);
    registrar(im, (cx + 0.5) * celda, (cz + 0.5) * celda, cerca, padre); out.push(im); }
  return out;
}
const enPos = ([x, y, z]) => _m4.makeTranslation(x, y, z);
// fusiona geometrías en una sola no indexada (position, normal, uv, color). partes = [[geometry, THREE.Color|null, Matrix4|null], ...]
function fusionar(partes) {
  const P = [], N = [], U = [], C = [], v = new THREE.Vector3(), n3 = new THREE.Matrix3();
  for (const [g0, col, mat] of partes) {
    const g = g0.index ? g0.toNonIndexed() : g0, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
    if (mat) n3.getNormalMatrix(mat);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i); if (mat) v.applyMatrix4(mat); P.push(v.x, v.y, v.z);
      if (nor) { v.fromBufferAttribute(nor, i); if (mat) v.applyMatrix3(n3).normalize(); N.push(v.x, v.y, v.z); } else N.push(0, 1, 0);
      if (uv) U.push(uv.getX(i), uv.getY(i)); else U.push(0, 0);
      if (col) C.push(col.r, col.g, col.b); else C.push(1, 1, 1);
    }
    if (g !== g0) g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); out.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  out.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); out.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  out.computeBoundingSphere(); return out;
}
const mT = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
// libera geometrías, materiales y texturas propias de un objeto (lo compartido se marca con userData.comp = true)
function liberar(obj) {
  obj.traverse(o => { if (!o.geometry && !o.material) return;
    if (o.geometry && !o.geometry.userData.comp) o.geometry.dispose();
    for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) { if (m.userData.comp) continue;
      if (m.map && !m.map.userData.comp) m.map.dispose(); m.dispose(); } });
}
const comp = (x) => { x.userData.comp = true; return x; };

function triangulate(poly) {
  const v = poly.map(([x, y]) => new THREE.Vector2(x, y));
  try { return THREE.ShapeUtils.triangulateShape(v, []); } catch { return []; }
}
const H = (x, z) => (window.heightAt ? window.heightAt(x, z) : 0);
function flatPoly(geo, poly, y, col, absolute = false) {
  if (absolute) {
    for (const [a, b, c] of triangulate(poly))
      geo.tri([poly[a][0], y, poly[a][1]], [poly[b][0], y, poly[b][1]], [poly[c][0], y, poly[c][1]], col);
    return;
  }
  // subdivide hasta lados de ~8 m y apoya cada vértice en el terreno
  const V = (p) => [p[0], y + H(p[0], p[1]), p[1]];
  const split = (A, B, C, d) => {
    const ab = Math.hypot(A[0] - B[0], A[1] - B[1]), bc = Math.hypot(B[0] - C[0], B[1] - C[1]), ca = Math.hypot(C[0] - A[0], C[1] - A[1]);
    const m = Math.max(ab, bc, ca);
    if (m < 8 || d > 9) {
      if (window.enCauce && window.enCauce((A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3)) return; // hueco del río
      geo.tri(V(A), V(B), V(C), col); return;
    }
    if (m === ab) { const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; split(A, M, C, d + 1); split(M, B, C, d + 1); }
    else if (m === bc) { const M = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2]; split(A, B, M, d + 1); split(A, M, C, d + 1); }
    else { const M = [(C[0] + A[0]) / 2, (C[1] + A[1]) / 2]; split(A, B, M, d + 1); split(M, B, C, d + 1); }
  };
  for (const [a, b, c] of triangulate(poly)) split(poly[a], poly[b], poly[c], 0);
}
function densify(pts, maxL = 10) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / maxL);
    for (let k = 1; k <= n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
  }
  return out;
}
function ribbon(geo, pts0, w, y, col, joints = true, cutRiver = false, uvLen = 0) {
  const h = w / 2, pts = densify(pts0, cutRiver ? 3 : 10); let sAcc = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, nx = -dz / L * h, nz = dx / L * h;
    const P = (x, z) => [x, y + H(x, z), z];
    const va = sAcc / (uvLen || 1), vb = (sAcc + L) / (uvLen || 1); sAcc += L;
    if (cutRiver && window.enCauce((ax + bx) / 2, (az + bz) / 2, -0.2)) continue;
    geo.quad(P(ax + nx, az + nz), P(bx + nx, bz + nz), P(bx - nx, bz - nz), P(ax - nx, az - nz), col, uvLen ? [[0, va], [0, vb], [1, vb], [1, va]] : undefined);
  }
  if (!joints) return;
  for (const [x, z] of pts0) { // discos en uniones (esquinas redondas)
    if (cutRiver && window.enCauce(x, z, -0.2)) continue;
    const yy = y + H(x, z), P = (px, pz) => [px, y + H(px, pz), pz];
    for (let k = 0; k < 8; k++) {
      const a0 = k / 8 * Math.PI * 2, a1 = (k + 1) / 8 * Math.PI * 2;
      geo.tri([x, yy, z], P(x + Math.cos(a1) * h, z + Math.sin(a1) * h), P(x + Math.cos(a0) * h, z + Math.sin(a0) * h), col);
    }
  }
}

function build() {
  const M = window.MAP;
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(innerWidth, innerHeight);
  renderer.domElement.style.cssText = "position:fixed;inset:0;display:none";
  document.body.prepend(renderer.domElement);
  addEventListener("resize", () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

  scene = new THREE.Scene();
  const sky = COL("#b4bec8");
  scene.background = sky; scene.fog = new THREE.FogExp2(sky, 0.00009);
  camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.3, 40000);
  buildCielo();
  hemi = new THREE.HemisphereLight("#cfdcea", "#4b5a3d", 1.2); scene.add(hemi);
  sun = new THREE.DirectionalLight("#fff1d8", 2.2); sun.position.set(-60, 70, -50);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 420 });
  sun.shadow.bias = -0.0005; sun.shadow.autoUpdate = false; scene.add(sun, sun.target);
  // entorno para reflejos: cielo patagónico (gris-celeste) + suelo
  const pmrem = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene();
  const sg = new THREE.SphereGeometry(100, 32, 16), cols = [];
  const top = COL("#6f8fb5"), hor = COL("#dfe6ee"), bot = COL("#4b5a3d");
  for (let i = 0; i < sg.attributes.position.count; i++) {
    const y = sg.attributes.position.getY(i) / 100, c = y > 0 ? hor.clone().lerp(top, Math.pow(y, 0.6)) : hor.clone().lerp(bot, Math.min(1, -y * 4));
    cols.push(c.r, c.g, c.b);
  }
  sg.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  envScene.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(6, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(8, 7.5, 6.5) }));
  sunBall.position.set(-50, 45, -40); envScene.add(sunBall);
  scene.environment = pmrem.fromScene(envScene, 0.02).texture; envReady = true;

  const [x0, y0, x1, y1] = M.bounds;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 4000, y1 - y0 + 4000), new THREE.MeshLambertMaterial({ color: "#56663f" }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.position.set((x0 + x1) / 2, -0.6, (y0 + y1) / 2); scene.add(ground);
  if (M.dem) { // malla de terreno desde la grilla de alturas (25 m)
    const D = M.dem, tg = new THREE.PlaneGeometry((D.w - 1) * D.step, (D.h - 1) * D.step, D.w - 1, D.h - 1);
    tg.rotateX(-Math.PI / 2); tg.translate(D.x0 + (D.w - 1) * D.step / 2, 0, D.y0 + (D.h - 1) * D.step / 2);
    const pos = tg.attributes.position, cols = [], cLow = COL("#56663f"), cHigh = COL("#8c8a5c"), c = new THREE.Color();
    const carve = carveMap(M, D);
    for (let i = 0; i < pos.count; i++) {
      let z = D.z[i];
      if (z < 1.6 && !window.inSea(pos.getX(i), pos.getZ(i))) z = 1.6; // misma regla que heightAt
      else if (z === 0) z = -1.2; // fondo marino bajo el agua
      pos.setY(i, z - 0.1 - carve[i]); // casi a ras: heightAt usa la misma triangulación
      c.copy(cLow).lerp(cHigh, Math.min(1, z / 230)); cols.push(c.r, c.g, c.b);
    }
    tg.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); tg.computeVertexNormals();
    const tMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0 }); tMat.userData.k = 0.9; MATS_NIEVE.push(tMat);
    // MOTOR: el terreno se parte en losetas de 32x32 celdas (800 m) para que el frustum descarte lo que no se ve
    const TN = 32, nor = tg.attributes.normal, colA = tg.attributes.color;
    for (let tj = 0; tj < D.h - 1; tj += TN) for (let ti = 0; ti < D.w - 1; ti += TN) {
      const w = Math.min(TN, D.w - 1 - ti) + 1, h = Math.min(TN, D.h - 1 - tj) + 1, P = new Float32Array(w * h * 3), N = new Float32Array(w * h * 3), C = new Float32Array(w * h * 3), idx = [];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const s = (tj + j) * D.w + ti + i, d = (j * w + i) * 3;
        P[d] = pos.getX(s); P[d + 1] = pos.getY(s); P[d + 2] = pos.getZ(s); N[d] = nor.getX(s); N[d + 1] = nor.getY(s); N[d + 2] = nor.getZ(s); C[d] = colA.getX(s); C[d + 1] = colA.getY(s); C[d + 2] = colA.getZ(s);
        if (i < w - 1 && j < h - 1) { const a = j * w + i, b = a + 1, c2 = a + w, e = c2 + 1; idx.push(a, c2, b, b, c2, e); } }
      const g2 = new THREE.BufferGeometry(); g2.setAttribute("position", new THREE.BufferAttribute(P, 3)); g2.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g2.setAttribute("color", new THREE.BufferAttribute(C, 3)); g2.setIndex(idx); g2.computeBoundingSphere();
      const tm = new THREE.Mesh(g2, tMat); tm.receiveShadow = true; registrar(tm, D.x0 + (ti + w / 2) * D.step, D.y0 + (tj + h / 2) * D.step, 9000);
    }
    tg.dispose();
  }

  const flatMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  // mar
  buildMar(M);
  // áreas
  const AC = { park: "#4f7a3a", grass: "#587a42", wood: "#3a5530", pitch: "#5f9748", cemetery: "#6a7a5a",
    industrial: "#6b6660", parking: "#56565b", beach: "#c8b88a", water: "#2d5480", pier: "#7a6248" };
  const ar = new Geo();
  // las riberas de agua de OSM que coinciden con un cauce modelado se omiten (el río va en su hoyo)
  const riverPts = []; for (const r of M.rivers) if (!r.u) for (const p of densify(r.p, 15)) riverPts.push(p);
  const overRiver = (poly) => { const [x0, z0, x1, z1] = poly.reduce((b, [x, z]) => [Math.min(b[0], x), Math.min(b[1], z), Math.max(b[2], x), Math.max(b[3], z)], [1e9, 1e9, -1e9, -1e9]);
    return riverPts.some(([x, z]) => x > x0 && x < x1 && z > z0 && z < z1 && window.pip(x, z, poly)); };
  for (const a of M.areas) { if (a.k === "water" && overRiver(a.p)) continue; flatPoly(ar, a.p, a.k === "parking" ? 0.05 : 0.03, COL(AC[a.k] || "#555")); }
  { const arMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); arMat.userData.k = 0.9; MATS_NIEVE.push(arMat);
    ar.trozos(arMat, 2600, (me) => { me.receiveShadow = true; }); }
  // calles
  const DR = new Set(M.drivable);
  const side = new Geo(), asf = new Geo(), lines = new Geo();
  const cSide = COL("#b9b6ac"), cAsf = COL("#ffffff"), cFoot = COL("#9b968a"), cPier = COL("#7a6248"), cSrv = COL("#4a4a4f");
  const cYel = COL("#d8b23a"), cWhi = COL("#d8d8d8");
  for (const r of M.roads) {
    const w = M.roadW[r.k] || 6;
    if (DR.has(r.k)) {
      ribbon(side, r.p, w + 6.4, 0.06, cSide, true, !r.b, 1.2);
      ribbon(asf, r.p, w, 0.1, cAsf, true, false, 6);
      if (!r.o) { // línea central segmentada
        const col = w >= 11 ? cYel : cWhi;
        for (let i = 1; i < r.p.length; i++) {
          const [ax, az] = r.p[i - 1], [bx, bz] = r.p[i];
          const L = Math.hypot(bx - ax, bz - az); if (L < 1) continue;
          const ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz * 0.08, nz = ux * 0.08;
          for (let s = 1; s < L - 3; s += 7) {
            const px = ax + ux * s, pz = az + uz * s, qx = px + ux * 3, qz = pz + uz * 3;
            const yp = 0.13 + H(px, pz), yq = 0.13 + H(qx, qz);
            lines.quad([px + nx, yp, pz + nz], [qx + nx, yq, qz + nz], [qx - nx, yq, qz - nz], [px - nx, yp, pz - nz], col);
          }
        }
      }
    } else {
      ribbon(side, r.p, r.k === "pier" ? 7 : w, r.k === "pier" ? 1.2 : 0.08, r.k === "pier" ? cPier : (r.k === "service" || r.k === "track") ? cSrv : cFoot, true, !r.b);
    }
  }
  const off = (u) => new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: u, polygonOffsetUnits: u * 2 });
  asfMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: texHormigon(), roughness: 0.92, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  asfMat.userData.k = 0.45; MATS_NIEVE.push(asfMat);
  const sideMat = off(-2);
  { const cv = document.createElement("canvas"); cv.width = cv.height = 64; const g = cv.getContext("2d"), R = rng(3); // pastelones de vereda
    g.fillStyle = "#d9d9d9"; g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 500; i++) { g.fillStyle = R() < 0.5 ? "rgba(0,0,0,.05)" : "rgba(255,255,255,.07)"; g.fillRect(R() * 64, R() * 64, 2, 2); }
    g.fillStyle = "#a9a9a9"; for (let k = 0; k < 64; k += 32) { g.fillRect(0, k, 64, 1); } for (let k = 0; k < 64; k += 16) g.fillRect(k, 0, 1, 64);
    g.fillStyle = "#8a8a8a"; g.fillRect(0, 0, 2, 64); g.fillRect(62, 0, 2, 64); // solera
    const tx = aTex(cv); sideMat.map = tx; } sideMat.emissive = COL("#ffffff"); sideMat.emissiveIntensity = 0; sideMat.userData.k = 0.7; MATS_NIEVE.push(sideMat);
  const recibe = (me) => { me.receiveShadow = true; };
  side.trozos(sideMat, 1500, recibe); asf.trozos(asfMat, 1700, recibe);
  lines.trozos(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }), 520);

  // edificios por bloques de 400 m, con material según tipo
  const MOD = { T: 3.2, E: 3.2, P: 3.0, L: 3.2, G: 6 }, mats = {};
  for (const t of ["T", "E", "P", "L", "G"]) { const tx = texMuro(t);
    mats[t] = new THREE.MeshLambertMaterial({ vertexColors: true, map: tx.map, emissiveMap: tx.emis, emissive: 0xffffff, emissiveIntensity: 0, side: THREE.DoubleSide }); MATS_MURO.push(mats[t]); }
  const rMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: texTecho(), side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0 }); rMat.userData.k = 1; MATS_NIEVE.push(rMat);
  const roofC = M.roofs.map(COL), wallC = (M.walls || M.roofs).map(COL);
  const LADR = ["#9a4a36", "#8a4030", "#a85a42", "#7d3b2d"].map(COL), PIED = ["#cdbf9f", "#bdb5a3", "#d9d2c0", "#b3ada2", "#c8b48c"].map(COL),
    GALP = ["#9ea3a8", "#7f9a84", "#a9a49a", "#6d8fa5", "#b9b3a4", "#8a8f94"].map(COL);
  const chunks = new Map();
  const tmp = new THREE.Color();
  const EMB = emblematicos(M); // índice de edificio -> constructor propio
  M.buildings.forEach((b, i) => { if (EMB.has(i)) b.__emb = EMB.get(i); });
  // --- estilo por barrio: en villas y poblaciones las casas son iguales o muy parecidas.
  // 1) cada edificio se asigna a su barrio más cercano; 2) si el barrio es una villa/población (por nombre) o sus casas
  // tienen tamaños parecidos, todas comparten material, 1-2 colores de muro, color de techo y número de pisos;
  // 3) window.ESTILOS_BARRIOS (estilos_barrios.js, tomado de Street View) manda sobre lo automático.
  const BAR = M.barrios || [], EST = window.ESTILOS_BARRIOS || {}, bst = BAR.map(() => ({ n: 0, s: 0, s2: 0 }));
  for (const b of M.buildings) {
    const p = b.p; let cx = 0, cz = 0, a = 0;
    for (let v = 0; v < p.length; v++) { const q = p[v], r = p[(v + 1) % p.length]; cx += q[0]; cz += q[1]; a += q[0] * r[1] - r[0] * q[1]; }
    cx /= p.length; cz /= p.length; a = Math.abs(a) / 2;
    let bi = -1, bd = 450 * 450;
    for (let k = 0; k < BAR.length; k++) { const d = (BAR[k].x - cx) ** 2 + (BAR[k].y - cz) ** 2; if (d < bd) { bd = d; bi = k; } }
    b.__bi = bi; b.__k = Math.floor(cx / CELDA) + "," + Math.floor(cz / CELDA);
    if (bi >= 0 && a < 260) { const t = bst[bi]; t.n++; t.s += a; t.s2 += a * a; }
  }
  const hashS = (str) => { let h = 7; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h; };
  const PALV = ["#e9e2cf", "#f2efe6", "#e8d68f", "#a9c6d8", "#b9d4b4", "#e4b9a0", "#d8cbb0", "#c9c2b6", "#c7b299", "#9fb6a8"].map(COL);
  const estilos = BAR.map((B, k) => {
    const t = bst[k], e = EST[B.n];
    if (e) return { m: e.m || "T", muros: (e.muros || ["#e9e2cf"]).map(COL), techos: (e.techos || ["#a83a30"]).map(COL), pisos: e.pisos || 1 };
    if (Math.hypot(B.x, B.y) < 520 || t.n < 20) return null;
    const med = t.s / t.n, cv = Math.sqrt(Math.max(0, t.s2 / t.n - med * med)) / med;
    if (!/Villa|Condominio|Loteo|Poblaci|Portal|Jard|Valle|Lomas|Altos/i.test(B.n) && cv > 0.3) return null;
    const h = hashS(B.n);
    return { m: h % 10 < 6 ? "T" : h % 10 < 9 ? "E" : "L", muros: [PALV[h % 10], PALV[(h >>> 4) % 10]], techos: [roofC[(h >>> 8) % roofC.length]], pisos: (h >>> 12) % 3 === 0 ? 2 : 1 };
  });
  const edificioA = (b, ch) => { // agrega muros y techo de un edificio a las geometrías de su bloque
    const p = b.p, n = p.length;
    let cx = 0, cz = 0, area = 0;
    for (let v = 0; v < n; v++) { const q = p[v], r = p[(v + 1) % n]; cx += q[0]; cz += q[1]; area += q[0] * r[1] - r[0] * q[1]; }
    cx /= n; cz /= n; area = Math.abs(area) / 2;
    const hsh = (Math.floor(cx * 7.3) + Math.floor(cz * 13.7) * 31) >>> 0, centro = Math.hypot(cx, cz) < 520;
    let mt;
    if (b.w === 9 || area > 2200) mt = "G";
    else if (b.x) mt = hsh % 10 < 8 ? "T" : hsh % 10 < 9 ? "E" : "L";
    else if (centro) mt = hsh % 3 === 0 ? "E" : "P";
    else if (b.w >= 6 && b.w <= 8) mt = "E";
    else mt = area > 260 ? (hsh % 4 === 0 ? "L" : "E") : "T";
    let wc = mt === "P" ? PIED[hsh % 5] : mt === "L" ? LADR[hsh % 4] : mt === "G" ? GALP[hsh % 6] : wallC[(b.w ?? 0) > 8 || ((b.w ?? 0) >= 6 && mt === "T") ? hsh % 6 : (b.w ?? 0)];
    let bh = b.h, rcB = null;
    let es = b.__bi >= 0 && area < 260 && mt !== "G" ? estilos[b.__bi] : null;
    // zonas puntuales (window.ESTILOS_ZONAS): un sector o calle con estilo propio; mandan sobre el barrio
    for (const z of window.ESTILOS_ZONAS || []) {
      if (Math.hypot(cx - z.x, cz - z.z) > z.r || area < (z.min || 0) || area > (z.max || 260)) continue;
      if (!z._e) z._e = { m: z.m || "T", muros: (z.muros || ["#e9e2cf"]).map(COL), techos: (z.techos || ["#8a8f94"]).map(COL), pisos: z.pisos || 1, propio: !!z.muros };
      es = z._e; break; }
    if (es) { mt = mats[es.m] ? es.m : "T"; wc = es.m === "L" && !es.propio ? LADR[hsh % 2] : es.muros[hsh % es.muros.length]; rcB = es.techos[hsh % es.techos.length]; bh = es.pisos * 2.7 + 0.6; }
    const g = ch[mt] || (ch[mt] = new Geo());
    let base = 1e9; for (const q of p) base = Math.min(base, H(q[0], q[1]));
    const b0 = base - 3.5, h = bh + base, rc = rcB || roofC[b.c];
    const pisos = Math.max(1, Math.round(bh / 3)), fh = bh / pisos, V0 = -(3.5 / fh) / 4, V1 = pisos / 4;
    for (let v = 0; v < n; v++) { // muros: número entero de módulos para no cortar ventanas
      const a = p[v], c = p[(v + 1) % n];
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]), nm = Math.max(1, Math.round(L / MOD[mt])), u0 = ((hsh + v * 3) % 4) / 4, u1 = u0 + nm / 4;
      tmp.copy(wc || wallC[0]).multiplyScalar(1.04 + ((v * 7) % 3) * 0.05);
      g.quad([a[0], b0, a[1]], [c[0], b0, c[1]], [c[0], h, c[1]], [a[0], h, a[1]], tmp, [[u0, V0], [u1, V0], [u1, V1], [u0, V1]]);
    }
    if (b.x && n === 4) { // casa a dos aguas con zinc acanalado
      const m03 = [(p[0][0] + p[3][0]) / 2, (p[0][1] + p[3][1]) / 2], m12 = [(p[1][0] + p[2][0]) / 2, (p[1][1] + p[2][1]) / 2];
      const rh = h + 2.2, U = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) / 7.2, uvs = [[0, 0], [U, 0], [U, 1], [0, 1]];
      const P = (q, y) => [q[0], y, q[1]];
      // alero: el techo sobresale 0.35 m
      ch.R.quad(P(p[0], h - 0.12), P(p[1], h - 0.12), P(m12, rh), P(m03, rh), rc, uvs);
      ch.R.quad(P(p[3], h - 0.12), P(p[2], h - 0.12), P(m12, rh), P(m03, rh), tmp.copy(rc).multiplyScalar(0.85), uvs);
      g.tri(P(p[0], h), P(p[3], h), P(m03, rh), wc);
      g.tri(P(p[1], h), P(p[2], h), P(m12, rh), wc);
    } else flatPoly(ch.R, p, h, rc, true);
  };
  // MOTOR: índice de edificios por bloque de 400 m; cada bloque se puede rehacer solo (modo editor: __borrado)
  for (const b of M.buildings) { if (b.__emb) continue; let l = chunks.get(b.__k); if (!l) chunks.set(b.__k, l = []); l.push(b); }
  construirBloque = (k) => {
    for (const me of bloqueMeshes.get(k) || []) { scene.remove(me); me.geometry.dispose(); const i = bChunks.indexOf(me); if (i >= 0) bChunks.splice(i, 1); }
    const ch = { R: new Geo() }, [cx, cz] = k.split(",").map(Number), list = [];
    for (const b of chunks.get(k) || []) { b.__b3d = !!b.__borrado; if (!b.__borrado) edificioA(b, ch); } // __borrado: eliminado en el modo editor
    for (const t in ch) { if (!ch[t].p.length) continue; const me = ch[t].mesh(t === "R" ? rMat : mats[t]); me.castShadow = me.receiveShadow = true; registrar(me, cx * CELDA + CELDA / 2, cz * CELDA + CELDA / 2, 0); list.push(me); }
    bloqueMeshes.set(k, list);
  };
  for (const k of chunks.keys()) construirBloque(k);
  buildRejas(M);
  buildLejano();
  buildCostanera(M);
  for (const b of M.buildings) if (b.__emb) b.__emb(b);
  letrasPuntaArenas(M);

  // árboles (instanciados por celda de 400 m; tronco y copa fusionados en una sola geometría con color por vértice)
  const T = M.trees || [], cTron = COL("#5a4030");
  const trG = new THREE.CylinderGeometry(0.2, 0.3, 3, 5); trG.translate(0, 1.5, 0);
  const icG = new THREE.IcosahedronGeometry(2.6, 0); icG.scale(1, 0.9, 1); icG.translate(0, 4.5, 0);
  const coG = new THREE.ConeGeometry(1.4, 8, 6); coG.translate(0, 5.5, 0);
  const arbG = fusionar([[trG, cTron], [icG, COL("#3f6d34")]]), cipG = fusionar([[trG, cTron], [coG, COL("#2a4a2c")]]);
  const treeMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const macros = macrocarpas(), arbCel = new Map();
  T.forEach((t, i) => { if (t[0] > 1e6) return; t.__x0 = t[0]; t.__z0 = t[1]; const k = Math.floor(t[0] / CELDA) + "," + Math.floor(t[1] / CELDA); t.__k = k; let l = arbCel.get(k); if (!l) arbCel.set(k, l = []); l.push(t); });
  construirArboles = (k) => {
    for (const im of arbMeshes.get(k) || []) { scene.remove(im); im.dispose(); const i = bChunks.indexOf(im); if (i >= 0) bChunks.splice(i, 1); }
    const [cx, cz] = k.split(",").map(Number), ims = [], gr = [[], [], [], [], []];
    for (const t of arbCel.get(k) || []) { t.__d3 = t[0] !== t.__x0; if (t.__d3) continue; // movido lejos = eliminado en el modo editor
      const x = t.__x0, z = t.__z0, plaza = Math.hypot(x, z) < 78; // cipreses macrocarpa centenarios de la Plaza de Armas
      gr[plaza ? 2 + (Math.abs(Math.round(x * 3 + z * 7)) % 3) : t[2] ? 1 : 0].push([x, H(x, z), z, plaza ? 0.85 + (Math.abs(x * 13 + z * 5) % 1) * 0.35 : t[3], Math.abs(x * 13 + z) % 6]); }
    [arbG, cipG, ...macros].forEach((geom, j) => { const l = gr[j]; if (!l.length) return;
      const im = new THREE.InstancedMesh(geom, treeMat, l.length);
      l.forEach(([x, y, z, sc, a], i) => { _m4.compose(_p3.set(x, y, z), _q.setFromAxisAngle(_EJEY, a), _s3.set(sc, sc, sc)); im.setMatrixAt(i, _m4); });
      im.castShadow = true; im.computeBoundingSphere(); registrar(im, (cx + 0.5) * CELDA, (cz + 0.5) * CELDA, 1150); ims.push(im); });
    arbMeshes.set(k, ims);
  };
  for (const k of arbCel.keys()) construirArboles(k);

  { // bancas rojas de madera con fierro negro a lo largo de los senderos de la plaza (Street View)
    const pos = [];
    for (const r of M.roads) { if (DR.has(r.k)) continue; const pts = densify(r.p, 45);
      for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i]; if (Math.hypot(bx, bz) > 72 || Math.hypot(bx, bz) < 12) continue;
        const L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L, sd = i % 2 ? 1 : -1;
        pos.push([bx + nx * sd * 2.2, bz + nz * sd * 2.2, Math.atan2(nz * -sd, nx * -sd)]); } }
    const rojo = new THREE.MeshStandardMaterial({ color: "#a8322a", roughness: 0.7 }), fierro = new THREE.MeshStandardMaterial({ color: "#151515", roughness: 0.5, metalness: 0.5 });
    const asG = new THREE.BoxGeometry(0.5, 0.07, 1.8); asG.translate(0, 0.45, 0);
    const reG = new THREE.BoxGeometry(0.07, 0.45, 1.8); reG.translate(-0.25, 0.75, 0);
    const paG = new THREE.BoxGeometry(0.5, 0.45, 1.7); paG.translate(0, 0.22, 0);
    const bm = new THREE.Matrix4(), bq = new THREE.Quaternion(), bp = new THREE.Vector3(), b1 = new THREE.Vector3(1, 1, 1), bY = new THREE.Vector3(0, 1, 0);
    for (const [gg, mm, esc] of [[asG, rojo, 1], [reG, rojo, 1], [paG, fierro, 0.08]]) { const im = new THREE.InstancedMesh(gg, mm, pos.length);
      pos.forEach(([x, z, a], i) => { bm.compose(bp.set(x, H(x, z), z), bq.setFromAxisAngle(bY, -a), b1); im.setMatrixAt(i, bm); }); im.computeBoundingSphere(); registrar(im, 0, 0, 260); }
  }
  { // Plaza de Armas: explanada perimetral de pastelones beige y bolardos negros de fierro (Street View)
    const plaza = M.areas.filter(a => a.k === "park" && a.p.length > 3 && window.pip(-15, 0, a.p)).sort((a, b) => b.p.length - a.p.length)[0];
    if (plaza) {
      const P = plaza.p, cx = P.reduce((q, v) => q + v[0], 0) / P.length, cz = P.reduce((q, v) => q + v[1], 0) / P.length, gp = new Geo(), beige = COL("#d6ccb4"), bol = [];
      const dentro = (q, d) => { const dx = cx - q[0], dz = cz - q[1], L = Math.hypot(dx, dz) || 1; return [q[0] + dx / L * d, q[1] + dz / L * d]; };
      for (let v = 0; v < P.length; v++) { const a = P[v], b = P[(v + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 6));
        for (let k = 0; k < n; k++) { const p1 = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], p2 = [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n], i1 = dentro(p1, 8), i2 = dentro(p2, 8);
          const Y = (q) => [q[0], H(q[0], q[1]) + 0.1, q[1]];
          gp.quad(Y(p1), Y(p2), Y(i2), Y(i1), beige, [[0, k], [0, k + 1], [1, k + 1], [1, k]]);
          if (k % 1 === 0) { const o = dentro(p1, 0.6); bol.push([o[0], H(o[0], o[1]), o[1]]); if (L / n > 4) { const m = dentro([(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2], 0.6); bol.push([m[0], H(m[0], m[1]), m[1]]); } } } }
      const pm = new THREE.MeshLambertMaterial({ vertexColors: true, map: sideMat.map, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
      const pl = gp.mesh(pm); pl.receiveShadow = true; registrar(pl, cx, cz, 900);
      const bg = new THREE.CylinderGeometry(0.13, 0.16, 0.7, 8); bg.translate(0, 0.35, 0);
      const bi = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ color: "#141414", roughness: 0.5, metalness: 0.5 }), bol.length), bm4 = new THREE.Matrix4();
      bol.forEach(([x, y, z], i) => { bm4.makeTranslation(x, y, z); bi.setMatrixAt(i, bm4); }); bi.computeBoundingSphere(); registrar(bi, cx, cz, 260);
    }
  }
  // hitos especiales (modelados a partir de fotos)
  for (const p of M.pois || []) {
    if (p.n === "Hernando de Magallanes" && p.c === "monumento") { const mg = monumentoMagallanes(p.x, p.y); mg.position.y = H(p.x, p.y); scene.add(mg); }
    if (p.n === "Cerro de la Cruz" && p.c === "mirador") {
      const g = new THREE.Group(), w = new THREE.MeshStandardMaterial({ color: "#f2f2f2", roughness: 0.6 });
      const v = new THREE.Mesh(new THREE.BoxGeometry(0.8, 12, 0.8), w); v.position.y = 6;
      const hz = new THREE.Mesh(new THREE.BoxGeometry(5, 0.8, 0.8), w); hz.position.y = 9;
      g.add(v, hz); g.position.set(p.x, H(p.x, p.y), p.y); scene.add(g);
    }
  }
  // cauces hundidos (Río de las Minas canalizado, zanjones) y barandas de puentes
  buildRivers(M);
  // mobiliario urbano observado en Street View: postes con cables y luminarias (barrios),
  // faroles negros de fierro y basureros cilíndricos negros (centro)
  buildStreetFurniture(M);
  // semáforos, PARE y pasos de cebra (OSM)
  buildSignals();
  // carteles flotantes de lugares importantes
  const TOP = new Set(["museo", "hito", "mirador", "palacio", "monumento", "mall", "estadio", "cementerio", "hospital", "gobierno"]);
  for (const p of M.pois || []) {
    if (!p.n || !TOP.has(p.c)) continue;
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 96;
    const g = cv.getContext("2d");
    g.font = "bold 40px Arial"; const w = Math.min(500, g.measureText(p.n).width + 40);
    g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect((512 - w) / 2, 14, w, 64);
    g.fillStyle = "#ffd84a"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(p.n, 256, 47, 480);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, fog: false }));
    s.scale.set(16, 3, 1); s.position.set(p.x, 16 + H(p.x, p.y), p.y); s.visible = false; scene.add(s);
    labels.push(s);
  }

  // jugador: humano articulado
  pedMesh = makeHuman({ jacket: "#2c4a7a", pants: "#2b3442", hair: "#2a1d14", skin: "#d6a07c", beanie: "#b33a2e" });
  scene.add(pedMesh);
  buildVidaAmbiental();
  // gancho para ciudad_extra.js (hitos y detalles extra de Punta Arenas, mantenido por el agente de ciudad)
  if (window.CIUDAD_EXTRA) { try { window.CIUDAD_EXTRA({ THREE, scene, M, H, Geo, COL, flatPoly, ribbon, densify, extruirConFachada, texFachada, texArcos, texMuro, aTex, MATS_NIEVE, MATS_LAMP, makeHuman }); } catch (e) { console.error("CIUDAD_EXTRA", e); } }
  built = true;
  cargarPersonas(THREE).then(() => { for (const [p, mm] of genteMeshes) { scene.remove(mm); liberar(mm); } genteMeshes.clear();
    for (const [p, mm] of pedMeshes) { scene.remove(mm); liberar(mm); } pedMeshes.clear(); if (pedMesh) pedMesh.userData.ropaV = -1; console.log("personas Quaternius listas"); })
    .catch(e => console.warn("personas Quaternius no cargaron; sigo con las simples", e));
}
// ------------------------------------------------------------------ marcadores de lugares (estilo GTA): anillo en el suelo,
// haz de luz y cartel flotante. Cualquier script agrega {x, z, col, txt} a window.MARCADORES (se toman los nuevos solos).
const marcas = []; let letreros = 0;
// ---------------------------------------------------------------- objetos para pegar (armas.js): modelos, en el suelo y en la mano
// Modelados a escala real (m), a lo largo de +Y desde el mango (la mano en y = 0).
function modeloArma(tipo) {
  const g = new THREE.Group();
  const madera = geo("mArmMad", () => new THREE.MeshStandardMaterial({ color: "#9a7046", roughness: 0.7 })), acero = geo("mArmAce", () => new THREE.MeshStandardMaterial({ color: "#b8bcc2", metalness: 1, roughness: 0.28 }));
  const negro = geo("mArmNeg", () => new THREE.MeshStandardMaterial({ color: "#16161a", roughness: 0.5 })), rojo = geo("mArmRoj", () => new THREE.MeshStandardMaterial({ color: "#b0261c", roughness: 0.4 }));
  const m = (gm, mat, x, y, z) => { const me = new THREE.Mesh(gm, mat); me.position.set(x, y, z); me.castShadow = true; g.add(me); return me; };
  if (tipo === "palo") { m(geo("aPalo", () => new THREE.CylinderGeometry(0.035, 0.022, 0.9, 10).translate(0, 0.38, 0)), madera, 0, 0, 0); m(geo("aPaloP", () => new THREE.CylinderGeometry(0.026, 0.026, 0.12, 8)), negro, 0, -0.04, 0); }
  if (tipo === "pala") { m(geo("aPalaM", () => new THREE.CylinderGeometry(0.018, 0.018, 0.95, 8).translate(0, 0.4, 0)), madera, 0, 0, 0);
    m(geo("aPalaH", () => new THREE.BoxGeometry(0.26, 0.3, 0.012).translate(0, 1.02, 0)), acero, 0, 0, 0); m(geo("aPalaC", () => new THREE.CylinderGeometry(0.025, 0.02, 0.1, 8).translate(0, 0.84, 0)), acero, 0, 0, 0);
    m(geo("aPalaG", () => new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI).rotateZ(Math.PI).translate(0, -0.07, 0)), negro, 0, 0, 0); }
  if (tipo === "martillo") { m(geo("aMarM", () => new THREE.CylinderGeometry(0.016, 0.014, 0.32, 8).translate(0, 0.1, 0)), madera, 0, 0, 0); m(geo("aMarP", () => new THREE.CylinderGeometry(0.019, 0.019, 0.1, 8)), rojo, 0, -0.02, 0);
    m(geo("aMarC", () => new THREE.BoxGeometry(0.15, 0.04, 0.04).translate(0.02, 0.27, 0)), acero, 0, 0, 0); m(geo("aMarU", () => new THREE.BoxGeometry(0.06, 0.03, 0.03).rotateZ(0.5).translate(-0.08, 0.28, 0)), acero, 0, 0, 0); }
  if (tipo === "cuchillo") { m(geo("aCuM", () => new THREE.BoxGeometry(0.022, 0.11, 0.016)), negro, 0, 0, 0);
    const hoja = new THREE.Shape(); hoja.moveTo(-0.012, 0); hoja.lineTo(0.016, 0); hoja.lineTo(0.012, 0.15); hoja.lineTo(-0.012, 0.2); hoja.closePath();
    m(geo("aCuH", () => new THREE.ExtrudeGeometry(hoja, { depth: 0.003, bevelEnabled: false }).translate(0, 0.055, -0.0015)), acero, 0, 0, 0); }
  return g;
}
const recog = new Map(); let armaEnMano = null, armaTipo = null;
function updateArmas(t) {
  for (const o of window.RECOGIBLES || []) { let g = recog.get(o);
    if (!g) { g = modeloArma(o.tipo); g.rotation.set(0, o.a, Math.PI / 2); g.position.set(o.x, H(o.x, o.z) + 0.06, o.z);
      const brillo = new THREE.Mesh(geo("aBrillo", () => new THREE.RingGeometry(0.35, 0.5, 24).rotateX(-Math.PI / 2)), geo("aBrilloM", () => new THREE.MeshBasicMaterial({ color: "#ffd84a", transparent: true, opacity: 0.55, depthWrite: false })));
      brillo.position.set(o.x, H(o.x, o.z) + 0.03, o.z); g.userData.brillo = brillo; scene.add(g, brillo); recog.set(o, g); }
    g.userData.brillo.scale.setScalar(1 + Math.sin(t * 4) * 0.15);
  }
  for (const [o, g] of recog) if (o.quitar) { scene.remove(g, g.userData.brillo); recog.delete(o); }
  // en la mano del jugador
  const tipo = window.ARMAS && ARMAS.actual !== "mano" ? ARMAS.actual : null;
  if (tipo !== armaTipo && pedMesh && pedMesh.userData.antebrazo) {
    if (armaEnMano) armaEnMano.parent.remove(armaEnMano); armaEnMano = null; armaTipo = tipo;
    if (tipo) { armaEnMano = modeloArma(tipo); if (pedMesh.userData.esQ) { armaEnMano.position.set(0, 0.08, 0.03); armaEnMano.rotation.set(Math.PI / 2, 0, 0); } else { armaEnMano.position.set(0.03, -0.35, 0); armaEnMano.rotation.set(0, 0, -2.65); } pedMesh.userData.antebrazo.add(armaEnMano); } // apunta hacia abajo y un poco adelante; al pegar el brazo lo levanta
  }
}
// objetos de los trabajos del Muro Austral (pololos.js): leña, muralla rayada, refri/carga del flete, nieve
const objMis = new Map();
function updateObjetos() {
  for (const o of window.OBJETOS_MISION || []) {
    let g = objMis.get(o);
    if (o.quitar) { if (g) { scene.remove(g); liberar(g); objMis.delete(o); } continue; }
    if (!g) { g = new THREE.Group(); const y = H(o.x, o.z), fx = Math.cos(o.a), fz = Math.sin(o.a); // o.a apunta hacia la casa
      const px = o.x - fz * 2.2 + fx * 0.6, pz = o.z + fx * 2.2 + fz * 0.6; g.position.set(px, H(px, pz), pz); g.rotation.y = -o.a; // al lado del marcador, en la vereda
      if (o.tipo === "lena") { const mad = new THREE.MeshStandardMaterial({ color: "#8a6a44", roughness: 0.9 }), corte = new THREE.MeshStandardMaterial({ color: "#d8b884", roughness: 0.9 });
        const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.5, 12), [mad, corte, corte]); tronco.position.set(-0.6, 0.25, 0); g.add(tronco);
        g.userData.lenos = []; for (let i = 0; i < 14; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.7, 7), [mad, corte, corte]); l.rotation.z = Math.PI / 2;
          l.position.set(0.4 + (i % 5) * 0.03, 0.12 + Math.floor(i / 5) * 0.21, -0.6 + (i % 5) * 0.26); g.add(l); g.userData.lenos.push(l); }
        g.userData.partida = []; for (let i = 0; i < 14; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.09, 0.09), corte); l.position.set(-0.1 + (i % 4) * 0.12, 0.05 + Math.floor(i / 4) * 0.09, 0.7 + (i % 3) * 0.05); l.visible = false; g.add(l); g.userData.partida.push(l); } }
      if (o.tipo === "muralla") { const cv = document.createElement("canvas"); cv.width = 256; cv.height = 128; const x = cv.getContext("2d");
        const cols = ["#e8343a", "#1f6bff", "#111", "#2fbf4a", "#ff9a1a"]; x.lineWidth = 7; x.lineCap = "round";
        for (let i = 0; i < 9; i++) { x.strokeStyle = cols[i % 5]; x.beginPath(); x.moveTo(Math.random() * 256, Math.random() * 128); for (let k = 0; k < 4; k++) x.quadraticCurveTo(Math.random() * 256, Math.random() * 128, Math.random() * 256, Math.random() * 128); x.stroke(); }
        x.fillStyle = "#111"; x.font = "bold 40px Impact, Arial"; x.fillText(["CHORO 13", "LA BANDA", "PA CTM", "TOXIC"][Math.random() * 4 | 0], 30, 80);
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
        const muro = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.9, 4), new THREE.MeshStandardMaterial({ color: "#e7e2d6", roughness: 0.95 })); muro.position.set(1.2, 0.95, 0); g.add(muro);
        const graf = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 1.8), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 })); graf.rotation.y = -Math.PI / 2; graf.position.set(1.09, 0.95, 0); g.add(graf); g.userData.graf = graf;
        const tarro = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.3, 10), new THREE.MeshStandardMaterial({ color: "#f2f2f2" })); tarro.position.set(0.5, 0.15, 1.4); g.add(tarro); }
      if (o.tipo === "flete") { const ref = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.75, 0.7), new THREE.MeshStandardMaterial({ color: "#f0f0ee", roughness: 0.35, metalness: 0.2 })); ref.position.y = 0.875; g.add(ref);
        for (let i = 0; i < 3; i++) { const caja = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.5), new THREE.MeshStandardMaterial({ color: "#b08a5a", roughness: 0.9 })); caja.position.set(0.9, 0.2 + (i === 2 ? 0.4 : 0), -0.3 + (i % 2) * 0.55); g.add(caja); } }
      if (o.tipo === "nieve") { const n = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#f4f7fb", roughness: 0.95 })); n.scale.set(1.8, 0.5, 2.2); g.add(n); g.userData.nieve = n; }
      scene.add(g); objMis.set(o, g); }
    const p = Math.min(1, o.prog || 0), u = g.userData;
    if (u.lenos) { const k = Math.round(p * 14); u.lenos.forEach((l, i) => l.visible = i >= k); u.partida.forEach((l, i) => l.visible = i < k); }
    if (u.graf) u.graf.material.opacity = 1 - p;
    if (u.nieve) u.nieve.scale.y = 0.5 * (1 - p) + 0.02;
  }
}
// marcas de derrape (derrape.js llena window.MARCAS): un quad por segmento, buffer circular, solo se escriben los nuevos
let skid = null, skidN = 0;
function updateSkid() {
  const MK = window.MARCAS; if (!MK) return;
  if (!skid) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MK.N * 18), 3).setUsage(THREE.DynamicDrawUsage));
    skid = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: "#121212", transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -14 }));
    skid.frustumCulled = false; scene.add(skid); }
  if (MK.n === skidN) return;
  const P = skid.geometry.attributes.position.array, S = MK.seg;
  for (let n = Math.max(skidN, MK.n - MK.N); n < MK.n; n++) { const i = n % MK.N, k = i * 5, x0 = S[k], z0 = S[k + 1], x1 = S[k + 2], z1 = S[k + 3], w = S[k + 4] / 2;
    const L = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / L * w, nz = (x1 - x0) / L * w, y0 = H(x0, z0) + 0.035, y1 = H(x1, z1) + 0.035, o = i * 18;
    P.set([x0 + nx, y0, z0 + nz, x0 - nx, y0, z0 - nz, x1 + nx, y1, z1 + nz, x0 - nx, y0, z0 - nz, x1 - nx, y1, z1 - nz, x1 + nx, y1, z1 + nz], o); }
  skidN = MK.n; skid.geometry.attributes.position.needsUpdate = true; skid.geometry.setDrawRange(0, Math.min(MK.n, MK.N) * 6);
}
function updateMarcadores(t) {
  const L = window.MARCADORES || [];
  while (marcas.length < L.length) {
    const d = L[marcas.length], col = COL(d.col || "#ffd84a"), y = H(d.x, d.z), g = new THREE.Group();
    const anillo = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.0, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 }));
    const haz = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 6, 24, 1, true).translate(0, 3, 0), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 96; const gx = cv.getContext("2d");
    gx.font = "900 54px Arial Black, Arial"; gx.textAlign = "center"; gx.textBaseline = "middle"; gx.lineWidth = 10; gx.strokeStyle = "#000"; gx.strokeText(d.txt || "", 256, 50); gx.fillStyle = d.col || "#ffd84a"; gx.fillText(d.txt || "", 256, 50);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const cartel = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthWrite: false })); cartel.scale.set(8, 1.5, 1); cartel.position.y = 7.2;
    g.add(anillo, haz, cartel); g.position.set(d.x, y + 0.05, d.z); scene.add(g); marcas.push({ g, cartel, haz, d });
  }
  // letreros de tiendas (window.LETREROS: {x, z, a, txt, bg, fg}): tótem con dos patas y caja iluminada de noche
  const LT = window.LETREROS || [];
  while (letreros < LT.length) { const d = LT[letreros++], y = H(d.x, d.z), g = new THREE.Group();
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 160; const gx = cv.getContext("2d");
    gx.fillStyle = d.bg; gx.fillRect(0, 0, 512, 160); gx.fillStyle = d.fg; gx.font = "900 78px Arial Black, Arial"; gx.textAlign = "center"; gx.textBaseline = "middle"; gx.fillText(d.txt, 256, 84, 480);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const mat = new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.5 }); MATS_LAMP.push(mat);
    const caja = new THREE.Mesh(geo("cajaLet", () => new THREE.BoxGeometry(0.3, 1.2, 3.5)), plasticMat); caja.position.y = 3.9; g.add(caja);
    for (const sd of [1, -1]) { const cara = new THREE.Mesh(geo("caraLet", () => new THREE.PlaneGeometry(3.4, 1.1)), mat); cara.rotation.y = sd * Math.PI / 2; cara.position.set(sd * 0.16, 3.9, 0); g.add(cara);
      const pa = new THREE.Mesh(geo("pataLet", () => new THREE.CylinderGeometry(0.07, 0.07, 3.4, 8).translate(0, 1.7, 0)), plasticMat); pa.position.z = sd * 1.2; g.add(pa); }
    g.position.set(d.x, y, d.z); g.rotation.y = -d.a; scene.add(g); }
  const cp = camera.position;
  for (const m of marcas) { const dd = Math.hypot(m.d.x - cp.x, m.d.z - cp.z); m.g.visible = dd < 650 && !m.d.oculto; if (!m.g.visible) continue;
    m.haz.visible = dd > 5; // desde adentro del haz se teñía toda la pantalla
    m.cartel.position.y = 7.2 + Math.sin(t * 2 + m.d.x) * 0.25; const k = Math.max(1, dd / 60); m.cartel.scale.set(8 * k, 1.5 * k, 1); }
}

// ------------------------------------------------------------------ cipreses macrocarpa de la Plaza de Armas
// Street View: troncos muy gruesos y cortos que se abren en ramas grandes; copa ancha, irregular, aplanada y muy oscura.
function macrocarpas() {
  const out = [];
  for (let v = 0; v < 3; v++) {
    const R = rng(71 + v * 13), partes = [], corteza = COL("#6a5644"), corteza2 = COL("#594838");
    const tr = new THREE.CylinderGeometry(0.52, 0.82, 5.2, 9); tr.translate(0, 2.6, 0); partes.push([tr, corteza]);
    const rz = new THREE.CylinderGeometry(0.82, 1.2, 0.7, 9); rz.translate(0, 0.35, 0); partes.push([rz, corteza2]); // raíces: base ensanchada
    const nR = 4 + v, blobs = [];
    for (let k = 0; k < nR; k++) { // ramas gruesas que salen abiertas desde ~4,5 m
      const a = k / nR * Math.PI * 2 + R() * 0.7, incl = 0.55 + R() * 0.35, L = 4.2 + R() * 2.2;
      const rg = new THREE.CylinderGeometry(0.2, 0.42, L, 6); rg.translate(0, L / 2, 0);
      const m = new THREE.Matrix4().compose(new THREE.Vector3(0, 4.3 + R() * 0.6, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, -incl, "YXZ")), _UNO);
      partes.push([rg, corteza2, m]);
      const punta = new THREE.Vector3(0, L, 0).applyMatrix4(m); blobs.push([punta.x * 1.05, punta.y + 0.6, punta.z * 1.05, 2.9 + R() * 1.3]);
    }
    blobs.push([R() - 0.5, 10.6 + R() * 1.2, R() - 0.5, 4.2 + R() * 0.8], [(R() - 0.5) * 4, 12.6 + R(), (R() - 0.5) * 4, 2.8 + R() * 0.8]);
    for (let k = 0; k < 3; k++) { const a = R() * 6.28, d = 3 + R() * 2.5; blobs.push([Math.cos(a) * d, 8 + R() * 2.5, Math.sin(a) * d, 2.4 + R() * 1.1]); }
    for (const [bx, by, bz, br] of blobs) { // masas de follaje deformadas (no esferas perfectas)
      const ig = new THREE.IcosahedronGeometry(br, 1), pa = ig.attributes.position, sy = 0.62 + R() * 0.2, f1 = 1.3 + R() * 2, f2 = 1.1 + R() * 2;
      for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), d = 1 + 0.2 * Math.sin(x * f1 + z * 1.7) * Math.cos(y * f2 + x) + 0.1 * Math.sin((x + y - z) * 3.1);
        pa.setXYZ(i, x * d, y * d * sy, z * d); }
      const tono = 0.78 + R() * 0.42;
      partes.push([ig, COL("#345a36").multiplyScalar(tono), mT(bx, by, bz)]);
    }
    const g = fusionar(partes), ca = g.attributes.color, pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); if (y > 5.5) { const k = 0.8 + 0.35 * Math.min(1, (y - 5.5) / 8); ca.setXYZ(i, ca.getX(i) * k, ca.getY(i) * k, ca.getZ(i) * k); } } // más oscuro por debajo
    g.deleteAttribute("normal"); g.computeVertexNormals(); out.push(g);
  }
  return out;
}
// MOTOR: lo eliminado (o restaurado) en el modo editor se refleja en 3D sin recargar.
// reconstruirBloque(x, z): rehace edificios y árboles del bloque de 400 m que contiene el punto.
// sincronizarBorrados(): busca edificios con __borrado cambiado y árboles movidos (t[0] = 1e7) y rehace solo esos bloques.
function reconstruirBloque(x, z) {
  if (!built) return false; const k = Math.floor(x / CELDA) + "," + Math.floor(z / CELDA);
  construirBloque(k); construirArboles(k); actualizarVisibles(0, true); return true;
}
function sincronizarBorrados() {
  if (!built) return 0; const kb = new Set(), ka = new Set();
  for (const b of window.MAP.buildings) if (b.__b3d !== undefined && b.__b3d !== !!b.__borrado) kb.add(b.__k);
  for (const t of window.MAP.trees || []) if (t.__d3 !== undefined && t.__d3 !== (t[0] !== t.__x0)) ka.add(t.__k);
  for (const k of kb) construirBloque(k); for (const k of ka) construirArboles(k);
  if (kb.size + ka.size) actualizarVisibles(0, true);
  return kb.size + ka.size;
}

// ------------------------------------------------------------------ Monumento a Magallanes (Plaza de Armas)
// Fotos: escalinata octogonal de granito gris; base con figuras indígenas sentadas en las esquinas;
// pedestal alto de bronce oscuro; arriba Magallanes de pie sobre una proa con cañón. ~10 m en total.
function monumentoMagallanes(x, z) {
  const g = new THREE.Group();
  const granite = new THREE.MeshStandardMaterial({ color: "#8d8f92", roughness: 0.85 });
  const bronze = new THREE.MeshStandardMaterial({ color: "#3d3b2f", metalness: 0.75, roughness: 0.45 });
  const add = (geo, mat, px, py, pz, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  // escalinata (3 peldaños octogonales)
  [[6.2, 0], [5.3, 0.35], [4.4, 0.7]].forEach(([r, y]) => add(new THREE.CylinderGeometry(r, r, 0.35, 8), granite, 0, y + 0.175, 0, Math.PI / 8));
  // base de granito
  add(new THREE.BoxGeometry(3.6, 1.6, 3.6), granite, 0, 1.05 + 0.8, 0);
  // figuras sentadas en las 4 esquinas (indígenas / alegorías)
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4, fx = Math.cos(a) * 2.35, fz = Math.sin(a) * 2.35;
    const fig = makeHuman({ jacket: "#3d3b2f", pants: "#3d3b2f", hair: "#3d3b2f", skin: "#3d3b2f", bronze });
    fig.scale.setScalar(1.25); fig.position.set(fx, 1.05, fz); fig.rotation.y = -a + Math.PI / 2;
    fig.userData.sit(); g.add(fig);
  }
  // pedestal de bronce con molduras
  add(new THREE.BoxGeometry(2.4, 0.3, 2.4), bronze, 0, 2.8, 0);
  add(new THREE.CylinderGeometry(0.95, 1.15, 3.4, 8), bronze, 0, 4.6, 0, Math.PI / 8);
  add(new THREE.BoxGeometry(2.0, 0.35, 2.0), bronze, 0, 6.45, 0);
  // proa y cañón
  const prow = new THREE.Shape(); prow.moveTo(-1.1, -0.6); prow.lineTo(0.6, -0.6); prow.quadraticCurveTo(1.6, 0, 0.6, 0.6); prow.lineTo(-1.1, 0.6); prow.closePath();
  const pg = new THREE.ExtrudeGeometry(prow, { depth: 0.7, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08 });
  pg.rotateX(-Math.PI / 2); pg.translate(0, 6.6, 0);
  add(pg, bronze, 0, 0, 0);
  const cannon = add(new THREE.CylinderGeometry(0.14, 0.2, 1.4, 10), bronze, 0.9, 7.55, -0.35); cannon.rotation.z = Math.PI / 2.3;
  // Magallanes de pie, con capa
  const mag = makeHuman({ jacket: "#3d3b2f", pants: "#3d3b2f", hair: "#3d3b2f", skin: "#3d3b2f", bronze });
  mag.scale.setScalar(1.45); mag.position.set(-0.1, 7.3, 0); mag.rotation.y = 0;
  mag.userData.pose({ armR: -2.2, armL: 0.3 }); g.add(mag);
  const cape = add(new THREE.ConeGeometry(0.75, 2.0, 8, 1, true), bronze, -0.35, 8.7, 0); cape.rotation.z = 0.15;
  g.position.set(x, 0, z);
  // faroles negros alrededor (como en la plaza real)
  const iron = new THREE.MeshStandardMaterial({ color: "#151515", metalness: 0.6, roughness: 0.5 });
  const lamp = new THREE.MeshStandardMaterial({ color: "#fff4d0", emissive: "#ffd98a", emissiveIntensity: 0.6 });
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, r = 9.5;
    const px = Math.cos(a) * r, pz = Math.sin(a) * r;
    add(new THREE.CylinderGeometry(0.09, 0.14, 3.8, 8), iron, px, 1.9, pz);
    add(new THREE.CylinderGeometry(0.22, 0.12, 0.55, 6), lamp, px, 4.05, pz);
    add(new THREE.ConeGeometry(0.3, 0.3, 6), iron, px, 4.45, pz);
  }
  return g;
}

// ------------------------------------------------------------------ texturas procedurales (materiales reales)
function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function aTex(c) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const VENT = { T: [19, 16, 26, 30], E: [17, 14, 30, 34], P: [21, 10, 22, 42], L: [18, 16, 28, 30] };
// Muro de 4x4 módulos (ventanas distintas, cortinas, puerta en planta baja) + mapa de ventanas encendidas de noche.
// T tinglado de madera · E estuco · P piedra del centro (con vitrinas) · L ladrillo · G galpón de zinc acanalado
function texMuro(tipo) {
  const N = 256, c = document.createElement("canvas"), e = document.createElement("canvas"); c.width = c.height = e.width = e.height = N;
  const g = c.getContext("2d"), ge = e.getContext("2d"), R = rng(tipo.charCodeAt(0) * 977);
  ge.fillStyle = "#000"; ge.fillRect(0, 0, N, N);
  if (tipo === "T") { g.fillStyle = "#d4d4d4"; g.fillRect(0, 0, N, N); for (let y = 0; y < N; y += 5) { g.fillStyle = "#b0b0b0"; g.fillRect(0, y, N, 1); g.fillStyle = "#e4e4e4"; g.fillRect(0, y + 1, N, 1); } }
  if (tipo === "E") { g.fillStyle = "#d8d8d8"; g.fillRect(0, 0, N, N); for (let i = 0; i < 2500; i++) { g.fillStyle = R() < 0.5 ? "rgba(0,0,0,.035)" : "rgba(255,255,255,.05)"; g.fillRect(R() * N, R() * N, 2, 2); } for (let y = 0; y < N; y += 64) { g.fillStyle = "#bcbcbc"; g.fillRect(0, y, N, 2); } }
  if (tipo === "P") { g.fillStyle = "#d2d2d2"; g.fillRect(0, 0, N, N); for (let y = 0; y < N; y += 16) { g.fillStyle = "#b6b6b6"; g.fillRect(0, y, N, 1); for (let x = ((y / 16) % 2) * 16; x < N; x += 32) g.fillRect(x, y, 1, 16); } for (let y = 0; y < N; y += 64) { g.fillStyle = "#f0f0f0"; g.fillRect(0, y, N, 4); g.fillStyle = "#a8a8a8"; g.fillRect(0, y + 4, N, 1); } }
  if (tipo === "L") { g.fillStyle = "#d6d6d6"; g.fillRect(0, 0, N, N); for (let y = 0; y < N; y += 6) { g.fillStyle = "#9c9c9c"; g.fillRect(0, y, N, 1); for (let x = ((y / 6) % 2) * 7; x < N; x += 14) g.fillRect(x, y, 1, 6); } for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${R() * 0.12})`; g.fillRect((R() * 18 | 0) * 14, (R() * 43 | 0) * 6 + 1, 13, 5); } }
  if (tipo === "G") { g.fillStyle = "#dadada"; g.fillRect(0, 0, N, N); for (let x = 0; x < N; x += 4) { g.fillStyle = "#b8b8b8"; g.fillRect(x, 0, 1, N); g.fillStyle = "#ececec"; g.fillRect(x + 2, 0, 1, N); } g.fillStyle = "rgba(90,50,20,.07)"; for (let i = 0; i < 30; i++) g.fillRect(R() * N, R() * N, 3, 20 + R() * 60); }
  const V = VENT[tipo];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
    const ox = k * 64, oy = r * 64, planta = r === 3;
    if (tipo === "G") {
      if (planta && k === 1) { g.fillStyle = "#8e8e8e"; g.fillRect(ox + 6, oy + 10, 52, 54); g.fillStyle = "#767676"; for (let y = oy + 14; y < oy + 64; y += 6) g.fillRect(ox + 6, y, 52, 1); }
      else if (r === 2 && k % 2 === 0) { g.fillStyle = "#3a4450"; g.fillRect(ox + 20, oy + 8, 24, 10); if (R() < 0.3) { ge.fillStyle = "rgba(220,235,255,.7)"; ge.fillRect(ox + 20, oy + 8, 24, 10); } }
      continue;
    }
    if (planta && k === 1 && tipo !== "P") { // puerta
      g.fillStyle = "#f4f4f4"; g.fillRect(ox + 21, oy + 18, 22, 46); g.fillStyle = "#4a4038"; g.fillRect(ox + 23, oy + 20, 18, 44); g.fillStyle = "#c9b458"; g.fillRect(ox + 37, oy + 42, 2, 3); continue;
    }
    if (planta && tipo === "P") { // vitrina de local comercial
      g.fillStyle = "#f2f2f2"; g.fillRect(ox + 4, oy + 12, 56, 46);
      const gr = g.createLinearGradient(0, oy + 14, 0, oy + 56); gr.addColorStop(0, "#2a3644"); gr.addColorStop(1, "#465462"); g.fillStyle = gr; g.fillRect(ox + 6, oy + 14, 52, 42);
      g.fillStyle = ["#8a2a2a", "#2a4a7a", "#2f6a4a", "#b8862a"][k]; g.fillRect(ox + 4, oy + 6, 56, 7); // toldo/letrero
      if (R() < 0.75) { ge.fillStyle = `rgba(255,${200 + R() * 40 | 0},${130 + R() * 60 | 0},${0.55 + R() * 0.4})`; ge.fillRect(ox + 6, oy + 14, 52, 42); }
      continue;
    }
    const [x, y, w, h] = V, marco = tipo === "E" ? "#6a6a6a" : "#ffffff";
    g.fillStyle = marco; g.fillRect(ox + x - 3, oy + y - 3, w + 6, h + 6);
    if (tipo === "L" || tipo === "P") { g.fillStyle = "#f6f6f6"; g.fillRect(ox + x - 5, oy + y + h + 3, w + 10, 3); }
    const gr = g.createLinearGradient(ox + x, oy + y, ox + x + w, oy + y + h); gr.addColorStop(0, "#1f2a36"); gr.addColorStop(0.5, "#3a4856"); gr.addColorStop(1, "#232e3a"); g.fillStyle = gr; g.fillRect(ox + x, oy + y, w, h);
    const cort = R();
    if (cort < 0.45) { g.fillStyle = "rgba(235,230,215,.55)"; g.fillRect(ox + x, oy + y, w * (0.25 + R() * 0.2), h); g.fillRect(ox + x + w * 0.65, oy + y, w * 0.35, h); }
    else if (cort < 0.6) { g.fillStyle = "rgba(235,230,215,.5)"; g.fillRect(ox + x, oy + y, w, h * 0.4); }
    g.fillStyle = marco; g.fillRect(ox + x + w / 2 - 1, oy + y, 2, h); if (tipo !== "P") g.fillRect(ox + x, oy + y + h * 0.45, w, 2);
    if (tipo === "P") { g.fillStyle = "#3a3a3a"; g.fillRect(ox + x - 4, oy + y + h - 8, w + 8, 1); for (let b = 0; b < w + 8; b += 4) g.fillRect(ox + x - 4 + b, oy + y + h - 8, 1, 9); }
    if (R() < 0.42) { ge.fillStyle = `rgba(255,${190 + R() * 50 | 0},${110 + R() * 80 | 0},${0.55 + R() * 0.45})`; ge.fillRect(ox + x, oy + y, w, h); ge.fillStyle = "#000"; ge.fillRect(ox + x + w / 2 - 1, oy + y, 2, h); }
  }
  return { map: aTex(c), emis: aTex(e) };
}
function texTecho() { // zinc acanalado
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), R = rng(5);
  g.fillStyle = "#e4e4e4"; g.fillRect(0, 0, 64, 64);
  for (let x = 0; x < 64; x += 8) { g.fillStyle = "#b9b9b9"; g.fillRect(x + 6, 0, 1, 64); g.fillStyle = "#f6f6f6"; g.fillRect(x + 7, 0, 1, 64); }
  for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(110,60,30,${R() * 0.1})`; g.fillRect(R() * 64, R() * 64, 2 + R() * 4, 6 + R() * 20); }
  return aTex(c);
}
function texHormigon() { // losas de hormigón: junta cada losa, costura central, huellas de neumáticos, grietas
  const N = 128, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), R = rng(11);
  g.fillStyle = "#8b8a8d"; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 3500; i++) { g.fillStyle = R() < 0.5 ? "rgba(0,0,0,.06)" : "rgba(255,255,255,.06)"; g.fillRect(R() * N, R() * N, 1 + R() * 2, 1 + R() * 2); }
  g.fillStyle = "rgba(0,0,0,.07)"; g.fillRect(20, 0, 22, N); g.fillRect(86, 0, 22, N);
  g.fillStyle = "#6c6b6f"; g.fillRect(63, 0, 2, N); g.fillStyle = "#59585c"; g.fillRect(0, 0, N, 2);
  g.strokeStyle = "rgba(40,40,44,.45)"; g.lineWidth = 1;
  for (let k = 0; k < 3; k++) { g.beginPath(); let x = R() * N, y = R() * N; g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += (R() - 0.5) * 26; y += R() * 16; g.lineTo(x, y); } g.stroke(); }
  return aTex(c);
}
function texRuido() { // ruido fractal repetible para las nubes
  const N = 256, d = new Uint8Array(N * N * 4), R = rng(77), acc = new Float32Array(N * N);
  let amp = 1, tot = 0;
  for (const P of [4, 8, 16, 32, 64]) {
    const L = new Float32Array(P * P).map(() => R());
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const fx = x / N * P, fy = y / N * P, i = fx | 0, j = fy | 0; let tx = fx - i, ty = fy - j; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const a = L[j * P + i], b = L[j * P + (i + 1) % P], c2 = L[((j + 1) % P) * P + i], e = L[((j + 1) % P) * P + (i + 1) % P];
      acc[y * N + x] += amp * (a + (b - a) * tx + (c2 - a) * ty + (a - b - c2 + e) * tx * ty);
    }
    tot += amp; amp *= 0.5;
  }
  for (let i = 0; i < N * N; i++) { const v = Math.max(0, Math.min(255, ((acc[i] / tot - 0.5) * 1.9 + 0.5) * 255)); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
function texLuz() { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 1, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,220,160,1)"); gr.addColorStop(0.35, "rgba(255,200,130,.45)"); gr.addColorStop(1, "rgba(255,190,120,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// ------------------------------------------------------------------ cielo, sol/luna, nubes, noche y clima
const MATS_MURO = [], MATS_LAMP = [], MATS_NIEVE = [], LAMPARAS = [];
let hemi = null, skyU = null, asfMat = null, pozos = null, faroMat = null, faro = null, lluvia = null, nieveP = null;
function buildCielo() {
  skyU = { top: { value: COL("#3f74bd") }, hor: { value: COL("#bcd0e4") }, discoDir: { value: new THREE.Vector3(0, 1, 0) }, discoCol: { value: COL("#fff3dc") },
    noche: { value: 0 }, ruido: { value: texRuido() }, cobertura: { value: 0.25 }, despl: { value: new THREE.Vector2() },
    nubeLuz: { value: COL("#ffffff") }, nubeSombra: { value: COL("#77808a") } };
  const mat = new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec3 vDir; uniform vec3 top, hor, discoDir, discoCol, nubeLuz, nubeSombra; uniform float noche, cobertura; uniform sampler2D ruido; uniform vec2 despl;
      void main(){ vec3 d = normalize(vDir); float h = max(d.y, 0.0);
        vec3 col = mix(hor, top, pow(h, 0.45));
        float sd = max(dot(d, discoDir), 0.0);
        col += discoCol * (pow(sd, 900.0) * 5.0 + pow(sd, 14.0) * 0.22);
        if (noche > 0.02) { vec3 c = floor(d * 190.0); float r = fract(sin(dot(c, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
          col += vec3(step(0.9968, r)) * noche * smoothstep(0.02, 0.25, d.y) * (0.5 + 0.5 * fract(r * 91.7)); }
        if (d.y > 0.0) { vec2 uv = d.xz / (d.y + 0.12) * 0.32 + despl;
          float n = texture2D(ruido, uv).r * 0.65 + texture2D(ruido, uv * 2.7 + despl * 1.7).r * 0.35;
          float c = smoothstep(1.0 - cobertura - 0.22, 1.0 - cobertura + 0.18, n) * smoothstep(0.0, 0.1, d.y);
          vec3 nc = mix(nubeLuz, nubeSombra, smoothstep(0.5, 0.95, n) * 0.85);
          col = mix(col, nc, c * 0.94); }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  skyDome = new THREE.Mesh(new THREE.SphereGeometry(30000, 32, 16), mat); skyDome.renderOrder = -1; skyDome.frustumCulled = false; scene.add(skyDome);
  // lluvia (rayas) y nieve (copos) alrededor de la cámara
  const NP = 2600, lp = new Float32Array(NP * 6), np = new Float32Array(NP * 3);
  const rel = () => [(Math.random() - 0.5) * 70, Math.random() * 32 - 10, (Math.random() - 0.5) * 70];
  const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.BufferAttribute(lp, 3));
  lluvia = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: "#b4c2d2", transparent: true, opacity: 0, depthWrite: false }));
  lluvia.userData.g = Array.from({ length: NP }, rel); lluvia.frustumCulled = false; lluvia.visible = false; scene.add(lluvia);
  const ng = new THREE.BufferGeometry(); ng.setAttribute("position", new THREE.BufferAttribute(np, 3));
  nieveP = new THREE.Points(ng, new THREE.PointsMaterial({ color: "#ffffff", size: 0.16, transparent: true, opacity: 0, depthWrite: false }));
  nieveP.userData.g = Array.from({ length: NP }, rel); nieveP.frustumCulled = false; nieveP.visible = false; scene.add(nieveP);
  // faro del auto del jugador
  faro = new THREE.SpotLight("#fff2d0", 0, 70, 0.55, 0.7, 1.6); scene.add(faro, faro.target);
}
function buildPozosDeLuz() { // charcos de luz cálida bajo cada farol (se encienden al oscurecer)
  const g = new THREE.PlaneGeometry(15, 15); g.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ map: texLuz(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 });
  pozos = new THREE.Group(); pozos.visible = false; pozos.userData.mat = mat; scene.add(pozos);
  instTrozos(g, mat, LAMPARAS, ([x, y, z]) => _m4.makeTranslation(x, y + 0.22, z), 480, null, pozos);
  faroMat = new THREE.MeshBasicMaterial({ map: mat.map, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 });
}
const PAL = { topD: COL("#3f74bd"), horD: COL("#bcd0e4"), topG: COL("#7d8791"), horG: COL("#b9c0c6"), topN: COL("#03050c"), horN: COL("#0b1222"), horA: COL("#f2a25e"),
  solAlto: COL("#fff3dc"), solBajo: COL("#ff9a4a"), luna: COL("#8fa6d6"), blanco: COL("#ffffff"), gris: COL("#6f7882") };
const _ca = new THREE.Color(), _cb = new THREE.Color(), _v = new THREE.Vector3();
const sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let ambT = 0, sombraN = 0, encN = 0, frameN = 0;
function updateAmbiente(dt) {
  const C = window.CLIMA; if (!C || !skyU) return;
  ambT += dt;
  const [sx, sy, sz] = C.sol, dia = C.dia, noche = C.noche, nub = C.nubes;
  const atard = Math.max(0, 1 - Math.abs(sy) / 0.3) * (1 - nub * 0.7);
  const alto = sst(0, 0.35, sy);
  // cielo
  skyU.top.value.copy(PAL.topD).lerp(PAL.topG, nub * 0.85).lerp(PAL.topN, noche);
  _ca.copy(PAL.horD).lerp(PAL.horG, nub * 0.8).lerp(PAL.horA, atard * 0.75).lerp(PAL.horN, noche * (1 - atard * 0.5));
  skyU.hor.value.copy(_ca);
  if (sy > -0.06) { skyU.discoDir.value.set(sx, sy, sz); skyU.discoCol.value.copy(PAL.solBajo).lerp(PAL.solAlto, alto).multiplyScalar(2.2 * (1 - nub * 0.9)); }
  else { skyU.discoDir.value.set(-sx, -sy, -sz); skyU.discoCol.value.setRGB(0.75, 0.8, 1).multiplyScalar(0.7 * (1 - nub)); }
  skyU.noche.value = noche * (1 - nub);
  skyU.cobertura.value = nub;
  const w = window.wind || VIENTO0;
  skyU.despl.value.x += Math.cos(w.a) * w.s * dt * 0.00035; skyU.despl.value.y += Math.sin(w.a) * w.s * dt * 0.00035;
  const luzN = (0.1 + 0.9 * dia) * (1 - 0.3 * C.lluvia);
  skyU.nubeLuz.value.copy(PAL.blanco).lerp(PAL.horA, atard * 0.6).multiplyScalar(luzN);
  skyU.nubeSombra.value.copy(PAL.gris).multiplyScalar(luzN * (1 - 0.35 * nub));
  // sol / luna
  const f = player.car || player, fh = H(f.x, f.y);
  if (sy > 0) { _v.set(sx, Math.max(sy, 0.14), sz); sun.color.copy(PAL.solBajo).lerp(PAL.solAlto, alto); sun.intensity = 2.6 * sst(0, 0.12, sy) * (1 - 0.78 * nub * nub); }
  else { _v.set(-sx, Math.max(-sy, 0.2), -sz); sun.color.copy(PAL.luna); sun.intensity = 0.28 * (1 - nub * 0.7) * sst(0, 0.1, -sy); }
  sombraN++;
  if ((sombraN & 1) === 0 || (f.vx !== undefined && Math.abs(f.vx) + Math.abs(f.vy) > 7) || Math.abs(sun.target.position.x - f.x) + Math.abs(sun.target.position.z - f.y) > 30) {
    _v.normalize(); sun.position.set(f.x + _v.x * 140, fh + _v.y * 140, f.y + _v.z * 140); sun.target.position.set(f.x, fh, f.y);
    sun.shadow.needsUpdate = true; }
  hemi.intensity = 0.3 + 1.0 * dia * (1 - 0.3 * nub); hemi.color.copy(_ca).lerp(PAL.blanco, 0.35);
  scene.fog.color.copy(_ca); scene.fog.density = 0.00009 + 0.00005 * nub + 0.0007 * C.lluvia + 0.0011 * C.nieve;
  scene.environmentIntensity = 0.1 + 0.9 * dia * (1 - 0.3 * nub);
  // luces de la ciudad
  const enc = sst(0.25, 0.7, noche); encN = enc;
  for (const m of MATS_MURO) m.emissiveIntensity = enc * 1.4;
  for (const m of MATS_LAMP) m.emissiveIntensity = 0.3 + enc * 4;
  if (pozos) { pozos.visible = enc > 0.01; pozos.userData.mat.opacity = enc * 0.8; faroMat.opacity = enc * 0.75; }
  headMat.emissiveIntensity = 1.2 + enc * 4;
  const c = player.car;
  if (c && !c.dead && enc > 0.01) { const fx = Math.cos(c.a), fz = Math.sin(c.a), y = H(c.x, c.y);
    faro.position.set(c.x + fx * 1.6, y + 0.9, c.y + fz * 1.6); faro.target.position.set(c.x + fx * 22, y - 0.5, c.y + fz * 22); faro.intensity = enc * 900; }
  else faro.intensity = 0;
  // calles mojadas y nieve acumulada
  if (asfMat) { asfMat.roughness = 0.92 - 0.64 * C.mojado; asfMat.color.setScalar(1 - 0.4 * C.mojado + 0.25 * C.nevado); }
  const bl = C.nevado * (0.1 + 0.5 * dia);
  for (const m of MATS_NIEVE) m.emissiveIntensity = bl * (m.userData.k || 1);
  // lluvia y nieve
  const cam = camera.position, wx = Math.cos(w.a) * w.s, wz = Math.sin(w.a) * w.s;
  lluvia.visible = C.lluvia > 0.03; nieveP.visible = C.nieve > 0.03;
  if (lluvia.visible) {
    lluvia.material.opacity = 0.42 * C.lluvia; lluvia.position.copy(cam);
    const a = lluvia.geometry.attributes.position.array, vx = wx * 0.55, vz = wz * 0.55, vy = -26;
    lluvia.userData.g.forEach((p, i) => { p[0] += vx * dt; p[1] += vy * dt; p[2] += vz * dt;
      if (p[1] < -10) { p[0] = (Math.random() - 0.5) * 70; p[1] = 22; p[2] = (Math.random() - 0.5) * 70; }
      a[i * 6] = p[0]; a[i * 6 + 1] = p[1]; a[i * 6 + 2] = p[2]; a[i * 6 + 3] = p[0] - vx * 0.035; a[i * 6 + 4] = p[1] - vy * 0.035; a[i * 6 + 5] = p[2] - vz * 0.035; });
    lluvia.geometry.attributes.position.needsUpdate = true;
  }
  if (nieveP.visible) {
    nieveP.material.opacity = 0.95 * C.nieve; nieveP.position.copy(cam);
    const a = nieveP.geometry.attributes.position.array;
    nieveP.userData.g.forEach((p, i) => { p[0] += (wx * 0.4 + Math.sin(ambT * 1.3 + i) * 0.6) * dt; p[1] -= 2.3 * dt; p[2] += (wz * 0.4 + Math.cos(ambT * 1.1 + i * 1.7) * 0.6) * dt;
      if (p[1] < -10 || Math.abs(p[0]) > 36 || Math.abs(p[2]) > 36) { p[0] = (Math.random() - 0.5) * 70; p[1] = p[1] < -10 ? 22 : p[1]; p[2] = (Math.random() - 0.5) * 70; }
      a[i * 3] = p[0]; a[i * 3 + 1] = p[1]; a[i * 3 + 2] = p[2]; });
    nieveP.geometry.attributes.position.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ rejas de antejardín y cierre de parques
// En los barrios de Punta Arenas las casas no dan directo a la vereda: tienen antejardín con reja baja (fierro,
// madera pintada). El Parque María Behety tiene reja perimetral alta.
function buildRejas(M) {
  const cv = document.createElement("canvas"); cv.width = 64; cv.height = 32; const g = cv.getContext("2d");
  g.clearRect(0, 0, 64, 32); g.fillStyle = "#fff";
  for (let x = 2; x < 64; x += 8) g.fillRect(x, 0, 3, 32);
  g.fillRect(0, 5, 64, 3); g.fillRect(0, 24, 64, 3);
  const tex = aTex(cv);
  const mat = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide });
  const COLS = ["#f2f2f2", "#26282a", "#3f6a4a", "#7a5a3a", "#d8d2c2", "#1c1c1c", "#8a2f2a", "#2f4f6f"].map(COL);
  const RES = new Set(["residential", "living_street", "tertiary", "unclassified", "secondary"]);
  const ch = new Map(), tR = [], tB = [];
  const geoDe = (x, z) => { const k = Math.floor(x / 400) + "," + Math.floor(z / 400); let q = ch.get(k); if (!q) ch.set(k, q = new Geo()); return q; };
  const enEdificio = (x, z) => { gQuery(bGrid, bSt, x, z, x, z, tB); for (const i of tB) { const b = blds[i]; if (x >= b.bb[0] && x <= b.bb[2] && z >= b.bb[1] && z <= b.bb[3] && pip(x, z, b.p)) return true; } return false; };
  const tramo = (x1, z1, x2, z2, alto, col, rep) => { const L = Math.hypot(x2 - x1, z2 - z1), U = L / rep, y1 = H(x1, z1), y2 = H(x2, z2);
    geoDe((x1 + x2) / 2, (z1 + z2) / 2).quad([x1, y1, z1], [x2, y2, z2], [x2, y2 + alto, z2], [x1, y1 + alto, z1], col, [[0, 0], [U, 0], [U, 1], [0, 1]]); };
  roads.forEach((r, ri) => {
    if (!RES.has(r.k)) return;
    const pts = densify(r.p, 7), off = r.w / 2 + 3.35;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L;
      if (Math.hypot(ax, az) < 520) continue; // en el centro los edificios sí dan a la vereda
      for (const sd of [1, -1]) {
        const x1 = ax + nx * off * sd, z1 = az + nz * off * sd, x2 = bx + nx * off * sd, z2 = bz + nz * off * sd, mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
        const hs = (ri * 131 + (sd > 0 ? 7 : 3) + Math.floor(i / 3) * 17) >>> 0;
        if (hs % 6 === 0) continue;               // entrada de auto / portón abierto
        if (enEdificio(mx, mz)) continue;         // la casa llega a la línea: sin reja
        let casa = false; for (const d of [3, 7, 11, 15]) if (enEdificio(mx + nx * sd * d, mz + nz * sd * d)) { casa = true; break; }
        if (!casa) continue;                      // sitio vacío
        let cruce = false; gQuery(roadGrid, roadSt, mx - 1, mz - 1, mx + 1, mz + 1, tR);
        for (const j of tR) { if (j === ri) continue; const o = roads[j]; if (!o.d) continue;
          for (let v = 1; v < o.p.length; v++) { const [qx, qz] = nearestOnSeg(mx, mz, o.p[v - 1][0], o.p[v - 1][1], o.p[v][0], o.p[v][1]); if (Math.hypot(qx - mx, qz - mz) < o.w / 2 + 3.5) { cruce = true; break; } }
          if (cruce) break; }
        if (cruce) continue;
        tramo(x1, z1, x2, z2, hs % 5 === 0 ? 1.5 : 1.1, COLS[(hs >>> 3) % COLS.length], 1.6);
      }
    }
  });
  // reja perimetral del Parque María Behety (verde oscuro, 2 m)
  const pb = (M.pois || []).find(p => /Mar.a Behety/i.test(p.n));
  if (pb) {
    let best = null, bd = 1e12;
    for (const a of M.areas) { if (a.k !== "park" || a.p.length < 4) continue;
      const cx = a.p.reduce((s, q) => s + q[0], 0) / a.p.length, cz = a.p.reduce((s, q) => s + q[1], 0) / a.p.length, d = pip(pb.x, pb.y, a.p) ? 0 : Math.hypot(cx - pb.x, cz - pb.y);
      if (d < bd) { bd = d; best = a; } }
    if (best && bd < 300) { const vd = COL("#1f3a2a"), P = best.p;
      for (let v = 0; v < P.length; v++) { const a = P[v], b = P[(v + 1) % P.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6));
        for (let k = 0; k < n; k++) { if ((v * 7 + k) % 23 === 0) continue; // accesos
          tramo(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n, 2.0, vd, 1.2); } }
      window.__behety = [pb.x, pb.y]; }
  }
  for (const [k, q] of ch) { const [cx, cz] = k.split(",").map(Number), me = q.mesh(mat); registrar(me, cx * 400 + 200, cz * 400 + 200, 520); }
}

// ------------------------------------------------------------------ edificios emblemáticos (fotos / Street View)
function texFachada(o) { // fachada en canvas: muro, ventanas, arcos en planta baja
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = 128;
  const g = cv.getContext("2d");
  g.fillStyle = o.muro; g.fillRect(0, 0, 128, 128);
  if (o.juntas) { g.fillStyle = o.juntas; for (let y = 0; y < 128; y += 16) g.fillRect(0, y, 128, 1); }
  g.fillStyle = o.vidrio || "#2a3440";
  g.fillRect(36, 30, 56, 70);
  g.fillStyle = o.marco || "#efe7d6"; g.fillRect(32, 26, 64, 4); g.fillRect(32, 100, 64, 6); g.fillRect(62, 30, 4, 70);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function texArcos(muro) {
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = 128;
  const g = cv.getContext("2d"); g.fillStyle = muro; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#1d2228"; g.beginPath(); g.moveTo(22, 128); g.lineTo(22, 60); g.arc(64, 60, 42, Math.PI, 0); g.lineTo(106, 128); g.fill();
  g.fillStyle = "rgba(255,240,200,.25)"; g.fillRect(30, 70, 68, 58);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
// extruye una planta con una textura de fachada (uv: ancho de módulo y alto de piso)
function extruirConFachada(p, y0, y1, mat, modulo = 3.2, piso = 3.2, techoCol = "#5b5a56") {
  const pos = [], uv = [];
  for (let v = 0; v < p.length; v++) {
    const a = p[v], c = p[(v + 1) % p.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]), U = L / modulo, V = (y1 - y0) / piso;
    pos.push(a[0], y0, a[1], c[0], y0, c[1], c[0], y1, c[1], a[0], y0, a[1], c[0], y1, c[1], a[0], y1, a[1]);
    uv.push(0, 0, U, 0, U, V, 0, 0, U, V, 0, V);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  mat.side = THREE.DoubleSide;
  const muros = new THREE.Mesh(g, mat); muros.castShadow = muros.receiveShadow = true; scene.add(muros);
  const techo = new Geo(); flatPoly(techo, p, y1, COL(techoCol), true);
  scene.add(techo.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
}
function emblematicos(M) {
  const map = new Map(), pois = M.pois || [];
  const buscar = (nombre) => { const p = pois.find(q => q.n === nombre); if (!p) return -1;
    let best = -1, ba = 1e12;
    M.buildings.forEach((b, i) => { if (window.pip(p.x, p.y, b.p)) { const a = Math.abs(b.p.reduce((s, q, k) => { const r = b.p[(k + 1) % b.p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0)); if (a < ba) { ba = a; best = i; } } });
    if (best < 0) { let bd = 900; M.buildings.forEach((b, i) => { const cx = b.p.reduce((s, q) => s + q[0], 0) / b.p.length, cy = b.p.reduce((s, q) => s + q[1], 0) / b.p.length; const d = (cx - p.x) ** 2 + (cy - p.y) ** 2; if (d < bd) { bd = d; best = i; } }); }
    return best; };
  // Hotel Cabo de Hornos (1962, 8 pisos, frente a la Plaza de Armas): piedra beige, arcos en planta baja
  const hc = buscar("Hotel Cabo de Hornos");
  if (hc >= 0) map.set(hc, (b) => {
    let base = 1e9; for (const q of b.p) base = Math.min(base, H(q[0], q[1]));
    const piedra = new THREE.MeshStandardMaterial({ map: texFachada({ muro: "#cdb894", juntas: "#bba57f", vidrio: "#26303a", marco: "#e8dcc2" }), roughness: 0.85 });
    const arcos = new THREE.MeshStandardMaterial({ map: texArcos("#c4ad86"), roughness: 0.85 });
    extruirConFachada(b.p, base - 3, base + 4.5, arcos, 4.2, 4.5 + 3);
    extruirConFachada(b.p, base + 4.5, base + 27.5, piedra, 3.0, 2.9, "#6a655c");
  });
  // Hotel Casino Dreams: torre cilíndrica de vidrio azulado sobre un basamento, junto a la Costanera
  const dr = buscar("Hotel Casino Dreams Punta Arenas") >= 0 ? buscar("Hotel Casino Dreams Punta Arenas") : buscar("Hotel Casino Dreams");
  if (dr >= 0) map.set(dr, (b) => {
    let base = 1e9; for (const q of b.p) base = Math.min(base, H(q[0], q[1]));
    const beige = new THREE.MeshStandardMaterial({ map: texFachada({ muro: "#d8d2c6", vidrio: "#33414d", marco: "#f2efe8" }), roughness: 0.7 });
    extruirConFachada(b.p, base - 3, base + 8, beige, 4, 4, "#8a8f94");
    const cx = b.p.reduce((s, q) => s + q[0], 0) / b.p.length, cz = b.p.reduce((s, q) => s + q[1], 0) / b.p.length;
    const hT = 42, r = 14;
    const vidrio = new THREE.MeshPhysicalMaterial({ color: "#5d86a8", metalness: 0.9, roughness: 0.07, clearcoat: 1, envMapIntensity: 1.8 });
    const torre = new THREE.Mesh(new THREE.CylinderGeometry(r, r, hT, 48), vidrio); torre.position.set(cx, base + 8 + hT / 2, cz); torre.castShadow = true; scene.add(torre);
    const losa = new THREE.MeshStandardMaterial({ color: "#c9ced2", roughness: 0.6 });
    for (let y = 3.5; y < hT; y += 3.5) { const l = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.12, r + 0.12, 0.25, 48, 1, true), losa); l.position.set(cx, base + 8 + y, cz); scene.add(l); }
    const corona = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.6, r + 0.6, 1.6, 48), losa); corona.position.set(cx, base + 8 + hT + 0.8, cz); scene.add(corona);
    window.__dreams = { x: cx, y: cz, r };
  });
  // Plaza de Armas: lo único construido dentro es el quiosco octogonal vidriado de techo verde (Street View)
  M.buildings.forEach((b, i) => {
    if (map.has(i)) return;
    const cx = b.p.reduce((s, q) => s + q[0], 0) / b.p.length, cz = b.p.reduce((s, q) => s + q[1], 0) / b.p.length;
    if (Math.hypot(cx, cz) > 62) return;
    map.set(i, () => {
      if (Math.hypot(cx, cz) < 9) return; // encima del monumento: nada
      (window.KIOSCOS = window.KIOSCOS || []).push([cx, cz]);
      const y = H(cx, cz), g = new THREE.Group();
      const m = (geo, mat, py) => { const me = new THREE.Mesh(geo, mat); me.position.y = py; me.castShadow = true; g.add(me); return me; };
      m(new THREE.CylinderGeometry(3.3, 3.4, 0.9, 8), new THREE.MeshStandardMaterial({ color: "#8a3a2e", roughness: 0.8 }), 0.45);
      m(new THREE.CylinderGeometry(3.05, 3.05, 2.3, 8), new THREE.MeshPhysicalMaterial({ color: "#25323c", metalness: 0.3, roughness: 0.08 }), 2.05);
      const marco = new THREE.MeshStandardMaterial({ color: "#efe9da", roughness: 0.7 });
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8, p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.3, 0.16), marco); p.position.set(Math.cos(a) * 3.1, 2.05, Math.sin(a) * 3.1); g.add(p); }
      m(new THREE.CylinderGeometry(3.25, 3.25, 0.18, 8), marco, 3.25);
      m(new THREE.ConeGeometry(4.0, 1.7, 8), new THREE.MeshStandardMaterial({ color: "#2f5a48", roughness: 0.5, metalness: 0.3 }), 4.2).rotation.y = Math.PI / 8;
      m(new THREE.SphereGeometry(0.16, 8, 6), marco, 5.15);
      g.position.set(cx, y, cz); scene.add(g);
    });
  });
  // --- helpers
  const baseDe = (b) => { let m = 1e9; for (const q of b.p) m = Math.min(m, H(q[0], q[1])); return m; };
  const centro = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
  const mat = (o) => new THREE.MeshStandardMaterial({ map: texFachada(o), roughness: 0.8 });
  const matA = (muro) => new THREE.MeshStandardMaterial({ map: texArcos(muro), roughness: 0.8 });
  function mansarda(p, y, alto, inset, col = "#3d4148") { // techo francés: faldón inclinado oscuro + buhardas
    const [cx, cz] = centro(p), g = new Geo(), c = COL(col);
    const ins = p.map(([x, z]) => { const dx = cx - x, dz = cz - z, d = Math.hypot(dx, dz) || 1; return [x + dx / d * Math.min(inset, d * 0.45), z + dz / d * Math.min(inset, d * 0.45)]; });
    for (let v = 0; v < p.length; v++) { const w = (v + 1) % p.length;
      g.quad([p[v][0], y, p[v][1]], [p[w][0], y, p[w][1]], [ins[w][0], y + alto, ins[w][1]], [ins[v][0], y + alto, ins[v][1]], c); }
    flatPoly(g, ins, y + alto, c, true);
    scene.add(g.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.2, side: THREE.DoubleSide })));
    // buhardas (ventanas en el techo) cada ~4 m
    const dg = new THREE.BoxGeometry(1.1, 1.4, 0.9), dm = new THREE.MeshStandardMaterial({ color: "#e8e0cc", roughness: 0.7 });
    for (let v = 0; v < p.length; v++) { const w = (v + 1) % p.length, L = Math.hypot(p[w][0] - p[v][0], p[w][1] - p[v][1]);
      for (let t = 2.5; t < L - 2; t += 4) { const k = t / L, x = p[v][0] + (p[w][0] - p[v][0]) * k, z = p[v][1] + (p[w][1] - p[v][1]) * k;
        const xi = x + (cx - x) * 0.06, zi = z + (cz - z) * 0.06; const d = new THREE.Mesh(dg, dm); d.position.set(xi, y + alto * 0.45, zi);
        d.rotation.y = -Math.atan2(p[w][1] - p[v][1], p[w][0] - p[v][0]); scene.add(d); } }
  }
  // Palacio Sara Braun (Numa Mayer, 1895-1905): neoclásico francés, 2 pisos beige-amarillo y mansarda oscura
  for (const nombre of ["Palacio Sara Braun", "Palacio Braun Menéndez", "Palacio José Menéndez"]) {
    const i = buscar(nombre); if (i < 0 || map.has(i)) continue;
    map.set(i, (b) => { const y = baseDe(b);
      extruirConFachada(b.p, y - 3, y + 9.5, mat({ muro: "#d9c48f", juntas: "#cbb47c", vidrio: "#2b3540", marco: "#f3ead2" }), 3.0, 4.7);
      mansarda(b.p, y + 9.5, 3.6, 2.2); });
  }
  // Catedral Sagrado Corazón: fachada blanca con pilastras crema, nave alta y campanario de 30 m hasta la cruz
  const ca = buscar("Catedral de Punta Arenas");
  if (ca >= 0 && !map.has(ca)) map.set(ca, (b) => { const y = baseDe(b);
    extruirConFachada(b.p, y - 3, y + 15, matA("#f1ede3"), 4.5, 18, "#7d8288");
    // frente = lado más cercano a la plaza; torre en ese frente
    let fv = 0, fd = 1e9; for (let v = 0; v < b.p.length; v++) { const w = (v + 1) % b.p.length, mx = (b.p[v][0] + b.p[w][0]) / 2, mz = (b.p[v][1] + b.p[w][1]) / 2, d = Math.hypot(mx, mz); if (d < fd) { fd = d; fv = v; } }
    const a = b.p[fv], c = b.p[(fv + 1) % b.p.length], [cx, cz] = centro(b.p);
    const tx = (a[0] + c[0]) / 2 + (cx - (a[0] + c[0]) / 2) * 0.12, tz = (a[1] + c[1]) / 2 + (cz - (a[1] + c[1]) / 2) * 0.12;
    const blanco = new THREE.MeshStandardMaterial({ map: texArcos("#f4f0e6"), roughness: 0.8 }), crema = new THREE.MeshStandardMaterial({ color: "#e2cf9a", roughness: 0.8 });
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(6, 20, 6), blanco); t1.position.set(tx, y + 10, tz);
    const banda = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.6, 6.4), crema); banda.position.set(tx, y + 15, tz);
    const camp = new THREE.Mesh(new THREE.BoxGeometry(4.6, 5, 4.6), blanco); camp.position.set(tx, y + 22.5, tz);
    const cup = new THREE.Mesh(new THREE.ConeGeometry(3.4, 4.5, 4), new THREE.MeshStandardMaterial({ color: "#6d747b", metalness: 0.4, roughness: 0.5 })); cup.position.set(tx, y + 27.2, tz); cup.rotation.y = Math.PI / 4;
    const cruz1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.6, 0.2), crema), cruz2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.2), crema);
    cruz1.position.set(tx, y + 30.2, tz); cruz2.position.set(tx, y + 30.5, tz);
    for (const m of [t1, banda, camp, cup, cruz1, cruz2]) { m.rotation.y += -Math.atan2(c[1] - a[1], c[0] - a[0]); m.castShadow = true; scene.add(m); }
  });
  // Teatro Municipal (neoclásico crema, ventanales en arco) y Palacio de Gobierno (piedra gris con balcones)
  const te = buscar("Teatro Municipal");
  if (te >= 0 && !map.has(te)) map.set(te, (b) => { const y = baseDe(b);
    extruirConFachada(b.p, y - 3, y + 6, matA("#e4d8bf"), 4.0, 9);
    extruirConFachada(b.p, y + 6, y + 14, mat({ muro: "#e4d8bf", juntas: "#d6c9ad", vidrio: "#2f3842", marco: "#f6f0e2" }), 3.4, 4, "#8a8a86"); });
  const go = buscar("Palacio de Gobierno de Magallanes - Intendencia");
  if (go >= 0 && !map.has(go)) map.set(go, (b) => { const y = baseDe(b);
    extruirConFachada(b.p, y - 3, y + 13, mat({ muro: "#aca79d", juntas: "#9c978d", vidrio: "#2c333b", marco: "#d9d4c8" }), 3.2, 4.3, "#55585c"); });
  return map;
}
// Letras "PUNTA ARENAS" en la Costanera (letras blancas recortadas sobre un pedestal)
function letrasPuntaArenas(M) {
  const p = (M.pois || []).find(q => q.n === "Letras Punta Arenas 500 años") || (M.pois || []).find(q => q.n === "Punta Arenas Sign");
  if (!p) return;
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 160;
  const g = cv.getContext("2d"); g.font = "bold 132px Arial Black, Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 10; g.strokeStyle = "#1d3b6b"; g.strokeText("PUNTA ARENAS", 512, 86); g.fillStyle = "#ffffff"; g.fillText("PUNTA ARENAS", 512, 86);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.4 });
  const y = Math.max(1.6, H(p.x, p.y));
  const grupo = new THREE.Group();
  for (let k = 0; k < 6; k++) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.2), mat); pl.position.z = k * 0.06 - 0.15; grupo.add(pl); } // grosor
  const ped = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.5, 1.2), new THREE.MeshStandardMaterial({ color: "#9a9993", roughness: 0.9 })); ped.position.y = -1.35; grupo.add(ped);
  grupo.position.set(p.x, y + 1.6, p.y);
  grupo.rotation.y = -Math.atan2(-p.y, -p.x) + Math.PI / 2; // de cara a la ciudad
  scene.add(grupo);
}

// ------------------------------------------------------------------ Estrecho de Magallanes
let olas = null, olaT = 0, espuma = null, olaU = null, marT = 0;
function buildMar(M) {
  // plano de agua (se ve donde el terreno queda bajo 0 m, o sea, en el mar)
  const g = new THREE.PlaneGeometry(200000, 200000); g.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color: "#2b4a63", metalness: 0.25, roughness: 0.22 });
  const sea = new THREE.Mesh(g, mat); sea.position.y = -0.15; scene.add(sea);
  // parche de olas que sigue a la cámara (geometría animada con suma de senos; amplitud según viento)
  const og = new THREE.PlaneGeometry(900, 900, 150, 150); og.rotateX(-Math.PI / 2);
  const om = new THREE.MeshStandardMaterial({ color: "#2f5470", metalness: 0.3, roughness: 0.18, transparent: true, opacity: 0.94 });
  olaU = { uT: { value: 0 }, uAmp: { value: 0.2 }, uOff: { value: new THREE.Vector2() } };
  om.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, olaU);
    sh.vertexShader = "uniform float uT; uniform float uAmp; uniform vec2 uOff;\n" + sh.vertexShader
      .replace("#include <beginnormal_vertex>", `float olaX = position.x + uOff.x, olaZ = position.z + uOff.y;
        float ola1 = olaX * 0.09 + uT * 1.6, ola2 = olaX * 0.05 - olaZ * 0.07 + uT * 1.1, ola3 = olaZ * 0.17 + olaX * 0.03 + uT * 2.3;
        vec3 objectNormal = normalize(vec3(-uAmp * (0.09 * cos(ola1) + 0.03 * cos(ola2) + 0.0105 * cos(ola3)), 1.0, -uAmp * (-0.042 * cos(ola2) + 0.0595 * cos(ola3))));`)
      .replace("#include <begin_vertex>", "vec3 transformed = vec3(position.x, uAmp * (sin(ola1) + 0.6 * sin(ola2) + 0.35 * sin(ola3)), position.z);"); };
  olas = new THREE.Mesh(og, om);
  scene.add(olas);
  // espuma en la línea de costa (borde del polígono del mar, sin los puntos lejanos de cierre)
  const coast = M.sea.slice(0, -2), foam = new Geo(), white = COL("#f2f5f7");
  for (let i = 1; i < coast.length; i++) {
    const [ax, az] = coast[i - 1], [bx, bz] = coast[i], L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L;
    // el agua queda a la derecha del recorrido (sur->norte): la espuma hacia el lado del mar
    foam.quad([ax, 0.12, az], [bx, 0.12, bz], [bx - nx * 3.5, 0.12, bz - nz * 3.5], [ax - nx * 3.5, 0.12, az - nz * 3.5], white);
  }
  espuma = foam.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false }));
  scene.add(espuma);
}
function updateMar(dt) {
  if (!olas) return;
  olaT += dt;
  const cx = Math.round(camera.position.x / 6) * 6, cz = Math.round(camera.position.z / 6) * 6;
  if ((marT -= dt) <= 0) { marT = 1.5; let c = window.inSea(cx, cz); // el parche de olas (±450 m) solo se dibuja si hay mar a su alcance
    for (let k = 0; k < 12 && !c; k++) { const a = k * Math.PI / 6; c = window.inSea(cx + Math.cos(a) * 230, cz + Math.sin(a) * 230) || window.inSea(cx + Math.cos(a) * 460, cz + Math.sin(a) * 460); }
    olas.visible = !!c || camera.position.y > 60; }
  olas.position.set(cx, 0, cz);
  const ws = window.wind ? window.wind.s : 10; // con ráfagas, más oleaje
  olaU.uT.value = olaT % 6283.18; olaU.uAmp.value = 0.12 + ws * 0.018; olaU.uOff.value.set(cx, cz);
  espuma.material.opacity = 0.35 + 0.25 * Math.sin(olaT * 1.3);
}

// ------------------------------------------------------------------ horizonte: cerros del oeste y Tierra del Fuego
function buildLejano() {
  const L = window.LEJANO; if (!L) return;
  const g = new THREE.PlaneGeometry((L.w - 1) * L.step, (L.h - 1) * L.step, L.w - 1, L.h - 1);
  g.rotateX(-Math.PI / 2); g.translate(L.x0 + (L.w - 1) * L.step / 2, 0, L.y0 + (L.h - 1) * L.step / 2);
  const pos = g.attributes.position, cols = [], c = new THREE.Color();
  const bruma = COL("#b9c3cc"), estepa = COL("#7d7a55"), bosque = COL("#2f4a2c"), alto = COL("#6b6658"), nieve = COL("#e8ecef");
  for (let i = 0; i < pos.count; i++) {
    const z = L.z[i];
    const D = window.MAP.dem, px = pos.getX(i), pz = pos.getZ(i);
    const dentro = D && px > D.x0 + 200 && px < D.x0 + (D.w - 1) * D.step - 200 && pz > D.y0 + 200 && pz < D.y0 + (D.h - 1) * D.step - 200;
    pos.setY(i, dentro ? -30 : z <= 0 ? -6 : z - 4); // dentro de la ciudad manda el terreno detallado
    if (z < 120) c.copy(estepa); else if (z < 450) c.copy(estepa).lerp(bosque, Math.min(1, (z - 120) / 150)); // bosque de lenga en los cerros
    else if (z < 700) c.copy(bosque).lerp(alto, (z - 450) / 250); else c.copy(alto).lerp(nieve, Math.min(1, (z - 700) / 120));
    // bruma atmosférica propia (la niebla general borraría Tierra del Fuego a 30-40 km)
    const dist = Math.hypot(px, pz); c.lerp(bruma, Math.min(0.82, Math.pow(dist / 48000, 0.8)));
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, fog: false })));
}

// ------------------------------------------------------------------ Costanera del Estrecho (Street View)
// Del lado del mar: franja de pasto seco, ciclovía roja con línea blanca segmentada, paseo de hormigón claro,
// hilera de pilares cuadrados de hormigón, faroles delgados oscuros y parapeto blanco ondulado sobre el agua.
function buildCostanera(M) {
  const inSea = window.inSea;
  const geo = new Geo(), dash = new Geo();
  const cPasto = COL("#9b9060"), cCiclo = COL("#b5574b"), cPaseo = COL("#bdb9b0"), cParapeto = COL("#ecebe6"), cBlanco = COL("#f4f4f4");
  const pilares = [], faroles = [], DRC = new Set(M.drivable);
  for (const r of M.roads) {
    if (!/Costanera del Estrecho/i.test(r.n)) continue;
    const w = (M.roadW[r.k] || 10) / 2;
    const pts = densify(r.p, 4);
    // por punto: lado del mar y distancia a la costa; luego suavizado para que el paseo sea continuo
    const info = pts.map(([x, z], i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, side = 0;
      for (let d = 8; d <= 90 && !side; d += 4) { if (inSea(x + nx * d, z + nz * d)) side = 1; else if (inSea(x - nx * d, z - nz * d)) side = -1; }
      let costa = 0; if (side) { nx *= side; nz *= side; costa = 8; while (costa < 95 && !inSea(x + nx * costa, z + nz * costa)) costa += 1;
        // si hay edificios entre la calle y el mar, ese no es el lado del paseo
        for (let d = 6; d < Math.min(costa, 40); d += 3) { const qx = x + nx * d, qz = z + nz * d; const tmp = []; gQuery(bGrid, bSt, qx, qz, qx, qz, tmp);
          if (tmp.some(i => window.pip(qx, qz, blds[i].p))) { side = 0; break; } } }
      return { side, costa, nx, nz };
    });
    // doble vía: decidir por calle completa cuál calzada da al mar (votación por puntos)
    { let votos = 0, total = 0;
      for (let i = 0; i < pts.length; i += 3) { const I = info[i]; if (!I.side) continue; total++;
        const [x, z] = pts[i];
        hay: for (const r2 of M.roads) { if (r2 === r || !DRC.has(r2.k)) continue;
          for (let v = 1; v < r2.p.length; v++) { const p0 = r2.p[v - 1], p1 = r2.p[v];
            if (Math.abs(p0[0] - x) > 60 && Math.abs(p1[0] - x) > 60) continue;
            for (let d = 4; d <= 24; d += 2) { const qx = x + I.nx * d, qz = z + I.nz * d, dx = p1[0] - p0[0], dz = p1[1] - p0[1], LL = dx * dx + dz * dz;
              let t = LL ? ((qx - p0[0]) * dx + (qz - p0[1]) * dz) / LL : 0; t = Math.max(0, Math.min(1, t));
              if (Math.hypot(p0[0] + dx * t - qx, p0[1] + dz * t - qz) < (M.roadW[r2.k] || 7) / 2) { votos++; break hay; } } } } }
      r.__tierra = total > 0 && votos / total > 0.5; }
    for (let k = 0; k < 3; k++) for (let i = 1; i < info.length - 1; i++) if (info[i].side && info[i - 1].side && info[i + 1].side) info[i].costa = (info[i - 1].costa + info[i].costa * 2 + info[i + 1].costa) / 4;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L;
      const I = info[i], I0 = info[i - 1];
      if (!I.side || !I0.side || I.side !== I0.side) continue;
      if (r.__tierra) continue; // calzada interior de la doble vía
      const nx = (I.nx + I0.nx) / 2, nz = (I.nz + I0.nz) / 2;
      const costa = (I.costa + I0.costa) / 2;
      const o0 = w + 0.3, borde = Math.max(o0 + 9, costa + 2); // el paseo se construye hasta un poco sobre el agua (relleno)
      // si hay otra calzada (doble vía) más cerca del mar, empezar después de ella
      const yA = Math.max(1.4, H(ax + nx * o0, az + nz * o0)) + 0.12, yB = Math.max(1.4, H(bx + nx * o0, bz + nz * o0)) + 0.12;
      const band = (o1, o2, col, dy = 0) => geo.quad([ax + nx * o1, yA + dy, az + nz * o1], [bx + nx * o1, yB + dy, bz + nz * o1], [bx + nx * o2, yB + dy, bz + nz * o2], [ax + nx * o2, yA + dy, az + nz * o2], col);
      band(o0, o0 + 2.5, cPasto);
      band(o0 + 2.5, o0 + 5.0, cCiclo, 0.01);
      band(o0 + 5.0, borde, cPaseo);
      // línea blanca segmentada de la ciclovía
      if (i % 2 === 0) { const oc = o0 + 3.75; dash.quad([ax + nx * (oc - 0.06), yA + 0.03, az + nz * (oc - 0.06)], [ax + ux * 2 + nx * (oc - 0.06), yA + 0.03, az + uz * 2 + nz * (oc - 0.06)], [ax + ux * 2 + nx * (oc + 0.06), yA + 0.03, az + uz * 2 + nz * (oc + 0.06)], [ax + nx * (oc + 0.06), yA + 0.03, az + nz * (oc + 0.06)], cBlanco); }
      // parapeto blanco ondulado (muro hasta el agua por fuera)
      const ond = 0.9 + 0.12 * Math.sin(i * 0.9);
      geo.quad([ax + nx * borde, -1.5, az + nz * borde], [bx + nx * borde, -1.5, bz + nz * borde], [bx + nx * borde, yB + ond, bz + nz * borde], [ax + nx * borde, yA + ond, az + nz * borde], cParapeto);
      geo.quad([ax + nx * (borde - 0.35), yA, az + nz * (borde - 0.35)], [bx + nx * (borde - 0.35), yB, bz + nz * (borde - 0.35)], [bx + nx * (borde - 0.35), yB + ond, bz + nz * (borde - 0.35)], [ax + nx * (borde - 0.35), yA + ond, az + nz * (borde - 0.35)], cParapeto);
      geo.quad([ax + nx * (borde - 0.35), yA + ond, az + nz * (borde - 0.35)], [bx + nx * (borde - 0.35), yB + ond, bz + nz * (borde - 0.35)], [bx + nx * borde, yB + ond, bz + nz * borde], [ax + nx * borde, yA + ond, az + nz * borde], cParapeto);
      if (i % 2 === 0) pilares.push([ax + nx * (o0 + 7.5), yA, az + nz * (o0 + 7.5)]);
      if (i % 6 === 0) faroles.push([ax + nx * (o0 + 5.6), yA, az + nz * (o0 + 5.6)]);
    }
  }
  geo.trozos(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), 1500, (me) => { me.receiveShadow = true; });
  dash.trozos(new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }), 450);
  const inst = (gm, mat, list) => instTrozos(gm, mat, list, enPos, 600, (im) => { im.castShadow = true; });
  const pg = new THREE.BoxGeometry(0.4, 2.8, 0.4); pg.translate(0, 1.4, 0);
  inst(pg, new THREE.MeshStandardMaterial({ color: "#a3a29d", roughness: 0.9 }), pilares);
  const fg = new THREE.CylinderGeometry(0.06, 0.09, 5.5, 8); fg.translate(0, 2.75, 0);
  const fh = new THREE.CylinderGeometry(0.2, 0.12, 0.5, 8); fh.translate(0, 5.7, 0);
  inst(fg, new THREE.MeshStandardMaterial({ color: "#1d2533", metalness: 0.6, roughness: 0.4 }), faroles);
  inst(fh, new THREE.MeshStandardMaterial({ color: "#fff6dd", emissive: "#ffe9b0", emissiveIntensity: 0.4 }), faroles);
}

// ------------------------------------------------------------------ ríos en su "hoyo"
function carveMap(M, D) {
  const carve = new Float32Array(D.w * D.h);
  for (const r of M.rivers) {
    if (r.u) continue;
    const reach = r.w / 2 + (r.t === "canal" ? 0 : r.d * 0.9) + 16;
    for (const [x, z] of densify(r.p, 6)) {
      const i0 = Math.floor((x - reach - D.x0) / D.step), i1 = Math.ceil((x + reach - D.x0) / D.step);
      const j0 = Math.floor((z - reach - D.y0) / D.step), j1 = Math.ceil((z + reach - D.y0) / D.step);
      for (let j = Math.max(0, j0); j <= Math.min(D.h - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(D.w - 1, i1); i++) {
        const gx = D.x0 + i * D.step, gz = D.y0 + j * D.step, d = Math.hypot(gx - x, gz - z);
        if (d < reach) carve[j * D.w + i] = Math.max(carve[j * D.w + i], r.d + 0.8); // todo el entorno bajo el fondo: las orillas las tapa la franja
      }
    }
  }
  return carve;
}
function buildRivers(M) {
  const DR = new Set(M.drivable);
  // segmentos de calles con puente (para no poner baranda del río encima del puente)
  const roadSegs = [];
  let cx0 = 1e9, cz0 = 1e9, cx1 = -1e9, cz1 = -1e9;
  for (const r of M.rivers) if (r.t === "canal" && !r.u) for (const [x, z] of r.p) { cx0 = Math.min(cx0, x); cz0 = Math.min(cz0, z); cx1 = Math.max(cx1, x); cz1 = Math.max(cz1, z); }
  const inBox = ([x, z]) => x > cx0 - 40 && x < cx1 + 40 && z > cz0 - 40 && z < cz1 + 40;
  for (const r of M.roads) if (DR.has(r.k) || r.b) for (let i = 1; i < r.p.length; i++) if (inBox(r.p[i - 1]) || inBox(r.p[i])) roadSegs.push([r.p[i - 1], r.p[i], (M.roadW[r.k] || 6) / 2 + 1.5]);
  const onRoad = (x, z) => {
    for (const [A, B, hw] of roadSegs) {
      if (Math.abs(A[0] - x) > 60 && Math.abs(B[0] - x) > 60) continue;
      const dx = B[0] - A[0], dz = B[1] - A[1], L = dx * dx + dz * dz;
      let t = L ? ((x - A[0]) * dx + (z - A[1]) * dz) / L : 0; t = Math.max(0, Math.min(1, t));
      if (Math.hypot(A[0] + dx * t - x, A[1] + dz * t - z) < hw) return true;
    }
    return false;
  };
  const wall = new Geo(), water = new Geo(), bank = new Geo();
  const cWall = COL("#9a978e"), cFloor = COL("#7d7a70"), cWater = COL("#4e5c63"), cGrass = COL("#56663f"), cBank = COL("#6a6a48");
  const rails = [], posts = [];
  for (const r of M.rivers) {
    if (r.u) continue;
    const pts = densify(r.p, 3), hw = r.w / 2;
    // altura del borde = la menor de ambas orillas (suavizada)
    const tops = pts.map(([x, z], i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
      return Math.min(H(x + nx * (hw + 1), z + nz * (hw + 1)), H(x - nx * (hw + 1), z - nz * (hw + 1)));
    });
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
      const ta = tops[i - 1], tb = tops[i], ba = ta - r.d, bb = tb - r.d;
      const canal = r.t === "canal";
      const inset = canal ? 0 : r.d * 0.9; // los zanjones tienen talud
      // fondo y agua
      const fw = hw - (canal ? 0 : Math.min(hw * 0.6, 0.6));
      water.quad([ax + nx * fw, ba + 0.35, az + nz * fw], [bx + nx * fw, bb + 0.35, bz + nz * fw], [bx - nx * fw, bb + 0.35, bz - nz * fw], [ax - nx * fw, ba + 0.35, az - nz * fw], cWater);
      wall.quad([ax + nx * fw, ba, az + nz * fw], [bx + nx * fw, bb, bz + nz * fw], [bx - nx * fw, bb, bz - nz * fw], [ax - nx * fw, ba, az - nz * fw], cFloor);
      for (const sd of [1, -1]) {
        const o1 = (fw) * sd, o2 = (hw + inset) * sd;
        // muro vertical (canal) o talud de pasto (zanjón)
        const col = canal ? cWall : cBank;
        wall.quad([ax + nx * o1, ba, az + nz * o1], [bx + nx * o1, bb, bz + nz * o1], [bx + nx * o2, tb + 0.05, bz + nz * o2], [ax + nx * o2, ta + 0.05, az + nz * o2], col);
        // franja de orilla a nivel de calle (tapa la caída del terreno rebajado)
        // orilla a nivel de calle: 1.8 m de vereda (canal) y luego pasto hasta 32 m (cubre el terreno rebajado)
        const oc = (hw + inset + (canal ? 1.8 : 0.01)) * sd, o3 = (hw + inset + 32) * sd;
        const Pq = (x, z, k) => [x, H(x, z) + k, z];
        if (canal) bank.quad([ax + nx * o2, ta + 0.04, az + nz * o2], [bx + nx * o2, tb + 0.04, bz + nz * o2], Pq(bx + nx * oc, bz + nz * oc, 0.04), Pq(ax + nx * oc, az + nz * oc, 0.04), COL("#8c8a83"));
        // en curvas la franja del lado interno puede cruzar el cauce: acortarla
        let o3b = o3;
        for (let k = 0; k < 6 && (window.enCauce(ax + nx * o3b, az + nz * o3b, 0.5) || window.enCauce(bx + nx * o3b, bz + nz * o3b, 0.5) || window.enCauce((ax + bx) / 2 + nx * o3b * 0.5, (az + bz) / 2 + nz * o3b * 0.5, 0.5)); k++) o3b = oc + (o3b - oc) * 0.5;
        if (!window.enCauce(ax + nx * o3b, az + nz * o3b, 0.5))
          bank.quad(Pq(ax + nx * oc, az + nz * oc, 0.025), Pq(bx + nx * oc, bz + nz * oc, 0.025), Pq(bx + nx * o3b, bz + nz * o3b, 0.0), Pq(ax + nx * o3b, az + nz * o3b, 0.0), cGrass);
        // baranda verde (Las Minas, como en Street View) salvo sobre puentes
        if (canal) {
          const px = ax + nx * (o2 + sd * 0.2), pz = az + nz * (o2 + sd * 0.2);
          const qx = bx + nx * (o2 + sd * 0.2), qz = bz + nz * (o2 + sd * 0.2);
          if (!onRoad(px, pz) && !onRoad(qx, qz)) {
            rails.push(px, ta + 1.0, pz, qx, tb + 1.0, qz, px, ta + 0.5, pz, qx, tb + 0.5, qz);
            if (i % 1 === 0) posts.push([px, ta, pz]);
          }
        }
      }
    }
  }
  wall.trozos(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 1300, (me) => { me.receiveShadow = true; });
  bank.trozos(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 1300);
  water.trozos(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.1, roughness: 0.15, transparent: true, opacity: 0.9 }), 1300);
  // baranda verde: dos pasamanos + postes (por celdas)
  { const railMat = new THREE.LineBasicMaterial({ color: "#2f7a4a" }), cel = new Map();
    for (let i = 0; i < rails.length; i += 6) { const k = Math.floor(rails[i] / CELDA) + "," + Math.floor(rails[i + 2] / CELDA); let l = cel.get(k); if (!l) cel.set(k, l = []); for (let j = 0; j < 6; j++) l.push(rails[i + j]); }
    for (const [k, l] of cel) { const [cx, cz] = k.split(",").map(Number), rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.Float32BufferAttribute(l, 3)); rg.computeBoundingSphere();
      registrar(new THREE.LineSegments(rg, railMat), (cx + 0.5) * CELDA, (cz + 0.5) * CELDA, 420); } }
  const pg = new THREE.BoxGeometry(0.06, 1.0, 0.06); pg.translate(0, 0.5, 0);
  instTrozos(pg, new THREE.MeshStandardMaterial({ color: "#2f7a4a", metalness: 0.4, roughness: 0.5 }), posts, enPos, 320);
  // puentes: parapetos de hormigón a ambos lados
  const par = new Geo(), cPar = COL("#a9a69c");
  for (const r of M.roads) {
    if (!r.b) continue;
    const hw = (M.roadW[r.k] || 6) / 2 + (DR.has(r.k) ? 2.6 : 0.3);
    for (let i = 1; i < r.p.length; i++) {
      const [ax, az] = r.p[i - 1], [bx, bz] = r.p[i], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
      for (const sd of [1, -1]) {
        const x1 = ax + nx * hw * sd, z1 = az + nz * hw * sd, x2 = bx + nx * hw * sd, z2 = bz + nz * hw * sd;
        const y1 = H(ax, az) + 0.1, y2 = H(bx, bz) + 0.1;
        par.quad([x1, y1, z1], [x2, y2, z2], [x2, y2 + 0.9, z2], [x1, y1 + 0.9, z1], cPar);
      }
    }
  }
  par.trozos(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 900);
}

// ------------------------------------------------------------------ mobiliario urbano
function buildStreetFurniture(M) {
  const DR = new Set(["residential", "tertiary", "secondary", "primary", "unclassified", "living_street", "trunk"]);
  const poles = [], lanterns = [], bins = [], wires = [];
  for (const r of M.roads) {
    if (!DR.has(r.k)) continue;
    const w = M.roadW[r.k] || 7, pts = densify(r.p, 4);
    let acc = 17, prev = null;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az);
      acc += L;
      const ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux;
      const centro = Math.hypot(bx, bz) < 520;
      const step = centro ? 26 : 36;
      if (acc < step) continue;
      acc = 0;
      if (centro) {
        for (const sd of [1, -1]) {
          const x = bx + nx * sd * (w / 2 + 1.6), z = bz + nz * sd * (w / 2 + 1.6);
          if (window.enCalzada && enCalzada(x, z, 0.5)) continue; // esquina: caería en la calle que cruza
          lanterns.push([x, H(x, z), z]); LAMPARAS.push([x, H(x, z), z]);
          if (Math.random() < 0.35) { const x2 = x + ux * 3, z2 = z + uz * 3; bins.push([x2, H(x2, z2), z2]); }
        }
      } else {
        const x = bx + nx * (w / 2 + 1.8), z = bz + nz * (w / 2 + 1.8), y = H(x, z);
        if (window.enCalzada && enCalzada(x, z, 0.5)) { acc = step - 4; continue; } // reintenta 4 m más allá
        poles.push([x, y, z, Math.atan2(-nz, -nx)]); { const a = Math.atan2(-nz, -nx); LAMPARAS.push([x + Math.cos(a) * 1.85, y, z + Math.sin(a) * 1.85]); }
        if (prev) for (const dh of [8.2, 7.7, 7.2]) wires.push(prev[0], prev[1] + dh, prev[2], x, y + dh, z);
        prev = [x, y, z];
        if (Math.random() < 0.08) { const x2 = x + ux * 2, z2 = z + uz * 2; bins.push([x2, H(x2, z2), z2]); }
      }
    }
  }
  // postes de concreto (8.5 m) con brazo y luminaria tipo cobra. MOTOR: poste + cruceta + brazo fusionados (color por vértice),
  // instancias por celda de 400 m visibles a < 520 m (antes: 4 InstancedMesh globales de 15 mil instancias siempre dibujados)
  const cConc = COL("#a7a49c"), cMet = COL("#6d7174"), cFie = COL("#121212");
  const poleG = new THREE.CylinderGeometry(0.12, 0.17, 8.6, 6); poleG.translate(0, 4.3, 0);
  const armG = new THREE.BoxGeometry(1.8, 0.08, 0.08); armG.translate(0.9, 7.4, 0);
  const headG = new THREE.BoxGeometry(0.6, 0.14, 0.28); headG.translate(1.85, 7.35, 0);
  const crossG = new THREE.BoxGeometry(0.08, 0.08, 1.4); crossG.translate(0, 8.0, 0);
  const posteG = fusionar([[poleG, cConc], [crossG, cConc], [armG, cMet]]);
  const mobMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.15 });
  const fierroMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.6 });
  const lampOn = new THREE.MeshStandardMaterial({ color: "#fff6dd", emissive: "#ffe9b0", emissiveIntensity: 0.4 });
  MATS_LAMP.push(lampOn);
  const placePole = ([x, y, z, a]) => _m4.compose(_p3.set(x, y, z), _q.setFromAxisAngle(_EJEY, -a), _UNO);
  instTrozos(posteG, mobMat, poles, placePole, 520); instTrozos(headG, lampOn, poles, placePole, 700);
  { const cel = new Map(), wMat = new THREE.LineBasicMaterial({ color: "#1a1a1a" }); // cables por celda
    for (let i = 0; i < wires.length; i += 6) { const k = Math.floor(wires[i] / CELDA) + "," + Math.floor(wires[i + 2] / CELDA); let l = cel.get(k); if (!l) cel.set(k, l = []); for (let j = 0; j < 6; j++) l.push(wires[i + j]); }
    for (const [k, l] of cel) { const [cx, cz] = k.split(",").map(Number), wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(l, 3)); wg.computeBoundingSphere();
      registrar(new THREE.LineSegments(wg, wMat), (cx + 0.5) * CELDA, (cz + 0.5) * CELDA, 380); } }
  // faroles negros de fierro (centro)
  const lpG = new THREE.CylinderGeometry(0.07, 0.13, 3.9, 8); lpG.translate(0, 1.95, 0);
  const lbG = new THREE.CylinderGeometry(0.24, 0.13, 0.6, 6); lbG.translate(0, 4.2, 0);
  const lcG = new THREE.ConeGeometry(0.32, 0.32, 6); lcG.translate(0, 4.65, 0);
  instTrozos(fusionar([[lpG, cFie], [lcG, cFie]]), fierroMat, lanterns, enPos, 520); instTrozos(lbG, lampOn, lanterns, enPos, 700);
  // basureros cilíndricos negros con tapa
  const binG = new THREE.CylinderGeometry(0.28, 0.26, 0.85, 12); binG.translate(0, 0.42 + 0.1, 0);
  const binPost = new THREE.CylinderGeometry(0.04, 0.04, 1.0, 6); binPost.translate(0.33, 0.5, 0);
  instTrozos(fusionar([[binG, cFie], [binPost, cFie]]), fierroMat, bins, enPos, 220);
  buildPozosDeLuz();
}

// ------------------------------------------------------------------ semáforos
// MOTOR: cada cruce semaforizado son 2 objetos (postes + cajas fusionados, y las 24 luces como un InstancedMesh con color por
// instancia) visibles a < 330 m. Antes: 34 meshes por cruce (5.700 objetos en la escena) recorridos en cada frame.
const sigLamps = []; // {sg, ns, im, i0, l}
const LUZ_SIG = { r: [new THREE.Color("#2a0505"), new THREE.Color(3.2, 0.12, 0.1)], y: [new THREE.Color("#2a1e05"), new THREE.Color(3.0, 1.5, 0.1)], g: [new THREE.Color("#052a0b"), new THREE.Color(0.2, 3.0, 0.5)] };
function buildSignals() {
  const cMetal = COL("#2a2d30"), cCaja = COL("#161616"), cRojo = COL("#c81818"); // cajas negras (Street View, centro)
  const sigMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.5 });
  const lampMat = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const zebra = new Geo(), white = COL("#eeeeee");
  const poleG = new THREE.CylinderGeometry(0.08, 0.1, 4.2, 8), boxG = new THREE.BoxGeometry(0.32, 1.0, 0.32), lampG = new THREE.SphereGeometry(0.11, 8, 6);
  // disco PARE: poste + octógono rojo en una sola geometría (el disco mira hacia +x local)
  const pPole = new THREE.CylinderGeometry(0.08, 0.1, 2.52, 8); pPole.translate(0, 1.26, 0);
  const pSign = new THREE.CylinderGeometry(0.38, 0.38, 0.04, 8); pSign.rotateY(Math.PI / 8); pSign.rotateZ(-Math.PI / 2); pSign.translate(0, 2.6, 0);
  const pareG = fusionar([[pPole, cMetal], [pSign, cRojo]]), pares = [];
  for (const sg of window.SIG || []) {
    const gy = H(sg.x, sg.y);
    if (sg.k === "C" && sg.a !== undefined) {
      const ux = Math.cos(sg.a), uz = Math.sin(sg.a), vx = -uz, vz = ux;
      for (let k = -sg.w / 2 + 0.3; k < sg.w / 2 - 0.3; k += 1) {
        const P = (a, b) => [sg.x + ux * a + vx * b, gy + 0.14, sg.y + uz * a + vz * b];
        zebra.quad(P(-1.5, k), P(1.5, k), P(1.5, k + 0.5), P(-1.5, k + 0.5), white);
      }
      continue;
    }
    if (!sg.poles) continue; // sin calle cercana: no se dibuja
    if (sg.k === "P") { const [px, pz] = sg.poles[0]; pares.push([px, H(px, pz), pz, (sg.a || 0) + Math.PI]); continue; } // en la vereda, mirando a los autos que llegan
    if (sg.k !== "S") continue;
    const partes = [], lamps = [], heads = [];
    for (const [px, pz] of sg.poles) { // dos postes en esquinas opuestas del cruce
      const py = H(px, pz);
      partes.push([poleG, cMetal, mT(px, py + 2.1, pz)]);
      for (const ns of [false, true]) { // una cabeza por eje (E-O y N-S), dos caras cada una
        for (const dir of [1, -1]) {
          const ang = (ns ? Math.PI / 2 : 0) + (dir < 0 ? Math.PI : 0), ry = -ang + Math.PI; // mira hacia los autos que llegan
          const gx = px - Math.cos(ang) * 0.2, gyy = py + 3.6, gz = pz - Math.sin(ang) * 0.2;
          partes.push([boxG, cCaja, new THREE.Matrix4().makeRotationY(ry).setPosition(gx, gyy, gz)]);
          heads.push({ ns, i0: lamps.length });
          for (let i = 0; i < 3; i++) lamps.push([gx + 0.17 * Math.cos(ry), gyy + 0.3 - i * 0.3, gz - 0.17 * Math.sin(ry)]);
        }
      }
    }
    if (!partes.length) continue;
    const grp = new THREE.Group(), cuerpo = new THREE.Mesh(fusionar(partes), sigMat); cuerpo.castShadow = true;
    const im = new THREE.InstancedMesh(lampG, lampMat, lamps.length);
    lamps.forEach((e, i) => { im.setMatrixAt(i, enPos(e)); im.setColorAt(i, LUZ_SIG["ryg"[i % 3]][0]); }); im.computeBoundingSphere();
    grp.add(cuerpo, im); registrar(grp, sg.x, sg.y, 330);
    for (const h of heads) sigLamps.push({ sg, ns: h.ns, im, i0: h.i0, l: "" });
  }
  instTrozos(pareG, sigMat, pares, ([x, y, z, a]) => _m4.compose(_p3.set(x, y, z), _q.setFromAxisAngle(_EJEY, a), _UNO), 300);
  zebra.trozos(new THREE.MeshLambertMaterial({ vertexColors: true }), 420);
}
function updateSignals(fx, fz) {
  for (const s of sigLamps) {
    if (Math.abs(s.sg.x - fx) > 330 || Math.abs(s.sg.y - fz) > 330) continue;
    const l = window.luzSemaforo(s.sg, s.ns);
    if (l === s.l) continue; s.l = l;
    s.im.setColorAt(s.i0, LUZ_SIG.r[l === "r" ? 1 : 0]); s.im.setColorAt(s.i0 + 1, LUZ_SIG.y[l === "y" ? 1 : 0]); s.im.setColorAt(s.i0 + 2, LUZ_SIG.g[l === "g" ? 1 : 0]);
    s.im.instanceColor.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ vida ambiental: gaviotas, humo de chimeneas, perros
const VIENTO0 = { a: 0, s: 8 }, chimTmp = [];
let hojas = null, gaviotas = null, humoCh = null, vidaT = 0, chim = [], chimRef = [1e9, 1e9], costaCerca = 0, costaT = 0;
function buildVidaAmbiental() {
  // gaviotas: dos alas en V que aletean, planeando en círculos
  const gg = new THREE.BufferGeometry();
  gg.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, -0.75, 0.12, -0.12, -0.2, 0, 0.22, 0, 0, 0, 0.75, 0.12, -0.12, 0.2, 0, 0.22], 3));
  gaviotas = new THREE.InstancedMesh(gg, new THREE.MeshBasicMaterial({ color: "#f4f4f2", side: THREE.DoubleSide }), 40);
  gaviotas.userData.g = Array.from({ length: 40 }, (_, i) => ({ r: 20 + Math.random() * 90, h: 14 + Math.random() * 30, a: Math.random() * 6.28, v: (0.12 + Math.random() * 0.2) * (i % 2 ? 1 : -1), ox: (Math.random() - 0.5) * 260, oz: (Math.random() - 0.5) * 260 }));
  gaviotas.frustumCulled = false; scene.add(gaviotas);
  // humo de chimeneas (las casas se calefaccionan todo el año): puntos suaves que el viento arrastra
  const N = 420, hg = new THREE.BufferGeometry(); hg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const cv = document.createElement("canvas"); cv.width = cv.height = 32; const g = cv.getContext("2d"), gr = g.createRadialGradient(16, 16, 1, 16, 16, 16);
  gr.addColorStop(0, "rgba(235,235,235,.9)"); gr.addColorStop(1, "rgba(235,235,235,0)"); g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  humoCh = new THREE.Points(hg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(cv), size: 2.6, transparent: true, opacity: 0.32, depthWrite: false, color: "#d9d9d9" }));
  humoCh.frustumCulled = false; scene.add(humoCh);
  // hojas y papeles que el viento arrastra a ras de suelo
  const NH = 160, lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NH * 3), 3));
  hojas = new THREE.Points(lg, new THREE.PointsMaterial({ color: "#a8894a", size: 0.22, transparent: true, opacity: 0.9, depthWrite: false }));
  hojas.userData.g = Array.from({ length: NH }, () => [(Math.random() - 0.5) * 80, Math.random(), (Math.random() - 0.5) * 80, Math.random() * 6]);
  hojas.frustumCulled = false; scene.add(hojas);
}
function updateVidaAmbiental(dt) {
  if (!gaviotas) return;
  vidaT += dt;
  const cam = camera.position, w = window.wind || VIENTO0, m4 = _m4, q = _q, e = _e3, p = _p3, sc = _s3;
  costaT -= dt; if (costaT <= 0) { costaT = 3; let c = 0; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (window.inSea(cam.x + Math.cos(a) * 350, cam.z + Math.sin(a) * 350)) c++; } costaCerca = c; }
  const nG = costaCerca > 0 ? 40 : 7;
  gaviotas.userData.g.forEach((b, i) => { b.a += b.v * dt;
    const x = cam.x + b.ox + Math.cos(b.a) * b.r, z = cam.z + b.oz + Math.sin(b.a) * b.r, y = H(cam.x, cam.z) + b.h + Math.sin(vidaT * 0.5 + i) * 2;
    const flap = 1 + Math.sin(vidaT * 6 + i * 1.7) * 0.45; e.set(0, -b.a - (b.v > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI, 0); q.setFromEuler(e);
    m4.compose(p.set(x, y, z), q, sc.set(i < nG ? 1 : 0.0001, i < nG ? flap * 1.6 : 0.0001, 1)); gaviotas.setMatrixAt(i, m4); });
  gaviotas.instanceMatrix.needsUpdate = true;
  // chimeneas: se eligen ~60 casas cercanas y se renuevan cuando la cámara se aleja
  if (Math.hypot(cam.x - chimRef[0], cam.z - chimRef[1]) > 70) { chimRef = [cam.x, cam.z]; chim = []; const tmp = chimTmp;
    gQuery(bGrid, bSt, cam.x - 170, cam.z - 170, cam.x + 170, cam.z + 170, tmp);
    for (const i of tmp) { const b = blds[i]; if (!b.x || !b.p.length || (i * 7) % 3) continue; chim.push([b.cx + 1, H(b.cx, b.cy) + b.h + 2.6, b.cy]); if (chim.length >= 60) break; } }
  const a = humoCh.geometry.attributes.position.array, per = 7, wx = Math.cos(w.a) * w.s * 0.5, wz = Math.sin(w.a) * w.s * 0.5;
  for (let k = 0; k < 420; k++) { const c = chim[(k / per | 0)]; if (!c) { a[k * 3 + 1] = -999; continue; }
    const t = ((vidaT * 0.22 + (k % per) / per + (k / per | 0) * 0.37) % 1);
    a[k * 3] = c[0] + wx * t * 5 + Math.sin(k + vidaT) * 0.3 * t; a[k * 3 + 1] = c[1] + t * 4.5 * (1 - Math.min(0.8, w.s / 40)); a[k * 3 + 2] = c[2] + wz * t * 5; }
  humoCh.geometry.attributes.position.needsUpdate = true;
  { const ha = hojas.geometry.attributes.position.array, f = Math.max(0, (w.s - 6) / 14), vx = Math.cos(w.a) * w.s * 0.6, vz = Math.sin(w.a) * w.s * 0.6;
    hojas.userData.g.forEach((h, i) => { h[0] += vx * dt * (0.5 + (i % 5) * 0.2); h[2] += vz * dt * (0.5 + (i % 5) * 0.2);
      if (Math.abs(h[0]) > 40) h[0] = -Math.sign(h[0]) * 39; if (Math.abs(h[2]) > 40) h[2] = -Math.sign(h[2]) * 39;
      const x = cam.x + h[0], z = cam.z + h[2]; ha[i * 3] = x; ha[i * 3 + 2] = z; ha[i * 3 + 1] = H(x, z) + 0.15 + Math.abs(Math.sin(vidaT * 3 + h[3])) * (0.2 + f * 1.4) * h[1]; });
    hojas.geometry.attributes.position.needsUpdate = true; hojas.material.opacity = Math.min(0.9, 0.25 + f); }
  humoCh.material.opacity = 0.3 * (0.35 + 0.65 * (window.CLIMA ? CLIMA.dia : 1)) + 0.05;
}
function makePerro(col) { // quiltro: cuerpo, cabeza, orejas, cola y cuatro patas que trotan
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 }), osc = new THREE.MeshStandardMaterial({ color: "#1a1612", roughness: 0.9 });
  const mk = (geo, mat, x, y, z) => { const me = new THREE.Mesh(geo, mat); me.position.set(x, y, z); me.castShadow = true; g.add(me); return me; };
  mk(new THREE.CapsuleGeometry(0.14, 0.42, 4, 8).rotateZ(Math.PI / 2), m, 0, 0.42, 0);
  mk(new THREE.BoxGeometry(0.22, 0.2, 0.2), m, 0.4, 0.56, 0); mk(new THREE.BoxGeometry(0.14, 0.1, 0.12), m, 0.54, 0.52, 0); mk(new THREE.BoxGeometry(0.04, 0.04, 0.06), osc, 0.62, 0.54, 0);
  for (const sd of [1, -1]) mk(new THREE.BoxGeometry(0.06, 0.1, 0.05), osc, 0.36, 0.7, sd * 0.08);
  const cola = mk(new THREE.CylinderGeometry(0.025, 0.035, 0.3, 5), m, -0.42, 0.56, 0); cola.rotation.z = -0.9;
  const patas = [[0.25, 0.1], [0.25, -0.1], [-0.25, 0.1], [-0.25, -0.1]].map(([x, z]) => { const pv = new THREE.Group(); pv.position.set(x, 0.34, z); const me = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.07), m); me.position.y = -0.17; pv.add(me); g.add(pv); return pv; });
  g.userData.walk = (ph, amt) => { const s = Math.sin(ph * 1.6) * 0.6 * Math.min(1, amt); patas[0].rotation.z = s; patas[3].rotation.z = s; patas[1].rotation.z = -s; patas[2].rotation.z = -s; cola.rotation.x = Math.sin(ph * 2.5) * 0.5; };
  g.userData.reset = () => {}; g.userData.saludo = () => {};
  return g;
}

// ------------------------------------------------------------------ humano articulado
const GEO = {};
function geo(k, f) { return GEO[k] || (GEO[k] = comp(f())); }
// MOTOR: versión lejana de un peatón (> 32 m): torso+cabeza fusionados, 2 piernas y 2 brazos rígidos que se balancean = 5 meshes
// en vez de ~22. Colores horneados por vértice; un solo material compartido.
const lodMat = comp(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
function humanoLOD(o) {
  const g = new THREE.Group(), C = (h) => COL(h || "#333"), cj = C(o.jacket), cp = C(o.pants), cs = C(o.skin), ch = C(o.beanie || o.hair);
  const S = (sx, sy, sz, x, y, z) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz));
  const partes = [[geo("Lpelvis", () => new THREE.BoxGeometry(0.22, 0.18, 0.36)), cp, mT(0, 0.95, 0)],
    [geo("Lchest", () => new THREE.CapsuleGeometry(0.19, 0.38, 2, 7)), cj, S(0.8, 1, 1.15, 0, 1.33, 0)],
    [geo("Lhead", () => new THREE.SphereGeometry(0.115, 8, 6)), cs, S(1, 1.15, 0.95, 0, 1.81, 0)],
    [geo("Lhair", () => new THREE.SphereGeometry(0.122, 8, 5, 0, Math.PI * 2, 0, 1.45)), ch, mT(-0.01, 1.84, 0)]];
  if (o.coat) partes.push([geo("Lcoat", () => new THREE.CylinderGeometry(0.2, 0.26, 0.45, 7)), cj, S(1, 1, 1.2, 0, 0.77, 0)]);
  if (o.mochila) partes.push([geo("moch", () => new THREE.BoxGeometry(0.15, 0.36, 0.27)), C(o.mochila), mT(-0.21, 1.35, 0)]);
  if (o.largo) partes.push([geo("Lpelo2", () => new THREE.CapsuleGeometry(0.1, 0.18, 2, 6)), ch, mT(-0.055, 1.7, 0)]);
  const torso = new THREE.Mesh(fusionar(partes), lodMat); torso.castShadow = true; g.add(torso);
  const legG = fusionar([[geo("Lleg", () => { const c = new THREE.CapsuleGeometry(0.068, 0.72, 2, 5); c.translate(0, -0.43, 0); return c; }), cp], [geo("foot", () => new THREE.BoxGeometry(0.24, 0.08, 0.1)), COL("#1b1b1b"), mT(0.06, -0.87, 0)]]);
  const armG = fusionar([[geo("Larm", () => { const c = new THREE.CapsuleGeometry(0.05, 0.5, 2, 5); c.translate(0, -0.3, 0); return c; }), cj], [geo("Lhand", () => new THREE.SphereGeometry(0.045, 5, 4)), cs, mT(0, -0.64, 0)]]);
  const legs = [], arms = [];
  for (const side of [1, -1]) {
    const l = new THREE.Mesh(legG, lodMat); l.position.set(0, 0.91, side * 0.1); l.castShadow = true; g.add(l); legs.push(l);
    const a = new THREE.Mesh(armG, lodMat); a.position.set(0, 1.55, side * 0.24); g.add(a); arms.push(a);
  }
  return { g, torso, legs, arms };
}
function makeHuman(o) {
  const std = (c) => o.bronze || new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
  const jacket = std(o.jacket), pants = std(o.pants), skin = std(o.skin), hair = std(o.hair), shoe = std(o.zapas || "#1b1b1b");
  const root = new THREE.Group();
  const mk = (g, m, x, y, z) => { const me = new THREE.Mesh(g, m); me.position.set(x, y, z); me.castShadow = true; return me; };
  const hips = new THREE.Group(); hips.position.y = 0.95; root.add(hips);
  hips.add(mk(geo("pelvis", () => new THREE.BoxGeometry(0.22, 0.18, 0.36)), pants, 0, 0, 0));
  const torso = new THREE.Group(); torso.position.y = 0.08; hips.add(torso);
  torso.add(mk(geo("chest", () => new THREE.CapsuleGeometry(0.19, 0.38, 4, 10)), jacket, 0, 0.3, 0));
  torso.children[0].scale.set(0.8, 1, 1.15);
  torso.add(mk(geo("neck", () => new THREE.CylinderGeometry(0.06, 0.07, 0.1, 8)), skin, 0, 0.62, 0));
  const head = new THREE.Group(); head.position.y = 0.78; torso.add(head);
  head.add(mk(geo("head", () => new THREE.SphereGeometry(0.115, 14, 12)), skin, 0, 0, 0));
  head.children[0].scale.set(1, 1.15, 0.95);
  head.add(mk(geo("nose", () => new THREE.BoxGeometry(0.04, 0.05, 0.03)), skin, 0.11, -0.01, 0));
  if (o.scarf) torso.add(mk(geo("scarf", () => new THREE.TorusGeometry(0.1, 0.045, 6, 12).rotateX(Math.PI / 2)), std(o.scarf), 0, 0.6, 0));
  if (o.coat) { const c = mk(geo("coat", () => new THREE.CylinderGeometry(0.2, 0.26, 0.45, 10)), jacket, 0, -0.18, 0); c.scale.z = 1.2; hips.add(c); }
  if (!o.bronze) { // ojos, cuello de parka, pelo largo, mochila
    const ojoM = geo("ojoM", () => new THREE.MeshBasicMaterial({ color: "#16130f" }));
    for (const sd of [1, -1]) head.add(mk(geo("ojo", () => new THREE.SphereGeometry(0.014, 6, 5)), ojoM, 0.103, 0.02, sd * 0.042));
    head.add(mk(geo("boca", () => new THREE.BoxGeometry(0.01, 0.008, 0.04)), ojoM, 0.108, -0.05, 0));
    if (!o.scarf) torso.add(mk(geo("cuello", () => new THREE.TorusGeometry(0.095, 0.04, 6, 12).rotateX(Math.PI / 2)), jacket, 0, 0.6, 0));
    if (o.largo) head.add(mk(geo("pelo2", () => new THREE.CapsuleGeometry(0.1, 0.18, 4, 8)), hair, -0.055, -0.11, 0));
    if (o.mochila) torso.add(mk(geo("moch", () => new THREE.BoxGeometry(0.15, 0.36, 0.27)), std(o.mochila), -0.21, 0.32, 0));
    torso.add(mk(geo("cierre", () => new THREE.BoxGeometry(0.01, 0.5, 0.015)), ojoM, 0.158, 0.3, 0));
    if (o.alto) root.scale.set(o.alto, o.alto, o.alto * (o.ancho || 1));
    if (o.mascara) head.add(mk(geo("mascara", () => new THREE.CylinderGeometry(0.118, 0.11, 0.1, 14)), std(o.mascara), 0.005, -0.055, 0)); // cuello subido hasta la nariz
    if (o.banano) { const bm = std(o.banano); // banano cruzado al pecho + correa
      torso.add(mk(geo("banano", () => new THREE.CapsuleGeometry(0.05, 0.16, 3, 6).rotateX(Math.PI / 2)), bm, 0.17, 0.34, 0.03));
      const correa = mk(geo("correa", () => new THREE.TorusGeometry(0.2, 0.012, 4, 16)), bm, 0, 0.36, 0); correa.rotation.set(0, Math.PI / 2, 0.75); torso.add(correa); }
    if (o.cadena) torso.add(mk(geo("cadena", () => new THREE.TorusGeometry(0.085, 0.012, 4, 14).rotateX(Math.PI / 2.4)), geo("oroM", () => new THREE.MeshStandardMaterial({ color: "#e0b83a", metalness: 1, roughness: 0.25 })), 0.04, 0.52, 0));
    if (o.jockey) { const jm = std(o.jockey); // jockey: copa + visera (adelante o al revés)
      head.add(mk(geo("jockC", () => new THREE.SphereGeometry(0.125, 12, 8, 0, Math.PI * 2, 0, 1.35)), jm, -0.005, 0.04, 0));
      const vis = mk(geo("jockV", () => new THREE.BoxGeometry(0.13, 0.012, 0.17)), jm, o.jockeyAtras ? -0.15 : 0.15, 0.06, 0); vis.rotation.z = o.jockeyAtras ? 0.15 : -0.15; head.add(vis); }
  }
  const top = mk(geo("hair", () => new THREE.SphereGeometry(0.122, 14, 10, 0, Math.PI * 2, 0, 1.45)), o.beanie ? std(o.beanie) : hair, -0.01, 0.03, 0);
  head.add(top);
  const limb = (len, r, m) => { const g = new THREE.Group(); const me = mk(geo("l" + len + r, () => { const c = new THREE.CapsuleGeometry(r, len, 4, 8); c.translate(0, -len / 2 - r * 0.6, 0); return c; }), m, 0, 0, 0); g.add(me); return g; };
  const arms = [], legs = [];
  for (const side of [1, -1]) {
    const up = limb(0.26, 0.055, jacket); up.position.set(0, 0.52, side * 0.24); torso.add(up);
    const lo = limb(0.24, 0.045, jacket); lo.position.y = -0.33; up.add(lo);
    lo.add(mk(geo("hand", () => new THREE.SphereGeometry(0.045, 8, 6)), skin, 0, -0.33, 0));
    arms.push({ up, lo });
    if (o.raya) up.add(mk(geo("rayaB", () => new THREE.BoxGeometry(0.015, 0.5, 0.02).translate(0, -0.3, 0)), geo("raya" + o.raya, () => new THREE.MeshStandardMaterial({ color: o.raya, roughness: 0.7 })), 0, 0, side * 0.055));
    const th = limb(0.36, 0.075, pants); th.position.set(0, -0.04, side * 0.1); hips.add(th);
    if (o.raya) th.add(mk(geo("rayaP", () => new THREE.BoxGeometry(0.015, 0.85, 0.02).translate(0, -0.42, 0)), geo("raya" + o.raya, () => new THREE.MeshStandardMaterial({ color: o.raya, roughness: 0.7 })), 0, 0, side * 0.075));
    const sh = limb(0.36, 0.06, pants); sh.position.y = -0.46; th.add(sh);
    sh.add(mk(geo("foot", () => new THREE.BoxGeometry(0.24, 0.08, 0.1)), shoe, 0.06, -0.47, 0));
    legs.push({ th, sh });
  }
  // walk(phase, amount): amount 0 = quieto, 1 = caminar, 2 = correr
  let lod = null, lejos = false;
  root.userData.lejos = (far) => { if (far === lejos) return; lejos = far;
    if (far && !lod) { lod = humanoLOD(o); root.add(lod.g); }
    hips.visible = !far; if (lod) lod.g.visible = far; };
  root.userData.walk = (ph, amt) => {
    const s = Math.sin(ph), a = Math.min(1, amt) * (amt > 1.2 ? 0.85 : 0.55);
    if (lejos) { lod.legs[0].rotation.z = s * a; lod.legs[1].rotation.z = -s * a; lod.arms[0].rotation.z = -s * a * 0.9; lod.arms[1].rotation.z = s * a * 0.9;
      lod.g.position.y = Math.abs(Math.cos(ph)) * 0.04 * Math.min(1, amt); return; }
    legs[0].th.rotation.z = s * a; legs[1].th.rotation.z = -s * a;
    legs[0].sh.rotation.z = -Math.max(0, -s) * a * 1.6; legs[1].sh.rotation.z = -Math.max(0, s) * a * 1.6;
    arms[0].up.rotation.z = -s * a * 0.9; arms[1].up.rotation.z = s * a * 0.9;
    arms[0].lo.rotation.z = 0.3 + Math.max(0, s) * a * 0.6; arms[1].lo.rotation.z = 0.3 + Math.max(0, -s) * a * 0.6;
    hips.position.y = 0.95 + Math.abs(Math.cos(ph)) * 0.04 * Math.min(1, amt);
    torso.rotation.z = -0.06 * Math.min(1, amt) * (amt > 1.2 ? 2 : 1);
    torso.rotation.y = s * 0.08 * Math.min(1, amt);
  };
  root.userData.sit = () => {
    hips.position.y = 0.45; for (const l of legs) { l.th.rotation.z = 1.5; l.sh.rotation.z = -1.5; }
    arms[0].up.rotation.z = 0.5; arms[1].up.rotation.z = 0.2; arms[0].lo.rotation.z = 0.8;
  };
  root.userData.pose = (p) => { arms[0].up.rotation.x = p.armR; arms[1].up.rotation.z = p.armL; };
  root.userData.reset = () => { arms[0].up.rotation.x = 0; arms[0].lo.rotation.x = 0; };
  root.userData.antebrazo = arms[0].lo; // para poner objetos en la mano (armas.js)
  root.userData.golpe = (t) => { arms[0].up.rotation.z = 1.5 * t; arms[0].lo.rotation.z = 0.2; torso.rotation.y = -0.35 * t; };
  root.userData.saludo = (t) => { arms[0].up.rotation.x = -2.5; arms[0].lo.rotation.x = -0.4 + Math.sin(t * 14) * 0.4; };
  root.userData.walk(0, 0);
  return root;
}

// ------------------------------------------------------------------ autos PBR con reflejos (v2)
const CAR_TYPES = {
  // perfil lateral (x adelante, y alto). pil = pilares B/C (x), puertas = costuras de puertas (x)
  sedan: { body: [[-2.2, 0.28], [-2.25, 0.85], [-1.6, 0.98], [-1.05, 1.0], [-0.5, 1.42], [0.45, 1.44], [1.05, 1.0], [2.1, 0.86], [2.22, 0.55], [2.2, 0.28]],
           glass: [[-1.08, 0.99], [-0.52, 1.39], [0.47, 1.41], [1.09, 0.99]], pil: [-0.02], puertas: [-1.0, -0.02, 1.0], wx: 1.38 },
  hatch: { body: [[-1.95, 0.3], [-1.98, 0.95], [-1.75, 1.42], [0.35, 1.46], [1.0, 1.0], [1.95, 0.85], [2.0, 0.3]],
           glass: [[-1.82, 1.0], [-1.72, 1.39], [0.37, 1.43], [1.03, 1.0]], pil: [-0.55], puertas: [-0.55, 0.95], wx: 1.3 },
  // furgón (tipo Hiace/H100, transporte escolar y trabajo)
  van: { body: [[-2.3, 0.35], [-2.32, 1.95], [-2.0, 2.05], [1.15, 2.05], [1.95, 1.25], [2.35, 1.02], [2.36, 0.35]],
         glass: [[-2.05, 1.32], [-2.02, 1.86], [1.17, 1.98], [1.92, 1.27]], pil: [-1.1, 0.35], puertas: [-1.1, 0.35, 1.2], wx: 1.55 },
  // camioncito plano (tipo Porter) — muy común en barrios
  flatbed: { body: [[-2.55, 0.55], [-2.55, 0.98], [-0.35, 0.98], [-0.35, 1.95], [0.95, 1.95], [1.6, 1.3], [1.65, 0.5]],
             glass: [[-0.3, 1.3], [-0.3, 1.86], [0.93, 1.89], [1.56, 1.32]], pil: [], puertas: [1.0], wx: 1.2 },
  // camioneta 4x4 doble cabina (Hilux/L200: muy típica en Magallanes)
  // micro urbana estándar Red (~9 m, 2 puertas)
  bus: { body: [[-4.5, 0.42], [-4.5, 3.0], [-4.3, 3.12], [4.1, 3.12], [4.42, 2.7], [4.5, 1.1], [4.5, 0.42]],
         glass: [[-4.32, 1.55], [-4.32, 2.55], [4.2, 2.55], [4.44, 1.55]], pil: [-3.2, -2.0, -0.8, 0.4, 1.6, 2.8], puertas: [], wx: 2.9 },
  // auto chico (tipo Spark/Alto/Celerio): corto y alto
  chico: { body: [[-1.7, 0.3], [-1.72, 0.95], [-1.55, 1.45], [0.25, 1.5], [0.85, 1.02], [1.68, 0.88], [1.72, 0.3]],
           glass: [[-1.6, 1.0], [-1.5, 1.42], [0.27, 1.46], [0.88, 1.02]], pil: [-0.4], puertas: [-0.45, 0.85], wx: 1.12 },
  // SUV/crossover (CR-V, Tucson, Sportage): alto con techo largo
  suv: { body: [[-2.25, 0.42], [-2.28, 1.12], [-2.05, 1.72], [0.4, 1.76], [1.15, 1.2], [2.2, 1.05], [2.26, 0.42]],
         glass: [[-2.1, 1.16], [-1.98, 1.68], [0.42, 1.72], [1.18, 1.2]], pil: [-0.85, 0.05], puertas: [-0.85, 0.05, 1.1], wx: 1.42 },
  // coupé/hatch deportivo bajo (Swift, Accent, Civic): el favorito para tunear
  coupe: { body: [[-2.05, 0.26], [-2.1, 0.8], [-1.55, 0.9], [-0.9, 0.93], [-0.35, 1.3], [0.4, 1.32], [1.05, 0.92], [2.0, 0.78], [2.1, 0.5], [2.08, 0.26]],
           glass: [[-0.93, 0.92], [-0.37, 1.27], [0.42, 1.29], [1.08, 0.92]], pil: [], puertas: [-0.4, 1.0], wx: 1.32 },
  // station wagon (muy usada en Magallanes: Subaru, Elantra/i30 SW)
  station: { body: [[-2.3, 0.3], [-2.32, 0.9], [-2.15, 1.4], [0.45, 1.44], [1.08, 1.0], [2.15, 0.86], [2.25, 0.55], [2.22, 0.3]],
             glass: [[-2.18, 0.98], [-2.08, 1.37], [0.47, 1.41], [1.11, 0.99]], pil: [-1.1, -0.05], puertas: [-1.05, -0.05, 1.0], wx: 1.42 },
  pickup: { body: [[-2.6, 0.45], [-2.6, 1.12], [-1.05, 1.12], [-1.0, 1.85], [0.55, 1.88], [1.2, 1.25], [2.5, 1.12], [2.55, 0.45]],
            glass: [[-0.98, 1.24], [-0.95, 1.81], [0.57, 1.84], [1.23, 1.26]], pil: [-0.2], puertas: [-0.98, -0.2, 1.15], wx: 1.62, caja: [-2.55, -1.08] },
};
let envReady = false;
const carGeoCache = {};
function carGeos(type, W) {
  const k = type + W; if (carGeoCache[k]) return carGeoCache[k];
  const T = CAR_TYPES[type];
  const shape = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
  // carrocería: esquinas del perfil redondeadas y pasos de rueda recortados
  const carroceria = (pts, wx) => {
    const s = new THREE.Shape(), n = pts.length, r = 0.14;
    s.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n - 1; i++) {
      const [px, py] = pts[i - 1], [x, y] = pts[i], [qx, qy] = pts[i + 1];
      const d1 = Math.hypot(x - px, y - py), d2 = Math.hypot(qx - x, qy - y), k = Math.min(r, d1 / 2.2, d2 / 2.2);
      s.lineTo(x - (x - px) / d1 * k, y - (y - py) / d1 * k);
      s.quadraticCurveTo(x, y, x + (qx - x) / d2 * k, y + (qy - y) / d2 * k);
    }
    const [fx, fy] = pts[n - 1], [bx, by] = pts[0], R = 0.43, cy = 0.34;
    s.lineTo(fx, fy);
    for (const [cx, yb] of [[wx, fy], [-wx, by]]) {
      const a0 = Math.asin(Math.max(-0.99, Math.min(0.99, (yb - cy) / R)));
      s.lineTo(cx + Math.cos(a0) * R, yb); s.absarc(cx, cy, R, a0, Math.PI - a0, false);
    }
    s.lineTo(bx, by); s.closePath(); return s;
  };
  const bd = W - 0.3;
  const body = new THREE.ExtrudeGeometry(carroceria(T.body, T.wx), { depth: bd, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.15, bevelSegments: 5, curveSegments: 10 });
  body.translate(0, 0, -bd / 2); body.computeVertexNormals();
  const gd = W + 0.07; // el vidrio asoma por fuera de la carrocería redondeada (con 0,03 casi no se veía)
  const glass = new THREE.ExtrudeGeometry(shape(T.glass), { depth: gd, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
  glass.translate(0, 0, -gd / 2);
  // parabrisas y luneta: paneles propios por FUERA de la carrocería (antes el vidrio quedaba dentro del perfil y no se veía)
  // + marco negro de goma alrededor. Lados: ventanas laterales con marco y separación por pilares (ver carMesh).
  const vid = [], marco = [], hw = (W - 0.42) / 2;
  const panel = (P, Q, sale, out, ancho, enc) => { // quad de P a Q (perfil x,y), desplazado "sale" hacia afuera (normal), recortado "enc" en cada punta
    const dx = Q[0] - P[0], dy = Q[1] - P[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L; let nx = -uy, ny = ux; if (nx * out[0] + ny * out[1] < 0) { nx = -nx; ny = -ny; }
    { const mx = (P[0] + Q[0]) / 2, my = (P[1] + Q[1]) / 2; let s0 = 0; while (s0 < 0.5 && pip(mx + nx * s0, my + ny * s0, T.body)) s0 += 0.01; sale += s0; } // que quede fuera de la carrocería
    const a = [P[0] + ux * enc + nx * sale, P[1] + uy * enc + ny * sale], b = [Q[0] - ux * enc + nx * sale, Q[1] - uy * enc + ny * sale];
    return [a[0], a[1], -ancho, b[0], b[1], -ancho, b[0], b[1], ancho, a[0], a[1], -ancho, b[0], b[1], ancho, a[0], a[1], ancho]; };
  const gl = T.glass, tras = [gl[0], gl[1]], dela = [gl[3], gl[2]];
  for (const [P, Q, out] of [[tras[0], tras[1], [-1, 0.6]], [dela[0], dela[1], [1, 0.6]]]) { marco.push(...panel(P, Q, 0.152, out, hw + 0.05, 0)); vid.push(...panel(P, Q, 0.162, out, hw, 0.05)); } // +0,14 = biselado de la carrocería
  const quad = (arr) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); return g; };
  const parabrisas = quad(vid), marcoV = quad(marco);
  comp(body); comp(glass); comp(parabrisas); comp(marcoV);
  return carGeoCache[k] = { body, glass, parabrisas, marcoV, T, front: T.body.at(-1)[0] + 0.1, back: T.body[0][0] - 0.05 };
}
const tireGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 20); tireGeo.rotateX(Math.PI / 2);
const rimGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.26, 6); rimGeo.rotateX(Math.PI / 2); // 6 caras = rayos marcados al girar
const hubGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.28, 8); hubGeo.rotateX(Math.PI / 2);
const archGeo = new THREE.TorusGeometry(0.4, 0.05, 6, 14, Math.PI);
const tireMat = new THREE.MeshStandardMaterial({ color: "#151515", roughness: 0.9 });
const rimMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.25 });
const llantaGeo = fusionar([[rimGeo, new THREE.Color("#c8ccd0")], [hubGeo, new THREE.Color("#1a1b1d")]]); // llanta + maza en un solo mesh
const luzFGeo = new THREE.PlaneGeometry(11, 6); luzFGeo.rotateX(-Math.PI / 2);
const carFusion = {}, carTexCache = {}; // geometrías fusionadas por tipo de auto; materiales con texto compartidos
const plasticMat = new THREE.MeshStandardMaterial({ color: "#1a1b1d", roughness: 0.7 });
const glassMat = new THREE.MeshPhysicalMaterial({ color: "#0e1620", metalness: 0.2, roughness: 0.04, clearcoat: 1, envMapIntensity: 1.6 });
const headMat = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#fff3c4", emissiveIntensity: 1.2 });
const chromeMat = new THREE.MeshStandardMaterial({ color: "#dddddd", metalness: 1, roughness: 0.15 });
const seamMat = new THREE.MeshBasicMaterial({ color: "#0b0b0b" });
// vidrios: el lateral algo más claro y con reflejo del cielo (antes era un bloque casi negro, "de juguete")
const ladoMat = new THREE.MeshPhysicalMaterial({ color: "#1e2a36", metalness: 0.25, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.4 });
const gomaMat = new THREE.MeshStandardMaterial({ color: "#0c0c0d", roughness: 0.8, side: THREE.DoubleSide });
const polarMat = new THREE.MeshPhysicalMaterial({ color: "#020304", metalness: 0.6, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.2 }); // polarizado
const ledMat = new THREE.MeshStandardMaterial({ color: "#eaf4ff", emissive: "#bfe0ff", emissiveIntensity: 2.4 });               // focos LED azulados
const rimTuning = { cromo: new THREE.MeshStandardMaterial({ color: "#ffffff", metalness: 1, roughness: 0.05 }), negra: new THREE.MeshStandardMaterial({ color: "#141414", metalness: 0.6, roughness: 0.35 }),
  dorada: new THREE.MeshStandardMaterial({ color: "#d4a53a", metalness: 1, roughness: 0.2 }), roja: new THREE.MeshStandardMaterial({ color: "#c81e1e", metalness: 0.7, roughness: 0.25 }) };
const neonGeo = new THREE.PlaneGeometry(1, 1); neonGeo.rotateX(-Math.PI / 2);
let _neonTex = null;
function neonTex() { if (_neonTex) return _neonTex; const cv = document.createElement("canvas"); cv.width = 128; cv.height = 64; const g = cv.getContext("2d");
  const gr = g.createRadialGradient(64, 32, 4, 64, 32, 62); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 64); return _neonTex = comp(new THREE.CanvasTexture(cv)); }
glassMat.side = THREE.DoubleSide; glassMat.color.set("#1c2834"); glassMat.envMapIntensity = 2.4; glassMat.transparent = true; glassMat.opacity = 0.9;
for (const x of [tireGeo, llantaGeo, archGeo, luzFGeo, tireMat, rimMat, plasticMat, glassMat, ladoMat, gomaMat, headMat, chromeMat, seamMat, polarMat, ledMat, neonGeo, ...Object.values(rimTuning)]) comp(x);
// patente chilena (formato nuevo: 4 letras sin vocales + 2 números)
function patente() {
  const L = "BCDFGHJKLPRSTVWXYZ", r = () => L[Math.random() * L.length | 0];
  return `${r()}${r()}·${r()}${r()}·${10 + Math.random() * 89 | 0}`;
}
function plateTex(txt) {
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 84;
  const g = cv.getContext("2d");
  g.fillStyle = "#f4f4f0"; g.fillRect(0, 0, 256, 84); g.strokeStyle = "#111"; g.lineWidth = 6; g.strokeRect(3, 3, 250, 78);
  g.fillStyle = "#111"; g.font = "bold 46px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 128, 50);
  g.font = "bold 13px Arial"; g.fillText("CHILE", 128, 14);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function signTex(num) { // letrero de techo del colectivo
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = 48;
  const g = cv.getContext("2d"); const linea = +num, fondo = linea === 13 ? "#ffffff" : linea % 2 ? "#d81b78" : "#d8232a"; g.fillStyle = fondo; g.fillRect(0, 0, 128, 48);
  g.fillStyle = linea === 13 ? "#111" : "#fff"; g.font = "bold 34px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(num, 64, 26);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function carMesh(c) {
  let m = carMeshes.get(c);
  if (m) return m;
  if (!c.tipo) { const r = Math.abs((c.x * 7.3 + c.y * 3.1) % 1); c.tipo = c.colectivo ? "sedan" : r < 0.22 ? "pickup" : r < 0.34 ? "hatch" : r < 0.42 ? "van" : r < 0.49 ? "flatbed" : r < 0.6 ? "suv" : r < 0.69 ? "chico" : r < 0.77 ? "station" : r < 0.83 ? "coupe" : "sedan"; }
  if (c.serv) c.tipo = { micro: "bus", carab: "pickup", samu: "van", taxi: "sedan" }[c.serv] || c.tipo;
  if (!c.patente) c.patente = patente();
  const G = carGeos(c.tipo, c.W), T = G.T, W = c.W;
  m = new THREE.Group();
  const chasis = new THREE.Group(); m.add(chasis); // se inclina con la suspensión
  const paint = new THREE.MeshPhysicalMaterial({ color: c.col, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 });
  const md = c.mod || {}; // TUNING (tuning.js): neon, polar, aleron, llanta, bajado, led, franja, motor, parlante
  if (md.mate) { paint.metalness = 0.1; paint.roughness = 0.75; paint.clearcoat = 0; }
  const body = new THREE.Mesh(G.body, paint); body.castShadow = true;
  const glass = new THREE.Mesh(G.glass, md.polar ? polarMat : ladoMat);
  const pbr = new THREE.Mesh(G.parabrisas, md.polar ? polarMat : glassMat), mv = new THREE.Mesh(G.marcoV, gomaMat);
  chasis.add(body, glass, pbr, mv);
  // MOTOR: las piezas no se agregan una a una: se juntan y al final se fusionan por material (ver más abajo)
  const detalles = [], piezas = [], luces = [];
  const add = (geo, mat, x, y, z) => { const me = new THREE.Mesh(geo, mat); me.position.set(x, y, z); piezas.push(me); return me; };
  // pilares del color de la carrocería sobre el vidrio
  const gy0 = T.glass[0][1], gy1 = T.glass[1][1];
  for (const px of T.pil) add(new THREE.BoxGeometry(0.12, gy1 - gy0, W - 0.17), paint, px, (gy0 + gy1) / 2, 0);
  // costuras de puertas y manillas
  const yTop = Math.min(gy0, 1.0) - 0.02, yBot = T.body[0][1] + 0.08;
  for (const sd of [1, -1]) {
    for (const px of T.puertas) add(new THREE.BoxGeometry(0.018, yTop - yBot, 0.01), seamMat, px, (yTop + yBot) / 2, sd * (W / 2 + 0.004));
    for (let i = 0; i < T.puertas.length - 1; i++) add(new THREE.BoxGeometry(0.16, 0.035, 0.03), chromeMat, T.puertas[i + 1] - 0.25, yTop - 0.12, sd * (W / 2 + 0.01));
    // espejo lateral
    const mx = T.glass[3][0] - 0.12;
    add(new THREE.BoxGeometry(0.12, 0.13, 0.2), plasticMat, mx, gy0 + 0.08, sd * (W / 2 + 0.1));
  }
  // parrilla, patentes y focos
  const frente = G.front, atras = G.back, hy = c.tipo === "sedan" || c.tipo === "hatch" ? 0.72 : 1.0;
  add(new THREE.BoxGeometry(0.05, 0.2, W * 0.45), plasticMat, frente + 0.02, hy - 0.05, 0);
  const pt = plateTex(c.patente), plateMat = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.5 });
  const pf = add(new THREE.PlaneGeometry(0.36, 0.12), plateMat, frente + 0.16, 0.5, 0); pf.rotation.y = Math.PI / 2;
  const pb = add(new THREE.PlaneGeometry(0.36, 0.12), plateMat, atras - 0.16, 0.62, 0); pb.rotation.y = -Math.PI / 2;
  const tailMat = new THREE.MeshStandardMaterial({ color: "#7a0a0a", emissive: "#d01010", emissiveIntensity: 0.5 });
  for (const z of [W / 2 - 0.3, -(W / 2 - 0.3)]) {
    add(new THREE.BoxGeometry(0.07, 0.16, 0.38), md.led ? ledMat : headMat, frente + 0.06, hy, z);
    add(new THREE.BoxGeometry(0.07, 0.2, 0.32), tailMat, atras - 0.05, hy + 0.06, z);
  }
  add(new THREE.BoxGeometry(0.12, 0.14, W - 0.05), c.tipo === "pickup" ? plasticMat : chromeMat, frente + 0.12, 0.42, 0);
  add(new THREE.BoxGeometry(0.12, 0.14, W - 0.05), c.tipo === "pickup" ? plasticMat : chromeMat, atras - 0.12, 0.42, 0);
  // caja de la camioneta: fondo oscuro visible desde arriba
  if (T.caja) add(new THREE.BoxGeometry(T.caja[1] - T.caja[0] - 0.15, 0.03, W - 0.3), plasticMat, (T.caja[0] + T.caja[1]) / 2, 1.0, 0);
  // colectivo: letrero de techo con el número de línea
  if (c.colectivo) {
    add(new THREE.BoxGeometry(0.5, 0.22, 0.9), carTexCache["sign" + c.colectivo] || (carTexCache["sign" + c.colectivo] = comp(new THREE.MeshStandardMaterial({ map: comp(signTex(c.colectivo)), emissive: "#3a3000" }))), -0.05, gy1 + 0.16, 0);
  }
  // --- vehículos de servicio (fichas de data/diseno_vehiculos.md, fotos de prensa local de Punta Arenas)
  const lado = (geo, mat, x, y) => { for (const sd of [1, -1]) { const me = add(geo, mat, x, y, sd * (W / 2 + 0.012)); if (sd < 0) me.rotation.y = Math.PI; } };
  const texto = (txt, w, h, fg, bg) => { const kk = "t" + txt + w + h + fg + bg; if (carTexCache[kk]) return carTexCache[kk]; const cv = document.createElement("canvas"); cv.width = 256; cv.height = Math.round(256 * h / w); const g = cv.getContext("2d");
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height); } g.fillStyle = fg; g.font = `bold ${cv.height * 0.72 | 0}px Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 128, cv.height / 2, 248);
    const t = comp(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; return carTexCache[kk] = comp(new THREE.MeshStandardMaterial({ map: t, transparent: !bg, roughness: 0.5 })); };
  const franja = (pintar, rep) => { const kk = "f" + c.serv; if (carTexCache[kk]) return carTexCache[kk]; const cv = document.createElement("canvas"); cv.width = 64; cv.height = 32; pintar(cv.getContext("2d")); const t = comp(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = rep; return carTexCache[kk] = comp(new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); };
  const baliza = (colA, colB, y) => { const base = add(new THREE.BoxGeometry(0.3, 0.1, W * 0.62), plasticMat, 0.15, y, 0);
    const mA = new THREE.MeshStandardMaterial({ color: colA, emissive: colA, emissiveIntensity: 0.4 }), mB = new THREE.MeshStandardMaterial({ color: colB, emissive: colB, emissiveIntensity: 0.4 });
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.13, W * 0.28), mA), b = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.13, W * 0.28), mB);
    a.position.set(0.15, y + 0.11, W * 0.16); b.position.set(0.15, y + 0.11, -W * 0.16); chasis.add(a, b); return [mA, mB]; };
  let balizas = null;
  if (c.serv === "micro") { // techo y faja rojos, banda de ventanas negra, zócalo blanco-gris, letrero LED ámbar
    lado(new THREE.PlaneGeometry(8.7, 0.75), new THREE.MeshStandardMaterial({ color: "#e9e9ea", roughness: 0.5 }), 0, 0.82);
    lado(new THREE.PlaneGeometry(1.5, 0.5), texto("red", 1.5, 0.5, "#ffffff"), -3.2, 2.82);
    add(new THREE.BoxGeometry(0.04, 0.32, 1.7), new THREE.MeshStandardMaterial({ color: "#221a08", emissive: "#ffae00", emissiveIntensity: 1.4 }), 4.3, 2.78, 0);
    for (const dx of [2.9, -0.6]) add(new THREE.PlaneGeometry(0.95, 2.0), new THREE.MeshStandardMaterial({ color: "#15181c", roughness: 0.2 }), dx, 1.5, -(W / 2 + 0.014)).rotation.y = Math.PI; // puertas al lado derecho
  }
  if (c.serv === "carab") { // puertas y techo blancos; capó y tapabarros verde brillante; cinta de damero verde/blanco
    const verde = new THREE.MeshPhysicalMaterial({ color: "#1f9a3d", metalness: 0.4, roughness: 0.35, clearcoat: 1 });
    add(new THREE.BoxGeometry(1.42, 0.72, W + 0.03), verde, 1.86, 0.8, 0);
    lado(new THREE.PlaneGeometry(2.2, 0.14), franja(g => { g.fillStyle = "#fff"; g.fillRect(0, 0, 64, 32); g.fillStyle = "#1f9a3d"; for (let i = 0; i < 4; i++) { g.fillRect(i * 16, 0, 8, 16); g.fillRect(i * 16 + 8, 16, 8, 16); } }, 5), 0.05, 1.08);
    lado(new THREE.PlaneGeometry(1.7, 0.22), texto("CARABINEROS", 1.7, 0.22, "#1c6b3a"), 0.1, 0.82);
    balizas = baliza("#ff2020", "#20ff50", gy1 + 0.08);
  }
  if (c.serv === "samu") { // furgón amarillo limón, chevrones azules abajo, AMBULANCIA y 131
    lado(new THREE.PlaneGeometry(4.3, 0.3), franja(g => { g.fillStyle = "#f5e400"; g.fillRect(0, 0, 64, 32); g.fillStyle = "#1f4fb5"; for (let i = -1; i < 4; i++) { g.beginPath(); g.moveTo(i * 20, 32); g.lineTo(i * 20 + 10, 32); g.lineTo(i * 20 + 26, 0); g.lineTo(i * 20 + 16, 0); g.fill(); } }, 4), 0, 0.62);
    lado(new THREE.PlaneGeometry(2.3, 0.34), texto("AMBULANCIA", 2.3, 0.34, "#1f4fb5"), -0.6, 1.62);
    lado(new THREE.PlaneGeometry(0.6, 0.34), texto("131", 0.6, 0.34, "#c81e1e"), 1.25, 1.05);
    balizas = baliza("#2050ff", "#ff2020", gy1 + 0.2);
  }
  if (c.serv === "taxi") add(new THREE.BoxGeometry(1.15, 0.05, W - 0.22), new THREE.MeshPhysicalMaterial({ color: "#f0b21a", roughness: 0.35, clearcoat: 1 }), -0.03, gy1 + 0.045, 0); // techo amarillo
  // chasis/bajos oscuros: sin esto se veía la calle por debajo de la carrocería y el auto parecía flotar
  { const yb = Math.min(T.body[0][1], T.body.at(-1)[1]), largo = G.front - G.back - 0.5;
    if (yb > 0.2) add(new THREE.BoxGeometry(largo, yb - 0.14, W - 0.4), plasticMat, (G.front + G.back) / 2, (yb + 0.14) / 2, 0); }
  // --- piezas de tuning
  const cola = T.body[0][0], ytr = T.body[1][1];
  if (md.aleron) { const al = md.aleron === 2 ? 0.42 : 0.24; // alerón: dos patas y ala; el "2" es el exagerado de fibra
    for (const sd of [1, -1]) add(new THREE.BoxGeometry(0.08, al, 0.06), plasticMat, cola + 0.28, ytr + al / 2, sd * (W / 2 - 0.35));
    add(new THREE.BoxGeometry(0.32, 0.05, W - 0.1), md.aleron === 2 ? paint : plasticMat, cola + 0.24, ytr + al + 0.02, 0).rotation.z = 0.08; }
  if (md.franja) { const fm = new THREE.MeshStandardMaterial({ color: md.franja, roughness: 0.4 }); // franjas racing en capó y techo + calco lateral
    for (const sd of [0.18, -0.18]) add(new THREE.BoxGeometry(G.front - G.back - 0.3, 0.012, 0.14), fm, (G.front + G.back) / 2, Math.max(...T.body.map(p => p[1])) + 0.005, sd).visible = true;
    lado(new THREE.PlaneGeometry(G.front - G.back - 0.6, 0.07), fm, (G.front + G.back) / 2, 0.62); }
  if (md.led) for (const sd of [1, -1]) add(new THREE.BoxGeometry(0.04, 0.03, 0.5), ledMat, frente + 0.05, hy - 0.14, sd * (W / 2 - 0.35)); // DRL
  // ruedas (no se inclinan con el chasis): pivote de dirección + giro
  const wx = T.wx, ruedas = [];
  for (const [x, sd] of [[wx, 1], [wx, -1], [-wx, 1], [-wx, -1]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.34, sd * (W / 2 - 0.1)); m.add(piv);
    const spin = new THREE.Group(); piv.add(spin);
    const t = new THREE.Mesh(tireGeo, tireMat); t.castShadow = true;
    { const ri = new THREE.Mesh(llantaGeo, md.llanta ? (rimTuning[md.llanta] || rimMat) : rimMat); if (md.llanta) ri.scale.set(1.35, 1.35, 1); spin.add(t, ri); detalles.push(ri); }
    const arch = add(archGeo, plasticMat, x, 0.36, sd * (W / 2 - 0.01));
    ruedas.push({ piv, spin, front: x > 0 });
  }
  // fusión: un mesh por material (pintura, costuras, cromados, plásticos, focos, luces traseras, patentes). Las geometrías
  // fusionadas dependen solo del tipo de vehículo y se comparten entre autos. Lo que lleva textura propia queda suelto.
  const roles = new Map([[paint, "pint"], [seamMat, "seam"], [chromeMat, "crom"], [plasticMat, "plas"], [headMat, "foco"], [ledMat, "led"], [tailMat, "tras"], [plateMat, "pat"]]);
  const porRol = {}, fk = c.tipo + "|" + W + "|" + (c.serv || "") + "|" + (c.colectivo ? 1 : 0) + "|" + JSON.stringify([md.aleron, md.led, !!md.franja, !!md.neon]);
  for (const me of piezas) { const r = roles.get(me.material); if (r) (porRol[r] || (porRol[r] = [])).push(me); else { chasis.add(me); detalles.push(me); } }
  let FG = carFusion[fk];
  if (!FG) { FG = carFusion[fk] = {}; for (const r in porRol) FG[r] = comp(fusionar(porRol[r].map(me => { me.updateMatrix(); return [me.geometry, null, me.matrix]; }))); }
  for (const [mat, r] of roles) { if (!FG[r]) continue; const me = new THREE.Mesh(FG[r], mat); chasis.add(me); (r === "foco" || r === "tras" || r === "led" ? luces : detalles).push(me); }
  let neon = null;
  if (md.neon) { neon = new THREE.Mesh(neonGeo, new THREE.MeshBasicMaterial({ map: neonTex(), color: md.neon, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 }));
    neon.scale.set(G.front - G.back + 1.4, 1, W + 1.6); neon.position.set((G.front + G.back) / 2, 0.06, 0); m.add(neon);
    const nucleo = new THREE.Mesh(neonGeo, neon.material); nucleo.scale.set(G.front - G.back + 0.2, 1, W + 0.3); nucleo.position.set((G.front + G.back) / 2, 0.065, 0); m.add(nucleo); // centro más intenso
    const tira = add(new THREE.BoxGeometry(G.front - G.back - 0.8, 0.03, W - 0.4), new THREE.MeshBasicMaterial({ color: md.neon }), (G.front + G.back) / 2, 0.2, 0); }
  if (md.bajado) chasis.position.y = -0.1;
  let luzF = null;
  if (faroMat) { luzF = new THREE.Mesh(luzFGeo, faroMat); luzF.position.set(frente + 5.5, 0.16, 0); luzF.visible = false; m.add(luzF); }
  m.userData = { paint, tailMat, chasis, ruedas, rot: 0, pitch: 0, roll: 0, pv: 0, pa: c.a, detalles, luces, lod: 0, lucesOn: true, luzF, balizas, neon, modV: c.modV || 0, f: 0, lx: NaN, ly: NaN, la: NaN };
  scene.add(m); carMeshes.set(c, m);
  return m;
}
function animarAuto(c, m, dt) {
  const u = m.userData;
  // velocidad con signo, aceleración longitudinal y giro (para la suspensión)
  const v = Math.hypot(c.vx, c.vy) * (c.vx * Math.cos(c.a) + c.vy * Math.sin(c.a) < 0 ? -1 : 1);
  const acc = (v - u.pv) / Math.max(dt, 1e-3); u.pv = v;
  let da = c.a - u.pa; da = Math.atan2(Math.sin(da), Math.cos(da)); u.pa = c.a;
  const lat = v * da / Math.max(dt, 1e-3);
  const k = Math.min(1, dt * 6);
  u.pitch += (Math.max(-0.05, Math.min(0.05, acc * 0.006)) - u.pitch) * k;   // frenar: baja la nariz
  u.roll += (Math.max(-0.06, Math.min(0.06, -lat * 0.006)) - u.roll) * k;    // curva: se inclina hacia afuera
  u.chasis.rotation.set(u.roll, 0, u.pitch);
  u.rot -= v * dt / 0.34;
  const st = Math.max(-1, Math.min(1, c.steerVis || 0));
  for (const w of u.ruedas) { w.spin.rotation.z = u.rot; if (w.front) w.piv.rotation.y = -st * 0.45; }
  if (u.balizas) { const on = c.sirena || (window.CLIMA && CLIMA.noche > 0.5), f = on && (performance.now() / 220 | 0) % 2; u.balizas[0].emissiveIntensity = on ? (f ? 4 : 0.2) : 0.4; u.balizas[1].emissiveIntensity = on ? (f ? 0.2 : 4) : 0.4; }
  // luces de freno
  u.tailMat.emissiveIntensity = c.frenando ? 2.6 : 0.5;
}

const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
const bTmp = [];
function insideBuilding(x, z, y) {
  gQuery(bGrid, bSt, x, z, x, z, bTmp);
  for (const i of bTmp) {
    const b = blds[i];
    if (x < b.bb[0] || x > b.bb[2] || z < b.bb[1] || z > b.bb[3]) continue;
    if (pip(x, z, b.p) && H(b.cx, b.cy) + b.h + 2.5 > y) return true;
  }
  return false;
}
let casinoEsc = null, casinoCargando = false;
function render(dt) {
  if (!built) return;
  if (window.CASINO && CASINO.dentro) { // interior del casino: escena aparte (casino3d.js se carga la primera vez)
    if (!casinoEsc) { if (!casinoCargando) { casinoCargando = true; import("./casino3d.js").then(m => { casinoEsc = m.crear({ THREE, makeHuman: humano }); CASINO.obst = casinoEsc.obst; CASINO.puntos = casinoEsc.puntos; }).catch(e => { console.error("casino", e); CASINO.salir(); }); } return; }
    actualizarPersonas(dt, casinoEsc.camera.position);
    casinoEsc.render(renderer, dt, { x: CASINO.x, z: CASINO.z, a: CASINO.a, pitch: look.pitch, view, walk: CASINO.walk, mov: CASINO.mov });
    return;
  }
  const G = window; // estado del juego (globales de game.js)
  // autos (MOTOR: malla recién al acercarse a < 420 m; 3 niveles de detalle; se libera la memoria al desaparecer)
  frameN++;
  const cpx = camera.position.x, cpz = camera.position.z;
  for (const c of cars) {
    const dc = Math.hypot(c.x - cpx, c.y - cpz);
    let m = carMeshes.get(c);
    if (!m) { if (dc >= 420) continue; m = carMesh(c); }
    if (m.userData.modV !== (c.modV || 0)) { scene.remove(m); liberar(m); carMeshes.delete(c); m = carMesh(c); }
    const u = m.userData; u.f = frameN;
    if (u.neon) u.neon.material.opacity = 0.35 + 0.65 * Math.min(1, encN * 1.5 + (window.CLIMA ? CLIMA.noche : 0));
    const vis = !c.sunk && !(view === 2 && c === player.car) && dc < 420;
    m.visible = vis; if (!vis) continue;
    const lod = dc < 55 ? 0 : dc < 170 ? 1 : 2, lucesOn = lod < 2 || encN > 0.01;
    if (u.lod !== lod) { u.lod = lod; for (const d of u.detalles) d.visible = lod === 0; for (const w of u.ruedas) w.piv.visible = lod < 2; }
    if (u.lucesOn !== lucesOn) { u.lucesOn = lucesOn; for (const d of u.luces) d.visible = lucesOn; }
    if (u.luzF) u.luzF.visible = encN > 0.01 && !c.dead && !c.parked;
    if (c.x !== u.lx || c.y !== u.ly || c.a !== u.la) { u.lx = c.x; u.ly = c.y; u.la = c.a; // solo si se movió
      const fx2 = Math.cos(c.a) * 1.6, fz2 = Math.sin(c.a) * 1.6, sx2 = -fz2 * 0.55, sz2 = fx2 * 0.55;
      const hf = H(c.x + fx2, c.y + fz2), hb = H(c.x - fx2, c.y - fz2), hl = H(c.x + sx2, c.y + sz2), hr = H(c.x - sx2, c.y - sz2);
      m.position.set(c.x, (hf + hb) / 2, c.y);
      m.rotation.set(Math.atan2(hl - hr, 1.76), -c.a, Math.atan2(hf - hb, 3.2), "YXZ"); }
    if (c.dead && !u.quemado) { u.quemado = true; u.paint.color.set("#2a2724"); u.paint.metalness = 0; u.paint.roughness = 1; u.paint.clearcoat = 0; }
    if (lod < 2) animarAuto(c, m, dt);
  }
  for (const [c, m] of carMeshes) if (m.userData.f !== frameN) { scene.remove(m); liberar(m); carMeshes.delete(c); }
  // peatón jugador + peatones que huyen
  const onFoot = !player.car;
  { const RJ = window.ROPA_JUGADOR; if (RJ && pedMesh.userData.ropaV !== RJ.v) { // ropa del jugador (policia.js): parka, gorro, cara tapada
      const nm = humano({ jacket: RJ.jacket, pants: RJ.pants, hair: "#2a1d14", skin: "#d6a07c", beanie: RJ.beanie, mascara: RJ.cara ? "#1d1d1f" : null });
      scene.remove(pedMesh); if (armaEnMano) { armaEnMano.parent && armaEnMano.parent.remove(armaEnMano); armaEnMano = null; armaTipo = null; }
      pedMesh = nm; pedMesh.userData.ropaV = RJ.v; scene.add(pedMesh); } }
  pedMesh.visible = onFoot && view === 1;
  const mv = Math.hypot(player.x - (pedMesh.userData.px ?? player.x), player.y - (pedMesh.userData.py ?? player.y)) / Math.max(dt, 1e-3);
  pedMesh.userData.px = player.x; pedMesh.userData.py = player.y;
  pedMesh.userData.spd = (pedMesh.userData.spd || 0) * 0.85 + mv * 0.15;
  pedMesh.position.set(player.x, H(player.x, player.y) + (player.jz || 0), player.y); pedMesh.rotation.y = -player.a;
  pedMesh.userData.walk(player.walk, pedMesh.userData.spd > 0.5 ? pedMesh.userData.spd / 4 : 0);
  if (window.TRABAJANDO > 0 && pedMesh.userData.golpe) pedMesh.userData.golpe(Math.sin((1 - window.TRABAJANDO / 0.35) * Math.PI)); // hachazo / brochazo (pololos.js)
  { const ac = window.accionJugador ? window.accionJugador() : null;
    if (ac && ac.golpe > 0) pedMesh.userData.golpe(Math.sin(Math.min(1, ac.golpe / 0.35) * Math.PI));
    else if (ac && ac.saludo > 0) pedMesh.userData.saludo(ac.saludo);
    else pedMesh.userData.reset(); }
  for (const p of peds) {
    let mm = pedMeshes.get(p);
    if (!mm) { mm = humano({ jacket: p.col || "#7a5a3a", pants: "#333", hair: "#222", skin: "#c99572" }); scene.add(mm); pedMeshes.set(p, mm); }
    mm.userData.f = frameN; mm.userData.lejos(Math.hypot(p.x - cpx, p.y - cpz) > 32);
    mm.position.set(p.x, H(p.x, p.y), p.y); mm.rotation.y = -p.a; mm.userData.walk(p.walk || 0, 1.6);
  }
  for (const [p, mm] of pedMeshes) if (mm.userData.f !== frameN) { scene.remove(mm); liberar(mm); pedMeshes.delete(p); }
  updateSignals((player.car || player).x, (player.car || player).y);
  // peatones de la ciudad (ropa de Punta Arenas)
  const vj = window.viajeActual ? window.viajeActual() : null, tSal = performance.now() / 1000;
  for (const p of window.gente || []) {
    const dg = Math.hypot(p.x - cpx, p.y - cpz);
    let mm = genteMeshes.get(p);
    if (!mm) { if (dg >= 130) continue; mm = p.perro ? makePerro(p.ropa.jacket) : humano(p.ropa); scene.add(mm); genteMeshes.set(p, mm); }
    mm.userData.f = frameN;
    mm.visible = dg < 130 && !(p.estado === "subiendo" && vj && vj.fase === "llevar"); // enAuto
    if (!mm.visible) continue;
    if (mm.userData.lejos) mm.userData.lejos(dg > 32);
    mm.position.set(p.x, H(p.x, p.y), p.y);
    if (p.estado === "caido") { mm.rotation.set(0, -p.fall, -Math.PI / 2, "YXZ"); mm.position.y += 0.25; }
    else { mm.rotation.set(0, -p.a, 0); mm.userData.walk(p.walk, p.estado === "charla" ? 0.12 : p.estado === "espera" || p.estado === "saluda" || p.estado === "llama" || ((p.estado === "reclama" || p.estado === "mira" || p.estado === "graba" || p.estado === "pelea") && !p.mov) ? 0 : p.estado === "pelea" ? 1.3 : p.estado === "huye" ? 1.6 : 1);
      mm.userData.reset(); if (p.estado === "pelea" && p.golpeT > 0 && mm.userData.golpe) mm.userData.golpe(Math.sin((1 - p.golpeT / 0.35) * Math.PI)); else if (p.estado === "llama" || p.estado === "graba") mm.userData.saludo(0); else if (p.estado === "saluda" || (p.estado === "reclama" && p.gritando)) mm.userData.saludo(tSal * (p.estado === "reclama" ? 1.8 : 1));
      if (mm.userData.estado) mm.userData.estado(p.estado === "reclama" && p.gritando ? "saluda" : p.estado); }
  }
  for (const [p, mm] of genteMeshes) if (mm.userData.f !== frameN) { scene.remove(mm); liberar(mm); genteMeshes.delete(p); }
  // marcador del viaje (A = recoger, B = destino)
  const ob = window.objetivoViaje && window.objetivoViaje();
  if (!marcador) {
    marcador = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 40, 24, 1, true), new THREE.MeshBasicMaterial({ color: "#4ab0ff", transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide }));
    scene.add(marcador);
  }
  marcador.visible = !!ob;
  if (ob) { marcador.position.set(ob.x, H(ob.x, ob.y) + 20, ob.y); marcador.material.color.set(ob.tipo === "A" ? "#4ab0ff" : "#ffd84a"); marcador.material.opacity = 0.2 + Math.sin(performance.now() / 300) * 0.08; }
  // sombra sigue al jugador
  const ff = player.car || player;
  updateAmbiente(dt);
  updateVidaAmbiental(dt);
  actualizarPersonas(dt, camera.position);
  updateMarcadores(performance.now() / 1000);
  updateSkid();
  updateObjetos();
  updateArmas(performance.now() / 1000);
  if (window.CIUDAD_EXTRA_FRAME) { try { window.CIUDAD_EXTRA_FRAME(dt, camera); } catch (e) {} }

  // cámara
  const f = player.car || player;
  const yaw = player.car ? player.car.a : look.yaw;
  const fx = Math.cos(yaw), fz = Math.sin(yaw);
  // plano cercano según la cámara: más lejos = más precisión de profundidad (evita que el piso parpadee a distancia)
  { const nr = view === 1 ? (player.car ? 1.2 : 0.6) : 0.3; if (camera.near !== nr) { camera.near = nr; camera.updateProjectionMatrix(); } }
  if (view === 1) {
    const sp = player.car ? Math.hypot(player.car.vx, player.car.vy) : 0;
    const dist = player.car ? 9 + sp * 0.08 : 4.2, hgt = player.car ? 3.6 : 2.1;
    // si hay un edificio entre el jugador y la cámara, acercarla
    let dd = dist;
    for (let d = 1; d <= dist; d += 0.5) {
      const px = f.x - fx * d, pz = f.y - fz * d;
      if (insideBuilding(px, pz, H(px, pz) + hgt)) { dd = Math.max(1.5, d - 1); break; }
    }
    const tx = f.x - fx * dd, tz = f.y - fz * dd, gh = Math.max(H(f.x, f.y), H(tx, tz));
    const k = Math.min(1, dt * (player.car ? 5 : 10));
    camPos.x += (tx - camPos.x) * k; camPos.z += (tz - camPos.z) * k; camPos.y += (gh + hgt + look.pitch * -2 - camPos.y) * k;
    if (camPos.distanceTo(_p3.set(f.x, gh, f.y)) > 60) camPos.set(tx, gh + hgt, tz);
    camera.position.copy(camPos);
    camLook.set(f.x + fx * 4, H(f.x + fx * 4, f.y + fz * 4) + (player.car ? 1.3 : 1.5) + look.pitch * 3, f.y + fz * 4);
    camera.lookAt(camLook);
  } else {
    const eyeY = (player.car ? 1.25 : 1.65 + (player.jz || 0)) + H(f.x, f.y);
    const ox = player.car ? fx * 0.1 + fz * 0.35 : 0, oz = player.car ? fz * 0.1 - fx * 0.35 : 0; // conductor a la izquierda
    camera.position.set(f.x + ox, eyeY, f.y + oz);
    const p = look.pitch, cp = Math.cos(p);
    camera.lookAt(f.x + ox + fx * cp * 10, eyeY + Math.sin(p) * 10, f.y + oz + fz * cp * 10);
    camPos.copy(camera.position);
  }
  // carteles cercanos
  for (const s of labels) {
    const d = Math.hypot(s.position.x - f.x, s.position.z - f.y);
    s.visible = d < 350 && d > 8;
  }
  updateMar(dt);
  skyDome.position.copy(camera.position);
  actualizarVisibles(dt);
  if ((syncT -= dt) <= 0) { syncT = 0.5; sincronizarBorrados(); }
  renderer.render(scene, camera);
}

let visT = 0, visX = 1e9, visZ = 1e9, syncT = 0;
function actualizarVisibles(dt, forzar) {
  const cx = camera.position.x, cz = camera.position.z;
  visT -= dt; if (!forzar && visT > 0 && Math.abs(cx - visX) + Math.abs(cz - visZ) < 12) return;
  visT = 0.15; visX = cx; visZ = cz;
  const dEd = window.DIST_EDIF || 1150;
  for (let i = 0; i < bChunks.length; i++) { const me = bChunks[i], c = me.userData.c, dx = c[0] - cx, dz = c[1] - cz, r = me.userData.cerca || dEd; me.visible = dx * dx + dz * dz < r * r; }
}
function show(on) {
  if (on && !built) build();
  visible = on;
  renderer.domElement.style.display = on ? "block" : "none";
  if (!on && document.pointerLockElement) document.exitPointerLock();
}

const _pv = new THREE.Vector3();
function proyectar(x, z, h) { // mundo -> pantalla (null si queda detrás de la cámara)
  if (!camera) return null;
  _pv.set(x, H(x, z) + h, z).project(camera);
  if (_pv.z > 1) return null;
  return [(_pv.x + 1) / 2 * innerWidth, (1 - _pv.y) / 2 * innerHeight];
}
const _rd = new THREE.Vector3();
function rayo() { camera.getWorldDirection(_rd); return { o: [camera.position.x, camera.position.y, camera.position.z], d: [_rd.x, _rd.y, _rd.z] }; }
window.VISTA3D = { show, render, proyectar, rayo, reconstruirBloque, sincronizarBorrados, info: () => (renderer ? renderer.info : null), _dbg: () => ({ renderer, scene, camera, sun }) };
