// Hitos y detalles extra de Punta Arenas. Lo mantiene el agente de ciudad.
// window.CIUDAD_EXTRA(ctx) se llama una vez al construir la vista 3D; ctx = { THREE, scene, M (mapa), H(x,z) altura del terreno,
// Geo, COL, flatPoly, ribbon, densify, extruirConFachada, texFachada, texArcos, texMuro, aTex, MATS_NIEVE, MATS_LAMP, makeHuman }.
// window.CIUDAD_EXTRA_FRAME(dt, camera) se llama en cada frame (opcional).
// Convenciones: x = este, z = sur, y = altura. Todo se une en pocos meshes (clase Batch) y los textos van en atlas de canvas.
// Cada etapa va en su propio try/catch: si falla una, las demás igual se construyen. Depuración: window.CIUDAD_EXTRA_INFO.
"use strict";
(function () {
  const FR = []; let TT = 0;
  window.CIUDAD_EXTRA_FRAME = function (dt, camera) {
    TT += Math.min(dt || 0, 0.1);
    for (let i = 0; i < FR.length; i++) { try { FR[i](dt || 0, TT, camera); } catch (e) { /* una animación rota no bota el juego */ } }
  };

  window.CIUDAD_EXTRA = function (ctx) {
    const THREE = ctx.THREE, scene = ctx.scene, M = ctx.M, H = ctx.H;
    if (!THREE || !scene || !M || !H) return;
    FR.length = 0;
    const INFO = window.CIUDAD_EXTRA_INFO = { etapas: {}, lugares: {} };
    const anotar = (n, x, z) => { INFO.lugares[n] = [Math.round(x), Math.round(z)]; };
    const pois = M.pois || [], areas = M.areas || [], roads = M.roads || [], blds = M.buildings || [];
    const poi = (n) => pois.find(p => p.n === n);
    const pip = window.pip || function (x, y, p) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    const inSea = (x, z) => (window.inSea ? !!window.inSea(x, z) : false);
    const enCauce = (x, z, m) => (window.enCauce ? !!window.enCauce(x, z, m) : false);
    const ang = (dx, dz) => Math.atan2(-dz, dx); // rotation.y para que el +x local apunte a (dx, dz)
    const rng = (seed) => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    const etapa = (nombre, fn) => { const t0 = Date.now(); try { fn(); INFO.etapas[nombre] = "ok " + (Date.now() - t0) + " ms"; } catch (e) { INFO.etapas[nombre] = "ERROR " + (e && e.message); console.error("CIUDAD_EXTRA/" + nombre, e); } };

    // ---------------------------------------------------------------- índices espaciales (edificios y calzadas)
    const KEY = (i, j) => (i + 4096) * 8192 + (j + 4096);
    const BG = new Map(), CEL = 50;
    for (const b of blds) {
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
      for (const q of b.p) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < z0) z0 = q[1]; if (q[1] > z1) z1 = q[1]; }
      for (let i = Math.floor(x0 / CEL); i <= Math.floor(x1 / CEL); i++) for (let j = Math.floor(z0 / CEL); j <= Math.floor(z1 / CEL); j++) { const k = KEY(i, j); let l = BG.get(k); if (!l) BG.set(k, l = []); l.push(b); }
    }
    const enEdificio = (x, z) => { const l = BG.get(KEY(Math.floor(x / CEL), Math.floor(z / CEL))); if (!l) return false; for (const b of l) if (pip(x, z, b.p)) return true; return false; };
    const VEH = new Set(["residential", "tertiary", "secondary", "primary", "unclassified", "living_street", "trunk", "trunk_link", "primary_link", "secondary_link", "tertiary_link", "service", "pedestrian", "track"]);
    const RG = new Map(), RCEL = 60, RM = 22;
    roads.forEach((r, ri) => {
      if (!VEH.has(r.k)) return; const w = (M.roadW && M.roadW[r.k]) || 7;
      for (let i = 1; i < r.p.length; i++) {
        const a = r.p[i - 1], c = r.p[i], s = [a[0], a[1], c[0], c[1], w, ri];
        const i0 = Math.floor((Math.min(a[0], c[0]) - RM) / RCEL), i1 = Math.floor((Math.max(a[0], c[0]) + RM) / RCEL), j0 = Math.floor((Math.min(a[1], c[1]) - RM) / RCEL), j1 = Math.floor((Math.max(a[1], c[1]) + RM) / RCEL);
        for (let ii = i0; ii <= i1; ii++) for (let jj = j0; jj <= j1; jj++) { const k = KEY(ii, jj); let l = RG.get(k); if (!l) RG.set(k, l = []); l.push(s); }
      }
    });
    const dSeg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1; let t = ((x - ax) * dx + (z - az) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(ax + dx * t - x, az + dz * t - z); };
    // distancia al borde de la calzada más cercana (hasta ~20 m; negativa = sobre la calzada). salvo = índice de calle a ignorar
    const dCalle = (x, z, salvo) => { const l = RG.get(KEY(Math.floor(x / RCEL), Math.floor(z / RCEL))); let best = 99; if (l) for (const s of l) { if (s[5] === salvo) continue; const d = dSeg(x, z, s[0], s[1], s[2], s[3]) - s[4] / 2; if (d < best) best = d; } return best; };
    const libre = (x, z, r) => { r = r || 1; return !inSea(x, z) && !enEdificio(x, z) && !enEdificio(x + r, z) && !enEdificio(x - r, z) && !enEdificio(x, z + r) && !enEdificio(x, z - r) && !enCauce(x, z, r); };
    const densificar = (pts, maxL) => { const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], c = pts[i], n = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / maxL)); for (let k = 1; k <= n; k++) out.push([a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n]); } return out; };
    const centroide = (p) => { let x = 0, z = 0; for (const q of p) { x += q[0]; z += q[1]; } return [x / p.length, z / p.length]; };
    const areaPoly = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; };
    const sinCierre = (p) => (p.length > 3 && p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1]) ? p.slice(0, -1) : p;
    const baseDe = (p) => { let m = 1e9; for (const q of p) m = Math.min(m, H(q[0], q[1])); return m; };
    // eje principal de un polígono alargado (muelles, pórtico)
    const ejePoly = (p) => {
      const [cx, cz] = centroide(p); let sxx = 0, szz = 0, sxz = 0;
      for (const q of p) { const dx = q[0] - cx, dz = q[1] - cz; sxx += dx * dx; szz += dz * dz; sxz += dx * dz; }
      const th = 0.5 * Math.atan2(2 * sxz, sxx - szz), ux = Math.cos(th), uz = Math.sin(th);
      let s0 = 1e9, s1 = -1e9, t0 = 1e9, t1 = -1e9;
      for (const q of p) { const s = (q[0] - cx) * ux + (q[1] - cz) * uz, t = -(q[0] - cx) * uz + (q[1] - cz) * ux; s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
      return { cx, cz, ux, uz, s0, s1, t0, t1 };
    };
    // dirección hacia el mar más cercano (para orientar monumentos y miradores de la Costanera)
    const haciaElMar = (x, z) => { for (let r = 15; r <= 600; r += 15) for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; if (inSea(x + Math.cos(a) * r, z + Math.sin(a) * r)) return [Math.cos(a), Math.sin(a)]; } return [0.45, 0.89]; };

    // ---------------------------------------------------------------- Batch: une muchas piezas en un solo mesh con color por vértice
    const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _n3 = new THREE.Matrix3(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(),
      _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();
    const GC = {};
    const G = (k, f) => { if (!GC[k]) { const g = f(); GC[k] = g.index ? g.toNonIndexed() : g; } return GC[k]; };
    const gBox = () => G("box", () => new THREE.BoxGeometry(1, 1, 1));
    const gCyl = (n, rt) => G("cyl" + n + "_" + rt, () => new THREE.CylinderGeometry(rt, 1, 1, n)); // radio de abajo 1, de arriba rt
    const gSph = (n) => G("sph" + n, () => new THREE.SphereGeometry(1, n, Math.max(4, Math.round(n * 0.7))));
    const gDomo = (n) => G("domo" + n, () => new THREE.SphereGeometry(1, n, 6, 0, Math.PI * 2, 0, Math.PI / 2));
    class Batch {
      constructor() { this.p = []; this.n = []; this.c = []; this.base = new THREE.Matrix4(); }
      at(x, y, z, ry) { this.base.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry || 0, 0, "YXZ")), _s.set(1, 1, 1)); return this; }
      add(g, col, x, y, z, sx, sy, sz, ry, rx, rz) {
        _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx || 0, ry || 0, rz || 0, "YXZ")), _s.set(sx, sy, sz));
        _m2.multiplyMatrices(this.base, _m); _n3.getNormalMatrix(_m2); _c.set(col);
        const P = g.attributes.position, N = g.attributes.normal, r = _c.r, gg = _c.g, bb = _c.b;
        for (let i = 0; i < P.count; i++) {
          _v.fromBufferAttribute(P, i).applyMatrix4(_m2); this.p.push(_v.x, _v.y, _v.z);
          _v.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z);
          this.c.push(r, gg, bb);
        }
        return this;
      }
      // caja apoyada en y (y = base); cilindro apoyado en y; esfera/elipsoide centrada
      box(col, x, y, z, w, h, d, ry, rx, rz) { return this.add(gBox(), col, x, y + h / 2, z, w, h, d, ry, rx, rz); }
      cyl(col, x, y, z, r, h, n, rt, rx, rz) { return this.add(gCyl(n || 8, rt === undefined ? 1 : rt), col, x, y + h / 2, z, r, h, r, 0, rx, rz); }
      sph(col, x, y, z, rx, ry, rz, n, rot) { return this.add(gSph(n || 8), col, x, y, z, rx, ry, rz, rot || 0); }
      domo(col, x, y, z, r, h, n) { return this.add(gDomo(n || 12), col, x, y, z, r, h, r); }
      // barra entre dos puntos (coordenadas locales del batch)
      barra(col, ax, ay, az, bx, by, bz, g) { const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1, hz = Math.hypot(dx, dz); return this.add(gBox(), col, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, L, g || 0.1, g || 0.1, Math.atan2(-dz, dx), 0, Math.atan2(dy, hz)); }
      tri(a, b, c, col) {
        _v.set(a[0], a[1], a[2]).applyMatrix4(this.base); _v2.set(b[0], b[1], b[2]).applyMatrix4(this.base); _v3.set(c[0], c[1], c[2]).applyMatrix4(this.base);
        this.p.push(_v.x, _v.y, _v.z, _v2.x, _v2.y, _v2.z, _v3.x, _v3.y, _v3.z);
        _v2.sub(_v); _v3.sub(_v); _v2.cross(_v3).normalize(); _c.set(col);
        for (let i = 0; i < 3; i++) { this.n.push(_v2.x, _v2.y, _v2.z); this.c.push(_c.r, _c.g, _c.b); }
        return this;
      }
      quad(a, b, c, d, col) { this.tri(a, b, c, col); return this.tri(a, c, d, col); }
      geometry() {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
        g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
        g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
        g.computeBoundingSphere(); return g;
      }
      mesh(mat, sombra, agregar) { const me = new THREE.Mesh(this.geometry(), mat); me.castShadow = !!sombra; me.receiveShadow = true; if (agregar !== false && this.p.length) scene.add(me); return me; }
    }
    const mMate = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
    const mDoble = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
    const mMetal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide });
    const mBronce = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.5, side: THREE.DoubleSide });
    // banca verde de plaza (va al batch de fierro)
    const banca = (x, z, ry) => { const y = H(x, z); bHierro.at(x, y, z, ry); bHierro.box("#2f5d46", 0, 0.4, 0, 0.5, 0.07, 1.8); bHierro.box("#2f5d46", -0.27, 0.55, 0, 0.07, 0.5, 1.8, 0, 0, 0.18); for (const sd of [0.75, -0.75]) { bHierro.box("#151515", 0, 0, sd, 0.5, 0.4, 0.07); bHierro.box("#151515", -0.27, 0.4, sd, 0.07, 0.62, 0.07); } bHierro.at(0, 0, 0, 0); };

    // ---------------------------------------------------------------- Atlas de textos (canvas) + letreros planos en un solo mesh
    class Atlas {
      constructor(W, Hh) { this.W = W; this.H = Hh; this.cv = document.createElement("canvas"); this.cv.width = W; this.cv.height = Hh; this.g = this.cv.getContext("2d"); this.x = 0; this.y = 0; this.rh = 0; this.cache = new Map(); this.tex = null; }
      dibujar(w, h, fn, clave) {
        if (clave && this.cache.has(clave)) return this.cache.get(clave);
        if (this.x + w + 4 > this.W) { this.x = 0; this.y += this.rh; this.rh = 0; }
        if (this.y + h + 4 > this.H) return null; // atlas lleno
        const x = this.x + 2, y = this.y + 2, g = this.g; this.x += w + 4; this.rh = Math.max(this.rh, h + 4);
        g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fn(g, w, h); g.restore();
        const uv = { u0: x / this.W, u1: (x + w) / this.W, v0: 1 - (y + h) / this.H, v1: 1 - y / this.H };
        if (clave) this.cache.set(clave, uv); if (this.tex) this.tex.needsUpdate = true; return uv;
      }
      // rótulo de texto: una o dos líneas centradas sobre un fondo
      texto(txt, w, h, o) {
        o = o || {}; const lin = Array.isArray(txt) ? txt : [txt];
        return this.dibujar(w, h, (g) => {
          g.fillStyle = o.bg || "#111"; g.fillRect(0, 0, w, h);
          if (o.borde) { g.strokeStyle = o.borde; g.lineWidth = o.gb || 3; g.strokeRect(2.5, 2.5, w - 5, h - 5); }
          if (o.franja) { g.fillStyle = o.franja; g.fillRect(0, h * 0.86, w, h * 0.14); }
          g.textAlign = "center"; g.textBaseline = "middle";
          lin.forEach((s, i) => {
            const fs = Math.floor((h / lin.length) * (i === 0 ? (o.fs || 0.66) : (o.fs2 || 0.5)));
            g.font = (o.peso || "bold") + " " + fs + "px " + (o.fuente || "Arial, Helvetica, sans-serif");
            g.fillStyle = (i > 0 && o.fg2) ? o.fg2 : (o.fg || "#fff");
            g.fillText(s, w / 2, h * (i + 0.5) / lin.length + fs * 0.04, w - (o.margen || 14));
          });
        }, (o.k || "") + lin.join("|") + "|" + w + "x" + h + (o.bg || "") + (o.fg || ""));
      }
      textura() { if (!this.tex) { const t = new THREE.CanvasTexture(this.cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.tex = t; } return this.tex; }
    }
    class Letreros {
      constructor(atlas) { this.a = atlas; this.p = []; this.n = []; this.uv = []; }
      // cara plana mirando hacia (fx, fz); (cx, cy, cz) = centro
      cara(uv, cx, cy, cz, fx, fz, w, h) {
        if (!uv) return this; const L = Math.hypot(fx, fz) || 1; fx /= L; fz /= L; const rx = fz * w / 2, rz = -fx * w / 2, hh = h / 2;
        const A = [cx - rx, cy - hh, cz - rz], B = [cx + rx, cy - hh, cz + rz], C = [cx + rx, cy + hh, cz + rz], D = [cx - rx, cy + hh, cz - rz];
        this.p.push(A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2], A[0], A[1], A[2], C[0], C[1], C[2], D[0], D[1], D[2]);
        this.uv.push(uv.u0, uv.v0, uv.u1, uv.v0, uv.u1, uv.v1, uv.u0, uv.v0, uv.u1, uv.v1, uv.u0, uv.v1);
        for (let i = 0; i < 6; i++) this.n.push(fx, 0, fz); return this;
      }
      doble(uv, cx, cy, cz, fx, fz, w, h, sep) { const L = Math.hypot(fx, fz) || 1, s = (sep || 0.02) / L; this.cara(uv, cx + fx * s, cy, cz + fz * s, fx, fz, w, h); return this.cara(uv, cx - fx * s, cy, cz - fz * s, -fx, -fz, w, h); }
      mesh(emis) {
        if (!this.p.length) return null; const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
        g.computeBoundingSphere(); const t = this.a.textura();
        const me = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: emis === undefined ? 0.1 : emis }));
        scene.add(me); return me;
      }
    }
    const ATLAS = new Atlas(2048, 2048), LET = new Letreros(ATLAS);       // letreros varios (muelle, zona franca, mall, mirador, paraderos…)
    const batchPostes = new Batch();                                       // mástiles y postes sueltos (un solo mesh)

    // ---------------------------------------------------------------- banderas flameando (Chile y Magallanes)
    const BAND = [], TEXB = {};
    const estrella = (g, cx, cy, R, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; g[i ? "lineTo" : "moveTo"](cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.closePath(); g.fill(); };
    const texBandera = (tipo) => {
      if (TEXB[tipo]) return TEXB[tipo];
      const cv = document.createElement("canvas"); cv.width = 384; cv.height = 256; const g = cv.getContext("2d");
      if (tipo === "magallanes") { // azul, cordillera ocre-amarilla con filo blanco de nieve y la Cruz del Sur
        g.fillStyle = "#0b3f9e"; g.fillRect(0, 0, 384, 256);
        const pic = [[0, 196], [28, 150], [58, 190], [96, 132], [138, 186], [178, 140], [214, 188], [256, 128], [298, 184], [336, 146], [384, 192]];
        g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(0, 256); pic.forEach(([x, y]) => g.lineTo(x, y - 12)); g.lineTo(384, 256); g.fill();
        g.fillStyle = "#f4b400"; g.beginPath(); g.moveTo(0, 256); pic.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(384, 256); g.fill();
        g.fillStyle = "#ffffff"; [[70, 26, 13], [70, 108, 15], [34, 66, 12], [108, 62, 12], [90, 84, 7]].forEach(([x, y, r]) => estrella(g, x, y, r, r * 0.42));
      } else { // Chile: blanco arriba, rojo abajo, cantón azul con la estrella solitaria
        g.fillStyle = "#ffffff"; g.fillRect(0, 0, 384, 128); g.fillStyle = "#d52b1e"; g.fillRect(0, 128, 384, 128);
        g.fillStyle = "#0039a6"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#ffffff"; estrella(g, 64, 66, 40, 16);
      }
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (TEXB[tipo] = t);
    };
    const MATB = {};
    // mástil con bandera; alto = altura del mástil, w = largo de la bandera
    const mastil = (x, z, alto, tipo, w, y0) => {
      const y = y0 === undefined ? H(x, z) : y0, h = w * 2 / 3;
      batchPostes.at(0, 0, 0, 0); batchPostes.cyl("#e9e9e6", x, y - 0.3, z, 0.055 + alto * 0.006, alto + 0.3, 6, 0.6); batchPostes.sph("#d8b23c", x, y + alto + 0.08, z, 0.13, 0.13, 0.13, 6);
      batchPostes.cyl("#8d8f92", x, y - 0.3, z, 0.3, 0.55, 8, 0.8);
      const g = new THREE.PlaneGeometry(w, h, 12, 4); g.translate(w / 2, -h / 2, 0);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -h / 2, 0), w * 1.3);
      const mat = MATB[tipo] || (MATB[tipo] = new THREE.MeshStandardMaterial({ map: texBandera(tipo), side: THREE.DoubleSide, roughness: 0.85 }));
      const me = new THREE.Mesh(g, mat); me.position.set(x, y + alto - 0.1, z); scene.add(me);
      BAND.push({ me, x, z, w, ph: (x * 0.37 + z * 0.11) % 6.28, base: Float32Array.from(g.attributes.position.array) });
    };
    FR.push((dt, t, cam) => {
      const wd = window.wind || { a: 0.1, s: 9 }, cx = cam ? cam.position.x : 0, cz = cam ? cam.position.z : 0, k = Math.min(1.5, wd.s / 10);
      for (const f of BAND) {
        const d2 = (f.x - cx) * (f.x - cx) + (f.z - cz) * (f.z - cz); if (d2 > 450 * 450) continue; // lejos no se nota: quieta
        f.me.rotation.y = -wd.a + Math.sin(t * 0.6 + f.ph) * 0.14;
        const P = f.me.geometry.attributes.position, B = f.base, vel = 4 + wd.s * 0.35;
        for (let i = 0; i < P.count; i++) {
          const x = B[i * 3], y = B[i * 3 + 1], u = x / f.w;
          P.setXYZ(i, x * (1 - 0.05 * (1.5 - k) * u), y - u * u * f.w * 0.2 * Math.max(0, 1.1 - k), Math.sin(u * 7 - t * vel + y * 1.3 + f.ph) * 0.15 * f.w * u * (0.4 + 0.6 * k));
        }
        P.needsUpdate = true; f.me.geometry.computeVertexNormals();
      }
    });

    // ---------------------------------------------------------------- barcos (casco por estaciones + casetas), se mecen con el oleaje
    const BARCOS = [], VID = "#1b2530";
    function casco(b, L, B, D, col, colBajo, colCub, o) {
      o = o || {}; const N = 18, pr = o.proa || 0.6, pp = o.popa || 0.7, st = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N; let w = 1;
        if (t < 0.14) w = pp + (1 - pp) * Math.sin(t / 0.14 * Math.PI / 2);
        if (t > pr) w = Math.pow(Math.max(0, Math.cos((t - pr) / (1 - pr) * Math.PI / 2)), 0.75);
        const k2 = Math.max(0, (t - 0.5) / 0.5);
        st.push({ x: -L / 2 + L * t, w: Math.max(0.03, w) * B / 2, y: D + (o.arrufo === undefined ? 0.18 : o.arrufo) * D * k2 * k2, r: (o.lanz || 0.05) * L * k2 * k2 * k2 });
      }
      const yw = Math.min(0.9, D * 0.35), yb = -1.6;
      for (let i = 0; i < N; i++) {
        const a = st[i], c = st[i + 1];
        for (const sd of [1, -1]) {
          b.quad([a.x, yb, a.w * 0.82 * sd], [c.x, yb, c.w * 0.82 * sd], [c.x + c.r * 0.3, yw, c.w * 0.97 * sd], [a.x + a.r * 0.3, yw, a.w * 0.97 * sd], colBajo);
          b.quad([a.x + a.r * 0.3, yw, a.w * 0.97 * sd], [c.x + c.r * 0.3, yw, c.w * 0.97 * sd], [c.x + c.r, c.y, c.w * sd], [a.x + a.r, a.y, a.w * sd], col);
        }
        b.quad([a.x + a.r, a.y, -a.w], [c.x + c.r, c.y, -c.w], [c.x + c.r, c.y, c.w], [a.x + a.r, a.y, a.w], colCub);
      }
      const a = st[0]; // espejo de popa
      b.quad([a.x, yb, -a.w * 0.82], [a.x, yb, a.w * 0.82], [a.x, yw, a.w * 0.97], [a.x, yw, -a.w * 0.97], colBajo);
      b.quad([a.x, yw, -a.w * 0.97], [a.x, yw, a.w * 0.97], [a.x, a.y, a.w], [a.x, a.y, -a.w], col);
    }
    // caseta con franja de ventanas por los cuatro lados
    const caseta = (b, x, y, z, l, h, w, col, sinV) => { b.box(col, x, y, z, l, h, w); if (!sinV) { const hv = Math.min(0.9, h * 0.34); b.box(VID, x, y + h * 0.5, z, l * 0.94, hv, w + 0.1); b.box(VID, x, y + h * 0.5, z, l + 0.1, hv, w * 0.9); } };
    function barcoCrucero(o) { // crucero de expedición / crucero grande: superestructura blanca escalonada
      const b = new Batch(), L = o.L, B = o.B, D = o.D, n = o.pisos || 4; casco(b, L, B, D, o.casco, o.fondo || "#7a1f1f", "#8b8f8c", { proa: 0.62 });
      let y = D;
      for (let k = 0; k < n; k++) { caseta(b, -L * 0.04 - k * L * 0.012, y, 0, L * (0.66 - k * 0.42 / (n + 1)), 2.9, B * (0.94 - k * 0.03), "#f2f2ee"); y += 2.9; }
      caseta(b, L * 0.17, y, 0, L * 0.1, 2.8, B * 0.92, "#f2f2ee");
      b.box(o.chimenea || o.casco, -L * 0.15, y, 0, L * 0.06, 5.5, B * 0.28); b.box("#f2f2ee", -L * 0.15, y + 3.6, 0, L * 0.062, 0.9, B * 0.29);
      b.cyl("#e8e8e4", L * 0.17, y + 2.8, 0, 0.3, 7, 6); b.sph("#f5f5f2", L * 0.08, y + 1.8, 0, B * 0.09, B * 0.09, B * 0.09, 8);
      for (let i = 0; i < Math.max(2, Math.round(L / 36)); i++) for (const sd of [1, -1]) b.box("#e2671e", -L * 0.22 + i * L * 0.09, D + 3.4, sd * B * 0.47, L * 0.05, 2.2, 2.3);
      return b;
    }
    function barcoCientifico() { // buque antártico: casco naranja, superestructura crema a proa, cubierta de trabajo a popa
      const b = new Batch(), L = 76, B = 14, D = 6; casco(b, L, B, D, "#e2571e", "#6d1d14", "#77706a", { proa: 0.58, arrufo: 0.3 });
      let y = D; [[0.36, 0.92], [0.3, 0.88], [0.22, 0.84]].forEach(([l, w], k) => { caseta(b, L * (0.1 + k * 0.015), y, 0, L * l, 2.8, B * w, "#efe6c8"); y += 2.8; });
      caseta(b, L * 0.16, y, 0, L * 0.12, 2.6, B * 0.8, "#efe6c8");
      b.box("#efe6c8", -L * 0.02, D + 8.4, 0, 4, 5, 3.4); b.box("#1f4f9a", -L * 0.02, D + 11.6, 0, 4.1, 1, 3.5);
      b.cyl("#efe6c8", L * 0.16, y + 2.6, 0, 0.28, 8, 6); b.sph("#f5f5f2", L * 0.1, y + 3.6, 0, 1.5, 1.5, 1.5, 8);
      for (const sd of [1, -1]) b.barra("#e0b400", -L * 0.46, D, sd * B * 0.36, -L * 0.5, D + 8, sd * B * 0.3, 0.5); // pórtico en A de popa
      b.box("#e0b400", -L * 0.5, D + 7.8, 0, 0.5, 0.5, B * 0.66);
      b.cyl("#e0b400", -L * 0.2, D, -B * 0.3, 0.5, 5, 6); b.barra("#e0b400", -L * 0.2, D + 4.8, -B * 0.3, -L * 0.34, D + 8, -B * 0.1, 0.4);
      b.box("#27507a", -L * 0.3, D, B * 0.18, 6.1, 2.6, 2.44); b.box("#f2f2ee", -L * 0.38, D, -B * 0.05, 6.1, 2.6, 2.44);
      for (const sd of [1, -1]) b.box("#e2671e", L * 0.02, D + 3.2, sd * B * 0.46, 6, 2, 2.2);
      return b;
    }
    function barcoPatrullero() { // OPV de la Armada: gris naval completo, cubierta de vuelo a popa
      const b = new Batch(), L = 80, B = 13, D = 5.5, gr = "#8a9197", go = "#767d83"; casco(b, L, B, D, gr, "#5d2320", "#6f757a", { proa: 0.52, arrufo: 0.3, lanz: 0.07 });
      caseta(b, L * 0.04, D, 0, L * 0.36, 3, B * 0.9, gr); caseta(b, L * 0.1, D + 3, 0, L * 0.2, 2.8, B * 0.78, gr); caseta(b, L * 0.13, D + 5.8, 0, L * 0.11, 2.5, B * 0.7, gr);
      b.cyl(go, L * 0.1, D + 8.3, 0, 1.3, 8, 4, 0.25); b.box(go, L * 0.1, D + 13, 0, 0.3, 0.3, 5); b.sph("#b9bec2", L * 0.1, D + 16.6, 0, 0.8, 0.8, 0.8, 6);
      for (const sd of [1, -1]) b.box(go, -L * 0.08, D + 3, sd * B * 0.2, 3.4, 3.6, 2);
      b.cyl(go, L * 0.31, D + 0.6, 0, 1.5, 1.3, 8, 0.8); b.barra("#4a4f54", L * 0.32, D + 1.6, 0, L * 0.39, D + 2.3, 0, 0.22);
      b.box("#5f666b", -L * 0.32, D + 0.02, 0, L * 0.3, 0.12, B * 0.86); b.box("#e2671e", -L * 0.12, D + 0.3, B * 0.38, 6.5, 1.3, 2.2);
      return b;
    }
    function barcoPesquero(col, sem) { // lancha artesanal de colores vivos con caseta blanca
      const R = rng(sem), b = new Batch(), L = 13 + R() * 5, B = 4.6, D = 1.5; casco(b, L, B, D, col, "#4f1a16", "#a08c6a", { proa: 0.48, arrufo: 0.55, lanz: 0.07, popa: 0.8 });
      const xc = R() < 0.5 ? L * 0.14 : -L * 0.2;
      caseta(b, xc, D, 0, 3.2, 2.3, 2.8, "#f4f4f0"); b.box(col, xc, D + 2.3, 0, 3.6, 0.14, 3.2);
      b.cyl("#d8d8d2", xc - 1.2, D + 2.3, 0, 0.09, 4.2, 5); b.barra("#d8d8d2", xc - 1.2, D + 5.2, 0, xc - 5, D + 3, 0, 0.1);
      const xa = xc > 0 ? -L * 0.25 : L * 0.2;
      for (let i = 0; i < 5; i++) b.box(i % 2 ? "#b5651d" : "#8a6a3a", xa + (i % 3) * 1.0 - 1, D + 0.05 + Math.floor(i / 3) * 0.6, (i % 2 ? 0.6 : -0.6), 0.9, 0.55, 1.1);
      for (let i = 0; i < 3; i++) b.sph(i % 2 ? "#ff6a1a" : "#ffd21a", xa + i * 0.7 - 2.4, D + 0.38, 1.2 - i * 0.3, 0.33, 0.33, 0.33, 6);
      return b;
    }
    function barcoRemolcador() {
      const b = new Batch(), L = 27, B = 9, D = 2.8; casco(b, L, B, D, "#1b1d22", "#7a1f1f", "#6b5d50", { proa: 0.45, arrufo: 0.5, popa: 0.85 });
      caseta(b, L * 0.1, D, 0, 9, 2.6, 6.4, "#f2f2ee"); caseta(b, L * 0.14, D + 2.6, 0, 5, 2.5, 4.6, "#f2f2ee");
      b.box("#e2571e", -L * 0.06, D + 2.6, 0, 2.2, 4.2, 2.6); b.box("#1b1d22", -L * 0.06, D + 6, 0, 2.3, 0.9, 2.7); b.cyl("#d8d8d2", L * 0.14, D + 5.1, 0, 0.12, 4, 5);
      for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.33; b.sph("#101010", L * 0.5 * Math.cos(a) - 1.5, D - 0.6, Math.sin(a) * B * 0.62, 0.45, 0.75, 0.75, 6); }
      return b;
    }
    function barcoFerry() { // transbordador tipo ro-ro (cruza a Porvenir desde Tres Puentes)
      const b = new Batch(), L = 95, B = 18, D = 3.6, bl = "#f0f0ec", az = "#1f4f9a"; casco(b, L, B, D, bl, az, "#4f6b5a", { proa: 0.7, arrufo: 0.05, popa: 0.92 });
      for (const sd of [1, -1]) { b.box(bl, 0, D, sd * (B / 2 - 0.5), L * 0.84, 4.2, 0.8); b.box(az, 0, D + 1.6, sd * (B / 2 - 0.5), L * 0.842, 0.8, 0.9); }
      caseta(b, -L * 0.14, D + 4.2, 0, L * 0.38, 2.8, B, bl); caseta(b, -L * 0.13, D + 7, 0, L * 0.3, 2.7, B * 0.86, bl); caseta(b, -L * 0.04, D + 9.7, 0, L * 0.1, 2.6, B * 0.9, bl);
      for (const sd of [1, -1]) { b.box("#c22a22", -L * 0.25, D + 9.7, sd * B * 0.3, 3, 4.5, 2.2); b.box("#1b1d22", -L * 0.25, D + 13.6, sd * B * 0.3, 3.1, 0.7, 2.3); }
      b.cyl("#e8e8e4", -L * 0.04, D + 12.3, 0, 0.25, 6, 6);
      [-0.3, -0.18, 0.02, 0.14, 0.26].forEach((k, i) => b.box(["#c9ccd0", "#8c3b2a", "#2b2e33", "#f2f2ee", "#27507a"][i], L * k, D + 0.05, (i % 2 ? 3 : -3.2), i === 1 ? 11 : 4.4, i === 1 ? 3.4 : 1.5, i === 1 ? 2.5 : 1.8)); // autos y un camión a bordo
      return b;
    }
    function barcoGranelero() {
      const b = new Batch(), L = 185, B = 30, D = 8; casco(b, L, B, D, "#1b1d22", "#7a1f1f", "#7a3a2c", { proa: 0.78, arrufo: 0.08, popa: 0.9 });
      for (let i = 0; i < 5; i++) b.box("#8f4a36", -L * 0.2 + i * L * 0.135, D, 0, L * 0.1, 1.6, B * 0.62);
      for (let i = 0; i < 4; i++) { const x = -L * 0.132 + i * L * 0.135; b.cyl("#e0b400", x, D, 0, 1.4, 12, 6, 0.8); b.barra("#e0b400", x, D + 11.5, 0, x + L * 0.06, D + 16, 0, 0.7); }
      let y = D; for (let k = 0; k < 5; k++) { caseta(b, -L * 0.4, y, 0, L * 0.09, 2.9, B * (0.9 - k * 0.04), "#f2f2ee"); y += 2.9; }
      b.box("#1f4f9a", -L * 0.44, y - 2.9, 0, 6, 8, 6);
      return b;
    }
    const fondear = (b, x, z, dx, dz, nombre, amp, exigirMar) => {
      if (exigirMar !== false && !inSea(x, z)) return null;
      const me = b.mesh(mDoble, true, false), g = new THREE.Group(); g.add(me);
      g.position.set(x, -0.15, z); g.rotation.order = "YXZ"; g.rotation.y = ang(dx, dz); scene.add(g);
      const o = { g, ph: (x * 0.013 + z * 0.007) % 6.28, amp: amp === undefined ? 1 : amp, w: 0.5 + ((Math.abs(x) + Math.abs(z)) % 7) * 0.03 };
      BARCOS.push(o); if (nombre) anotar(nombre, x, z); return o;
    };
    FR.push((dt, t) => {
      const ws = Math.min(2, ((window.wind && window.wind.s) || 9) / 11);
      for (const o of BARCOS) {
        o.g.rotation.x = Math.sin(t * o.w + o.ph) * 0.022 * o.amp * ws; o.g.rotation.z = Math.sin(t * o.w * 0.71 + o.ph * 2) * 0.008 * o.amp * ws;
        o.g.position.y = -0.15 + Math.sin(t * o.w * 0.9 + o.ph) * 0.1 * o.amp * ws;
      }
    });

    // ================================================================ ETAPA 1: Muelle Arturo Prat, muelles en ruinas y barcos
    etapa("muelle_prat", () => {
      const piers = areas.filter(a => a.k === "pier" && a.p && a.p.length > 3);
      let prat = piers.find(a => pip(75, 750, a.p)), mejor = 0;
      if (!prat) for (const a of piers) { const e = ejePoly(a.p), L = e.s1 - e.s0, c = centroide(a.p); if (L > mejor && Math.hypot(c[0], c[1]) < 1500) { mejor = L; prat = a; } }
      if (!prat) return;
      const p = sinCierre(prat.p), e = ejePoly(p);
      let ux = e.ux, uz = e.uz, s0 = e.s0, s1 = e.s1;
      const fin = (s) => [e.cx + ux * s, e.cz + uz * s];
      { const A = fin(s0 - 8), B = fin(s1 + 8); if (inSea(A[0], A[1]) && !inSea(B[0], B[1])) { ux = -ux; uz = -uz; const t = s0; s0 = -s1; s1 = -t; } } // u apunta al mar
      const L = s1 - s0, wx = -uz, wz = ux; // w = eje lateral (z local)
      const sT = (q) => [(q[0] - e.cx) * ux + (q[1] - e.cz) * uz - s0, (q[0] - e.cx) * wx + (q[1] - e.cz) * wz];
      let t0 = 1e9, t1 = -1e9; for (const q of p) { const [s, t] = sT(q); if (s > L * 0.15 && s < L * 0.7) { t0 = Math.min(t0, t); t1 = Math.max(t1, t); } }
      if (t0 > t1) { t0 = -9; t1 = 9; }
      const tc = (t0 + t1) / 2, hw = (t1 - t0) / 2, O = fin(s0); O[0] += wx * tc; O[1] += wz * tc; // origen: raíz del muelle, al centro
      const W = (s, t) => [O[0] + ux * s + wx * t, O[1] + uz * s + wz * t];
      const yD = 3.2, yRaiz = Math.max(1.75, H(O[0], O[1]) + 0.15);
      const yDe = (q) => (sT(q)[0] < 12 ? Math.max(yRaiz, H(q[0], q[1]) + 0.15) : yD);
      anotar("Muelle Arturo Prat (raíz)", O[0], O[1]); anotar("Muelle Arturo Prat (cabezo)", W(L, 0)[0], W(L, 0)[1]);
      // cubierta de hormigón + faldón
      const b = new Batch(), tris = THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(q[0], q[1])), []);
      for (const [i, j, k] of tris) { const A = p[i], B = p[j], C = p[k]; b.tri([A[0], yDe(A), A[1]], [C[0], yDe(C), C[1]], [B[0], yDe(B), B[1]], "#9a9a94"); b.tri([A[0], yDe(A), A[1]], [B[0], yDe(B), B[1]], [C[0], yDe(C), C[1]], "#9a9a94"); }
      for (let i = 0; i < p.length; i++) { const A = p[i], B = p[(i + 1) % p.length], ya = yDe(A), yb = yDe(B); b.quad([A[0], ya - 1.1, A[1]], [B[0], yb - 1.1, B[1]], [B[0], yb, B[1]], [A[0], ya, A[1]], "#7d7d78"); b.quad([B[0], yb - 1.1, B[1]], [A[0], ya - 1.1, A[1]], [A[0], ya, A[1]], [B[0], yb, B[1]], "#7d7d78"); }
      // pilotes de acero bajo la cubierta
      for (let s = 14; s < L; s += 9) for (const t of [-hw + 1.2, -hw / 3, hw / 3, hw - 1.2]) { const q = W(s, t); if (pip(q[0], q[1], p)) b.cyl("#4b4f52", q[0], -2.5, q[1], 0.38, yD + 1.5, 6); }
      // equipamiento sobre la cubierta, en coordenadas locales (x = a lo largo, z = lateral)
      b.at(O[0], 0, O[1], ang(ux, uz));
      for (let s = 40; s < L - 8; s += 22) for (const sd of [1, -1]) { b.cyl("#e0b400", s, yD, sd * (hw - 0.7), 0.2, 0.5, 6); b.cyl("#e0b400", s, yD + 0.5, sd * (hw - 0.7), 0.3, 0.14, 6); }   // bitas
      for (let s = 46; s < L - 6; s += 14) for (const sd of [1, -1]) b.cyl("#151515", s, 0.3, sd * (hw + 0.4), 0.45, 2.4, 8);                                         // defensas de goma
      for (let s = 55, i = 0; s < L - 10; s += 85, i++) { const t = (i % 2 ? -1 : 1) * (hw - 1.3); b.cyl("#8d9296", s, yD, t, 0.2, 13, 6, 0.6); b.box("#d9d9d2", s, yD + 13, t, 0.5, 0.35, 2.2); } // torres de luz
      [[96, -4.2, 0, "#8c3b2a", 12.2], [96, -4.2, 1, "#27507a", 12.2], [109.5, -4.2, 0, "#2f6b4a", 12.2], [96, -1.5, 0, "#27507a", 12.2], [109.5, -1.5, 0, "#d9d9d4", 6.1], [117, -4.2, 0, "#8c3b2a", 6.1], [109.5, -4.2, 1, "#c9a227", 12.2]]
        .forEach(([s, t, niv, col, l]) => { if (s < L - 20) b.box(col, s, yD + niv * 2.6, t, l, 2.55, 2.44); });                                                         // contenedores
      if (L > 240) { const s = 205; b.box("#e0b400", s, yD + 1.1, 3.5, 9, 2.6, 3); b.box("#2b2e33", s, yD, 3.5, 8, 1.1, 3.2); b.box("#e0b400", s + 2.6, yD + 3.7, 4.4, 2.2, 2, 1.6); b.barra("#e0b400", s - 2, yD + 3.6, 3.2, s + 17, yD + 19, 3.2, 0.8); } // grúa móvil
      // portería en la raíz: arco con letrero, caseta y barrera
      const yG = yRaiz - 0.2, sG = 3, anchoG = hw * 2 + 3;
      for (const sd of [1, -1]) { b.box("#f2f2ee", sG, yG, sd * anchoG / 2, 0.7, 5.6, 0.7); b.box("#1d4f91", sG, yG + 1.2, sd * anchoG / 2, 0.74, 0.5, 0.74); }
      b.box("#1d4f91", sG, yG + 4.3, 0, 0.5, 1.5, anchoG + 0.7);
      b.box("#f2f2ee", sG - 5, yG, anchoG / 2 + 3.2, 3.4, 2.6, 2.8); b.box(VID, sG - 5, yG + 1.2, anchoG / 2 + 3.2, 3.5, 0.9, 2.5); b.box("#1d4f91", sG - 5, yG + 2.6, anchoG / 2 + 3.2, 3.9, 0.18, 3.3);
      b.cyl("#f2f2ee", sG - 1.5, yG, anchoG / 2 - 1, 0.1, 1.1, 6); b.box("#d52b1e", sG - 1.5, yG + 1, 0, 0.1, 0.1, anchoG - 2.4);
      b.mesh(mMate, true);
      const cG = W(sG, 0), uvG = ATLAS.texto(["MUELLE ARTURO PRAT", "EMPRESA PORTUARIA AUSTRAL · PUNTA ARENAS"], 768, 96, { bg: "#1d4f91", fg: "#ffffff", fg2: "#cfe0f5", fs: 0.7, fs2: 0.42 });
      LET.doble(uvG, cG[0], yG + 5.05, cG[1], -ux, -uz, Math.min(anchoG, 13), Math.min(anchoG, 13) / 8, 0.27);
      { const q = W(sG - 4, -anchoG / 2 - 2.5); mastil(q[0], q[1], 9, "chile", 2.7); }
      // barcos atracados (s = distancia desde la raíz; lado +1 = poniente, -1 = oriente)
      const atracar = (bt, s, lado, manga, haciaMar, nombre, amp) => { const q = W(s, lado * (hw + manga / 2 + 1.4)); return fondear(bt, q[0], q[1], haciaMar ? ux : -ux, haciaMar ? uz : -uz, nombre, amp); };
      atracar(barcoCrucero({ L: 112, B: 18, D: 7, casco: "#16264a", pisos: 4 }), Math.min(250, L - 90), -1, 18, true, "Crucero de expedición (Muelle Prat)", 0.25);
      atracar(barcoCientifico(), Math.min(262, L - 70), 1, 14, false, "Buque científico antártico naranja (Muelle Prat)", 0.3);
      atracar(barcoPatrullero(), Math.min(150, L - 150), 1, 13, true, "Patrullero OPV gris de la Armada (Muelle Prat)", 0.3);
      atracar(barcoRemolcador(), Math.min(150, L - 150), -1, 9, true, "Remolcador (Muelle Prat)", 0.7);
      ["#e8b923", "#c0392b", "#1f5fa8"].forEach((c, i) => { const q = W(62 + i * 1.5, -(hw + 3.2 + i * 5.1)); fondear(barcoPesquero(c, 11 + i), q[0], q[1], ux, uz, i ? null : "Lanchas pesqueras abarloadas (Muelle Prat)", 1.6); });
      // fondeados "a la gira" en la rada
      const R1 = W(L + 950, -420), R2 = W(L + 1500, 900);
      fondear(barcoCrucero({ L: 260, B: 32, D: 9, casco: "#f4f4f0", fondo: "#1f3f7a", chimenea: "#1f3f7a", pisos: 7 }), R1[0], R1[1], -0.6, -0.8, "Crucero grande fondeado en la rada", 0.08);
      fondear(barcoGranelero(), R2[0], R2[1], 0.3, -0.95, "Granelero fondeado", 0.08);
    });

    etapa("muelles_ruinas", () => { // Muelle Loreto y Stubenrauch: bosque de pilotes de madera con cormoranes
      const R = rng(1906), b = new Batch(); let n = 0;
      for (const a of areas) {
        if (a.k !== "pier" || !a.p || pip(75, 750, a.p)) continue;
        const p = sinCierre(a.p), e = ejePoly(p), L0 = e.s1 - e.s0; if (L0 < 60 || L0 > 300 || Math.hypot(e.cx - 400, e.cz - 380) > 900) continue;
        let ux = e.ux, uz = e.uz, s0 = e.s0;
        { const A = [e.cx + ux * (e.s0 - 8), e.cz + uz * (e.s0 - 8)], B = [e.cx + ux * (e.s1 + 8), e.cz + uz * (e.s1 + 8)]; if (inSea(A[0], A[1]) && !inSea(B[0], B[1])) { ux = -ux; uz = -uz; s0 = -e.s1; } }
        const wx = -uz, wz = ux, ancho = Math.min(5.5, Math.max(3.5, (e.t1 - e.t0) * 0.6));
        anotar("Muelle en ruinas " + (++n) + " (pilotes y cormoranes)", e.cx, e.cz);
        for (let s = 2; s < L0; s += 3.6) {
          const f = s / L0, fila = [];
          for (const t of [-ancho / 2, 0, ancho / 2]) {
            if (R() > 0.97 - f * 0.45) continue;
            const x = e.cx + ux * (s0 + s) + wx * t + (R() - 0.5) * 0.4, z = e.cz + uz * (s0 + s) + wz * t + (R() - 0.5) * 0.4;
            const y0 = Math.max(0, H(x, z)), alto = (1.4 + R() * 2.4) * (1 - f * 0.25), col = R() < 0.5 ? "#3a3530" : "#5b554c";
            b.cyl(col, x, y0 - 2.2, z, 0.16, alto + 2.2, 6, 0.85, (R() - 0.5) * 0.16, (R() - 0.5) * 0.16); fila.push([x, y0 + alto, z]);
            if (R() < 0.34) { // cormorán imperial posado: negro con pecho blanco
              const yb = y0 + alto, d = R() * 6.28, cx2 = Math.cos(d) * 0.07, cz2 = Math.sin(d) * 0.07;
              b.sph("#15161a", x, yb + 0.3, z, 0.13, 0.3, 0.13, 6); b.sph("#f1f1ec", x + cx2, yb + 0.27, z + cz2, 0.1, 0.24, 0.1, 6); b.sph("#15161a", x + cx2 * 0.6, yb + 0.66, z + cz2 * 0.6, 0.075, 0.085, 0.075, 6);
            }
          }
          if (fila.length >= 2 && R() < 0.42) { const A = fila[0], B = fila[fila.length - 1], y = Math.min(A[1], B[1]) - 0.25; b.barra("#4a443c", A[0], y, A[2], B[0], y + (R() - 0.5) * 0.3, B[2], 0.24); if (R() < 0.5) b.barra("#e9e7df", A[0], y + 0.13, A[2], (A[0] + B[0]) / 2, y + 0.13, (A[2] + B[2]) / 2, 0.2); }
          if (f < 0.22 && fila.length === 3 && R() < 0.7) { const A = fila[0], B = fila[2]; b.barra("#5b554c", A[0], 1.9, A[2], B[0], 1.9, B[2], 0.14); } // restos de tablero cerca de la playa
        }
      }
      b.mesh(mMate, false);
    });

    etapa("barcos_estrecho", () => { // lanchas fondeadas frente al centro y el ferry que cruza a Porvenir
      const cols = ["#2e7d4f", "#e8b923", "#1f5fa8", "#c0392b", "#f2f2ee"];
      [[395, 405, 0.3, 1], [432, 352, -0.9, 0.4], [372, 470, 1, 0.2], [255, 455, 0.8, 0.6], [610, 300, 1, -0.1]].forEach(([x, z, dx, dz], i) => fondear(barcoPesquero(cols[i], 40 + i), x, z, dx, dz, i ? null : "Lanchas pesqueras fondeadas (frente a la Costanera)", 2.2));
      // ferry: va y vuelve entre Tres Puentes y el horizonte (rumbo a Porvenir)
      let A = [2600, -4700]; const B = [11500, -1500];
      for (let k = 0; k < 12 && !inSea(A[0], A[1]); k++) A = [A[0] + 150, A[1] + 60];
      if (!inSea(A[0], A[1])) return;
      const o = fondear(barcoFerry(), A[0], A[1], B[0] - A[0], B[1] - A[1], "Ferry a Porvenir (sale de Tres Puentes, navega por el Estrecho)", 0.2, false);
      const Lr = Math.hypot(B[0] - A[0], B[1] - A[1]), est = { s: 30, dir: 1, espera: 20 };
      FR.push((dt) => {
        if (est.espera > 0) { est.espera -= dt; return; }
        est.s += est.dir * 6.2 * dt;
        if (est.s > Lr) { est.s = Lr; est.dir = -1; est.espera = 30; } else if (est.s < 30) { est.s = 30; est.dir = 1; est.espera = 60; }
        const f = est.s / Lr; o.g.position.x = A[0] + (B[0] - A[0]) * f; o.g.position.z = A[1] + (B[1] - A[1]) * f;
        o.g.rotation.y = ang((B[0] - A[0]) * est.dir, (B[1] - A[1]) * est.dir);
      });
    });

    // ================================================================ ETAPA 2: Cementerio Municipal Sara Braun
    // caparazón: muros (planta agrandada "sal" m) + losa de techo, para tapar el bloque genérico de un edificio existente
    const caparazon = (b, p0, y0, y1, colMuro, colTecho, sal) => {
      const p = sinCierre(p0), n = p.length, sg = areaPoly(p) > 0 ? 1 : -1, q = [];
      for (let i = 0; i < n; i++) {
        const a = p[(i + n - 1) % n], c = p[i], d = p[(i + 1) % n];
        let n1x = (c[1] - a[1]), n1z = -(c[0] - a[0]), n2x = (d[1] - c[1]), n2z = -(d[0] - c[0]);
        const l1 = Math.hypot(n1x, n1z) || 1, l2 = Math.hypot(n2x, n2z) || 1; let mx = n1x / l1 + n2x / l2, mz = n1z / l1 + n2z / l2; const lm = Math.hypot(mx, mz) || 1;
        q.push([c[0] + sg * mx / lm * sal * 1.2, c[1] + sg * mz / lm * sal * 1.2]);
      }
      for (let i = 0; i < n; i++) { const a = q[i], c = q[(i + 1) % n]; b.quad([a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], colMuro); }
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(q.map(v => new THREE.Vector2(v[0], v[1])), [])) b.tri([q[i][0], y1, q[i][1]], [q[j][0], y1, q[j][1]], [q[k][0], y1, q[k][1]], colTecho);
      return q;
    };
    etapa("cementerio", () => {
      const pc = poi("Cementerio Municipal Sara Braun"), cems = areas.filter(a => a.k === "cemetery" && a.p && a.p.length > 3);
      let cem = pc ? cems.find(a => pip(pc.x, pc.y, a.p)) : null;
      if (!cem && pc) { let bd = 600; for (const a of cems) { const c = centroide(a.p), d = Math.hypot(c[0] - pc.x, c[1] - pc.y); if (d < bd) { bd = d; cem = a; } } }
      if (!cem) return;
      const P = sinCierre(cem.p), R = rng(1894), [ccx, ccz] = centroide(P);
      let bx0 = 1e9, bz0 = 1e9, bx1 = -1e9, bz1 = -1e9; for (const q of P) { bx0 = Math.min(bx0, q[0]); bx1 = Math.max(bx1, q[0]); bz0 = Math.min(bz0, q[1]); bz1 = Math.max(bz1, q[1]); }
      const enBB = (q) => q[0] > bx0 - 5 && q[0] < bx1 + 5 && q[1] > bz0 - 5 && q[1] < bz1 + 5;
      // sendas interiores (avenidas del cementerio)
      const fw = roads.filter(r => (r.k === "footway" || r.k === "steps" || r.k === "path" || r.k === "pedestrian") && r.p.some(q => enBB(q) && pip(q[0], q[1], P)));
      const segs = []; fw.forEach((r, ri) => { for (let i = 1; i < r.p.length; i++) segs.push([r.p[i - 1][0], r.p[i - 1][1], r.p[i][0], r.p[i][1], ri]); });
      const dSenda = (x, z, salvo) => { let d = 1e9; for (const s of segs) { if (s[4] === salvo) continue; const v = dSeg(x, z, s[0], s[1], s[2], s[3]); if (v < d) d = v; } return d; };
      // grilla de árboles/objetos ya puestos
      const TG = new Map(), tk = (x, z) => KEY(Math.floor(x / 4), Math.floor(z / 4));
      const ocupar = (x, z) => { const k = tk(x, z); let l = TG.get(k); if (!l) TG.set(k, l = []); l.push([x, z]); };
      const cerca = (x, z, r) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = TG.get(tk(x + i * 4, z + j * 4)); if (l) for (const t of l) if (Math.hypot(t[0] - x, t[1] - z) < r) return true; } return false; };
      const dentro = (x, z, m) => pip(x, z, P) && pip(x + m, z, P) && pip(x - m, z, P) && pip(x, z + m, P) && pip(x, z - m, P);

      // --- pórtico (1919, donado por Sara Braun): el edificio de más vértices pegado al borde
      let port = null, nv = 7;
      for (const b of blds) { if (b.p.length > nv && b.h >= 7 && enBB(b.p[0]) && b.p.some(q => pip(q[0], q[1], P))) { port = b; nv = b.p.length; } }
      let pcx = 0, pcz = 0, pfx = 0, pfz = 0, phl = 0;
      if (port) {
        const e = ejePoly(port.p), sm = (e.s0 + e.s1) / 2, tm = (e.t0 + e.t1) / 2, hd = Math.min(7, (e.t1 - e.t0) / 2); phl = (e.s1 - e.s0) / 2;
        pcx = e.cx + e.ux * sm - e.uz * tm; pcz = e.cz + e.uz * sm + e.ux * tm;
        pfx = -e.uz; pfz = e.ux; if ((pcx - ccx) * pfx + (pcz - ccz) * pfz < 0) { pfx = -pfx; pfz = -pfz; } // frente hacia afuera (Av. Bulnes)
        const base = baseDe(port.p), bp = new Batch(), BL = "#efece2", GR = "#c9c7bf", MO = "#e4e1d6", NE = "#1c1c1c";
        caparazon(bp, port.p, base - 1.5, base + port.h + 0.3, BL, GR, 0.25);                 // alas: tapa el bloque genérico con estuco blanco
        bp.at(pcx, base, pcz, ang(pfx, pfz));                                                // local: +x = hacia Bulnes, z = a lo largo del muro
        bp.box(GR, 0, -1.5, 0, hd * 2 + 0.7, 2.0, 11.8); bp.box(BL, 0, 0.5, 0, hd * 2 + 0.3, 10.75, 10.8);
        for (const sd of [1, -1]) { // gran arco de medio punto con reja negra (la puerta central está siempre cerrada)
          const x = sd * (hd + 0.16);
          bp.box(GR, x - sd * 0.03, 0.5, 0, 0.06, 5.8, 4.9); bp.add(gCyl(18, 1), GR, x - sd * 0.03, 6.3, 0, 2.45, 0.06, 2.45, 0, 0, Math.PI / 2);
          bp.box(NE, x, 0.5, 0, 0.06, 5.8, 4.0); bp.add(gCyl(18, 1), NE, x, 6.3, 0, 2.0, 0.06, 2.0, 0, 0, Math.PI / 2);
          for (let k = -4; k <= 4; k++) bp.box("#4a4a4a", x + sd * 0.04, 0.5, k * 0.45, 0.03, 7.6 - Math.abs(k) * 0.14, 0.05);
          for (const z of [-4.75, -3.15, 3.15, 4.75]) { bp.cyl(MO, x + sd * 0.5, 0.5, z, 0.42, 9.1, 10, 0.86); bp.box(GR, x + sd * 0.5, 0.2, z, 1.0, 0.45, 1.0); bp.box(MO, x + sd * 0.5, 9.55, z, 1.0, 0.32, 1.0); }
        }
        bp.box(MO, 0, 9.85, 0, hd * 2 + 1.9, 1.1, 11.9); bp.box(GR, 0, 10.95, 0, hd * 2 + 2.3, 0.3, 12.3);
        { const X = hd + 1.0, yb = 11.25, ya = 13.1, Z = 6.0; // frontón y techo a dos aguas
          bp.quad([-X, yb, -Z], [X, yb, -Z], [X, ya, 0], [-X, ya, 0], GR); bp.quad([-X, yb, Z], [X, yb, Z], [X, ya, 0], [-X, ya, 0], GR);
          for (const sd of [1, -1]) bp.tri([sd * X, yb, -Z], [sd * X, yb, Z], [sd * X, ya, 0], MO); }
        bp.cyl(MO, 0, 12.0, 0, 3.0, 2.3, 16); bp.cyl(GR, 0, 14.2, 0, 3.2, 0.2, 16); bp.domo("#7c8683", 0, 14.4, 0, 2.9, 2.9, 16);
        bp.cyl(MO, 0, 17.2, 0, 0.5, 0.9, 8); bp.domo("#7c8683", 0, 18.1, 0, 0.55, 0.5, 8); bp.box(MO, 0, 18.5, 0, 0.14, 1.5, 0.14); bp.box(MO, 0, 19.4, 0, 0.14, 0.14, 0.8);
        bp.mesh(mDoble, true);
        LET.cara(ATLAS.texto("CEMENTERIO MUNICIPAL", 512, 48, { bg: "#e4e1d6", fg: "#55534c", fs: 0.7 }), pcx + pfx * (hd + 0.97), base + 10.4, pcz + pfz * (hd + 0.97), pfx, pfz, 9.6, 0.9);
        anotar("Cementerio: pórtico de Av. Bulnes", pcx, pcz);
        // gran cruz blanca en la plazoleta de entrada
        const kx = pcx - pfx * (hd + 13), kz = pcz - pfz * (hd + 13), ky = H(kx, kz), bk = new Batch();
        bk.cyl(GR, kx, ky - 0.3, kz, 2.4, 0.6, 8); bk.cyl(GR, kx, ky + 0.3, kz, 1.7, 0.35, 8); bk.box(BL, kx, ky + 0.65, kz, 1.1, 1.3, 1.1);
        bk.at(kx, ky, kz, ang(pfx, pfz)); bk.box("#f6f5f0", 0, 1.95, 0, 0.4, 6.2, 0.4); bk.box("#f6f5f0", 0, 6.1, 0, 0.4, 0.4, 3.0); bk.mesh(mMate, true);
        ocupar(kx, kz); anotar("Cementerio: gran cruz blanca de la plazoleta", kx, kz);
      }

      // --- cipreses recortados en forma de bala (Cupressus macrocarpa): los del mapa + corridas a ambos lados de las avenidas largas
      const lista = [];
      for (const t of (M.trees || [])) if (enBB(t) && pip(t[0], t[1], P)) { lista.push([t[0], t[1], t[3] || 1]); ocupar(t[0], t[1]); }
      fw.forEach((r, ri) => {
        let L = 0; for (let i = 1; i < r.p.length; i++) L += Math.hypot(r.p[i][0] - r.p[i - 1][0], r.p[i][1] - r.p[i - 1][1]);
        if (L < 95 || lista.length > 1700) return;
        const pts = densificar(r.p, 4.6);
        for (let i = 1; i < pts.length; i++) {
          const dx = pts[i][0] - pts[i - 1][0], dz = pts[i][1] - pts[i - 1][1], l = Math.hypot(dx, dz) || 1;
          for (const sd of [1, -1]) {
            const x = pts[i][0] - dz / l * sd * 3.1, z = pts[i][1] + dx / l * sd * 3.1;
            if (!dentro(x, z, 2) || cerca(x, z, 2.6) || dSenda(x, z, ri) < 2.3 || enEdificio(x, z) || (port && Math.hypot(x - pcx, z - pcz) < phl + 4)) continue;
            lista.push([x, z, 0.7 + R() * 0.12]); ocupar(x, z);
          }
        }
      });
      if (lista.length) {
        const perfil = [[1.45, 0.1], [1.64, 1.6], [1.6, 5.8], [1.3, 7.8], [0.7, 9.2], [0.001, 9.8]].map(([r, y]) => new THREE.Vector2(r, y));
        const im = new THREE.InstancedMesh(new THREE.LatheGeometry(perfil, 5), new THREE.MeshLambertMaterial({ color: "#ffffff" }), lista.length);
        const tonos = ["#23402a", "#1c3523", "#2b4a30", "#213a27"].map(c => new THREE.Color(c)), Y = new THREE.Vector3(0, 1, 0);
        lista.forEach(([x, z, s], i) => { _m.compose(_p.set(x, H(x, z) - 0.15, z), _q.setFromAxisAngle(Y, (x * 13 + z * 7) % 6.28), _s.set(s, s, s)); im.setMatrixAt(i, _m); im.setColorAt(i, tonos[i % 4]); });
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; if (im.computeBoundingSphere) im.computeBoundingSphere();
        im.receiveShadow = true; scene.add(im);
        INFO.cipreses = lista.length;
      }

      // --- muro perimetral blanco con pilares + nichos por dentro
      const bm = new Batch(); let largo = 0, iL = 0;
      for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l > largo) { largo = l; iL = i; } }
      const sgP = areaPoly(P) > 0 ? 1 : -1;
      for (let i = 0; i < P.length; i++) {
        const a = P[i], c = P[(i + 1) % P.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < 1) continue;
        const n = Math.max(1, Math.round(l / 4.5)), dx = (c[0] - a[0]) / l, dz = (c[1] - a[1]) / l, ry = ang(dx, dz), inx = -sgP * dz, inz = sgP * dx; // (inx, inz) = hacia adentro
        for (let k = 0; k < n; k++) {
          const x0 = a[0] + dx * l * k / n, z0 = a[1] + dz * l * k / n, x1 = a[0] + dx * l * (k + 1) / n, z1 = a[1] + dz * l * (k + 1) / n, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
          if (port && Math.hypot(mx - pcx, mz - pcz) < phl + 1.5) continue;       // el pórtico hace de muro
          if (dSenda(mx, mz) < 1.7 || dCalle(mx, mz) < 0.2) continue;            // puertas y cruces de calle
          const y0 = Math.min(H(x0, z0), H(x1, z1)), y1 = Math.max(H(x0, z0), H(x1, z1)), ls = l / n;
          bm.box("#e9e6dc", mx, y0 - 0.5, mz, ls + 0.1, y1 - y0 + 3.3, 0.36, ry); bm.box("#c9c7bf", mx, y1 + 2.8, mz, ls + 0.12, 0.16, 0.52, ry);
          bm.box("#dedbd0", x0, H(x0, z0) - 0.5, z0, 0.52, 3.75, 0.52, ry);
          if (i !== iL && dSenda(mx + inx * 2.4, mz + inz * 2.4) > 1.6 && !cerca(mx + inx * 1.2, mz + inz * 1.2, 2) && pip(mx + inx * 2, mz + inz * 2, P)) { // bloque de nichos
            const nx = mx + inx * 0.85, nz = mz + inz * 0.85;
            bm.box("#eceae3", nx, y0 - 0.5, nz, ls + 0.1, y1 - y0 + 3.2, 1.3, ry);
            for (let f = 1; f <= 3; f++) bm.box("#9a988f", mx + inx * 1.51, y1 + f * 0.68, mz + inz * 1.51, ls + 0.1, 0.05, 0.03, ry);
            for (let f = 0; f < 3; f++) if (R() < 0.55) { const u = (R() - 0.5) * ls * 0.8; bm.box(["#c0392b", "#e8b923", "#d24b8a", "#f2f2ee", "#7a3fa0"][Math.floor(R() * 5)], mx + inx * 1.56 + dx * u, y1 + 0.25 + Math.floor(R() * 4) * 0.68, mz + inz * 1.56 + dz * u, 0.22, 0.22, 0.12, ry); } // flores
          }
        }
      }

      // --- mausoleos: caparazón sobre las casitas que ya existen + capillas nuevas junto a las avenidas; tumbas con cruz en los cuarteles
      const COLM = ["#e8e6e1", "#8d8f90", "#d9d2bd", "#b9b6ad", "#f1efe8"];
      const coronar = (b, y, r, t) => { if (t < 0.4) b.add(gCyl(4, 0), "#8f9496", 0, y + r * 0.45, 0, r * 1.05, r * 0.9, r * 1.05, Math.PI / 4); else if (t < 0.7) b.domo("#7c8683", 0, y, 0, r * 0.62, r * 0.62, 10); b.box("#f4f4f0", 0, y + r * (t < 0.7 ? 0.62 : 0), 0, 0.1, 1.0, 0.1); b.box("#f4f4f0", 0, y + r * (t < 0.7 ? 0.62 : 0) + 0.62, 0, 0.1, 0.1, 0.55); };
      for (const b of blds) {
        if (b === port || !enBB(b.p[0])) continue; const c = centroide(b.p); if (!pip(c[0], c[1], P) || Math.abs(areaPoly(b.p)) > 260) continue;
        const base = baseDe(b.p), top = base + b.h + 2.5, col = COLM[Math.floor(R() * COLM.length)];
        bm.at(0, 0, 0, 0); caparazon(bm, b.p, base - 1, top, col, "#c9c7bf", 0.3);
        const e = ejePoly(b.p); bm.at(c[0], top, c[1], ang(e.ux, e.uz)); bm.box("#c9c7bf", 0, 0, 0, (e.s1 - e.s0) + 1.1, 0.25, (e.t1 - e.t0) + 1.1); coronar(bm, 0.25, Math.min(e.t1 - e.t0, e.s1 - e.s0) / 2 + 0.2, R());
        bm.at(c[0], base, c[1], ang(e.ux, e.uz)); for (const sd of [1, -1]) bm.box("#2a2622", sd * ((e.s1 - e.s0) / 2 + 0.34), 0, 0, 0.06, Math.min(2.6, b.h * 0.7), Math.min(1.6, (e.t1 - e.t0) * 0.4));
        ocupar(c[0], c[1]);
      }
      bm.at(0, 0, 0, 0);
      const a0 = P[iL], a1 = P[(iL + 1) % P.length], gx = (a1[0] - a0[0]) / (largo || 1), gz = (a1[1] - a0[1]) / (largo || 1), ryT = ang(gx, gz), tumbas = [], cand = [], Rm = Math.hypot(bx1 - bx0, bz1 - bz0) / 2 + 10;
      let nMau = 0;
      for (let u = -Rm; u < Rm; u += 3.3) for (let v = -Rm; v < Rm; v += 2.3) {
        const x = ccx + gx * u - gz * v + (R() - 0.5) * 0.3, z = ccz + gz * u + gx * v + (R() - 0.5) * 0.3, az = R();
        if (x < bx0 || x > bx1 || z < bz0 || z > bz1 || az > 0.62 || !dentro(x, z, 2.6)) continue;
        const ds = dSenda(x, z); if (ds < 2.1 || cerca(x, z, 1.9) || enEdificio(x, z) || (port && Math.hypot(x - pcx, z - pcz) < phl + 6)) continue;
        if (az < 0.07 && ds > 3.3 && ds < 7 && nMau < 90 && !cerca(x, z, 3.6)) { // capilla-mausoleo
          const w = 2.6 + R() * 2, d = 3 + R() * 2.6, h = 3 + R() * 2.2, col = COLM[Math.floor(R() * COLM.length)], y = H(x, z);
          bm.at(x, y, z, ryT + (R() < 0.5 ? 0 : Math.PI) + (R() < 0.3 ? Math.PI / 2 : 0));
          bm.box("#8d8f90", 0, -0.7, 0, d + 0.5, 0.95, w + 0.5); bm.box(col, 0, 0.25, 0, d, h, w); bm.box("#c9c7bf", 0, h + 0.25, 0, d + 0.4, 0.22, w + 0.4);
          bm.box("#2a2622", d / 2 + 0.03, 0.25, 0, 0.06, h * 0.62, w * 0.36); for (const sd of [1, -1]) bm.cyl("#e4e1d6", d / 2 + 0.16, 0.25, sd * w * 0.36, 0.14, h, 6);
          coronar(bm, h + 0.47, Math.min(w, d) / 2, R()); nMau++; ocupar(x, z); ocupar(x + 2, z); ocupar(x - 2, z); ocupar(x, z + 2); ocupar(x, z - 2);
        } else if (az > 0.07) cand.push([x, z, R() < 0.5 ? ryT : ryT + Math.PI, Math.floor(R() * 4)]);
      }
      bm.at(0, 0, 0, 0); bm.mesh(mDoble, false);
      { const paso = Math.max(1, cand.length / 1200); for (let i = 0; i < cand.length && tumbas.length < 1200; i += paso) tumbas.push(cand[Math.floor(i)]); }
      if (tumbas.length) { // lápida con cruz, instanciada
        const bt = new Batch(); bt.box("#d6d4cd", 0, -0.2, 0, 2.0, 0.48, 0.9); bt.box("#f4f4f0", -0.86, 0.28, 0, 0.09, 1.05, 0.09); bt.box("#f4f4f0", -0.86, 0.95, 0, 0.09, 0.09, 0.5);
        const im = new THREE.InstancedMesh(bt.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }), tumbas.length);
        const tonos = ["#ffffff", "#d9d9d6", "#efe6d2", "#c4c6c8"].map(c => new THREE.Color(c)), Y = new THREE.Vector3(0, 1, 0), uno = new THREE.Vector3(1, 1, 1);
        tumbas.forEach(([x, z, ry, t], i) => { _m.compose(_p.set(x, H(x, z), z), _q.setFromAxisAngle(Y, ry), uno); im.setMatrixAt(i, _m); im.setColorAt(i, tonos[t]); });
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; if (im.computeBoundingSphere) im.computeBoundingSphere(); scene.add(im);
      }
      INFO.cementerio = { tumbas: tumbas.length, mausoleos: nMau, sendas: fw.length };
      anotar("Cementerio Sara Braun (centro, avenidas de cipreses)", ccx, ccz);
    });

    // ================================================================ ETAPA 3: monumentos y esculturas
    // figura humana simple de un solo color (bronce/cemento); mira hacia +x local girado ry. o: {lean, manta, sombrero, brazo:[dx,dy,dz] del brazo derecho, paso}
    const figura = (b, col, x, y, z, ry, alto, o) => {
      o = o || {}; const s = (alto || 1.75) / 1.75, c = Math.cos(ry || 0), sn = Math.sin(ry || 0), le = o.lean || 0, ps = o.paso || 0;
      const X = (dx, dz) => x + (dx * c + dz * sn) * s, Z = (dx, dz) => z + (-dx * sn + dz * c) * s;
      for (const sd of [1, -1]) b.cyl(col, X(sd * ps * 0.5, sd * 0.1), y, Z(sd * ps * 0.5, sd * 0.1), 0.085 * s, 0.92 * s, 6);
      if (o.manta) b.add(gCyl(8, 0.4), col, X(le * 0.3, 0), y + 1.08 * s, Z(le * 0.3, 0), 0.4 * s, 0.9 * s, 0.33 * s, ry);
      else b.add(gCyl(8, 1.2), col, X(le * 0.3, 0), y + 1.18 * s, Z(le * 0.3, 0), 0.17 * s, 0.6 * s, 0.22 * s, ry);
      b.sph(col, X(le * 0.62, 0), y + 1.63 * s, Z(le * 0.62, 0), 0.115 * s, 0.13 * s, 0.115 * s, 8);
      if (o.sombrero) b.cyl(col, X(le * 0.62, 0), y + 1.71 * s, Z(le * 0.62, 0), 0.22 * s, 0.05 * s, 8);
      for (const sd of [1, -1]) {
        const br = (sd === 1 && o.brazo) ? o.brazo : (sd === -1 && o.brazoI) ? o.brazoI : [0.08, -0.52, 0.04 * sd];
        b.barra(col, X(le * 0.5, sd * 0.25), y + 1.42 * s, Z(le * 0.5, sd * 0.25), X(le * 0.5 + br[0], sd * 0.25 + br[2]), y + (1.42 + br[1]) * s, Z(le * 0.5 + br[0], sd * 0.25 + br[2]), 0.1 * s);
      }
    };
    // animal de cuatro patas: T = [largo/2, alto del lomo, ancho/2, alto de pata, [cuello dx, dy], radio cabeza]
    const ANIM = { oveja: [0.55, 0.56, 0.3, 0.36, [0.6, 0.12], 0.15], perro: [0.36, 0.42, 0.13, 0.33, [0.42, 0.18], 0.11], caballo: [1.02, 1.27, 0.33, 0.98, [1.5, 0.05], 0.2], cabra: [0.45, 0.55, 0.2, 0.42, [0.5, 0.25], 0.12] };
    const animal = (b, col, tipo, x, y, z, ry, esc) => {
      const T = ANIM[tipo], s = esc || 1, c = Math.cos(ry || 0), sn = Math.sin(ry || 0);
      const X = (dx, dz) => x + (dx * c + dz * sn) * s, Z = (dx, dz) => z + (-dx * sn + dz * c) * s;
      b.sph(col, x, y + T[1] * s, z, T[0] * s, (T[1] - T[3]) * 1.05 * s, T[2] * s, 8, ry);
      for (const fx of [0.68, -0.68]) for (const sd of [1, -1]) b.cyl(col, X(fx * T[0], sd * T[2] * 0.6), y, Z(fx * T[0], sd * T[2] * 0.6), T[5] * 0.36 * s, (T[3] + 0.08) * s, 5);
      b.barra(col, X(T[0] * 0.75, 0), y + (T[1] + 0.08) * s, Z(T[0] * 0.75, 0), X(T[4][0], 0), y + (T[1] + T[4][1]) * s, Z(T[4][0], 0), T[5] * 1.1 * s);
      b.sph(col, X(T[4][0] + T[5] * 0.6, 0), y + (T[1] + T[4][1] - (tipo === "caballo" ? 0.16 : 0)) * s, Z(T[4][0] + T[5] * 0.6, 0), T[5] * 1.35 * s, T[5] * 0.85 * s, T[5] * 0.8 * s, 6, ry);
      if (tipo !== "oveja") b.barra(col, X(-T[0] * 0.95, 0), y + (T[1] + 0.1) * s, Z(-T[0] * 0.95, 0), X(-T[0] * 1.2, 0), y + (T[1] - (tipo === "caballo" ? 0.7 : -0.15)) * s, Z(-T[0] * 1.2, 0), T[5] * 0.5 * s);
    };
    const pedestal = (b, x, y, z, w, h, col, col2) => { b.box(col2 || "#8d8f92", x, y - 0.5, z, w + 0.6, 0.8, w + 0.6); b.box(col || "#a9a59b", x, y + 0.3, z, w, h, w); b.box(col2 || "#8d8f92", x, y + 0.3 + h, z, w + 0.24, 0.16, w + 0.24); return y + 0.46 + h; };
    // anillo (toro delgado) hecho de barras; (nx, ny, nz) = normal del plano del anillo
    const anillo = (b, col, cx, cy, cz, r, nx, ny, nz, g, seg) => {
      const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      let ax = -nz, ay = 0, az = nx; if (Math.hypot(ax, az) < 0.01) { ax = 1; az = 0; } const al = Math.hypot(ax, ay, az); ax /= al; az /= al;
      const bx = ny * az - nz * ay, by = nz * ax - nx * az, bz = nx * ay - ny * ax, N = seg || 28; let px = 0, py = 0, pz = 0;
      for (let i = 0; i <= N; i++) { const t = i / N * Math.PI * 2, x = cx + r * (Math.cos(t) * ax + Math.sin(t) * bx), y = cy + r * (Math.cos(t) * ay + Math.sin(t) * by), z = cz + r * (Math.cos(t) * az + Math.sin(t) * bz); if (i) b.barra(col, px, py, pz, x, y, z, g); px = x; py = y; pz = z; }
    };
    const haciaTierra = (x, z) => { for (let r = 10; r <= 400; r += 10) for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; if (!inSea(x + Math.cos(a) * r, z + Math.sin(a) * r)) return [Math.cos(a), Math.sin(a)]; } return [-0.89, 0.45]; };
    const haciaCentro = (x, z) => { const l = Math.hypot(x, z) || 1; return [-x / l, -z / l]; };
    const bPiedra = new Batch(), bBronce = new Batch(), bHierro = new Batch(); // piedra/hormigón, bronce y fierro pintado: un mesh cada uno para toda la ciudad
    const dirCalle = (x, z, patron, radio) => { // dirección de la calle con ese nombre más cercana
      let best = radio || 80, d = null;
      for (const r of roads) { if (!r.n || !patron.test(r.n)) continue; for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], c = r.p[i], v = dSeg(x, z, a[0], a[1], c[0], c[1]); if (v < best) { best = v; const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; d = [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; } } }
      return d;
    };

    etapa("ovejero", () => { // Av. Bulnes: ovejero, caballo, 2 perros y 8 ovejas de bronce caminando contra el viento sobre un montículo de rocas y pasto
      const p = poi("Monumento al Ovejero"); if (!p) return;
      let d = dirCalle(p.x, p.y, /Bulnes/, 80) || [0.457, -0.889]; const hc = haciaCentro(p.x, p.y); if (d[0] * hc[0] + d[1] * hc[1] < 0) d = [-d[0], -d[1]];
      const y = H(p.x, p.y) - 0.25, ry = ang(d[0], d[1]), R = rng(1962), BR = "#4a3b2a", hM = (x, z) => 1.25 * Math.sqrt(Math.max(0.02, 1 - (x / 11.6) * (x / 11.6) - (z / 2.8) * (z / 2.8)));
      bPiedra.at(p.x, y, p.y, ry); bPiedra.sph("#7d7a72", 0, 0, 0, 13.2, 1.1, 3.5, 12); bPiedra.sph("#6f8a4a", 0.4, 0.05, 0, 11.6, 1.25, 2.8, 12);
      for (let i = 0; i < 18; i++) { const a = R() * 6.28, x = Math.cos(a) * (11.5 + R() * 1.5), z = Math.sin(a) * (2.7 + R() * 0.8); bPiedra.sph(R() < 0.5 ? "#77746c" : "#8b887f", x, 0.25, z, 0.5 + R() * 0.7, 0.35 + R() * 0.4, 0.45 + R() * 0.5, 6, R() * 3); }
      bPiedra.box("#6f6c65", -2, 0, 4.4, 1.3, 1.25, 0.45, 0, 0, 0); bPiedra.box("#4a3b2a", -2, 0.55, 4.64, 0.95, 0.55, 0.04);
      bBronce.at(p.x, y, p.y, ry);
      [[9.3, 0.2], [8.2, -0.75], [8.0, 0.85], [6.9, 0.05], [6.6, -1.0], [5.9, 0.95], [5.3, -0.2], [4.4, 0.6]].forEach(([x, z], i) => animal(bBronce, BR, "oveja", x, hM(x, z) - 0.05, z, (R() - 0.5) * 0.5, 0.95 + R() * 0.15));
      animal(bBronce, BR, "perro", 3.3, hM(3.3, -1.7) - 0.05, -1.7, 0.3); animal(bBronce, BR, "perro", 2.6, hM(2.6, 1.6) - 0.05, 1.6, -0.25);
      figura(bBronce, BR, 0.4, hM(0.4, 0) - 0.04, 0, 0, 1.85, { lean: 0.55, manta: true, sombrero: true, paso: 0.5, brazo: [-0.45, -0.25, 0.05], brazoI: [0.4, -0.3, -0.05] });
      animal(bBronce, BR, "caballo", -3.2, hM(-3.2, 0) - 0.04, 0, 0); bBronce.box(BR, -3.25, hM(-3.2, 0) + 1.55, 0, 0.7, 0.16, 0.6);
      bBronce.barra(BR, -0.1, hM(0, 0) + 1.15, 0.3, -1.5, hM(-1.5, 0) + 1.3, 0.05, 0.035); // riendas
      const fN = [-d[1], d[0]]; LET.cara(ATLAS.texto(["MONUMENTO AL OVEJERO", "1944 · 1962"], 256, 96, { bg: "#4a3b2a", fg: "#e8d9a8", fs: 0.5, fs2: 0.42 }), p.x - d[0] * 2 + fN[0] * 4.67, y + 0.84, p.y - d[1] * 2 + fN[1] * 4.67, fN[0], fN[1], 0.9, 0.34);
      anotar("Monumento al Ovejero (bandejón Av. Bulnes)", p.x, p.y);
    });

    etapa("goleta_ancud", () => { // Costanera con Av. Colón: goleta de cemento con sus tripulantes, proa saliendo de las rocas
      const p = poi("Monumento a Tripulantes Goleta Ancud"); if (!p) return;
      const f = haciaElMar(p.x, p.y), y = H(p.x, p.y), R = rng(1843), C = "#6a573c", C2 = "#57472f";
      bPiedra.at(p.x, y, p.y, ang(f[0], f[1]));
      bPiedra.cyl("#a8a6a0", 0, -0.3, 0, 10.5, 0.42, 20);
      for (let i = 0; i < 22; i++) { const a = i / 22 * 6.28, r = 0.75 + R() * 0.35; bPiedra.sph(R() < 0.5 ? "#77746c" : "#8b887f", Math.cos(a) * 7.4 * r, 0.3, Math.sin(a) * 2.9 * r, 0.9 + R() * 0.9, 0.5 + R() * 0.7, 0.8 + R() * 0.7, 6, R() * 3); }
      bPiedra.sph("#6f6c65", -0.5, 0.1, 0, 6.6, 1.25, 2.4, 10);
      bBronce.at(p.x, y + 1.3, p.y, ang(f[0], f[1]));
      casco(bBronce, 13, 4, 1.9, C, C2, C2, { proa: 0.5, arrufo: 0.5, lanz: 0.08, popa: 0.75 });
      bBronce.cyl(C2, 1.9, 1.9, 0, 0.13, 4.6, 6, 0.6); bBronce.cyl(C2, -2.7, 1.9, 0, 0.12, 4.0, 6, 0.6); bBronce.barra(C2, 1.9, 5.3, -1.6, 1.9, 5.3, 1.6, 0.09); bBronce.barra(C2, -2.7, 4.9, -1.4, -2.7, 4.9, 1.4, 0.09);
      bBronce.barra(C2, 6.3, 2.8, 0, 9.2, 3.9, 0, 0.12); bBronce.barra(C2, 9.2, 3.9, 0, 1.9, 6.4, 0, 0.03); bBronce.barra(C2, 1.9, 6.4, 0, -2.7, 5.8, 0, 0.03); bBronce.barra(C2, -2.7, 5.8, 0, -6.3, 2.2, 0, 0.03);
      for (let i = 0; i < 15; i++) { const x = -4.6 + (i % 8) * 1.25 + R() * 0.3, z = (i < 8 ? -0.75 : 0.75) + (R() - 0.5) * 0.5; if (Math.abs(x - 1.9) < 0.4 || Math.abs(x + 2.7) < 0.4) continue; figura(bBronce, C, x, 1.9, z, (R() - 0.5) * 1.6, 1.6 + R() * 0.2, { brazo: R() < 0.4 ? [0.45, 0.25, 0.1] : null, sombrero: R() < 0.4, manta: R() < 0.2 }); }
      figura(bBronce, C, -5.4, 1.9, 0, 0, 1.8, { brazo: [0.55, 0.2, -0.25], sombrero: true });                // capitán Williams señalando
      figura(bBronce, C, -3.6, 1.9, 0.9, 0.4, 1.05, {});                                                      // el niño Horacio
      animal(bBronce, C, "cabra", 4.2, 2.05, 0.5, 2.6); animal(bBronce, C, "oveja", 3.4, 2.0, -0.7, 0.5, 0.8);
      figura(bBronce, C, 3.5, -0.9, 3.0, -0.9, 1.9, { brazo: [0.3, 0.5, 0], brazoI: [0.3, 0.45, 0], manta: true }); // la Pincoya
      figura(bBronce, C, 2.5, -1.1, -3.0, 0.9, 2.0, { brazo: [0.4, 0.3, 0] });                                  // el Millalobo
      const c = Math.cos(ang(f[0], f[1])), s = Math.sin(ang(f[0], f[1])); mastil(p.x + (-6.2) * c, p.y - (-6.2) * s, 3.4, "chile", 1.5, y + 3.1);
      LET.cara(ATLAS.texto(["GOLETA ANCUD · 1843", "A SUS TRIPULANTES"], 256, 96, { bg: "#57472f", fg: "#e8d9a8", fs: 0.46, fs2: 0.4 }), p.x - f[0] * 9.6, y + 0.75, p.y - f[1] * 9.6, -f[0], -f[1], 1.4, 0.52);
      bPiedra.at(p.x - f[0] * 9.9, y, p.y - f[1] * 9.9, ang(f[0], f[1])); bPiedra.box("#8d8f92", 0, -0.3, 0, 0.5, 1.45, 1.7);
      anotar("Monumento Goleta Ancud (Costanera/Colón)", p.x, p.y);
    });

    etapa("circunnavegacion", () => { // Gazitúa 2020: esfera armilar de 12 m con la Nao Victoria adentro, 17 m de alto
      const p = poi("Circunnavegación"); if (!p || !libre(p.x, p.y, 2)) return;
      // nota #14 del jugador: la esfera es NARANJA (acero corten) y está sobre una loma (el terreno sube ahí)
      const y0 = H(p.x, p.y), y = y0 + 1.3, cy = y + 11, AC = "#c0602a", t = 23.4 * Math.PI / 180, ax = -Math.sin(t), ay = Math.cos(t), az = 0; // eje terrestre inclinado
      bPiedra.at(0, 0, 0, 0); bPiedra.cyl("#6f8a4a", p.x, y0 - 0.4, p.y, 11, 1.7, 28, 0.5); // loma de pasto
      bPiedra.cyl("#a8a6a0", p.x, y - 0.4, p.y, 4.5, 0.6, 16); bPiedra.cyl("#9a9891", p.x, y + 0.2, p.y, 1.5, 4.9, 10, 0.7);
      bHierro.at(0, 0, 0, 0);
      anillo(bHierro, AC, p.x, cy, p.y, 6, ax, ay, az, 0.28, 32); anillo(bHierro, AC, p.x, cy, p.y, 6, ay, -ax, 0, 0.24, 32); anillo(bHierro, AC, p.x, cy, p.y, 6, 0, 0, 1, 0.24, 32);
      for (const sd of [1, -1]) anillo(bHierro, AC, p.x + ax * 2.4 * sd, cy + ay * 2.4 * sd, p.y, 5.5, ax, ay, az, 0.16, 28);
      anillo(bHierro, "#a5521f", p.x, cy, p.y, 6.15, 0, 1, 0, 0.3, 32);
      bHierro.barra("#a5521f", p.x - ax * 6.6, cy - ay * 6.6, p.y, p.x + ax * 6.6, cy + ay * 6.6, p.y, 0.22);
      bHierro.at(p.x, cy - 1.6, p.y, ang(-1, 0)); casco(bHierro, 6, 1.9, 1.3, "#8a7a5c", "#6e6148", "#6e6148", { proa: 0.5, arrufo: 0.6, lanz: 0.1 });
      for (const [x, h] of [[1.3, 3.2], [-0.4, 3.8], [-1.9, 2.6]]) { bHierro.barra("#6e6148", x, 1.3, 0, x, 1.3 + h, 0, 0.08); bHierro.quad([x + 0.1, 1.8, -1.0], [x + 0.1, 1.8, 1.0], [x + 0.45, 1.1 + h, 0.85], [x + 0.45, 1.1 + h, -0.85], "#e9e4d2"); }
      for (const [nom, dx, dz] of [["Hernando De Magallanes", -1, 0], ["Juan Sebastián Elcano", 1, 0]]) { const q = poi(nom); if (!q || !libre(q.x, q.y, 1)) continue; const yq = H(q.x, q.y); bPiedra.at(0, 0, 0, 0); const yt = pedestal(bPiedra, q.x, yq, q.y, 0.6, 1.3); bBronce.at(0, 0, 0, 0); bBronce.sph("#4a3b2a", q.x, yt + 0.22, q.y, 0.3, 0.28, 0.2, 8); bBronce.sph("#4a3b2a", q.x, yt + 0.62, q.y, 0.16, 0.19, 0.16, 8); }
      anotar("Escultura Circunnavegación (esfera armilar, Costanera)", p.x, p.y);
    });

    etapa("estatuas", () => { // estatuas, bustos y obeliscos de la ciudad sobre sus POIs reales
      const BR = "#4a3b2a";
      const EST = [["Monumento al Presidente Manuel Bulnes Prieto", 4.2, 1.6, 2.6, { brazo: [0.3, -0.35, 0.1] }], ["Arturo Prat", 3.4, 1.4, 2.4, { brazo: [0.45, 0.5, 0] }], ["Sir Ernest Shackleton", 0.9, 1.2, 2.1, { manta: true }],
        ["Bernardo O'higgins", 3.6, 1.5, 2.4, { brazo: [0.5, 0.3, 0] }], ["Don Bosco", 2.4, 1.2, 2.1, { manta: true }], ["Monumento al Petróleo", 3.0, 1.4, 2.4, { sombrero: true }], ["Monumento al Cuerpo de Bomberos", 2.2, 1.3, 2.1, { sombrero: true, brazo: [0.45, 0.2, 0] }],
        ["Plaza Derechos Humanos", 1.2, 1.1, 1.9, {}], ["Las socidedades mutuales", 1.6, 1.1, 1.9, {}], ["José Menéndez", 1.8, 0.9, 1.9, {}], ["Maria Auxiliadora", 5.0, 1.0, 2.2, { manta: true, blanco: true }]];
      for (const [nom, ph, pw, alto, o] of EST) {
        const p = poi(nom); if (!p || !libre(p.x, p.y, 1)) continue; const y = H(p.x, p.y), f = inSea(p.x + haciaElMar(p.x, p.y)[0] * 120, p.y + haciaElMar(p.x, p.y)[1] * 120) ? haciaElMar(p.x, p.y) : haciaCentro(p.x, p.y);
        bPiedra.at(0, 0, 0, 0); const yt = pedestal(bPiedra, p.x, y, p.y, pw, ph, o.blanco ? "#e9e6dc" : "#a9a59b");
        const bb = o.blanco ? bPiedra : bBronce; bb.at(0, 0, 0, 0); figura(bb, o.blanco ? "#f1efe8" : BR, p.x, yt, p.y, ang(f[0], f[1]), alto, o);
      }
      for (const nom of ["Gabriela Mistral", "Alfonsina Storni", "Camilo Henríquez", "Homenaje a los Héroes de La Concepción", "Mateo Bencur", "Bernardo E. Philippi"]) {
        const p = pois.find(q => q.n === nom && (q.c === "monumento" || q.c === "hito")); if (!p || !libre(p.x, p.y, 1)) continue; const y = H(p.x, p.y);
        bPiedra.at(0, 0, 0, 0); const yt = pedestal(bPiedra, p.x, y, p.y, 0.6, 1.35, "#8f8c84"); bBronce.at(0, 0, 0, 0); bBronce.sph(BR, p.x, yt + 0.2, p.y, 0.3, 0.26, 0.2, 8); bBronce.sph(BR, p.x, yt + 0.6, p.y, 0.16, 0.19, 0.16, 8);
      }
      { const p = poi("Punto origen"); if (p && libre(p.x, p.y, 1)) { const y = H(p.x, p.y); bPiedra.at(0, 0, 0, 0); bPiedra.box("#8d8f92", p.x, y - 0.4, p.y, 2.2, 0.7, 2.2); bPiedra.add(gCyl(4, 0.35), "#b9b6ad", p.x, y + 2.8, p.y, 0.62, 5, 0.62, Math.PI / 4); bPiedra.add(gCyl(4, 0), "#b9b6ad", p.x, y + 5.5, p.y, 0.22, 0.4, 0.22, Math.PI / 4); } }
      { const p = poi("Globo Terraqueo"); if (p && libre(p.x, p.y, 2)) { const y = H(p.x, p.y), R = rng(7); bPiedra.at(0, 0, 0, 0); const yt = pedestal(bPiedra, p.x, y, p.y, 1.3, 1.4); bPiedra.sph("#2b5fa3", p.x, yt + 1.5, p.y, 1.5, 1.5, 1.5, 14);
        for (let i = 0; i < 9; i++) { const a = R() * 6.28, e = (R() - 0.5) * 2; bPiedra.sph("#4f8a45", p.x + Math.cos(a) * Math.cos(e) * 1.32, yt + 1.5 + Math.sin(e) * 1.32, p.y + Math.sin(a) * Math.cos(e) * 1.32, 0.42, 0.42, 0.42, 6); }
        bHierro.at(0, 0, 0, 0); anillo(bHierro, "#8f9498", p.x, yt + 1.5, p.y, 1.75, 0.4, 0.92, 0, 0.07, 20); anotar("Globo terráqueo", p.x, p.y); } }
      { const p = poi("Monumento al Abrazo del Estrecho"); if (p && libre(p.x, p.y, 2)) { const y = H(p.x, p.y); bPiedra.at(0, 0, 0, 0); const yt = pedestal(bPiedra, p.x, y, p.y, 2.6, 1.6); bBronce.at(0, 0, 0, 0);
        figura(bBronce, BR, p.x - 0.42, yt, p.y, 0, 2.3, { lean: 0.25, brazo: [0.55, 0.05, -0.15], brazoI: [0.55, 0.0, 0.15] }); figura(bBronce, BR, p.x + 0.42, yt, p.y, Math.PI, 2.3, { lean: 0.25, brazo: [0.55, 0.05, -0.15], brazoI: [0.55, 0, 0.15] }); anotar("Monumento Abrazo del Estrecho", p.x, p.y); } }
      { const p = poi("Monumento al Emigrante Yugoslavo"); if (p && libre(p.x, p.y, 2)) { const y = H(p.x, p.y), f = haciaCentro(p.x, p.y), ry = ang(f[0], f[1]); bPiedra.at(0, 0, 0, 0); const yt = pedestal(bPiedra, p.x, y, p.y, 2.8, 1.8, "#b9b6ad"); bBronce.at(p.x, yt, p.y, ry);
        figura(bBronce, BR, 0, 0, -0.55, 0, 2.2, { sombrero: true, brazo: [0.5, 0.35, 0] }); figura(bBronce, BR, 0, 0, 0.5, 0, 2.0, { manta: true }); figura(bBronce, BR, 0.45, 0, 0, 0, 1.2, {}); } }
      // reloj histórico de la Costanera: columna de fierro con cuatro esferas
      { const p = poi("Reloj histórico"); if (p && libre(p.x, p.y, 1)) { const y = H(p.x, p.y), V = "#1d3b2c";
        bPiedra.at(0, 0, 0, 0); bPiedra.box("#8d8f92", p.x, y - 0.4, p.y, 2.0, 0.75, 2.0); bHierro.at(0, 0, 0, 0);
        bHierro.box(V, p.x, y + 0.35, p.y, 1.0, 1.5, 1.0); bHierro.cyl(V, p.x, y + 1.85, p.y, 0.3, 3.4, 10, 0.75); bHierro.box(V, p.x, y + 5.25, p.y, 1.5, 1.5, 1.5); bHierro.box("#152a20", p.x, y + 5.15, p.y, 1.75, 0.14, 1.75);
        bHierro.add(gCyl(4, 0), V, p.x, y + 7.15, p.y, 1.2, 0.8, 1.2, Math.PI / 4); bHierro.cyl("#c9a227", p.x, y + 7.5, p.y, 0.03, 1.1, 5); bHierro.barra("#c9a227", p.x - 0.4, y + 8.3, p.y, p.x + 0.4, y + 8.3, p.y, 0.05);
        const uv = ATLAS.dibujar(128, 128, (g) => { g.fillStyle = "#1d3b2c"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#f6f3e6"; g.beginPath(); g.arc(64, 64, 58, 0, 6.2832); g.fill(); g.strokeStyle = "#151515"; g.lineWidth = 4; g.beginPath(); g.arc(64, 64, 56, 0, 6.2832); g.stroke();
          for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; g.lineWidth = i % 3 ? 3 : 6; g.beginPath(); g.moveTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44); g.lineTo(64 + Math.cos(a) * 52, 64 + Math.sin(a) * 52); g.stroke(); }
          g.lineWidth = 6; g.beginPath(); g.moveTo(64, 64); g.lineTo(42, 46); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(100, 44); g.stroke(); }, "reloj");
        for (const [fx, fz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) LET.cara(uv, p.x + fx * 0.76, y + 6.0, p.y + fz * 0.76, fx, fz, 1.3, 1.3);
        anotar("Reloj histórico (Costanera, entrada al puerto)", p.x, p.y); } }
    });

    etapa("costanera_esculturas", () => { // "Barcas de Vela" a lo largo del paseo norte y pontones históricos varados en la playa sur
      let n = 0;
      for (const p of pois) {
        if (p.n !== "Barca de Vela" || inSea(p.x, p.y) || enEdificio(p.x, p.y)) continue;
        const f = haciaElMar(p.x, p.y), y = H(p.x, p.y); bPiedra.at(0, 0, 0, 0); bPiedra.box("#a8a6a0", p.x, y - 0.4, p.y, 3.6, 0.7, 1.4, ang(f[1], -f[0]));
        bHierro.at(p.x, y + 0.3, p.y, ang(f[1], -f[0])); // local +x a lo largo de la costa
        casco(bHierro, 3.4, 1.0, 0.55, "#5f666b", "#4d5357", "#4d5357", { proa: 0.45, arrufo: 0.5, lanz: 0.1 });
        bHierro.cyl("#8f9498", 0.1, 0.5, 0, 0.06, 4.6, 6); bHierro.tri([0.22, 1.0, 0], [0.22, 4.9, 0], [1.9, 1.0, 0], "#e9ecee"); bHierro.tri([-0.02, 1.1, 0], [-0.02, 4.4, 0], [-1.5, 1.1, 0], "#d9dde0"); n++;
      }
      if (n) INFO.barcasDeVela = n;
      const varado = (nom, L, B, D, col, col2, escora) => { const p = poi(nom); if (!p) return; const t = inSea(p.x, p.y) ? haciaTierra(p.x, p.y) : [-haciaElMar(p.x, p.y)[0], -haciaElMar(p.x, p.y)[1]];
        const b = new Batch(); casco(b, L, B, D, col, col2, "#3a2a22", { proa: 0.68, arrufo: 0.2, lanz: 0.04 });
        for (let i = 0; i < 3; i++) b.cyl("#3d2c22", -L * 0.28 + i * L * 0.27, D - 0.5, 0, 0.45, 3 + (i % 2) * 2.5, 6, 0.8);
        for (let i = 0; i < 7; i++) b.box("#2a1e18", -L * 0.38 + i * L * 0.11, D * 0.5, (i % 2 ? 1 : -1) * B * 0.49, 1.6 + (i % 3), 1.1, 0.25); // planchas faltantes
        const me = b.mesh(mDoble, true, false), g = new THREE.Group(); g.add(me); g.rotation.order = "YXZ"; g.rotation.y = ang(-t[1], t[0]); g.rotation.x = escora; g.position.set(p.x, 0.25, p.y); scene.add(g); anotar(nom + " (casco varado)", p.x, p.y); };
      varado("Pontón Lord Lonsdale", 72, 11.5, 6.2, "#6b3a22", "#4a2a1a", 0.1);
      varado("Pontón Muñoz Gamero", 52, 9.5, 5, "#5a4034", "#3f2c24", -0.07);
    });

    etapa("cerro_de_la_cruz", () => { // mirador: baranda verde, poste con flechas de distancias reales, catalejos, bancas y banderas
      const p = pois.find(q => q.n === "Cerro de la Cruz" && q.c === "mirador") || poi("Cerro de la Cruz"); if (!p) return;
      const y0 = H(p.x, p.y); let gx = H(p.x + 8, p.y) - H(p.x - 8, p.y), gz = H(p.x, p.y + 8) - H(p.x, p.y - 8); const gl = Math.hypot(gx, gz);
      const hc = haciaCentro(p.x, p.y), mxd = hc[0] * 0.75 + (gl > 0.05 ? -gx / gl : 0) * 0.25, mzd = hc[1] * 0.75 + (gl > 0.05 ? -gz / gl : 0) * 0.25, ml = Math.hypot(mxd, mzd) || 1;
      const d = [mxd / ml, mzd / ml], a0 = Math.atan2(d[1], d[0]), V = "#2f5d46", Rb = 9.5; // d = hacia la vista (el centro y el Estrecho), corregido un poco por la pendiente
      bHierro.at(0, 0, 0, 0); let prev = null;
      for (let k = -9; k <= 9; k++) { const a = a0 + k * 0.155, x = p.x + Math.cos(a) * Rb, z = p.y + Math.sin(a) * Rb, y = H(x, z);
        if (enEdificio(x, z) || dCalle(x, z) < 0.3) { prev = null; continue; }
        bHierro.cyl(V, x, y - 0.2, z, 0.045, 1.35, 6); if (prev) for (const h of [1.12, 0.75, 0.38]) bHierro.barra(V, prev[0], prev[1] + h, prev[2], x, y + h, z, 0.06);
        if (prev && k % 3 === 0) bHierro.box(["#c9a227", "#c0392b", "#9aa0a6"][Math.abs(k) % 3], x, y + 0.62, z, 0.07, 0.1, 0.05); // candados
        prev = [x, y, z]; }
      // poste de distancias: flechas apuntando al rumbo real con los km geodésicos desde Punta Arenas
      const lat0 = (M.origin ? M.origin[0] : -53.1626) * Math.PI / 180, lon0 = (M.origin ? M.origin[1] : -70.9081) * Math.PI / 180;
      const CIU = [["SANTIAGO", -33.45, -70.66], ["PUERTO NATALES", -51.73, -72.51], ["USHUAIA", -54.8, -68.3], ["PORVENIR", -53.3, -70.37], ["TORRES DEL PAINE", -50.94, -73.41], ["BUENOS AIRES", -34.6, -58.38], ["POLO SUR", -90, 0], ["ANTÁRTICA · BASE FREI", -62.2, -58.96],
        ["CABO DE HORNOS", -55.98, -67.27], ["SPLIT · CROACIA", 43.51, 16.44], ["MADRID", 40.42, -3.7], ["LONDRES", 51.51, -0.13], ["NUEVA YORK", 40.71, -74.01], ["TOKIO", 35.68, 139.69], ["SÍDNEY", -33.87, 151.21], ["ISLA DE PASCUA", -27.11, -109.35], ["CHILOÉ", -42.48, -73.76]];
      const sx = p.x + Math.cos(a0 + 0.55) * 6.2, sz = p.y + Math.sin(a0 + 0.55) * 6.2, sy = H(sx, sz), FON = ["#f4f1e6", "#1d4f91", "#c0392b", "#e8b923", "#2f5d46", "#f4f1e6"];
      if (libre(sx, sz, 0.5)) {
        batchPostes.at(0, 0, 0, 0); batchPostes.cyl("#f2f2ee", sx, sy - 0.3, sz, 0.08, 5.1, 8); batchPostes.cyl("#8d8f92", sx, sy - 0.3, sz, 0.35, 0.55, 8);
        CIU.forEach(([nom, la, lo], i) => {
          const f1 = la * Math.PI / 180, l1 = lo * Math.PI / 180, dl = l1 - lon0, hav = Math.sin((f1 - lat0) / 2) ** 2 + Math.cos(lat0) * Math.cos(f1) * Math.sin(dl / 2) ** 2, km = Math.round(6371 * 2 * Math.asin(Math.sqrt(hav)));
          const rb = nom === "POLO SUR" ? Math.PI : Math.atan2(Math.sin(dl) * Math.cos(f1), Math.cos(lat0) * Math.sin(f1) - Math.sin(lat0) * Math.cos(f1) * Math.cos(dl)), ex = Math.sin(rb), ez = -Math.cos(rb); // rumbo -> (este, sur)
          const fondo = FON[i % FON.length], claro = fondo === "#f4f1e6" || fondo === "#e8b923", yy = sy + 4.55 - i * 0.185;
          const uv = ATLAS.texto(nom + "  " + km.toLocaleString("es-CL") + " km", 256, 40, { bg: fondo, fg: claro ? "#1a1a1a" : "#ffffff", borde: claro ? "#1a1a1a" : "#ffffff", gb: 2, fs: 0.56 });
          LET.doble(uv, sx + ex * 0.62, yy, sz + ez * 0.62, -ez, ex, 1.05, 0.165, 0.012);
        });
        anotar("Cerro de la Cruz: poste de distancias", sx, sz);
      }
      // catalejos y bancas mirando la vista
      for (const k of [-0.5, 0.15]) { const a = a0 + k, x = p.x + Math.cos(a) * (Rb - 0.9), z = p.y + Math.sin(a) * (Rb - 0.9), y = H(x, z); bHierro.cyl("#6d7174", x, y, z, 0.07, 1.25, 6); bHierro.add(gCyl(8, 1), "#3a6ea5", x, y + 1.38, z, 0.13, 0.5, 0.13, ang(Math.cos(a), Math.sin(a)), 0, Math.PI / 2); }
      for (const k of [-0.85, -0.2, 0.85]) { const a = a0 + k, x = p.x + Math.cos(a) * (Rb - 3.2), z = p.y + Math.sin(a) * (Rb - 3.2); banca(x, z, ang(Math.cos(a), Math.sin(a))); }
      { const a = a0 - 0.62, x = p.x + Math.cos(a) * 6.2, z = p.y + Math.sin(a) * 6.2; if (libre(x, z, 0.5)) { mastil(x, z, 8, "chile", 2.4); mastil(x + Math.cos(a - 1.57) * 2.2, z + Math.sin(a - 1.57) * 2.2, 8, "magallanes", 2.4); } }
      LET.cara(ATLAS.texto(["MIRADOR CERRO DE LA CRUZ", "PUNTA ARENAS · ESTRECHO DE MAGALLANES"], 512, 96, { bg: "#6b3e1f", fg: "#ffffff", fs: 0.52, fs2: 0.36, borde: "#ffffff" }), p.x - d[0] * 3.2 + d[1] * 4.5, y0 + 1.5, p.y - d[1] * 3.2 - d[0] * 4.5, d[0], d[1], 3.2, 0.6);
      batchPostes.at(0, 0, 0, 0); for (const sd of [1.45, -1.45]) batchPostes.cyl("#6b3e1f", p.x - d[0] * 3.25 + d[1] * (4.5 + sd), y0 - 0.3, p.y - d[1] * 3.25 - d[0] * (4.5 + sd), 0.05, 2.1, 6);
      anotar("Mirador Cerro de la Cruz (baranda, catalejos, banderas)", p.x, p.y);
    });

    etapa("plaza_de_armas", () => { // banderas de Chile y de Magallanes flameando, bancas verdes alrededor del monumento
      const pm = poi("Mástil Anglo-Chileno"), pz = pois.find(q => q.n === "Hernando de Magallanes" && q.c === "monumento") || poi("Plaza de Armas Benjamín Muñoz Gamero") || { x: 3, y: 8 };
      const m = pm && !enEdificio(pm.x, pm.y) ? pm : { x: pz.x - 30, y: pz.y - 22 };
      const l = Math.hypot(m.x - pz.x, m.y - pz.y) || 1, tx = -(m.y - pz.y) / l, tz = (m.x - pz.x) / l;
      mastil(m.x, m.y, 15, "chile", 4.6); mastil(m.x + tx * 4.2, m.y + tz * 4.2, 10.5, "magallanes", 3.2); mastil(m.x - tx * 4.2, m.y - tz * 4.2, 10.5, "magallanes", 3.2);
      anotar("Plaza de Armas: mástil con bandera de Chile y dos de Magallanes", m.x, m.y);
      const pg = poi("Palacio de Gobierno de Magallanes - Intendencia"); // otro par mirando a la Intendencia, dentro de la plaza
      if (pg) { const lg = Math.hypot(pg.x - pz.x, pg.y - pz.y) || 1, ux = (pg.x - pz.x) / lg, uz = (pg.y - pz.y) / lg, x = pz.x + ux * Math.min(46, lg * 0.55), z = pz.y + uz * Math.min(46, lg * 0.55);
        if (Math.hypot(x - m.x, z - m.y) > 14 && libre(x, z, 1) && dCalle(x, z) > 2) { mastil(x - uz * 1.6, z + ux * 1.6, 9, "chile", 2.7); mastil(x + uz * 1.6, z - ux * 1.6, 9, "magallanes", 2.7); } }
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8, x = pz.x + Math.cos(a) * 15.5, z = pz.y + Math.sin(a) * 15.5; if (libre(x, z, 0.6)) banca(x, z, ang(-Math.cos(a), -Math.sin(a))); }
      const pl = poi("Letras Punta Arenas 500 años") || poi("Punta Arenas Sign"); // banderas junto a las letras de la Costanera
      if (pl) { const f = haciaElMar(pl.x, pl.y), x = pl.x - f[1] * 11, z = pl.y + f[0] * 11; if (libre(x, z, 0.6)) { mastil(x, z, 9, "chile", 2.7); mastil(x - f[1] * 2.4, z + f[0] * 2.4, 9, "magallanes", 2.7); anotar("Banderas junto a las letras PUNTA ARENAS", x, z); } }
    });

    // ================================================================ ETAPA 4: señalética chilena y mobiliario (carteles de calle, paraderos, kioscos, grifos)
    const bMob = new Batch(), ESQ = []; // mobiliario urbano (un mesh) y esquinas con cartel (para ubicar kioscos y grifos)
    const aMundo = (x, z, ry, lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
    const abreviar = (n) => n.replace(/^Avenida /i, "AV. ").replace(/^Pasaje /i, "PJE. ").replace(/Presidente /i, "PDTE. ").replace(/General /i, "GRAL. ").replace(/Almirante /i, "ALMTE. ").replace(/Capitán /i, "CAP. ").replace(/Coronel /i, "CNEL. ")
      .replace(/Doctora? /i, "DR. ").replace(/Gobernador /i, "GOB. ").replace(/Libertador /i, "LIB. ").replace(/Monseñor /i, "MONS. ").replace(/Comodoro /i, "CDRO. ").replace(/Circunvalación /i, "CIRCUNV. ").toUpperCase();

    etapa("carteles_de_calle", () => { // placa negra con letras blancas y el nombre real (M.roads[].n) en cada esquina, del centro hacia afuera
      const AT = new Atlas(2048, 2048), LS = new Letreros(AT), RMAX = 2600, DRV = new Set(["residential", "tertiary", "secondary", "primary", "unclassified", "living_street", "trunk", "pedestrian"]);
      const nodos = new Map();
      roads.forEach((r, ri) => {
        if (!r.n || !DRV.has(r.k)) return; const n = r.p.length, w = (M.roadW && M.roadW[r.k]) || 7;
        for (let i = 0; i < n; i++) {
          const q = r.p[i]; if (q[0] * q[0] + q[1] * q[1] > RMAX * RMAX) continue;
          const a = r.p[Math.max(0, i - 1)], c = r.p[Math.min(n - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < 0.5) continue;
          const k = q[0] + "," + q[1]; let e = nodos.get(k); if (!e) nodos.set(k, e = { x: q[0], z: q[1], v: [] });
          if (!e.v.some(o => o.n === r.n)) e.v.push({ n: r.n, dx: (c[0] - a[0]) / l, dz: (c[1] - a[1]) / l, w, ri });
        }
      });
      const lista = [...nodos.values()].filter(e => e.v.length >= 2).sort((a, b) => (a.x * a.x + a.z * a.z) - (b.x * b.x + b.z * b.z));
      const postes = [], PG = new Set(), est = { bg: "#0c0c0c", fg: "#ffffff", borde: "#ffffff", gb: 2, fs: 0.58, margen: 20 };
      for (const e of lista) {
        const A = e.v[0]; let B = null; for (let i = 1; i < e.v.length; i++) if (Math.abs(A.dx * e.v[i].dz - A.dz * e.v[i].dx) > 0.45) { B = e.v[i]; break; }
        if (!B) continue; const gk = KEY(Math.round(e.x / 14), Math.round(e.z / 14)); if (PG.has(gk)) continue;
        let pos = null;
        for (const [sa, sb] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) { const x = e.x + A.dx * sa * (B.w / 2 + 1.5) + B.dx * sb * (A.w / 2 + 1.5), z = e.z + A.dz * sa * (B.w / 2 + 1.5) + B.dz * sb * (A.w / 2 + 1.5); if (libre(x, z, 0.6) && dCalle(x, z) > 0.6) { pos = [x, z, sa, sb]; break; } }
        if (!pos) continue;
        const uvA = AT.texto(abreviar(A.n), 244, 38, est), uvB = AT.texto(abreviar(B.n), 244, 38, est); if (!uvA || !uvB) break; // atlas lleno: hasta aquí llegan los carteles
        const y = H(pos[0], pos[1]); postes.push([pos[0], y, pos[1]]); PG.add(gk);
        LS.doble(uvA, pos[0], y + 2.93, pos[1], -A.dz, A.dx, 1.22, 0.19, 0.012); LS.doble(uvB, pos[0], y + 2.71, pos[1], -B.dz, B.dx, 1.22, 0.19, 0.012);
        ESQ.push({ x: e.x, z: e.z, A, B, sa: pos[2], sb: pos[3], px: pos[0], pz: pos[1] });
      }
      if (postes.length) {
        const g = new THREE.CylinderGeometry(0.035, 0.04, 3.15, 5, 1, true); g.translate(0, 1.5, 0);
        const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: "#5d6165", metalness: 0.5, roughness: 0.5 }), postes.length), uno = new THREE.Vector3(1, 1, 1);
        postes.forEach(([x, y, z], i) => { _m.compose(_p.set(x, y, z), _q.identity(), uno); im.setMatrixAt(i, _m); });
        im.instanceMatrix.needsUpdate = true; if (im.computeBoundingSphere) im.computeBoundingSphere(); scene.add(im);
      }
      LS.mesh(0.12); INFO.cartelesDeCalle = { esquinas: postes.length, nombres: AT.cache.size };
    });

    // kiosco de diarios verde botella con alero; frente hacia +x local
    const kiosco = (x, z, ry, col, rot) => {
      (window.KIOSCOS = window.KIOSCOS || []).push([x, z]); // para comprar (tienda.js)
      const y = H(x, z), R = rng(Math.floor(x * 7 + z * 13)), MAG = ["#c0392b", "#e8b923", "#1f5fa8", "#f2f2ee", "#2e7d4f", "#d24b8a", "#e2571e"];
      bMob.at(x, y, z, ry); bMob.box("#3a3a3a", 0, -0.4, 0, 2.3, 0.5, 2.3); bMob.box(col || "#1f4d3a", 0, 0.1, 0, 2.1, 2.3, 2.1); bMob.box("#f1ead2", 0, 2.4, 0, 2.7, 0.12, 2.7);
      bMob.box("#20180f", 1.06, 0.95, 0, 0.05, 1.05, 1.7); bMob.box("#d9d2bd", 1.2, 0.88, 0, 0.36, 0.06, 1.8); bMob.box("#e3b62b", 1.52, 1.98, 0, 1.0, 0.05, 2.2, 0, 0, -0.3);
      for (let i = 0; i < 8; i++) bMob.box(MAG[Math.floor(R() * MAG.length)], 1.1, 1.08 + (i % 2) * 0.44, -0.68 + (i >> 1) * 0.45, 0.04, 0.34, 0.36);
      for (let i = 0; i < 4; i++) bMob.box(MAG[Math.floor(R() * MAG.length)], 1.2, 0.94, -0.6 + i * 0.4, 0.26, 0.12, 0.3);
      const q = aMundo(x, z, ry, 1.07, 0); LET.cara(ATLAS.texto(rot || "KIOSCO", 256, 40, { bg: "#f1ead2", fg: "#1f4d3a", fs: 0.62 }), q[0], y + 2.2, q[1], Math.cos(ry), -Math.sin(ry), 1.9, 0.3);
      bMob.at(0, 0, 0, 0);
    };

    etapa("paraderos", () => { // refugios cerrados por tres lados (por el viento) en las avenidas, cada ~430 m
      const PRI = new Set(["primary", "secondary", "trunk", "tertiary"]), acum = new Map(), puestos = [], V = "#2e4a3a", VIDR = "#a9c2cf"; let n = 0;
      const uvP = ATLAS.dibujar(96, 96, (g) => { g.fillStyle = "#00529b"; g.fillRect(0, 0, 96, 96); g.strokeStyle = "#fff"; g.lineWidth = 4; g.strokeRect(4, 4, 88, 88); g.fillStyle = "#fff"; g.fillRect(20, 24, 56, 40); g.fillStyle = "#00529b"; g.fillRect(25, 30, 20, 13); g.fillRect(50, 30, 21, 13); g.fillStyle = "#fff"; g.beginPath(); g.arc(33, 68, 7, 0, 6.2832); g.arc(63, 68, 7, 0, 6.2832); g.fill(); g.font = "bold 13px Arial"; g.textAlign = "center"; g.fillText("PARADA", 48, 90); }, "parada");
      roads.forEach((r, ri) => {
        if (!r.n || !PRI.has(r.k) || n >= 150) return; const w = (M.roadW && M.roadW[r.k]) || 9, pts = densificar(r.p, 10); let s = acum.has(r.n) ? acum.get(r.n) : 200;
        for (let i = 1; i < pts.length && n < 150; i++) {
          const a = pts[i - 1], c = pts[i], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; s += L; if (s < 430) continue;
          const inv = !r.o && (n % 2 === 1), ux = (inv ? -1 : 1) * (c[0] - a[0]) / L, uz = (inv ? -1 : 1) * (c[1] - a[1]) / L, x = c[0] - uz * (w / 2 + 2.4), z = c[1] + ux * (w / 2 + 2.4); // lado derecho del sentido de viaje
          if (!libre(x, z, 1.7) || dCalle(x, z) < 0.9 || !libre(x + ux * 2, z + uz * 2, 0.8) || !libre(x - ux * 2, z - uz * 2, 0.8) || Math.abs(H(x + ux * 2.2, z + uz * 2.2) - H(x - ux * 2.2, z - uz * 2.2)) > 0.6 || puestos.some(q => Math.hypot(q[0] - x, q[1] - z) < 150)) continue;
          const y = Math.max(H(x + ux * 2, z + uz * 2), H(x - ux * 2, z - uz * 2), H(x, z)), ry = ang(-ux, -uz); // +z local = hacia la calzada (lado abierto)
          bMob.at(x, y, z, ry); bMob.box("#9a9a94", 0, -0.6, 0, 4.4, 0.66, 2.0);
          for (const px of [1.9, -1.9]) for (const pz of [0.75, -0.75]) bMob.box(V, px, 0, pz, 0.08, 2.4, 0.08);
          bMob.box(VIDR, 0, 0.3, -0.75, 3.8, 1.85, 0.05); for (const px of [1.9, -1.9]) bMob.box(VIDR, px, 0.3, -0.1, 0.05, 1.85, 1.2);
          bMob.box(V, 0, 0.22, -0.75, 3.8, 0.08, 0.07); bMob.box("#3b4046", 0, 2.4, 0.05, 4.2, 0.1, 1.95); bMob.box(V, 0, 2.26, 1.0, 4.2, 0.2, 0.06);
          bMob.box("#8a6a3a", 0, 0.45, -0.45, 2.7, 0.06, 0.4); for (const px of [1.1, -1.1]) bMob.box(V, px, 0, -0.45, 0.06, 0.45, 0.3);
          bMob.cyl("#8c9094", 2.7, 0, 0.7, 0.035, 2.75, 6); const q = aMundo(x, z, ry, 2.7, 0.7); LET.doble(uvP, q[0], y + 2.45, q[1], ux, uz, 0.55, 0.55, 0.04);
          bMob.at(0, 0, 0, 0); puestos.push([x, z]); n++; s = 0;
        }
        acum.set(r.n, s);
      });
      INFO.paraderos = n; if (puestos.length) anotar("Paradero de micro más cercano a la plaza", ...puestos.reduce((m, q) => (Math.hypot(q[0], q[1]) < Math.hypot(m[0], m[1]) ? q : m), puestos[0]));
    });

    etapa("kioscos_y_grifos", () => {
      // kioscos en las cuatro esquinas de la Plaza de Armas (hacia adentro) y en algunas esquinas del centro
      const pz = poi("Plaza de Armas Benjamín Muñoz Gamero") || { x: 4, y: 7 }, plaza = areas.find(a => a.k === "park" && a.p && pip(pz.x, pz.y, a.p)); let nk = 0;
      if (plaza) { // esquinas reales del polígono: los vértices más lejanos del centro, separados entre sí
        const pp = sinCierre(plaza.p), c0 = centroide(pp), ROT = ["DIARIOS · REVISTAS", "ARTESANÍA", "KIOSCO", "CONFITES · BEBIDAS"], esq = [];
        for (const q of pp.slice().sort((u, v) => Math.hypot(v[0] - c0[0], v[1] - c0[1]) - Math.hypot(u[0] - c0[0], u[1] - c0[1]))) { if (esq.length < 4 && !esq.some(o => Math.hypot(o[0] - q[0], o[1] - q[1]) < 45)) esq.push(q); }
        esq.forEach((q, i) => { const l = Math.hypot(c0[0] - q[0], c0[1] - q[1]) || 1; for (const dd of [13, 17, 22]) { const kx = q[0] + (c0[0] - q[0]) / l * dd, kz = q[1] + (c0[1] - q[1]) / l * dd; if (libre(kx, kz, 1.6) && dCalle(kx, kz) > 2) { kiosco(kx, kz, ang(c0[0] - kx, c0[1] - kz), i % 2 ? "#6b3e1f" : "#1f4d3a", ROT[i]); nk++; if (nk === 1) anotar("Kiosco en la Plaza de Armas", kx, kz); break; } } }); }
      ESQ.forEach((q, i) => { // esquina opuesta a la del cartel
        if (i % 9 !== 4 || Math.hypot(q.x, q.z) > 1300 || nk > 34) return;
        const x = q.x - q.A.dx * q.sa * (q.B.w / 2 + 2.6) - q.B.dx * q.sb * (q.A.w / 2 + 2.6), z = q.z - q.A.dz * q.sa * (q.B.w / 2 + 2.6) - q.B.dz * q.sb * (q.A.w / 2 + 2.6);
        if (libre(x, z, 1.7) && dCalle(x, z) > 1.3) { kiosco(x, z, ang(q.x - x, q.z - z), ["#1f4d3a", "#1f4d3a", "#a3221c", "#1d4f91"][nk % 4], ["KIOSCO", "DIARIOS · REVISTAS", "BEBIDAS · CONFITES"][nk % 3]); nk++; }
      });
      // grifos amarillos de columna cerca de las esquinas
      let ng = 0;
      ESQ.forEach((q, i) => { if (i % 3 !== 1 || ng > 420) return; const x = q.px + q.A.dx * q.sa * 3.2, z = q.pz + q.A.dz * q.sa * 3.2; if (!libre(x, z, 0.4) || dCalle(x, z) < 0.4) return; const y = H(x, z), ry = ang(q.A.dx, q.A.dz);
        bMob.at(x, y, z, ry); bMob.cyl("#f2c300", 0, -0.1, 0, 0.1, 0.72, 6, 0.85); bMob.cyl("#f2c300", 0, 0.6, 0, 0.13, 0.1, 6, 0.4); bMob.box("#d9ae00", 0, 0.36, 0, 0.12, 0.12, 0.36); ng++; });
      bMob.at(0, 0, 0, 0); INFO.kioscos = nk; INFO.grifos = ng;
    });

    etapa("senales_verdes", () => { // informativas de dirección: verde con letras blancas, sobre dos postes al lado derecho
      const pone = (patron, tx, tz, sdz, lineas, tur) => {
        let best = 70, hit = null;
        for (const r of roads) { if (!r.n || !patron.test(r.n)) continue; for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], c = r.p[i], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < 2) continue; let ux = (c[0] - a[0]) / l, uz = (c[1] - a[1]) / l;
          if (r.o && uz * sdz < 0) continue; if (!r.o && uz * sdz < 0) { ux = -ux; uz = -uz; } const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, d = Math.hypot(mx - tx, mz - tz); if (d < best) { best = d; hit = { mx, mz, ux, uz, w: (M.roadW && M.roadW[r.k]) || 9 }; } } }
        if (!hit) return; const x = hit.mx - hit.uz * (hit.w / 2 + 2.2), z = hit.mz + hit.ux * (hit.w / 2 + 2.2); if (!libre(x, z, 1.2) || dCalle(x, z) < 0.5) return;
        const y = H(x, z), W = 3.4, Hh = 0.5 * lineas.length + 0.3, bg = tur ? "#6b3e1f" : "#006b3f";
        const uv = ATLAS.dibujar(512, Math.round(512 * Hh / W), (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = "#fff"; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = "#fff"; g.textBaseline = "middle"; const lh = (h - 20) / lineas.length; g.font = "bold " + Math.floor(lh * 0.62) + "px Arial, Helvetica, sans-serif";
          lineas.forEach(([t, fl], i) => { g.textAlign = "left"; g.fillText(t, 26, 10 + lh * (i + 0.5) + 2, w - 110); g.textAlign = "right"; g.fillText(fl, w - 24, 10 + lh * (i + 0.5) + 2); }); }, "verde" + lineas.map(l => l[0]).join("|"));
        LET.doble(uv, x, y + 2.5 + Hh / 2, z, -hit.ux, -hit.uz, W, Hh, 0.03);
        batchPostes.at(0, 0, 0, 0); for (const sd of [1, -1]) batchPostes.cyl("#8c9094", x - hit.uz * sd * (W / 2 - 0.25), y - 0.3, z + hit.ux * sd * (W / 2 - 0.25), 0.06, 2.8 + Hh + 0.3, 6);
      };
      pone(/Bulnes/, 720, -1330, -1, [["ZONA FRANCA", "↑"], ["AEROPUERTO", "↑"], ["PTO. NATALES · RUTA 9", "↑"]]);
      pone(/Bulnes/, 560, -1010, 1, [["CENTRO", "↑"], ["COSTANERA", "←"], ["HOSPITAL FF.AA.", "→"]]);
      pone(/Bulnes/, 1330, -2520, -1, [["ZONA FRANCA", "→"], ["U. DE MAGALLANES", "→"], ["AEROPUERTO", "↑"]]);
      pone(/Costanera del Estrecho/, 250, 330, 1, [["MUELLE PRAT", "↑"], ["PUERTO", "↑"], ["CENTRO", "→"]]);
      pone(/Independencia/, -330, 320, 1, [["COSTANERA", "↑"], ["MUELLE PRAT", "↑"]]);
      pone(/Señoret/, -330, -560, 1, [["MIRADOR CERRO DE LA CRUZ", "↑"]], true);
      pone(/Frei Montalva/, 150, -3650, -1, [["MALL ESPACIO URBANO", "←"], ["CENTRO", "←"], ["ZONA FRANCA", "→"]]);
    });

    // ================================================================ ETAPA 5: Zona Franca, Mall Espacio Urbano y letreros de locales
    const mejorFrente = (b) => { // arista larga del edificio que da a una calle (hacia afuera)
      const p = sinCierre(b.p), sg = areaPoly(p) > 0 ? 1 : -1; let best = null, bs = -1;
      for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 5) continue;
        const nx = sg * (c[1] - a[1]) / L, nz = -sg * (c[0] - a[0]) / L, mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
        const sc = L * (dCalle(mx + nx * 8, mz + nz * 8) < 14 ? 2.2 : 1) * (enEdificio(mx + nx * 2.5, mz + nz * 2.5) ? 0.15 : 1); if (sc > bs) { bs = sc; best = { mx, mz, nx, nz, L }; } }
      return best;
    };
    const techoDe = (p, alto, extra) => { let mn = 1e9, mx = -1e9; for (const q of p) { const h = H(q[0], q[1]); mn = Math.min(mn, h); mx = Math.max(mx, h); } return Math.max(mn + alto, mx + (extra || 4)); };

    etapa("zona_franca", () => {
      const pm = poi("Modulo Central"), acc = roads.filter(r => r.n && /Acceso Zona Franca/i.test(r.n));
      if (acc.length) { // pórtico de acceso sobre las dos calzadas
        const r1 = acc[0], pts = densificar(r1.p, 4), P1 = pts[Math.floor(pts.length * 0.45)], P0 = pts[Math.max(0, Math.floor(pts.length * 0.45) - 1)], l = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]) || 1, ux = (P1[0] - P0[0]) / l, uz = (P1[1] - P0[1]) / l;
        let P2 = null, bd = 60; for (const r of acc.slice(1)) for (const q of densificar(r.p, 3)) { const dd = Math.hypot(q[0] - P1[0], q[1] - P1[1]), al = Math.abs((q[0] - P1[0]) * ux + (q[1] - P1[1]) * uz); if (al < 3 && dd < bd && dd > 5) { bd = dd; P2 = q; } }
        const w = (M.roadW && M.roadW[r1.k]) || 9, cx = P2 ? (P1[0] + P2[0]) / 2 : P1[0], cz = P2 ? (P1[1] + P2[1]) / 2 : P1[1], half = (P2 ? bd / 2 : 0) + w / 2 + 2.2;
        const vx = P2 ? (P2[0] - P1[0]) / bd : -uz, vz = P2 ? (P2[1] - P1[1]) / bd : ux, y = Math.max(H(cx + vx * half, cz + vz * half), H(cx - vx * half, cz - vz * half), H(cx, cz)), AZ = "#1f4f9a", ry = ang(vx, vz);
        bMob.at(cx, y, cz, ry);
        for (const sd of [1, -1]) { bMob.box(AZ, sd * half, -1.5, 0, 1.5, 10.6, 1.5); bMob.box("#f2f2ee", sd * half, 1.2, 0, 1.56, 0.5, 1.56); }
        if (P2 && bd > 13) { bMob.box(AZ, 0, -1.5, 0, 1.3, 8.6, 1.3); bMob.box("#f2f2ee", 0, -1.2, 0, 3.2, 2.2, 2.4); bMob.box(VID, 0, 0.2, 0, 3.3, 0.8, 2.1); bMob.box(AZ, 0, 1.0, 0, 3.6, 0.16, 2.8); }
        bMob.box("#f2f2ee", 0, 6.6, 0, half * 2 + 1.5, 2.4, 0.9); bMob.box("#c22a22", 0, 6.3, 0, half * 2 + 1.5, 0.3, 0.96); bMob.box(AZ, 0, 9.0, 0, half * 2 + 1.5, 0.22, 1.1);
        for (const sd of [1, -1]) { const bx = sd * (half + 3.2); bMob.box("#f2f2ee", bx, -0.6, 0, 2.6, 3.2, 2.6); bMob.box(VID, bx, 1.2, 0, 2.7, 0.9, 2.3); bMob.box(AZ, bx, 2.6, 0, 3.0, 0.16, 3.0); } // casetas de control aduanero
        bMob.at(0, 0, 0, 0);
        const uv = ATLAS.dibujar(1024, 128, (g, W, Hh) => { g.fillStyle = "#f2f2ee"; g.fillRect(0, 0, W, Hh); g.fillStyle = "#1f4f9a"; g.font = "bold 78px Arial, Helvetica, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("ZONA FRANCA", W / 2, 46, W - 60); g.fillStyle = "#c22a22"; g.font = "bold 34px Arial, Helvetica, sans-serif"; g.fillText("PUNTA ARENAS · ZONAUSTRAL · BIENVENIDOS", W / 2, 104, W - 60); }, "zf");
        const Wl = Math.min(half * 2 - 1, 18.4); LET.doble(uv, cx, y + 7.8, cz, ux, uz, Wl, Wl / 8, 0.47);
        [-1, 0, 1].forEach((k, i) => { const x = cx + vx * (half + 6 + i * 2.4) - ux * 3, z = cz + vz * (half + 6 + i * 2.4) - uz * 3; if (libre(x, z, 0.6) && dCalle(x, z) > 0.5) mastil(x, z, 10, i === 1 ? "magallanes" : "chile", 3); });
        anotar("Zona Franca: pórtico de acceso", cx, cz);
      }
      if (pm) { // Módulo Central: caparazón de mall claro con franja azul y letrero ZONAUSTRAL
        const b = blds.find(q => q.n === "Modulo Central") || blds.find(q => pip(pm.x, pm.y, q.p));
        if (b) { const base = baseDe(b.p), top = techoDe(b.p, 10.5, 6); caparazon(bMob, b.p, base - 1, top - 2.4, "#e6e4dc", "#8f9496", 0.3); caparazon(bMob, b.p, top - 2.4, top, "#2a5c9a", "#8f9496", 0.5);
          const f = mejorFrente(b); if (f) { const W = Math.min(f.L * 0.7, 34); LET.cara(ATLAS.dibujar(1024, 128, (g, w, h) => { g.fillStyle = "#2a5c9a"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 84px Arial, Helvetica, sans-serif"; g.fillText("ZONAUSTRAL", w / 2, 50, w - 80); g.font = "bold 30px Arial, Helvetica, sans-serif"; g.fillStyle = "#ffd21a"; g.fillText("MÓDULO CENTRAL · ZONA FRANCA", w / 2, 106, w - 80); }, "zfmc"), f.mx + f.nx * 0.85, top - 1.2 - W / 16 + 1.0, f.mz + f.nz * 0.85, f.nx, f.nz, W, W / 8);
            bMob.at(f.mx + f.nx * 0.6, Math.min(top - 6, H(f.mx + f.nx * 2, f.mz + f.nz * 2)) - 0.3, f.mz + f.nz * 0.6, ang(f.nx, f.nz)); bMob.box("#7fa3b8", 0, 0, 0, 0.5, 4.6, Math.min(18, f.L * 0.4)); bMob.box("#4a4d52", 1.4, 4.6, 0, 3.4, 0.25, Math.min(20, f.L * 0.45)); bMob.at(0, 0, 0, 0); }
          anotar("Zona Franca: Módulo Central (ZONAUSTRAL)", pm.x, pm.y); }
      }
    });

    etapa("mall_espacio_urbano", () => {
      const pm = poi("Mall Espacio Urbano Pionero"); if (!pm) return;
      const b = blds.find(q => q.n === "Mall Espacio Urbano Pionero") || blds.find(q => pip(pm.x, pm.y, q.p)); if (!b) return;
      const base = baseDe(b.p), top = techoDe(b.p, 12.5, 7); caparazon(bMob, b.p, base - 1, top - 2.2, "#eceae4", "#9a9ea2", 0.3); caparazon(bMob, b.p, top - 2.2, top, "#4a4d52", "#9a9ea2", 0.5);
      // frente hacia Av. Frei: la arista larga más cercana a esa avenida
      const p = sinCierre(b.p), sg = areaPoly(p) > 0 ? 1 : -1; let f = null, bs = 1e9;
      for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 30) continue; const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, nx = sg * (c[1] - a[1]) / L, nz = -sg * (c[0] - a[0]) / L;
        let d = 400; for (const r of roads) if (r.n && /Frei Montalva/.test(r.n)) for (let k = 1; k < r.p.length; k++) d = Math.min(d, dSeg(mx + nx * 20, mz + nz * 20, r.p[k - 1][0], r.p[k - 1][1], r.p[k][0], r.p[k][1])); if (d < bs) { bs = d; f = { mx, mz, nx, nz, L }; } }
      f = f || mejorFrente(b); if (!f) return;
      const logo = (g, w, h, sub) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); const s = h * 0.2, x0 = h * 0.25, y0 = h * 0.24; ["#f28c1e", "#8dc63f", "#00a0d2", "#e5007d"].forEach((c, i) => { g.fillStyle = c; g.fillRect(x0 + (i % 2) * (s + 4), y0 + (i >> 1) * (s + 4), s, s); });
        g.fillStyle = "#3b3b3b"; g.textAlign = "left"; g.textBaseline = "middle"; g.font = "bold " + Math.floor(h * 0.42) + "px Arial, Helvetica, sans-serif"; g.fillText("espacio urbano", x0 + s * 2 + h * 0.2, h * 0.4, w - x0 - s * 2 - h * 0.4); g.fillStyle = "#f28c1e"; g.font = "bold " + Math.floor(h * 0.24) + "px Arial, Helvetica, sans-serif"; g.fillText(sub, x0 + s * 2 + h * 0.2, h * 0.78, w - x0 - s * 2 - h * 0.4); };
      const uvL = ATLAS.dibujar(896, 128, (g, w, h) => logo(g, w, h, "P I O N E R O  ·  PUNTA ARENAS"), "eu"), W = Math.min(f.L * 0.5, 30);
      LET.cara(uvL, f.mx + f.nx * 0.85, top - 2.6 - W / 14, f.mz + f.nz * 0.85, f.nx, f.nz, W, W / 7);
      bMob.at(f.mx + f.nx * 0.6, Math.min(top - 8, H(f.mx + f.nx * 2, f.mz + f.nz * 2)) - 0.3, f.mz + f.nz * 0.6, ang(f.nx, f.nz)); bMob.box("#7fa3b8", 0, 0, 0, 0.5, 6.5, 20); bMob.box("#4a4d52", 1.8, 6.5, 0, 4.2, 0.3, 23); for (const sd of [1, -1]) bMob.cyl("#c9ccd0", 3.4, 0, sd * 10.5, 0.2, 6.5, 8); bMob.at(0, 0, 0, 0);
      // tótem publicitario con los logos apilados
      let tx = 0, tz = 0, ok = false; for (const dd of [16, 12, 22, 9, 28, 36, 6]) { for (const k of [0.3, -0.3, 0.45, -0.45, 0, 0.6, -0.6]) { tx = f.mx + f.nx * dd + f.nz * f.L * k; tz = f.mz + f.nz * dd - f.nx * f.L * k; if (libre(tx, tz, 1.5) && dCalle(tx, tz) > 1) { ok = true; break; } } if (ok) break; }
      if (ok) { const y = H(tx, tz), ry = ang(f.nx, f.nz); bMob.at(tx, y, tz, ry); bMob.box("#f2f2ee", 0, -0.5, 0, 0.7, 16.5, 3.4); bMob.box("#4a4d52", 0, -0.5, 0, 1.0, 1.6, 3.8); bMob.at(0, 0, 0, 0);
        const P = [[uvL, 1.7], [ATLAS.texto("Lider", 256, 96, { bg: "#0071ce", fg: "#ffffff", fs: 0.6 }), 1.25], [ATLAS.texto("falabella", 256, 96, { bg: "#ffffff", fg: "#7aa800", fs: 0.5 }), 1.25], [ATLAS.texto("Ripley", 256, 96, { bg: "#ffffff", fg: "#6b2d8b", fs: 0.56 }), 1.25], [ATLAS.texto("H&M", 256, 96, { bg: "#ffffff", fg: "#e50010", fs: 0.62 }), 1.25], [ATLAS.texto(["CINES", "PATIO DE COMIDAS"], 256, 96, { bg: "#2b2e33", fg: "#ffffff", fs: 0.5, fs2: 0.36 }), 1.25]];
        let yy = y + 15.6; for (const [uv, h] of P) { yy -= h / 2; LET.doble(uv, tx, yy, tz, f.nx, f.nz, 3.2, h, 0.37); yy -= h / 2 + 0.12; }
        anotar("Mall Espacio Urbano: tótem", tx, tz); }
      anotar("Mall Espacio Urbano Pionero (letrero en la fachada)", f.mx, f.mz);
    });

    etapa("letreros_de_locales", () => { // letrero con el nombre real sobre la fachada de los edificios con nombre (supermercados, bancos, tiendas de la Zona Franca…)
      const AT = new Atlas(2048, 1024), LS = new Letreros(AT), NO = /Palacio|Catedral|Iglesia|Templo|Parroquia|Teatro Municipal|Cabo de Hornos|Residencia|^Block|Condominio|Junta de Vecinos|^Sede|^Cede|Casa de|Hogar|Penitenci|Santuario|Ex Hospital|Consulado|Internado|Maria Auxiliadora|Modulo Central|Espacio Urbano|Ovejero$|Bodega|Pensionado|Dreams/i;
      const EST = [[/Unimarc/i, "#d6001c", "#ffffff"], [/Banco ?Estado/i, "#f58220", "#ffffff"], [/Santander|Scotiabank/i, "#e30613", "#ffffff"], [/Chilexpress/i, "#ffd100", "#1a1a1a"], [/Copec/i, "#e30613", "#ffffff"], [/SalcoBrand/i, "#0054a6", "#ffffff"], [/UMAG|Universidad|Facultad|Instituto|Laboratorio|Centro de|Biblioteca|Rector/i, "#12365e", "#ffffff"],
        [/Hotel|Hostal|Hospedaje|Alojamiento/i, "#2b2622", "#e8d9a8"], [/S[áa]nchez|MEGA STORE|NEW-ARK|Recasur|Crosur|Automundo|Motors|Ferreter|PLACACENTRO|DICARMA/i, "#1d4f91", "#ffd21a"], [/Juzgado|Fiscal|Seremi|SEREMI|Secretar|Carabineros|Comisar|Prefectura|Aduana|Direcci/i, "#3b4046", "#ffffff"]];
      const vistos = new Set(); let n = 0;
      for (const b of blds) {
        if (!b.n || NO.test(b.n) || n >= 120) continue; const c = centroide(b.p), k = b.n + "|" + Math.round(c[0] / 60) + "," + Math.round(c[1] / 60); if (vistos.has(k)) continue; vistos.add(k);
        const f = mejorFrente(b); if (!f || f.L < 6) continue; let bg = (n % 3 === 0) ? "#f2f2ee" : "#2b2e33", fg = (n % 3 === 0) ? "#1a1a1a" : "#ffffff"; for (const [re, c1, c2] of EST) if (re.test(b.n)) { bg = c1; fg = c2; break; }
        const txt = b.n.length > 34 ? b.n.slice(0, 33) + "…" : b.n, uv = AT.texto(txt.toUpperCase(), 320, 44, { bg, fg, fs: 0.58, margen: 22, borde: fg, gb: 2 }); if (!uv) break;
        const W = Math.min(f.L * 0.8, 9.5, Math.max(4, txt.length * 0.42)), Hh = W / 7.27, top = baseDe(b.p) + b.h;
        if (b.h >= 5) LS.cara(uv, f.mx + f.nx * 0.12, top - Hh / 2 - 0.35, f.mz + f.nz * 0.12, f.nx, f.nz, W, Hh); else LS.doble(uv, f.mx - f.nx * 0.3, top + Hh / 2 + 0.12, f.mz - f.nz * 0.3, f.nx, f.nz, W, Hh, 0.04);
        n++;
      }
      LS.mesh(0.14); INFO.letrerosDeLocales = n;
    });

    // ================================================================ NOTAS DEL MODO EDITOR (agente de barrios norte/sur, 2026-12-09)
    // utilidades: reja de fierro, cerco de paneles, cipreses, juegos de plaza. Todo va a bMob / bHierro (sin draw calls nuevos).
    const UV = (u, v) => [(u + v) * Math.SQRT1_2, (v - u) * Math.SQRT1_2]; // ejes girados 45°: u = hacia el NE, v = hacia el SE (así corren las calles del sector norte)
    const rejaNegra = (pts, alto, col, paso) => {
      alto = alto || 1.6; col = col || "#161616"; bHierro.at(0, 0, 0, 0);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], c = pts[i], L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / 2.5));
        for (let k = 0; k < n; k++) {
          const x0 = a[0] + (c[0] - a[0]) * k / n, z0 = a[1] + (c[1] - a[1]) * k / n, x1 = a[0] + (c[0] - a[0]) * (k + 1) / n, z1 = a[1] + (c[1] - a[1]) * (k + 1) / n, y0 = H(x0, z0), y1 = H(x1, z1);
          bHierro.box(col, x0, y0 - 0.2, z0, 0.1, alto + 0.3, 0.1);
          bHierro.barra(col, x0, y0 + 0.2, z0, x1, y1 + 0.2, z1, 0.05); bHierro.barra(col, x0, y0 + alto - 0.1, z0, x1, y1 + alto - 0.1, z1, 0.05);
          const m = Math.max(2, Math.round(L / n / (paso || 0.28)));
          for (let j = 1; j < m; j++) { const t = j / m; bHierro.box(col, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 0.1, z0 + (z1 - z0) * t, 0.03, alto - 0.1, 0.03); }
        }
        if (i === pts.length - 1) bHierro.box(col, c[0], H(c[0], c[1]) - 0.2, c[1], 0.1, alto + 0.3, 0.1);
      }
    };
    const cercoPaneles = (pts, alto, cols, ancho, seed, grosor) => {
      const R = rng(seed || 7); bMob.at(0, 0, 0, 0);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], c = pts[i], L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / ancho)), ry = ang(c[0] - a[0], c[1] - a[1]);
        for (let k = 0; k < n; k++) { const x = a[0] + (c[0] - a[0]) * (k + 0.5) / n, z = a[1] + (c[1] - a[1]) * (k + 0.5) / n; bMob.box(cols[Math.floor(R() * cols.length)], x, H(x, z) - 0.3, z, L / n + 0.03, alto * (0.92 + R() * 0.16) + 0.3, grosor || 0.07, ry); }
      }
    };
    const cipres = (x, z, h) => { const y = H(x, z); bMob.at(0, 0, 0, 0); bMob.cyl("#4a3b2c", x, y - 0.3, z, h * 0.035, h * 0.4, 6, 0.7); bMob.cyl("#1f3d2b", x, y + h * 0.16, z, h * 0.26, h * 0.6, 8, 0.25); bMob.cyl("#24452f", x, y + h * 0.45, z, h * 0.2, h * 0.55, 8, 0.03); bMob.sph("#1b3626", x + h * 0.07, y + h * 0.4, z - h * 0.05, h * 0.2, h * 0.16, h * 0.2, 7); };
    const arbolito = (x, z, h, col) => { const y = H(x, z); bMob.at(0, 0, 0, 0); bMob.cyl("#5a4634", x, y - 0.2, z, 0.07, h * 0.6, 5); bMob.sph(col || "#4f7a3a", x, y + h * 0.72, z, h * 0.26, h * 0.32, h * 0.26, 6); };
    const farolPlaza = (x, z, h) => { const y = H(x, z); h = h || 4.5; bHierro.at(0, 0, 0, 0); bHierro.cyl("#3a3d40", x, y - 0.2, z, 0.07, h + 0.2, 6, 0.7); bMob.at(0, 0, 0, 0); bMob.sph("#f4f1e4", x, y + h + 0.2, z, 0.26, 0.26, 0.26, 7); bMob.cyl("#2a2c2e", x, y + h + 0.36, z, 0.3, 0.08, 8, 0.4); };
    const sendero = (pts, w, col) => { const d = densificar(pts, 2.2); bMob.at(0, 0, 0, 0); for (let i = 1; i < d.length; i++) { const a = d[i - 1], c = d[i], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 0.05) continue; const ya = H(a[0], a[1]), yc = H(c[0], c[1]); bMob.box(col || "#bdb9ae", (a[0] + c[0]) / 2, (ya + yc) / 2 - 0.05, (a[1] + c[1]) / 2, L + 0.25, 0.11, w || 1.6, ang(c[0] - a[0], c[1] - a[1]), 0, Math.atan2(yc - ya, L)); } };
    const padJuego = (x, z, r) => { const y = Math.max(H(x, z), H(x + r, z), H(x - r, z), H(x, z + r), H(x, z - r)); bMob.at(0, 0, 0, 0); bMob.cyl("#e4e2da", x, y - 0.6, z, r + 0.2, 0.7, 20); bMob.cyl("#a39c8c", x, y - 0.6, z, r, 0.74, 20); return y + 0.14; };
    const juegoRed = (x, z, ry) => { // pirámide de trepar con dos resbalines verdes
      const y = padJuego(x, z, 4.3); bMob.at(x, y, z, ry || 0);
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) bMob.barra("#d9a21e", sx * 1.7, 0, sz * 1.7, 0, 3.1, 0, 0.1);
      for (const hh of [0.7, 1.4, 2.1]) { const s = 1.7 * (1 - hh / 3.1); bMob.barra("#c0392b", -s, hh, -s, s, hh, -s, 0.05); bMob.barra("#c0392b", s, hh, -s, s, hh, s, 0.05); bMob.barra("#c0392b", s, hh, s, -s, hh, s, 0.05); bMob.barra("#c0392b", -s, hh, s, -s, hh, -s, 0.05); }
      for (const sd of [1, -1]) { bMob.box("#2f9a4a", sd * 2.2, 0.86, 0, 3.5, 0.08, 0.6, 0, 0, -sd * 0.47); bMob.box("#2f9a4a", sd * 2.2, 0.98, 0.3, 3.5, 0.2, 0.05, 0, 0, -sd * 0.47); bMob.box("#2f9a4a", sd * 2.2, 0.98, -0.3, 3.5, 0.2, 0.05, 0, 0, -sd * 0.47); }
      bMob.at(0, 0, 0, 0);
    };
    const juegoModulo = (x, z, ry) => { // torre con techo azul, resbalín amarillo y escalera
      const y = padJuego(x, z, 4.6); bMob.at(x, y, z, ry || 0);
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) bMob.cyl("#2a5fb0", sx * 0.85, 0, sz * 0.85, 0.07, 3.0, 6);
      bMob.box("#c9a24a", 0, 1.3, 0, 1.9, 0.1, 1.9); bMob.add(gCyl(4, 0), "#1f5fc0", 0, 3.45, 0, 1.6, 0.9, 1.6, Math.PI / 4);
      for (const sd of [1, -1]) bMob.box("#d9342b", 0, 1.4, sd * 0.9, 1.8, 0.75, 0.05);
      bMob.box("#e8c21a", 2.25, 0.66, 0, 3.0, 0.08, 0.6, 0, 0, -0.45); bMob.box("#e8c21a", 2.25, 0.78, 0.3, 3.0, 0.2, 0.05, 0, 0, -0.45); bMob.box("#e8c21a", 2.25, 0.78, -0.3, 3.0, 0.2, 0.05, 0, 0, -0.45);
      for (let i = 0; i < 4; i++) bMob.box("#8a8f94", -1.15 - i * 0.18, 0.25 + i * 0.3, 0, 0.06, 0.06, 0.8); for (const sd of [1, -1]) bMob.barra("#8a8f94", -0.95, 1.3, sd * 0.4, -1.85, 0, sd * 0.4, 0.05);
      bMob.at(0, 0, 0, 0);
    };
    const juegoGiro = (x, z, ry) => { // balancín / giratorio amarillo y azul sobre círculo de gravilla
      const y = padJuego(x, z, 3.6); bMob.at(x, y, z, ry || 0); bMob.cyl("#2a5fb0", 0, 0, 0, 0.1, 0.75, 8); bMob.box("#e8c21a", 0, 0.75, 0, 3.6, 0.1, 0.22, 0, 0, 0.12);
      for (const sd of [1, -1]) { bMob.box("#2a5fb0", sd * 1.6, 0.8 + sd * 0.2, 0, 0.4, 0.06, 0.34); bMob.cyl("#2a5fb0", sd * 1.3, 0.8 + sd * 0.17, 0, 0.025, 0.4, 5); }
      bMob.at(0, 0, 0, 0);
    };
    const columpio = (x, z, ry) => { const y = H(x, z); bMob.at(x, y, z, ry || 0); for (const sx of [1.6, -1.6]) for (const sz of [0.9, -0.9]) bMob.barra("#2a5fb0", sx, 2.2, 0, sx * 1.08, 0, sz, 0.08); bMob.barra("#2a5fb0", -1.6, 2.2, 0, 1.6, 2.2, 0, 0.08);
      for (const sx of [0.7, -0.7]) { for (const k of [0.22, -0.22]) bMob.box("#55585c", sx + k, 0.55, 0, 0.02, 1.65, 0.02); bMob.box("#d9342b", sx, 0.5, 0, 0.5, 0.05, 0.2); } bMob.at(0, 0, 0, 0); };

    etapa("nota4_el_ovejero", () => { // El Ovejero entre Claudio Bustos y el galpón: rejas negras del condominio, cercos de zinc oxidado al frente, kiosco verde, cipreses
      // condominio de bloques (lado SO de El Ovejero, u≈1811..1868): reja negra por sus tres frentes con portón vehicular abierto
      rejaNegra([UV(1818, -2080), UV(1818, -1963), UV(1858.5, -1963), UV(1858.5, -2003)], 1.7);
      rejaNegra([UV(1858.5, -2010), UV(1858.5, -2080), UV(1818, -2080)], 1.7);
      // bloque al otro lado de Claudio Bustos (hacia Los Jazmines)
      rejaNegra([UV(1818, -1921), UV(1818, -1947), UV(1859, -1947), UV(1859, -1921)], 1.7);
      // lado NE: cerco de planchas de zinc oxidado y kiosco verde abandonado, galpón detrás (zona de estilos)
      cercoPaneles([UV(1877.5, -2022), UV(1877.5, -2062)], 2.1, ["#8a5a40", "#6f757a", "#9a6a48", "#7a4a38", "#a0795a", "#5f6468"], 2.3, 41);
      cercoPaneles([UV(1877.5, -2066), UV(1877.5, -2092)], 2.1, ["#8a5a40", "#7a4a38", "#9a6a48", "#6a5a50"], 2.3, 43);
      cercoPaneles([UV(1884, -2040), UV(1884, -2052)], 2.9, ["#9a6a48", "#8a5a40", "#b08a6a"], 2.3, 44);
      { const [kx, kz] = UV(1874, -2066), y = H(kx, kz); bMob.at(kx, y, kz, Math.PI / 4); bMob.box("#8fbf9f", 0, -0.2, 0, 2.3, 2.3, 2.3); bMob.box("#6fa888", 0, 0.9, 0, 2.36, 0.9, 2.36); bMob.add(gCyl(4, 0.35), "#7fb89a", 0, 2.45, 0, 2.3, 0.7, 2.3, Math.PI / 4); bMob.at(0, 0, 0, 0); }
      { const [cx, cz] = UV(1886, -2046); if (!enEdificio(cx, cz)) cipres(cx, cz, 15); else cipres(...UV(1879.5, -2046), 15); }
      for (const v of [-1972, -1984]) { const [cx, cz] = UV(1861.2, v); cipres(cx, cz, 11); }
      { const [cx, cz] = UV(1861.5, -2040); cipres(cx, cz, 13); }
      // antenas de TV y parabólicas en los techos de los bloques
      bHierro.at(0, 0, 0, 0);
      for (const b of blds) { const c = centroide(b.p); const u = (c[0] - c[1]) * Math.SQRT1_2, v = (c[0] + c[1]) * Math.SQRT1_2; if (u < 1812 || u > 1866 || v < -2082 || v > -1912) continue; if (Math.abs(areaPoly(b.p)) < 100) continue;
        const y = baseDe(b.p) + 4 * 2.7 + 0.6; bHierro.cyl("#8a8d90", c[0], y, c[1], 0.03, 2.4, 5); for (let k = 0; k < 4; k++) bHierro.box("#8a8d90", c[0], y + 1.5 + k * 0.25, c[1], 0.9 - k * 0.15, 0.03, 0.03, 0.6); bMob.at(0, 0, 0, 0); bMob.sph("#d8d8d4", c[0] + 1.5, y + 0.45, c[1] + 1, 0.42, 0.42, 0.12, 8, 0.8); }
      anotar("El Ovejero: condominio con reja negra y cercos de zinc", -140, -2779);
    });

    etapa("nota9_10_lomas_del_estrecho", () => { // plazas del barrio (Jaime Guzmán / Haydée Arias / Felicia Barría): círculos de gravilla con juegos, senderos, faroles, astas
      const ok = (x, z, r) => dCalle(x, z) > (r || 1) && !enEdificio(x, z);
      // plaza poniente (al O de Jaime Guzmán): giratorio amarillo/azul, astas de bandera al fondo
      if (ok(-1489, 2323, 3.8)) juegoGiro(-1489, 2323, 0.6);
      sendero([[-1497, 2333], [-1492, 2330], [-1487, 2329], [-1482, 2324], [-1480, 2316], [-1481, 2307]], 1.5);
      if (ok(-1485, 2308, 1)) mastil(-1485, 2308, 8, "chile", 2.2); if (ok(-1487.5, 2310.5, 1)) mastil(-1487.5, 2310.5, 8, "magallanes", 2.2);
      farolPlaza(-1484, 2330); arbolito(-1492, 2316, 3.2); arbolito(-1479, 2320, 2.8, "#5f8a4a");
      // plaza central (entre Jaime Guzmán y Felicia Barría): pirámide de trepar con resbalines verdes, módulo de techo azul, bancas
      if (ok(-1471, 2343, 4.5)) juegoRed(-1471, 2343, -0.5);
      if (ok(-1461, 2330, 4.8)) juegoModulo(-1461, 2330, 2.2);
      sendero([[-1479, 2352], [-1474, 2350], [-1466, 2349], [-1460, 2345], [-1457, 2338], [-1456, 2330], [-1459, 2322]], 1.5);
      sendero([[-1466, 2349], [-1464, 2338], [-1466, 2330]], 1.3);
      banca(-1465.5, 2337, 0.3); banca(-1458.5, 2340, -1.2); farolPlaza(-1463, 2351); farolPlaza(-1455, 2326); arbolito(-1476, 2334, 3); arbolito(-1452, 2334, 3.4, "#5f8a4a"); arbolito(-1468, 2325, 2.6);
      // plaza oriente (al E de Felicia Barría, la más grande): columpios, senderos en curva, árboles jóvenes
      sendero([[-1446, 2345], [-1436, 2350], [-1426, 2352], [-1415, 2358], [-1404, 2366], [-1393, 2372]], 1.6);
      sendero([[-1426, 2352], [-1424, 2362], [-1418, 2370]], 1.4);
      if (ok(-1432, 2358, 2.5)) columpio(-1432, 2358, 0.5); if (ok(-1410, 2368, 3.8)) juegoGiro(-1410, 2368, 1.2);
      banca(-1428, 2349, 1.3); banca(-1412, 2361, 0.9); farolPlaza(-1438, 2346); farolPlaza(-1420, 2357); farolPlaza(-1400, 2371);
      [[-1440, 2356], [-1429, 2343], [-1418, 2349], [-1408, 2358], [-1402, 2378], [-1396, 2364], [-1436, 2364]].forEach(([x, z], i) => { if (ok(x, z, 1)) arbolito(x, z, 2.8 + (i % 3) * 0.5, i % 2 ? "#5f8a4a" : "#4f7a3a"); });
      anotar("Lomas del Estrecho: plazas con juegos", -1465, 2340);
    });

    // ===FIN ETAPAS=== (las etapas nuevas se insertan sobre esta línea)

    // ---------------------------------------------------------------- cierre: meshes compartidos
    etapa("cierre", () => { bMob.at(0, 0, 0, 0); bMob.mesh(mDoble, false); bPiedra.at(0, 0, 0, 0); bPiedra.mesh(mMate, true); bBronce.mesh(mBronce, true); bHierro.mesh(mMetal, false); batchPostes.mesh(mMate, false); LET.mesh(); });
  };
})();
