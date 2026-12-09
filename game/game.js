// Austral — Punta Arenas: prototipo top-down (estilo años 90) sobre datos reales de OpenStreetMap.
// Mundo en metros: x = este, y = sur. Origen = Plaza Muñoz Gamero.
"use strict";
const M = window.MAP;
const cv = document.getElementById("c"), ctx = cv.getContext("2d");
const mini = document.getElementById("mini"), mctx = mini.getContext("2d");
const $calle = document.getElementById("calle"), $hud = document.getElementById("hud"),
      $msg = document.getElementById("msg"), $ayuda = document.getElementById("ayuda");

// ---------------------------------------------------------------- índice espacial
const CELL = 50;
const [BX0, BY0, BX1, BY1] = M.bounds;
const GW = Math.ceil((BX1 - BX0) / CELL) + 1, GH = Math.ceil((BY1 - BY0) / CELL) + 1;
function makeGrid() { return new Map(); }
function gAdd(grid, x0, y0, x1, y1, idx) {
  const i0 = Math.max(0, Math.floor((x0 - BX0) / CELL)), i1 = Math.min(GW - 1, Math.floor((x1 - BX0) / CELL));
  const j0 = Math.max(0, Math.floor((y0 - BY0) / CELL)), j1 = Math.min(GH - 1, Math.floor((y1 - BY0) / CELL));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const k = j * GW + i; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(idx);
  }
}
let stampN = 1;
function gQuery(grid, stamps, x0, y0, x1, y1, out) {
  const s = ++stampN; out.length = 0;
  const i0 = Math.max(0, Math.floor((x0 - BX0) / CELL)), i1 = Math.min(GW - 1, Math.floor((x1 - BX0) / CELL));
  const j0 = Math.max(0, Math.floor((y0 - BY0) / CELL)), j1 = Math.min(GH - 1, Math.floor((y1 - BY0) / CELL));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const a = grid.get(j * GW + i); if (!a) continue;
    for (const idx of a) if (stamps[idx] !== s) { stamps[idx] = s; out.push(idx); }
  }
  return out;
}
function bbox(p) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of p) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  return [x0, y0, x1, y1];
}

const DRIV = new Set(M.drivable);
const roads = M.roads.map(r => ({ ...r, w: M.roadW[r.k] || 6, d: DRIV.has(r.k), bb: bbox(r.p) }));
const roadGrid = makeGrid(), roadSt = new Int32Array(roads.length);
roads.forEach((r, i) => gAdd(roadGrid, r.bb[0] - 10, r.bb[1] - 10, r.bb[2] + 10, r.bb[3] + 10, i));

const blds = M.buildings.map(b => {
  const bb = bbox(b.p); let a = 0;
  for (let i = 0; i < b.p.length; i++) { const p = b.p[i], q = b.p[(i + 1) % b.p.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return { ...b, bb, cx: (bb[0] + bb[2]) / 2, cy: (bb[1] + bb[3]) / 2, ccw: a > 0 };
});
const bGrid = makeGrid(), bSt = new Int32Array(blds.length);
blds.forEach((b, i) => gAdd(bGrid, b.bb[0], b.bb[1], b.bb[2], b.bb[3], i));

const areas = M.areas.map(a => ({ ...a, bb: bbox(a.p) }));
const aGrid = makeGrid(), aSt = new Int32Array(areas.length);
areas.forEach((a, i) => gAdd(aGrid, a.bb[0], a.bb[1], a.bb[2], a.bb[3], i));
const seaBB = bbox(M.sea);

const trees = M.trees || [];
const tGrid = makeGrid(), tSt = new Int32Array(trees.length);
trees.forEach((t, i) => gAdd(tGrid, t[0], t[1], t[0], t[1], i));

// puntos de interés
const POI_ICON = { museo: "🏛️", hito: "⭐", mirador: "🔭", palacio: "🏰", monumento: "🗿", iglesia: "⛪",
  hospital: "🏥", carabineros: "🚓", bomberos: "🚒", educacion: "🎓", bus: "🚌", cine: "🎭", gobierno: "🏛️",
  tienda: "🛍️", bencina: "⛽", mall: "🛍️", super: "🛒", estadio: "🏟️", deporte: "🏀", plaza: "🌳",
  cementerio: "✝️", comida: "🍴", hotel: "🛏️" };
const POI_TOP = new Set(["museo", "hito", "mirador", "palacio", "monumento", "mall", "estadio", "cementerio", "hospital", "gobierno"]);
const pois = (M.pois || []).filter(p => p.n);
const pGrid = makeGrid(), pSt = new Int32Array(pois.length);
pois.forEach((p, i) => gAdd(pGrid, p.x, p.y, p.x, p.y, i));
const barrios = M.barrios || [];
// cauces abiertos: índice de segmentos para detectar caídas (salvo sobre puentes/calles)
const rivSegs = [], rGrid = makeGrid();
for (const r of M.rivers) { if (r.u) continue; for (let i = 1; i < r.p.length; i++) {
  const s = { a: r.p[i - 1], b: r.p[i], r }; rivSegs.push(s);
  gAdd(rGrid, Math.min(s.a[0], s.b[0]) - 8, Math.min(s.a[1], s.b[1]) - 8, Math.max(s.a[0], s.b[0]) + 8, Math.max(s.a[1], s.b[1]) + 8, rivSegs.length - 1);
} }
const rSt = new Int32Array(rivSegs.length), rTmp = [], rdTmp = [];
function enCauce(x, y, margen = 0.3) { // dentro del cauce abierto (sin mirar calles)
  gQuery(rGrid, rSt, x, y, x, y, rTmp);
  for (const i of rTmp) {
    const s = rivSegs[i], [qx, qy] = nearestOnSeg(x, y, s.a[0], s.a[1], s.b[0], s.b[1]);
    const ext = s.r.t === "canal" ? 0 : s.r.d * 0.9;
    if (Math.hypot(qx - x, qy - y) < s.r.w / 2 + ext + margen) return true;
  }
  return false;
}
window.enCauce = enCauce; window.pip = pip;
function segCruza(a, b, c, d) { // ¿se cortan los segmentos ab y cd?
  const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}
// Muelles: están dentro del polígono del mar pero se puede caminar/manejar sobre ellos.
//  - calles k === "pier" (6 muelles menores; en 3D su cubierta va a +1,2 m y heightAt NO la suma: ribbon() ya la suma)
//  - el Muelle Arturo Prat (área "pier" que contiene (75, 750); cubierta 3D a 3,2 m en ciudad_extra.js)
// Las otras áreas "pier" (Loreto y Stubenrauch) son ruinas de pilotes sin cubierta: ahí sí te caes al Estrecho.
const MUELLES = [], PRAT_ALTO = 3.2;
for (const r of roads) if (r.k === "pier") MUELLES.push({ bb: [r.bb[0] - 4, r.bb[1] - 4, r.bb[2] + 4, r.bb[3] + 4], linea: r.p, alto: 0 });
const PRAT = areas.find(a => a.k === "pier" && a.p.length > 3 && pip(75, 750, a.p)) || null;
if (PRAT) MUELLES.push({ bb: PRAT.bb, poly: PRAT.p, alto: PRAT_ALTO });
function enMuelle(x, y) { // devuelve el muelle bajo (x, y) o null
  for (const m of MUELLES) {
    if (x < m.bb[0] || x > m.bb[2] || y < m.bb[1] || y > m.bb[3]) continue;
    if (m.poly) { if (pip(x, y, m.poly)) return m; continue; }
    for (let v = 1; v < m.linea.length; v++) { const [qx, qy] = nearestOnSeg(x, y, m.linea[v - 1][0], m.linea[v - 1][1], m.linea[v][0], m.linea[v][1]); if (Math.hypot(qx - x, qy - y) < 3.5) return m; }
  }
  return null;
}
window.enMuelle = enMuelle;
function alAgua(x, y) { return inSea(x, y) && !enMuelle(x, y); } // mar de verdad (no la cubierta de un muelle)
function enRio(x, y) {
  gQuery(rGrid, rSt, x, y, x, y, rTmp);
  for (const i of rTmp) {
    const s = rivSegs[i], [qx, qy] = nearestOnSeg(x, y, s.a[0], s.a[1], s.b[0], s.b[1]);
    if (Math.hypot(qx - x, qy - y) < s.r.w / 2 - 0.6) {
      // ¿hay una calle/puente encima?
      gQuery(roadGrid, roadSt, x - 1, y - 1, x + 1, y + 1, rdTmp);
      for (const j of rdTmp) { const rd = roads[j]; if (!rd.d && !rd.b) continue;
        for (let v = 1; v < rd.p.length; v++) {
          const A = rd.p[v - 1], B = rd.p[v], [px, py] = nearestOnSeg(x, y, A[0], A[1], B[0], B[1]);
          // puente (r.b) o tramo que cruza el cauce: la vereda también es puente (2D la dibuja hasta w/2 + 2.5; 3D 3,2 m)
          let puente = !!rd.b;
          if (!puente) for (const i2 of rTmp) { const s2 = rivSegs[i2]; if (segCruza(A, B, s2.a, s2.b)) { puente = true; break; } }
          if (Math.hypot(px - x, py - y) < rd.w / 2 + (puente ? (rd.d ? 3.4 : 1.2) : 0.5)) return null;
        } }
      return s.r;
    }
  }
  return null;
}
// relieve
const DEM = M.dem;
function heightAt(x, y) {
  if (!DEM) return 0;
  const fx = Math.max(0, Math.min(DEM.w - 1.001, (x - DEM.x0) / DEM.step)), fy = Math.max(0, Math.min(DEM.h - 1.001, (y - DEM.y0) / DEM.step));
  const i = Math.floor(fx), j = Math.floor(fy);
  const tx = fx - i, ty = fy - j, z = DEM.z, w = DEM.w, k = j * w + i;
  // misma triangulación que la malla 3D (diagonal (0,1)-(1,0)): calles y terreno coinciden exactamente
  const z00 = z[k], z10 = z[k + 1], z01 = z[k + w], z11 = z[k + w + 1];
  let h = tx + ty <= 1 ? z00 + (z10 - z00) * tx + (z01 - z00) * ty
                       : z11 + (z01 - z11) * (1 - tx) + (z10 - z11) * (1 - ty);
  // celdas de costa (algún nodo es mar = 0): en tierra firme no bajar del nivel de la orilla
  if (h < 1.6 && !inSea(x, y)) h = Math.max(h, 1.6); // tierra firme: nunca bajo el nivel de la orilla (continuo)
  else if (PRAT && h < PRAT_ALTO && x >= PRAT.bb[0] && x <= PRAT.bb[2] && y >= PRAT.bb[1] && y <= PRAT.bb[3] && pip(x, y, PRAT.p) && inSea(x, y)) h = PRAT_ALTO; // cubierta del Muelle Prat
  return h;
}
window.heightAt = heightAt; window.inSea = inSea;
// sombreado del relieve para la vista 2D
let hillshade = null;
if (DEM) {
  hillshade = document.createElement("canvas"); hillshade.width = DEM.w; hillshade.height = DEM.h;
  const hx = hillshade.getContext("2d"), im = hx.createImageData(DEM.w, DEM.h), z = DEM.z, w = DEM.w;
  for (let j = 0; j < DEM.h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, zl = z[k - (i > 0 ? 1 : 0)], zr = z[k + (i < w - 1 ? 1 : 0)], zu = z[k - (j > 0 ? w : 0)], zd = z[k + (j < DEM.h - 1 ? w : 0)];
    const dx = (zr - zl) / (2 * DEM.step), dy = (zd - zu) / (2 * DEM.step);
    const shade = Math.max(0.55, Math.min(1.35, 1 + (dx * 0.6 + dy * 0.8) * -2.2)); // luz desde el NO
    const e = Math.min(1, z[k] / 220); // más alto = estepa más amarilla/café
    const r = (75 + e * 55) * shade, g = (90 + e * 30) * shade, b = (61 + e * 10) * shade;
    im.data.set([r, g, b, 255], k * 4);
  }
  hx.putImageData(im, 0, 0);
}

// semáforos (S), PARE (P) y pasos de cebra (C)
const SIG = (M.signals || []).map(([x, y, k]) => ({ x, y, k, ph: Math.random() * 20 }));
const nodeSig = new Map();
function nearestNodeFast(x, y, maxD) {
  let best = -1, bd = maxD * maxD;
  for (let i = 0; i < GN.length; i++) { const dx = GN[i][0] - x; if (dx > maxD || dx < -maxD) continue; const d = dx * dx + (GN[i][1] - y) ** 2; if (d < bd) { bd = d; best = i; } }
  return best;
}
function initSignals() { for (const sg of SIG) {
  { // orientar según la calle más cercana
    const near = []; gQuery(roadGrid, roadSt, sg.x - 12, sg.y - 12, sg.x + 12, sg.y + 12, near);
    let bd = 144, w2 = 0;
    for (const i of near) { const r = roads[i]; if (!r.d) continue; for (let v = 1; v < r.p.length; v++) {
      const [qx, qy] = nearestOnSeg(sg.x, sg.y, r.p[v - 1][0], r.p[v - 1][1], r.p[v][0], r.p[v][1]);
      const d = (qx - sg.x) ** 2 + (qy - sg.y) ** 2;
      if (d < bd) { bd = d; sg.a = Math.atan2(r.p[v][1] - r.p[v - 1][1], r.p[v][0] - r.p[v - 1][0]); sg.w = r.w; }
    } }
    if (sg.k !== "C" && sg.a !== undefined) {
      // ancho de la calle que cruza (la de mayor ángulo respecto a sg.a)
      for (const i of near) { const r = roads[i]; if (!r.d) continue; for (let v = 1; v < r.p.length; v++) {
        const a2 = Math.atan2(r.p[v][1] - r.p[v - 1][1], r.p[v][0] - r.p[v - 1][0]);
        const [qx, qy] = nearestOnSeg(sg.x, sg.y, r.p[v - 1][0], r.p[v - 1][1], r.p[v][0], r.p[v][1]);
        if ((qx - sg.x) ** 2 + (qy - sg.y) ** 2 < 100 && Math.abs(Math.sin(a2 - sg.a)) > 0.6) w2 = Math.max(w2, r.w);
      } }
      // buscar puntos en la franja de vereda (borde de calzada + 0.6..2.4 m) alrededor del semáforo
      const segs = [];
      for (const i of near) { const r = roads[i]; if (!r.d) continue; for (let v = 1; v < r.p.length; v++) segs.push([r.p[v - 1], r.p[v], r.w / 2]); }
      const clear = (px, py) => { let m = 1e9; for (const [A, B, hw] of segs) { const [qx, qy] = nearestOnSeg(px, py, A[0], A[1], B[0], B[1]); m = Math.min(m, Math.hypot(qx - px, qy - py) - hw); } return m; };
      const cand = [];
      for (let rad = 4; rad <= 18; rad += 1.5) for (let k = 0; k < 24; k++) {
        const ang = k / 24 * Math.PI * 2, px = sg.x + Math.cos(ang) * rad, py = sg.y + Math.sin(ang) * rad, c = clear(px, py);
        if (c > 0.6 && c < 2.4) cand.push([px, py, rad, ang]);
      }
      if (cand.length) {
        cand.sort((p, q) => p[2] - q[2]);
        const p1 = cand[0];
        let p2 = null, best = -1;
        for (const q of cand) { const d = Math.hypot(q[0] - p1[0], q[1] - p1[1]) - q[2] * 0.5; if (d > best) { best = d; p2 = q; } }
        sg.poles = sg.k === "S" && p2 && Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) > 6 ? [[p1[0], p1[1]], [p2[0], p2[1]]] : [[p1[0], p1[1]]];
      }
    }
  }
  if (sg.k === "C") { // paso de cebra ya orientado
    const near = []; gQuery(roadGrid, roadSt, sg.x - 10, sg.y - 10, sg.x + 10, sg.y + 10, near);
    let bd = 100;
    for (const i of near) { const r = roads[i]; if (!r.d) continue; for (let v = 1; v < r.p.length; v++) {
      const [qx, qy] = nearestOnSeg(sg.x, sg.y, r.p[v - 1][0], r.p[v - 1][1], r.p[v][0], r.p[v][1]);
      const d = (qx - sg.x) ** 2 + (qy - sg.y) ** 2;
      if (d < bd) { bd = d; sg.a = Math.atan2(r.p[v][1] - r.p[v - 1][1], r.p[v][0] - r.p[v - 1][0]); sg.w = r.w; }
    } }
    continue;
  }
  const n = nearestNodeFast(sg.x, sg.y, 18);
  if (n >= 0) { nodeSig.set(n, sg); sg.node = n; }
} }
// fase: 0-8 s verde eje E-O, 8-10 amarillo, 10-18 verde eje N-S, 18-20 amarillo
let simT = 0;
function luz(sg, ejeNS) {
  if (sg.k !== "S") return "g";
  const t = (simT + sg.ph) % 20, a = ejeNS ? (t + 10) % 20 : t;
  return a < 8 ? "g" : a < 10 ? "y" : "r";
}
window.luzSemaforo = luz; window.SIG = SIG;

function currentBarrio(x, y) {
  let best = "", bd = 450 * 450;
  for (const b of barrios) { const d = (b.x - x) ** 2 + (b.y - y) ** 2; if (d < bd) { bd = d; best = b.n; } }
  if (Math.hypot(x, y) < 500) best = "Centro de Punta Arenas";
  return best;
}

// ---------------------------------------------------------------- colores
const AREA_COL = { park: "#4f7a3a", grass: "#587a42", wood: "#3a5530", pitch: "#5f9748", cemetery: "#6a7a5a",
  industrial: "#6b6660", parking: "#56565b", beach: "#c8b88a", water: "#2d5480", pier: "#7a6248" };
function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
const ROOF = M.roofs.map(hex2rgb);
const WALL = (M.walls || M.roofs).map(hex2rgb);
const SHADES = WALL.map(([r, g, b]) => { const a = []; for (let s = 0; s <= 10; s++) { const k = 0.35 + s * 0.05; a.push(`rgb(${r * k | 0},${g * k | 0},${b * k | 0})`); } return a; });
const ROOF_S = ROOF.map(([r, g, b]) => `rgb(${r},${g},${b})`);
const ROOF_L = ROOF.map(([r, g, b]) => `rgb(${Math.min(255, r * 1.18) | 0},${Math.min(255, g * 1.18) | 0},${Math.min(255, b * 1.18) | 0})`);
const LIGHT = [-0.6, -0.8]; // luz desde el noroeste

// ---------------------------------------------------------------- geometría
function pip(x, y, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const xi = p[i][0], yi = p[i][1], xj = p[j][0], yj = p[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function nearestOnSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  let t = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  return [ax + dx * t, ay + dy * t];
}
// empuja un círculo fuera de un polígono. devuelve [nx, ny, prof] o null
function pushOut(x, y, r, p) {
  let best = 1e9, qx = 0, qy = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, ay] = nearestOnSeg(x, y, p[j][0], p[j][1], p[i][0], p[i][1]);
    const d = (ax - x) ** 2 + (ay - y) ** 2; if (d < best) { best = d; qx = ax; qy = ay; }
  }
  const d = Math.sqrt(best), inside = pip(x, y, p);
  if (!inside && d >= r) return null;
  if (d < 1e-6) return [1, 0, r];
  return inside ? [(qx - x) / d, (qy - y) / d, d + r] : [(x - qx) / d, (y - qy) / d, r - d];
}
const tmpB = [];
function collideWorld(x, y, r) { // devuelve corrección total [dx,dy,normalx,normaly] o null
  gQuery(bGrid, bSt, x - r, y - r, x + r, y + r, tmpB);
  let cx = 0, cy = 0, hit = null;
  for (const i of tmpB) {
    const b = blds[i];
    if (x + r < b.bb[0] || x - r > b.bb[2] || y + r < b.bb[1] || y - r > b.bb[3]) continue;
    const res = pushOut(x + cx, y + cy, r, b.p);
    if (res) { cx += res[0] * res[2]; cy += res[1] * res[2]; hit = res; }
  }
  return hit ? [cx, cy, hit[0], hit[1]] : null;
}
function inSea(x, y) {
  if (x < seaBB[0] || y < seaBB[1] || y > seaBB[3]) return false;
  return pip(x, y, M.sea);
}

// ---------------------------------------------------------------- grafo de calles (tráfico)
const GN = M.graph.n, OUT = GN.map(() => []);
M.graph.e.forEach(([a, b, o]) => { OUT[a].push(b); if (!o) OUT[b].push(a); });
const ONEWAY = new Set(M.graph.e.filter(e => e[2]).map(e => e[0] + "," + e[1]));
initSignals();
function nearestNode(x, y, maxD = 200) {
  let best = -1, bd = maxD * maxD;
  for (let i = 0; i < GN.length; i++) {
    if (!OUT[i].length) continue;
    const d = (GN[i][0] - x) ** 2 + (GN[i][1] - y) ** 2; if (d < bd) { bd = d; best = i; }
  }
  return best;
}

// ---------------------------------------------------------------- entidades
// colores observados en Street View: mayoría blanco, plata, gris, negro; algo de azul y rojo
const CAR_COLS = ["#f2f2f0", "#f2f2f0", "#eeeeea", "#b9bcc0", "#b9bcc0", "#8a8f96", "#5d6166", "#1c1d20", "#1c1d20",
  "#24406e", "#2e5fa8", "#9b1f1f", "#c8312b", "#6b5a45", "#3a5a40"];
const cars = [], peds = [], parts = [];
function newCar(x, y, a, col) {
  return { x, y, a, vx: 0, vy: 0, av: 0, col: col || CAR_COLS[Math.random() * CAR_COLS.length | 0],
    L: 4.4, W: 1.9, hp: 100, npc: false, burn: 0, dead: false, stun: 0 };
}
const START = { x: 18, y: -6 };
const player = { x: START.x, y: START.y, a: 0, car: null, walk: 0, jz: 0, vz: 0 }; // jz = altura del salto
function placeStartCar() {
  const n = nearestNode(START.x + 25, START.y);
  const nb = OUT[n][0];
  const a = Math.atan2(GN[nb][1] - GN[n][1], GN[nb][0] - GN[n][0]);
  const c = newCar(GN[n][0] - Math.sin(a) * 3.2, GN[n][1] + Math.cos(a) * 3.2, a, "#c8312b");
  c.parked = true; cars.push(c);
}

// tráfico
const NPC_MAX = 55;
function spawnNPC(near) {
  for (let tries = 0; tries < 40; tries++) {
    const i = Math.random() * GN.length | 0;
    if (!OUT[i].length) continue;
    const d = Math.hypot(GN[i][0] - near.x, GN[i][1] - near.y);
    if (d < 140 || d > 480) continue;
    const j = OUT[i][Math.random() * OUT[i].length | 0];
    const c = newCar(GN[i][0], GN[i][1], 0);
    Object.assign(c, { npc: true, from: i, to: j, t: 0, spd: 9 + Math.random() * 5, cur: 0 });
    { const r = Math.random(); // flota real de Punta Arenas
      if (r < 0.045) { c.serv = "micro"; c.L = 9; c.W = 2.5; c.col = "#d8232a"; c.spd = 8 + Math.random() * 2; }
      else if (r < 0.075) { c.serv = "carab"; c.L = 5.2; c.col = "#f4f4f2"; }
      else if (r < 0.09) { c.serv = "samu"; c.L = 4.7; c.col = "#f5e400"; }
      else if (r < 0.14) { c.serv = "taxi"; c.col = "#121214"; } }
    if (!c.serv && Math.random() < 0.14) { c.colectivo = String([1, 2, 3, 4, 5, 6, 8, 10, 11, 14, 15, 17, 20][Math.random() * 13 | 0]); c.col = "#121214"; }
    c.a = Math.atan2(GN[j][1] - GN[i][1], GN[j][0] - GN[i][0]);
    cars.push(c); return;
  }
}
function lanePos(c) {
  const A = GN[c.from], B = GN[c.to];
  const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1;
  const off = ONEWAY.has(c.from + "," + c.to) ? 0 : 1.8;
  return [A[0] + dx / L * c.t - dy / L * off, A[1] + dy / L * c.t + dx / L * off, Math.atan2(dy, dx), L];
}
function updateNPC(c, dt, focus) {
  if (c.carrera && window.CARRERA) return CARRERA.mover(c, dt); // rival de carrera callejera (derrape.js)
  if (c.persigue && c.stun > 1.2) c.stun = 1.2; // la patrulla se repone rápido de un choque
  if (c.stun > 0) { c.stun -= dt; c.cur = 0; c.vx = c.vy = 0; return; }
  if (c.persigue && typeof updatePatrulla === "function") return updatePatrulla(c, dt); // Carabineros (vida.js)
  // ¿algo adelante?
  let want = c.spd;
  const fx = Math.cos(c.a), fy = Math.sin(c.a);
  const check = (ox, oy) => {
    const dx = ox - c.x, dy = oy - c.y, d = Math.hypot(dx, dy);
    if (d < 12 && d > 0.1) { const f = (dx * fx + dy * fy) / d; if (f > 0.8) want = Math.min(want, Math.max(0, (d - (c.flaite ? 3.6 : 6)) * (c.flaite ? 2.4 : 1.5))); } // el flaite va pegado al de adelante
  };
  for (const o of cars) if (o !== c && !o.dead && !o.parked) check(o.x, o.y); // los estacionados no bloquean el tráfico
  const sg = nodeSig.get(c.to);
  if (sg) {
    const A = GN[c.from], B = GN[c.to], dist = Math.hypot(B[0] - A[0], B[1] - A[1]) - c.t;
    const ns = Math.abs(B[1] - A[1]) > Math.abs(B[0] - A[0]);
    if (c.pasaRojo === undefined) c.pasaRojo = c.flaite && Math.random() < 0.6; // más de la mitad de los flaites se pasa la roja
    if (sg.k === "S" && luz(sg, ns) !== "g" && dist > 3 && dist < 20 && !c.pasaRojo) want = Math.min(want, Math.max(0, (dist - 5) * 1.2));
    if (sg.k === "P" && dist < 14) want = Math.min(want, 3.5);
  }
  if (!player.car) check(player.x, player.y);
  for (const q of window.gente || []) if (q.estado === "cruza" && Math.abs(q.x - c.x) < 14 && Math.abs(q.y - c.y) < 14) check(q.x, q.y); // frena al que cruza
  if (c.flaite) { // bocinazo cuando lo frenan, acelera y frena brusco
    if (want < c.spd * 0.35 && (c.bocT = (c.bocT || 0) - dt) <= 0) { c.bocT = 2 + Math.random() * 3; if (window.SND && Math.hypot(c.x - focus.x, c.y - focus.y) < 60) SND.bocina(); }
    c.cur += Math.max(-20 * dt, Math.min(7 * dt, want - c.cur)) - Math.max(-12 * dt, Math.min(4 * dt, want - c.cur)); }
  c.frenando = want < c.cur - 0.5;
  c.cur += Math.max(-12 * dt, Math.min(4 * dt, want - c.cur));
  c.t += c.cur * dt;
  let [tx, ty, ta, L] = lanePos(c);
  while (c.t >= L) {
    c.t -= L;
    const opts = OUT[c.to].filter(n => n !== c.from);
    const nxt = opts.length ? opts[Math.random() * opts.length | 0] : (OUT[c.to].length ? OUT[c.to][0] : c.from);
    c.from = c.to; c.to = nxt;
    [tx, ty, ta, L] = lanePos(c);
  }
  const k = Math.min(1, dt * 6);
  c.x += (tx - c.x) * k; c.y += (ty - c.y) * k;
  let da = ta - c.a; da = Math.atan2(Math.sin(da), Math.cos(da)); c.a += da * Math.min(1, dt * 7);
  c.steerVis = Math.max(-1, Math.min(1, da * 2.5));
  c.vx = Math.cos(c.a) * c.cur; c.vy = Math.sin(c.a) * c.cur;
}

// ---------------------------------------------------------------- input
const keys = {};
addEventListener("keydown", e => {
  if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
  if (e.ctrlKey || e.altKey || e.metaKey) return; // Ctrl+F, Ctrl+P, Ctrl+L son del navegador
  keys[e.code] = true;
  if (e.repeat) return;                           // mantener apretado no repite la acción
  if (e.code === "KeyF" || e.code === "Enter") toggleCar();
  if (e.code === "KeyH") $ayuda.style.display = $ayuda.style.display === "none" ? "" : "none";
  if (e.code === "KeyC") setView((view + 1) % 3);
  if (e.code === "KeyM") toggleMapa();
  if (e.code === "KeyV") abrirStreetView();
});
addEventListener("keyup", e => keys[e.code] = false);
addEventListener("blur", () => { for (const k in keys) keys[k] = false; }); // Alt+Tab o V con una tecla apretada
// Street View real del lugar donde estás (abre Google Maps en otra pestaña)
function abrirStreetView() {
  const f = player.car || player, a = player.car ? player.car.a : player.a;
  const [lat0, lon0] = M.origin, kx = Math.cos(lat0 * Math.PI / 180) * 111320;
  const lat = (lat0 - f.y / 110540).toFixed(6), lon = (lon0 + f.x / kx).toFixed(6);
  const heading = ((a * 180 / Math.PI + 90) % 360 + 360) % 360 | 0; // 0 = norte
  window.open(`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lon}&heading=${heading}`, "_blank");
}
// cámaras: 0 = desde arriba (2D), 1 = tercera persona, 2 = primera persona (3D)
const VIEW_N = ["DESDE ARRIBA", "TERCERA PERSONA", "PRIMERA PERSONA"];
let view = 0, look = { yaw: 0, pitch: 0 };
function setView(v) {
  if (v > 0 && !window.VISTA3D) { flash("3D cargando…", "#ffd84a"); return; }
  view = v; flash(VIEW_N[v], "#ffd84a");
  cv.style.display = v ? "none" : "";
  try { if (window.VISTA3D) window.VISTA3D.show(v > 0); }
  catch (e) { console.error(e); view = 0; cv.style.display = ""; flash("ERROR 3D"); } // sin pantalla negra si build() falla
  look.pitch = 0;
}
addEventListener("mousemove", e => {
  if (view && document.pointerLockElement) { look.yaw += e.movementX * 0.0025; look.pitch = Math.max(-1.2, Math.min(1.2, look.pitch - e.movementY * 0.0025)); }
});
addEventListener("click", () => { if (view && !document.pointerLockElement) document.body.requestPointerLock?.()?.catch?.(() => {}); });
const K = (...c) => c.some(k => keys[k]);

function toggleCar() {
  if (player.car) {
    const c = player.car;
    if (Math.hypot(c.vx, c.vy) > 4) return;
    player.x = c.x + Math.sin(c.a) * 2.2; player.y = c.y - Math.cos(c.a) * 2.2;
    c.vx = c.vy = 0; c.parked = true; player.car = null; look.yaw = player.a = c.a; return;
  }
  let best = null, bd = 4.5;
  for (const c of cars) { if (c.dead) continue; const d = Math.hypot(c.x - player.x, c.y - player.y); if (d < bd) { bd = d; best = c; } }
  if (!best) return;
  if (best.npc) { // robo: el conductor sale arrancando
    peds.push({ x: best.x + Math.sin(best.a) * 2, y: best.y - Math.cos(best.a) * 2, a: 0, flee: 6, col: "#d9c26a" });
    best.npc = false; best.vx = Math.cos(best.a) * (best.cur || 0); best.vy = Math.sin(best.a) * (best.cur || 0);
    best.persigue = false; best.sirena = false; best.robado = true;
    flash("¡AUTO ROBADO!", "#ffd84a");
  }
  best.parked = false; player.car = best; look.yaw = best.a;
}

let msgT = 0;
function flash(t, col = "#ff4a3a") { $msg.textContent = t; $msg.style.color = col; $msg.style.opacity = 1; msgT = 2; }

// ---------------------------------------------------------------- viento austral
const wind = { a: 0.1, s: 8, t: 0 }; window.wind = wind;
function updateWind(dt) {
  wind.t += dt;
  const base = 9 + 6 * Math.sin(wind.t * 0.05);
  const gust = Math.max(0, Math.sin(wind.t * 0.7) * Math.sin(wind.t * 0.23)) * 14;
  wind.s = base + gust; wind.a = 0.15 * Math.sin(wind.t * 0.03); // desde el oeste, empuja al este
  if (!view && Math.random() < dt * (4 + wind.s * 0.5)) { // el polvo solo se dibuja en 2D
    const W2 = cv.width / 2 / Z, H2 = cv.height / 2 / Z;
    parts.push({ x: cam.x - W2 - 5, y: cam.y + (Math.random() * 2 - 1) * H2, life: 6, kind: "polvo" });
  }
}

// ---------------------------------------------------------------- física del jugador
function respawn(t) {
  flash(t);
  player.car = null; player.x = START.x; player.y = START.y;
  if (!cars.some(c => !c.npc && !c.dead && Math.hypot(c.x - START.x, c.y - START.y) < 60)) placeStartCar();
}
function updatePlayer(dt) {
  if (player.car) return updateDriving(player.car, dt);
  let mx = (K("KeyD", "ArrowRight") ? 1 : 0) - (K("KeyA", "ArrowLeft") ? 1 : 0);
  let my = (K("KeyS", "ArrowDown") ? 1 : 0) - (K("KeyW", "ArrowUp") ? 1 : 0);
  if (view) { // en 3D: W avanza hacia donde miras, A/D gira (o el mouse)
    look.yaw += mx * 2.6 * dt;
    player.a = look.yaw;
    const fwd = -my;
    mx = Math.cos(player.a) * fwd; my = Math.sin(player.a) * fwd;
    if (fwd) player.walk += dt * 9; 
    if (fwd < 0) { mx *= 0.5; my *= 0.5; }
  }
  const run = (K("ShiftLeft", "ShiftRight") ? 6.5 : 4) * (window.TIENDA && TIENDA.cafe > 0 ? 1.3 : 1);
  if (K("Space") && player.jz === 0 && !window.MENU_ABIERTO) { player.vz = 4.7; if (window.SND) SND.paso(); } // saltar
  player.vz -= 12.5 * dt; player.jz = Math.max(0, player.jz + player.vz * dt); if (player.jz === 0) player.vz = 0;
  const l = Math.hypot(mx, my);
  if (l && !view) { mx /= l; my /= l; player.a = Math.atan2(my, mx); player.walk += dt * run * 2.2; }
  const ws = l || wind.s > 19 ? wind.s * 0.04 : 0; // quieto, solo te mueven las ráfagas fuertes (antes te arrastraba hasta el mar)
  player.x += (mx * run + Math.cos(wind.a) * ws) * dt;
  player.y += (my * run + Math.sin(wind.a) * ws) * dt;
  const h = collideWorld(player.x, player.y, 0.45); if (h) { player.x += h[0]; player.y += h[1]; }
  for (const c of cars) { // no atravesar autos
    const dx = player.x - c.x, dy = player.y - c.y, d = Math.hypot(dx, dy);
    if (d < 1.8 && d > 0) { player.x = c.x + dx / d * 1.8; player.y = c.y + dy / d * 1.8; }
  }
  if (alAgua(player.x, player.y)) respawn("¡AL ESTRECHO!");
  else if (player.jz < 0.25) { const rv = enRio(player.x, player.y); if (rv) respawn("¡AL " + (rv.n || "RÍO").toUpperCase() + "!"); }
}
function updateDriving(c, dt) {
  if (c.dead) return;
  const thr = K("KeyW", "ArrowUp") ? 1 : 0, brk = K("KeyS", "ArrowDown") ? 1 : 0;
  const steer = (K("KeyD", "ArrowRight") ? 1 : 0) - (K("KeyA", "ArrowLeft") ? 1 : 0);
  const hb = K("Space");
  const fx = Math.cos(c.a), fy = Math.sin(c.a), sx = -fy, sy = fx;
  let vf = c.vx * fx + c.vy * fy, vs = c.vx * sx + c.vy * sy;
  const mot = (c.mod && c.mod.motor) || 0; // tuning: motor preparado (+12 % velocidad, +25 % aceleración por nivel)
  const MAX = 36 * (0.4 + 0.6 * Math.max(0, c.hp) / 100) * (1 + 0.12 * mot);
  if (thr) vf += (vf < 0 ? 18 : 10 * (1 + 0.25 * mot) * (1 - Math.max(0, vf) / MAX)) * dt;
  if (brk) vf -= (vf > 0.5 ? 16 : 6) * dt;
  if (brk && vf < -10) vf = -10;
  if (!thr && !brk) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 2.2 * dt);
  if (hb) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 7 * dt);
  const slope = (heightAt(c.x + fx * 2, c.y + fy * 2) - heightAt(c.x - fx * 2, c.y - fy * 2)) / 4;
  vf -= 9.8 * Math.max(-0.3, Math.min(0.3, slope)) * 0.7 * dt; c.slope = slope;
  c.steerVis = (c.steerVis || 0) + (steer - (c.steerVis || 0)) * Math.min(1, dt * 8);
  c.frenando = (brk && vf > 0.5) || hb;
  const grip = (hb ? 1.2 : 9) * (window.CLIMA ? CLIMA.grip : 1);
  vs *= Math.exp(-grip * dt);
  const turn = steer * Math.max(-1, Math.min(1, vf / 5)) * (2.3 - 1.0 * Math.min(1, Math.abs(vf) / MAX)) * (hb ? 1.4 : 1);
  c.av += (turn - c.av) * Math.min(1, dt * 10);
  c.a += c.av * dt;
  c.vx = fx * vf + sx * vs; c.vy = fy * vf + sy * vs;
  // viento lateral leve
  c.vx += Math.cos(wind.a) * wind.s * 0.012 * dt; c.vy += Math.sin(wind.a) * wind.s * 0.012 * dt;
  if (Math.abs(vs) > 4 && Math.abs(vf) > 6) parts.push({ x: c.x - fx * 1.8, y: c.y - fy * 1.8, life: 0.8, kind: "humo" });
  c.x += c.vx * dt; c.y += c.vy * dt;
  carCollide(c);
  look.yaw = c.a;
  if (alAgua(c.x, c.y)) { c.dead = true; c.sunk = true; respawn("¡AL ESTRECHO!"); }
  else { const rv = enRio(c.x, c.y); if (rv) { c.dead = true; c.sunk = true; respawn("¡AL " + (rv.n || "RÍO").toUpperCase() + "!"); } }
}
function carCollide(c) {
  const fx = Math.cos(c.a), fy = Math.sin(c.a);
  for (const o of [-1.35, 0, 1.35]) {
    const px = c.x + fx * o, py = c.y + fy * o;
    const h = collideWorld(px, py, 1.0);
    if (!h) continue;
    c.x += h[0]; c.y += h[1];
    const vn = c.vx * h[2] + c.vy * h[3];
    if (vn < 0) {
      c.vx -= h[2] * vn * 1.35; c.vy -= h[3] * vn * 1.35;
      c.vx *= 0.8; c.vy *= 0.8;
      if (-vn > 6) damage(c, (-vn - 6) * 3);
    }
  }
  for (const o of cars) {
    if (o === c || o.sunk) continue;
    const dx = c.x - o.x, dy = c.y - o.y, d = Math.hypot(dx, dy);
    if (d < 3.4 && d > 0.01) {
      const nx = dx / d, ny = dy / d, pen = 3.4 - d;
      c.x += nx * pen * 0.6; c.y += ny * pen * 0.6;
      o.x -= nx * pen * 0.4; o.y -= ny * pen * 0.4;
      const rv = (c.vx - o.vx) * nx + (c.vy - o.vy) * ny;
      if (rv < 0) {
        c.vx -= nx * rv * 0.8; c.vy -= ny * rv * 0.8;
        if (!o.npc) { o.vx += nx * rv * 0.6; o.vy += ny * rv * 0.6; }
        else o.stun = Math.max(o.stun || 0, 0.7); // el NPC queda donde lo empujaste (si no, volvía de golpe a su pista y parecía sin colisión)
        if (-rv > 5) { damage(c, -rv * 1.5); damage(o, -rv * 2.5); o.stun = 3; if (c === player.car && o.npc && window.CHOQUES) CHOQUES.choque(o, -rv); }
      }
    }
  }
}
function damage(c, n) {
  c.hp -= n;
  for (let i = 0; i < 4; i++) parts.push({ x: c.x, y: c.y, vx: (Math.random() - .5) * 8, vy: (Math.random() - .5) * 8, life: 0.4, kind: "chispa" });
  if (c.hp <= 0 && !c.dead) {
    c.dead = true; c.burn = 6; c.vx = c.vy = 0;
    c.npc = false; c.persigue = false; c.sirena = false; c.cur = 0; // un auto destruido ya no maneja (el tráfico repone otro)
    if (player.car === c) { player.car = null; player.x = c.x + 3; player.y = c.y; flash("¡AUTO DESTRUIDO!"); }
  }
}
function updateParked(c, dt) { // autos sueltos (estacionados o abandonados con inercia)
  if (c === player.car || c.npc) return;
  const k = Math.exp(-3 * dt); c.vx *= k; c.vy *= k;
  if (c.sunk) return;
  if (Math.abs(c.vx) + Math.abs(c.vy) > 0.05) {
    c.x += c.vx * dt; c.y += c.vy * dt; carCollide(c);
    if (alAgua(c.x, c.y) || enRio(c.x, c.y)) { c.dead = true; c.sunk = true; c.vx = c.vy = 0; } // empujado al agua: se hunde
  }
}

// ---------------------------------------------------------------- cámara y dibujo
const cam = { x: START.x, y: START.y };
let Z = 9;
let W2 = 0, H2 = 0;
function resize() { cv.width = innerWidth; cv.height = innerHeight; W2 = cv.width / 2; H2 = cv.height / 2; }
addEventListener("resize", resize); resize();
const SX = x => (x - cam.x) * Z + W2, SY = y => (y - cam.y) * Z + H2;
function pathPoly(p) { ctx.beginPath(); ctx.moveTo(SX(p[0][0]), SY(p[0][1])); for (let i = 1; i < p.length; i++) ctx.lineTo(SX(p[i][0]), SY(p[i][1])); }

const visR = [], visA = [], visB = [];
function drawWorld() {
  const vw = W2 / Z, vh = H2 / Z;
  const x0 = cam.x - vw - 20, x1 = cam.x + vw + 20, y0 = cam.y - vh - 20, y1 = cam.y + vh + 20;
  ctx.fillStyle = "#4b5a3d"; ctx.fillRect(0, 0, cv.width, cv.height);
  if (hillshade) { ctx.imageSmoothingEnabled = true; ctx.drawImage(hillshade, SX(DEM.x0 - DEM.step / 2), SY(DEM.y0 - DEM.step / 2), DEM.w * DEM.step * Z, DEM.h * DEM.step * Z); }
  // mar
  if (!(x1 < seaBB[0] || x0 > seaBB[2] || y1 < seaBB[1] || y0 > seaBB[3])) {
    pathPoly(M.sea); ctx.fillStyle = "#c8b88a"; ctx.fill(); ctx.lineWidth = 0;
    ctx.save(); ctx.clip();
    ctx.fillStyle = "#2b4f78"; ctx.fill();
    ctx.restore();
    pathPoly(M.sea); ctx.strokeStyle = "#d9cda4"; ctx.lineWidth = 2.5 * Z; ctx.stroke();
    // olas
    ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = Math.max(1, Z * 0.3);
    const t = performance.now() / 1000;
    for (let gx = Math.floor(x0 / 30) * 30; gx < x1; gx += 30) for (let gy = Math.floor(y0 / 18) * 18; gy < y1; gy += 18) {
      const ox = gx + ((gy / 18) % 2) * 15 + (t * 3) % 30;
      if (!inSeaFast(ox, gy)) continue;
      ctx.beginPath(); ctx.moveTo(SX(ox), SY(gy)); ctx.lineTo(SX(ox + 5), SY(gy)); ctx.stroke();
    }
  }
  // áreas
  gQuery(aGrid, aSt, x0, y0, x1, y1, visA);
  for (const i of visA) {
    const a = areas[i]; pathPoly(a.p); ctx.fillStyle = AREA_COL[a.k] || "#555"; ctx.fill();
    if (a.k === "pitch") { ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = Math.max(1, Z * 0.15); ctx.stroke(); }
  }
  for (const r of M.rivers) {
    if (r.u) continue; // entubado
    pathPolyline(r.p); ctx.lineCap = "butt"; ctx.lineJoin = "round";
    if (r.t === "canal") { // muros de hormigón + baranda verde
      ctx.strokeStyle = "#2f7a4a"; ctx.lineWidth = (r.w + 0.8) * Z; ctx.stroke();
      ctx.strokeStyle = "#5f5d57"; ctx.lineWidth = (r.w + 0.4) * Z; ctx.stroke();
    } else { ctx.strokeStyle = "#6a6a48"; ctx.lineWidth = (r.w + r.d * 1.8) * Z; ctx.stroke(); }
    ctx.strokeStyle = "#4a4a3a"; ctx.lineWidth = r.w * 0.9 * Z; ctx.stroke();
    ctx.strokeStyle = "rgba(110,110,85,.9)"; ctx.lineWidth = r.w * 0.6 * Z; ctx.stroke(); // agua
  }
  // calles: vereda, asfalto, demarcación
  gQuery(roadGrid, roadSt, x0, y0, x1, y1, visR);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const i of visR) { const r = roads[i]; if (!r.d) continue; pathPolyline(r.p); ctx.strokeStyle = "#8c8a83"; ctx.lineWidth = (r.w + 5) * Z; ctx.stroke(); }
  for (const i of visR) {
    const r = roads[i]; if (r.d) continue;
    pathPolyline(r.p); ctx.strokeStyle = r.k === "pier" ? "#7a6248" : r.k === "service" || r.k === "track" ? "#4a4a4f" : "#9b968a";
    ctx.lineWidth = (r.k === "pier" ? 7 : r.w) * Z; ctx.stroke();
  }
  for (const i of visR) { const r = roads[i]; if (!r.d) continue; pathPolyline(r.p); ctx.strokeStyle = "#3b3b40"; ctx.lineWidth = r.w * Z; ctx.stroke(); }
  if (Z > 2.5) {
    ctx.setLineDash([3 * Z, 4 * Z]); ctx.lineCap = "butt";
    for (const i of visR) {
      const r = roads[i]; if (!r.d || r.o) continue;
      pathPolyline(r.p);
      ctx.strokeStyle = r.w >= 11 ? "#d8b23a" : "rgba(230,230,230,.55)"; ctx.lineWidth = Math.max(1, 0.18 * Z); ctx.stroke();
    }
    ctx.setLineDash([]);
  }
}
function pathPolyline(p) { ctx.beginPath(); ctx.moveTo(SX(p[0][0]), SY(p[0][1])); for (let i = 1; i < p.length; i++) ctx.lineTo(SX(p[i][0]), SY(p[i][1])); }
// cache simple de puntos de mar para las olas
const seaCache = new Map();
function inSeaFast(x, y) { const k = (x | 0) + "," + (y | 0); let v = seaCache.get(k); if (v === undefined) { v = inSea(x, y); if (seaCache.size > 20000) seaCache.clear(); seaCache.set(k, v); } return v; }

function drawSignals() {
  const vw = W2 / Z + 20, vh = H2 / Z + 20;
  for (const sg of SIG) {
    if (Math.abs(sg.x - cam.x) > vw || Math.abs(sg.y - cam.y) > vh) continue;
    const sx = SX(sg.x), sy = SY(sg.y);
    if (sg.k === "C" && sg.a !== undefined) {
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(sg.a); ctx.scale(Z, Z);
      ctx.fillStyle = "rgba(240,240,240,.85)";
      for (let k = -sg.w / 2 + 0.3; k < sg.w / 2 - 0.3; k += 1) ctx.fillRect(-1.5, k, 3, 0.5);
      ctx.restore();
    } else if (sg.k === "S" && sg.poles) {
      const col = { g: "#3cff5a", y: "#ffd23c", r: "#ff3030" };
      for (const [px, py] of sg.poles) {
        const qx = SX(px), qy = SY(py);
        ctx.fillStyle = "#111"; ctx.fillRect(qx - 0.6 * Z, qy - 1.4 * Z, 1.2 * Z, 2.8 * Z);
        ctx.fillStyle = col[luz(sg, false)]; ctx.beginPath(); ctx.arc(qx, qy - 0.65 * Z, 0.45 * Z, 0, 7); ctx.fill();
        ctx.fillStyle = col[luz(sg, true)]; ctx.beginPath(); ctx.arc(qx, qy + 0.65 * Z, 0.45 * Z, 0, 7); ctx.fill();
      }
    } else if (sg.k === "P" && sg.poles) {
      const qx = SX(sg.poles[0][0]), qy = SY(sg.poles[0][1]);
      ctx.fillStyle = "#c81818"; ctx.beginPath();
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + Math.PI / 8; ctx.lineTo(qx + Math.cos(a) * 0.9 * Z, qy + Math.sin(a) * 0.9 * Z); }
      ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(1, Z * 0.12); ctx.stroke();
    }
  }
}
function drawCar(c) {
  ctx.save(); ctx.translate(SX(c.x), SY(c.y)); ctx.rotate(c.a); ctx.scale(Z, Z);
  const L = c.L, W = c.W;
  if (c.sunk) { ctx.restore(); return; } // hundido: ni sombra
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(-L / 2 + 0.3, -W / 2 + 0.4, L, W);
  if (c.mod && c.mod.neon && !c.dead) { ctx.globalAlpha = 0.55; ctx.fillStyle = c.mod.neon; ctx.fillRect(-L / 2 - 0.5, -W / 2 - 0.5, L + 1, W + 1); ctx.globalAlpha = 1; } // neón
  const vidrio = c.dead ? "#1a1a1a" : c.mod && c.mod.polar ? "#050506" : "#1d2630", vivo = !c.dead;
  const luces = () => { if (!vivo) return;
    ctx.fillStyle = "#fff6c8"; ctx.fillRect(L / 2 - 0.15, -W / 2 + 0.15, 0.15, 0.4); ctx.fillRect(L / 2 - 0.15, W / 2 - 0.55, 0.15, 0.4);
    ctx.fillStyle = "#c01818"; ctx.fillRect(-L / 2, -W / 2 + 0.15, 0.12, 0.4); ctx.fillRect(-L / 2, W / 2 - 0.55, 0.12, 0.4); };
  const baliza = (x, c1, c2) => { // barra de luces en el techo; parpadea con sirena o de noche
    const on = vivo && (c.sirena || (window.CLIMA && CLIMA.noche > 0.5)), f = on && (performance.now() / 220 | 0) % 2;
    ctx.fillStyle = "#1a1a1c"; ctx.fillRect(x - 0.2, -W / 2 + 0.28, 0.4, W - 0.56);
    ctx.fillStyle = !vivo ? "#333" : on && !f ? "#fff" : c1; ctx.fillRect(x - 0.15, -W / 2 + 0.33, 0.3, W / 2 - 0.4);
    ctx.fillStyle = !vivo ? "#333" : on && f ? "#fff" : c2; ctx.fillRect(x - 0.15, 0.07, 0.3, W / 2 - 0.4);
    if (on && c.sirena) { ctx.fillStyle = f ? "rgba(60,255,110,.22)" : "rgba(255,50,50,.22)"; ctx.beginPath(); ctx.arc(x, 0, 2.6, 0, 7); ctx.fill(); }
  };
  if (c.serv === "micro") { // bus Red: largo, rojo, franja blanca, escotillas en el techo
    ctx.fillStyle = vivo ? "#d8232a" : "#2a2724"; roundRect(-L / 2, -W / 2, L, W, 0.35); ctx.fill();
    if (vivo) { ctx.fillStyle = "#f4f4f2"; ctx.fillRect(-L / 2 + 0.5, -W / 2 + 0.16, L - 1.9, 0.3); ctx.fillRect(-L / 2 + 0.5, W / 2 - 0.46, L - 1.9, 0.3); }
    ctx.fillStyle = vidrio; ctx.fillRect(L / 2 - 1.15, -W / 2 + 0.2, 0.75, W - 0.4); ctx.fillRect(-L / 2 + 0.12, -W / 2 + 0.35, 0.3, W - 0.7);
    ctx.fillStyle = vivo ? "#b9bcc0" : "#222"; ctx.fillRect(-2.6, -0.4, 0.9, 0.8); ctx.fillRect(0.9, -0.4, 0.9, 0.8);
    ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.fillRect(-L / 2 + 0.6, -0.55, L - 2.1, 1.1);
    luces();
  } else if (c.serv === "carab") { // Carabineros: blanco, frente verde, baliza roja/verde
    ctx.fillStyle = vivo ? "#f4f4f2" : "#2a2724"; roundRect(-L / 2, -W / 2, L, W, 0.45); ctx.fill();
    if (vivo) { ctx.fillStyle = "#1f6b3a"; roundRect(L / 2 - 1.55, -W / 2, 1.55, W, 0.45); ctx.fill(); ctx.fillRect(L / 2 - 1.6, -W / 2, 0.5, W);
      ctx.fillRect(-L / 2 + 0.25, -W / 2, 2.2, 0.16); ctx.fillRect(-L / 2 + 0.25, W / 2 - 0.16, 2.2, 0.16); } // franja verde en los costados
    ctx.fillStyle = vidrio; ctx.fillRect(0.45, -W / 2 + 0.22, 0.75, W - 0.44); ctx.fillRect(-L / 2 + 0.55, -W / 2 + 0.25, 0.5, W - 0.5);
    baliza(-0.25, "#e02020", "#1fbf55"); luces();
  } else if (c.serv === "samu") { // ambulancia SAMU: furgón amarillo con chevrones azules y cruz
    ctx.fillStyle = vivo ? "#f5e400" : "#2a2724"; roundRect(-L / 2, -W / 2, L, W, 0.4); ctx.fill();
    if (vivo) { ctx.fillStyle = "#1f4fa8"; for (let k = 0; k < 3; k++) ctx.fillRect(-L / 2 + 0.2 + k * 0.42, -W / 2 + 0.15, 0.2, W - 0.3);
      ctx.fillStyle = "#f4f4f2"; ctx.fillRect(-1.3, -0.62, 1.6, 1.24); ctx.fillStyle = "#d8232a"; ctx.fillRect(-0.62, -0.16, 0.9, 0.32); ctx.fillRect(-0.33, -0.45, 0.32, 0.9); }
    ctx.fillStyle = vidrio; ctx.fillRect(L / 2 - 1.45, -W / 2 + 0.22, 0.7, W - 0.44);
    baliza(0.75, "#e02020", "#e02020"); luces();
  } else {
    ctx.fillStyle = c.dead ? "#2a2724" : c.col; roundRect(-L / 2, -W / 2, L, W, 0.45); ctx.fill();
    ctx.fillStyle = vidrio;
    ctx.fillRect(0.35, -W / 2 + 0.22, 0.9, W - 0.44);
    ctx.fillRect(-1.6, -W / 2 + 0.25, 0.55, W - 0.5);
    if (c.serv === "taxi" && vivo) { ctx.fillStyle = "#f2c81e"; ctx.fillRect(-1.05, -W / 2 + 0.2, 1.4, W - 0.4); ctx.fillStyle = "#111"; ctx.fillRect(-0.5, -0.3, 0.3, 0.6); } // techo amarillo + letrero
    else { ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(-1.05, -W / 2 + 0.25, 1.4, W - 0.5); } // techo
    if (c.colectivo && vivo) { // colectivo: negro con cartel de color (línea) en el techo
      ctx.fillStyle = COLEC_COL[(+c.colectivo || 0) % COLEC_COL.length]; ctx.fillRect(-0.62, -0.62, 0.55, 1.24);
      ctx.fillStyle = "#fff"; ctx.fillRect(-0.44, -0.4, 0.19, 0.8);
    }
    luces();
  }
  ctx.restore();
}
const COLEC_COL = ["#e0218a", "#d8232a", "#f2c81e", "#2e8ad8", "#39b54a", "#f07a1c"]; // carteles de colectivo por línea
// kioscos (window.KIOSCOS = [[x, y], ...]; los llenan vista3d.js y ciudad_extra.js al construir el 3D)
function drawKioscos() {
  const K = window.KIOSCOS; if (!K || !K.length) return;
  const vw = W2 / Z + 4, vh = H2 / Z + 4;
  for (const [x, y] of K) {
    if (Math.abs(x - cam.x) > vw || Math.abs(y - cam.y) > vh) continue;
    const sx = SX(x), sy = SY(y), s = 1.25 * Z;
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fillRect(sx - s + 0.3 * Z, sy - s + 0.4 * Z, s * 2, s * 2);
    ctx.fillStyle = "#f1ead2"; ctx.fillRect(sx - s, sy - s, s * 2, s * 2);                 // alero claro
    ctx.fillStyle = "#1f4d3a"; ctx.fillRect(sx - s * 0.8, sy - s * 0.8, s * 1.6, s * 1.6); // techo verde botella
    ctx.fillStyle = "#e3b62b"; ctx.fillRect(sx - s * 0.8, sy - s * 0.12, s * 1.6, s * 0.24); // franja amarilla
  }
}
function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function drawPed(x, y, a, walk, col) {
  ctx.save(); ctx.translate(SX(x), SY(y)); ctx.rotate(a); ctx.scale(Z, Z);
  const s = Math.sin(walk) * 0.35;
  ctx.fillStyle = "#222"; ctx.fillRect(s - 0.1, -0.3, 0.3, 0.16); ctx.fillRect(-s - 0.1, 0.14, 0.3, 0.16);
  ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 0.28, 0.42, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#3a2a1c"; ctx.beginPath(); ctx.arc(0.05, 0, 0.2, 0, 7); ctx.fill();
  ctx.restore();
}

// árboles: sombra + copa elevada con perspectiva
const visT = [];
function drawTrees() {
  const vw = W2 / Z, vh = H2 / Z;
  gQuery(tGrid, tSt, cam.x - vw - 10, cam.y - vh - 10, cam.x + vw + 10, cam.y + vh + 10, visT);
  const HC = 60 + 500 / Z;
  for (const i of visT) {
    const [x, y, kind, s] = trees[i]; const r = (kind ? 1.3 : 2.6) * s * Z;
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.arc(SX(x) + 0.8 * Z, SY(y) + 1.2 * Z, r, 0, 7); ctx.fill();
  }
  for (const i of visT) {
    const [x, y, kind, s] = trees[i];
    const h = (kind ? 9 : 6) * s, k = HC / (HC - h);
    const sx = W2 + (SX(x) - W2) * k, sy = H2 + (SY(y) - H2) * k, r = (kind ? 1.3 : 2.6) * s * Z * k;
    ctx.fillStyle = kind ? "#2a4a2c" : "#3d6b33"; ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.fill();
    ctx.fillStyle = kind ? "#365c37" : "#548a44"; ctx.beginPath(); ctx.arc(sx - r * 0.25, sy - r * 0.25, r * 0.55, 0, 7); ctx.fill();
  }
}
// íconos y nombres de lugares
const visP = [];
function drawPOIs() {
  const vw = W2 / Z, vh = H2 / Z;
  gQuery(pGrid, pSt, cam.x - vw, cam.y - vh, cam.x + vw, cam.y + vh, visP);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const near = !player.car;
  for (const i of visP) {
    const p = pois[i];
    if (!near && !POI_TOP.has(p.c)) continue;
    if (p.c === "comida" || p.c === "hotel") { if (Z < 9) continue; }
    const sx = SX(p.x), sy = SY(p.y), big = POI_TOP.has(p.c);
    ctx.font = `${big ? 26 : 18}px "Segoe UI Emoji",sans-serif`;
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.beginPath(); ctx.arc(sx, sy, big ? 19 : 14, 0, 7); ctx.fill();
    ctx.fillText(POI_ICON[p.c] || "•", sx, sy + 1);
    ctx.font = `bold ${big ? 14 : 12}px Arial`;
    ctx.lineWidth = 3; ctx.strokeStyle = "#000"; ctx.strokeText(p.n, sx, sy + (big ? 30 : 24));
    ctx.fillStyle = big ? "#ffd84a" : "#fff"; ctx.fillText(p.n, sx, sy + (big ? 30 : 24));
  }
  ctx.textAlign = "start"; ctx.textBaseline = "alphabetic";
}

// edificios con perspectiva desde arriba
function drawBuildings() {
  const vw = W2 / Z, vh = H2 / Z, m = 40;
  gQuery(bGrid, bSt, cam.x - vw - m, cam.y - vh - m, cam.x + vw + m, cam.y + vh + m, visB);
  const HC = 60 + 500 / Z;
  visB.sort((i, j) => ((blds[j].cx - cam.x) ** 2 + (blds[j].cy - cam.y) ** 2) - ((blds[i].cx - cam.x) ** 2 + (blds[i].cy - cam.y) ** 2));
  const rx = [], ry = [];
  for (const i of visB) {
    const b = blds[i], p = b.p, n = p.length, k = HC / (HC - Math.min(b.h, HC * 0.6));
    for (let v = 0; v < n; v++) { rx[v] = W2 + (SX(p[v][0]) - W2) * k; ry[v] = H2 + (SY(p[v][1]) - H2) * k; }
    // muros
    for (let v = 0; v < n; v++) {
      const w = (v + 1) % n;
      let ex = p[w][0] - p[v][0], ey = p[w][1] - p[v][1]; const el = Math.hypot(ex, ey) || 1;
      let nx = ey / el, ny = -ex / el; if (b.ccw) { nx = -nx; ny = -ny; }
      // sólo muros que miran hacia afuera del centro de la cámara se ven
      const mx = (p[v][0] + p[w][0]) / 2 - cam.x, my = (p[v][1] + p[w][1]) / 2 - cam.y;
      if (nx * mx + ny * my < 0) continue;
      const sh = Math.max(0, Math.min(10, Math.round(5 + 5 * (nx * LIGHT[0] + ny * LIGHT[1]))));
      ctx.fillStyle = SHADES[b.w ?? b.c][Math.max(0, sh)];
      ctx.beginPath(); ctx.moveTo(SX(p[v][0]), SY(p[v][1])); ctx.lineTo(SX(p[w][0]), SY(p[w][1]));
      ctx.lineTo(rx[w], ry[w]); ctx.lineTo(rx[v], ry[v]); ctx.closePath(); ctx.fill();
    }
    // techo
    ctx.beginPath(); ctx.moveTo(rx[0], ry[0]); for (let v = 1; v < n; v++) ctx.lineTo(rx[v], ry[v]); ctx.closePath();
    ctx.fillStyle = ROOF_S[b.c]; ctx.fill();
    if (b.x && n === 4) { // casa: techo a dos aguas
      const ax = (rx[0] + rx[3]) / 2, ay = (ry[0] + ry[3]) / 2, bx = (rx[1] + rx[2]) / 2, by = (ry[1] + ry[2]) / 2;
      ctx.beginPath(); ctx.moveTo(rx[0], ry[0]); ctx.lineTo(rx[1], ry[1]); ctx.lineTo(bx, by); ctx.lineTo(ax, ay); ctx.closePath();
      ctx.fillStyle = ROOF_L[b.c]; ctx.fill();
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.lineWidth = Math.max(1, Z * 0.15); ctx.stroke();
    } else {
      ctx.strokeStyle = "rgba(0,0,0,.3)"; ctx.lineWidth = Math.max(1, Z * 0.25); ctx.stroke();
    }
  }
}

function drawParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.life -= dt;
    if (p.life <= 0) { parts.splice(i, 1); continue; }
    if (p.kind === "polvo") {
      p.x += Math.cos(wind.a) * wind.s * 2.2 * dt; p.y += (Math.sin(wind.a) * wind.s + Math.sin(p.life * 3) * 3) * dt;
      ctx.fillStyle = "rgba(220,210,180,.5)"; ctx.fillRect(SX(p.x), SY(p.y), Math.max(2, Z * 0.6), Math.max(1, Z * 0.15));
    } else if (p.kind === "humo") {
      p.x += Math.cos(wind.a) * wind.s * 0.3 * dt; p.y += Math.sin(wind.a) * wind.s * 0.3 * dt;
      ctx.fillStyle = `rgba(200,200,200,${p.life * 0.4})`; ctx.beginPath(); ctx.arc(SX(p.x), SY(p.y), Z * (1.8 - p.life), 0, 7); ctx.fill();
    } else if (p.kind === "fuego") {
      p.x += Math.cos(wind.a) * wind.s * 0.4 * dt; p.y += Math.sin(wind.a) * wind.s * 0.4 * dt;
      ctx.fillStyle = p.life > 0.5 ? `rgba(255,${120 + p.life * 100 | 0},30,.8)` : `rgba(60,60,60,${p.life})`;
      ctx.beginPath(); ctx.arc(SX(p.x), SY(p.y), Z * (1.4 - p.life * 0.6), 0, 7); ctx.fill();
    } else if (p.kind === "chispa") {
      p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.fillStyle = "#ffd84a"; ctx.fillRect(SX(p.x), SY(p.y), 3, 3);
    }
  }
}

// ---------------------------------------------------------------- HUD
let streetT = 0, lastStreet = "", lastBarrio = null, miniT = 0;
const tmpR = [];
function currentStreet(x, y) {
  gQuery(roadGrid, roadSt, x - 25, y - 25, x + 25, y + 25, tmpR);
  let best = "", bd = 25 * 25;
  for (const i of tmpR) {
    const r = roads[i]; if (!r.n) continue;
    for (let v = 1; v < r.p.length; v++) {
      const [qx, qy] = nearestOnSeg(x, y, r.p[v - 1][0], r.p[v - 1][1], r.p[v][0], r.p[v][1]);
      const d = (qx - x) ** 2 + (qy - y) ** 2; if (d < bd) { bd = d; best = r.n; }
    }
  }
  return best;
}
function drawMini(px, py, pa) {
  const S = 0.14, R = 110;
  mctx.fillStyle = "#4b5a3d"; mctx.fillRect(0, 0, 220, 220);
  const mx = x => (x - px) * S + R, my = y => (y - py) * S + R;
  mctx.beginPath(); M.sea.forEach(([x, y], i) => i ? mctx.lineTo(mx(x), my(y)) : mctx.moveTo(mx(x), my(y)));
  mctx.fillStyle = "#2b4f78"; mctx.fill();
  const out = [], r = R / S;
  gQuery(roadGrid, roadSt, px - r, py - r, px + r, py + r, out);
  mctx.lineCap = "round";
  for (const i of out) {
    const rd = roads[i]; if (!rd.d) continue;
    mctx.beginPath(); rd.p.forEach(([x, y], j) => j ? mctx.lineTo(mx(x), my(y)) : mctx.moveTo(mx(x), my(y)));
    mctx.strokeStyle = rd.w >= 11 ? "#e0c060" : "#bbb"; mctx.lineWidth = rd.w >= 11 ? 2.5 : 1.2; mctx.stroke();
  }
  const pf = (performance.now() / 250 | 0) % 2;
  for (const c of cars) if (c.npc) {
    if (c.persigue) { mctx.fillStyle = pf ? "#4a8dff" : "#ff3b3b"; mctx.fillRect(mx(c.x) - 3, my(c.y) - 3, 6, 6); } // patrulla persiguiendo
    else { mctx.fillStyle = "#ff3b3b"; mctx.fillRect(mx(c.x) - 1, my(c.y) - 1, 2, 2); }
  }
  mctx.save(); mctx.translate(R, R); mctx.rotate(pa);
  mctx.beginPath(); mctx.moveTo(8, 0); mctx.lineTo(-5, -5); mctx.lineTo(-2, 0); mctx.lineTo(-5, 5); mctx.closePath();
  mctx.fillStyle = "#fff"; mctx.fill(); mctx.strokeStyle = "#000"; mctx.stroke(); mctx.restore();
  mctx.fillStyle = "#fff"; mctx.font = "bold 12px Arial"; mctx.fillText("N", R - 4, 14);
  if (window.VIDA) VIDA.mini(px, py);
}

// ---------------------------------------------------------------- mapa completo (M)
let mapaOn = false, mapaBase = null, mapaS = 0;
const $mapa = document.getElementById("mapa"), mpx = $mapa.getContext("2d");
function toggleMapa() {
  mapaOn = !mapaOn; $mapa.style.display = mapaOn ? "block" : "none";
  if (mapaOn && !mapaBase) buildMapaBase();
}
function buildMapaBase() {
  const S = 0.32; mapaS = S;
  const w = Math.ceil((BX1 - BX0) * S), h = Math.ceil((BY1 - BY0) * S);
  mapaBase = document.createElement("canvas"); mapaBase.width = w; mapaBase.height = h;
  const c = mapaBase.getContext("2d");
  const X = x => (x - BX0) * S, Y = y => (y - BY0) * S;
  c.fillStyle = "#4b5a3d"; c.fillRect(0, 0, w, h);
  const poly = p => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))); };
  poly(M.sea); c.fillStyle = "#2b4f78"; c.fill();
  for (const a of areas) { poly(a.p); c.fillStyle = AREA_COL[a.k] || "#555"; c.fill(); }
  c.fillStyle = "rgba(200,120,100,.55)";
  for (const b of blds) { poly(b.p); c.fillStyle = b.x ? "rgba(190,90,75,.6)" : "rgba(235,225,205,.85)"; c.fill(); }
  c.lineCap = "round"; c.lineJoin = "round";
  for (const r of roads) { if (!r.d) continue; poly(r.p); c.strokeStyle = r.w >= 11 ? "#e0c060" : "#cfcfcf"; c.lineWidth = Math.max(1, r.w * S * (r.w >= 11 ? 1.6 : 1)); c.stroke(); }
}
function drawMapa() {
  const W = innerWidth, H = innerHeight;
  if ($mapa.width !== W) { $mapa.width = W; $mapa.height = H; }
  const sc = Math.min(W / mapaBase.width, H / mapaBase.height) * 0.96;
  window.__mapaT = { ox: (W - mapaBase.width * sc) / 2, oy: (H - mapaBase.height * sc) / 2, k: mapaS * sc }; // para teletransportarse con clic (editor)
  const ox = (W - mapaBase.width * sc) / 2, oy = (H - mapaBase.height * sc) / 2;
  mpx.fillStyle = "#111"; mpx.fillRect(0, 0, W, H);
  mpx.drawImage(mapaBase, ox, oy, mapaBase.width * sc, mapaBase.height * sc);
  const X = x => ox + (x - BX0) * mapaS * sc, Y = y => oy + (y - BY0) * mapaS * sc;
  mpx.textAlign = "center"; mpx.textBaseline = "middle";
  // barrios principales
  mpx.font = "italic 11px Arial"; mpx.fillStyle = "rgba(255,255,255,.55)";
  const used = [];
  for (const b of barrios) {
    if (/Condominio|Loteo|Etapa|Poblaci|Portal|Valle .* \d/.test(b.n)) continue;
    const x = X(b.x), y = Y(b.y), w = mpx.measureText(b.n).width / 2 + 4;
    if (used.some(u => Math.abs(u[0] - x) < u[2] + w && Math.abs(u[1] - y) < 14)) continue;
    used.push([x, y, w]); mpx.fillText(b.n, x, y);
  }
  for (const p of pois) {
    if (!POI_TOP.has(p.c)) continue;
    mpx.font = '16px "Segoe UI Emoji",sans-serif'; mpx.fillText(POI_ICON[p.c], X(p.x), Y(p.y));
  }
  const f = player.car || player, a = player.car ? player.car.a : player.a;
  mpx.save(); mpx.translate(X(f.x), Y(f.y)); mpx.rotate(a);
  mpx.beginPath(); mpx.moveTo(14, 0); mpx.lineTo(-9, -9); mpx.lineTo(-4, 0); mpx.lineTo(-9, 9); mpx.closePath();
  mpx.fillStyle = "#ff3b3b"; mpx.fill(); mpx.strokeStyle = "#fff"; mpx.lineWidth = 2; mpx.stroke(); mpx.restore();
  mpx.font = "bold 22px Arial Black"; mpx.fillStyle = "#ffd84a"; mpx.textAlign = "left";
  mpx.fillText("PUNTA ARENAS — M para cerrar", 20, 30);
  mpx.textAlign = "start"; mpx.textBaseline = "alphabetic";
}

// ---------------------------------------------------------------- loop
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); // primero: una excepción en un frame no congela el juego para siempre
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (window.CASINO && CASINO.dentro) { CASINO.update(dt); if (window.VISTA3D) VISTA3D.render(dt); if (window.VIDA) VIDA.hudCasino && VIDA.hudCasino(); return; } // adentro del casino: la ciudad se pausa
  updateWind(dt); simT += dt;
  updatePlayer(dt);
  const focus = player.car || player;
  for (const c of cars) {
    if (c.npc && !c.dead) updateNPC(c, dt, focus); else updateParked(c, dt);
    if (c.dead && c.burn > 0) { c.burn -= dt; if (Math.random() < 0.6) parts.push({ x: c.x + (Math.random() - .5) * 2, y: c.y + (Math.random() - .5) * 2, life: 1, kind: "fuego" }); }
    else if (!c.dead && c.hp < 35 && Math.random() < 0.3) parts.push({ x: c.x, y: c.y, life: 1, kind: "humo" });
  }
  if (window.VIDA) VIDA.update(dt);
  // gestionar tráfico
  for (let i = cars.length - 1; i >= 0; i--) {
    const c = cars[i];
    if (c === player.car) continue;
    const d = Math.hypot(c.x - focus.x, c.y - focus.y);
    if ((c.npc && d > 600) || (c.sunk && d > 50) || (c.dead && d > 400)) cars.splice(i, 1);
  }
  if (cars.filter(c => c.npc).length < NPC_MAX) spawnNPC(focus);
  // peatones que huyen
  for (let i = peds.length - 1; i >= 0; i--) {
    const p = peds[i]; p.flee -= dt; if (p.flee <= 0) { peds.splice(i, 1); continue; }
    const dx = p.x - focus.x, dy = p.y - focus.y, d = Math.hypot(dx, dy) || 1;
    p.a = Math.atan2(dy, dx); p.x += dx / d * 6 * dt; p.y += dy / d * 6 * dt; p.walk = (p.walk || 0) + dt * 14;
    const h = collideWorld(p.x, p.y, 0.45); if (h) { p.x += h[0]; p.y += h[1]; }
  }

  // cámara
  const spd = player.car ? Math.hypot(player.car.vx, player.car.vy) : 0;
  const SC = Math.min(cv.width, cv.height) / 800; // escala según pantalla
  const zt = (player.car ? 9 - Math.min(4.5, spd * 0.14) : 12) * SC;
  Z += (zt - Z) * Math.min(1, dt * 1.5);
  const vx = player.car ? player.car.vx : 0, vy = player.car ? player.car.vy : 0;
  cam.x += (focus.x + vx * 0.9 - cam.x) * Math.min(1, dt * 4);
  cam.y += (focus.y + vy * 0.9 - cam.y) * Math.min(1, dt * 4);

  if (view && window.VISTA3D) { for (let i = parts.length - 1; i >= 0; i--) { parts[i].life -= dt; if (parts[i].life <= 0) parts.splice(i, 1); } window.VISTA3D.render(dt); }
  else {
  drawWorld();
  drawTrees();
  drawSignals();
  drawKioscos();
  for (const c of cars) drawCar(c);
  if (window.VIDA) VIDA.draw2D();
  for (const p of peds) drawPed(p.x, p.y, p.a, p.walk, p.col);
  if (!player.car) drawPed(player.x, player.y, player.a, player.walk, "#3b7bd8");
  drawBuildings();
  drawParts(dt);
  drawPOIs();
  }
  if (mapaOn) drawMapa();

  // HUD
  streetT -= dt;
  if (streetT <= 0) {
    streetT = 0.5;
    const s = currentStreet(focus.x, focus.y);
    const bz = currentBarrio(focus.x, focus.y);
    if ((s && s !== lastStreet) || bz !== lastBarrio) {
      if (s) lastStreet = s; lastBarrio = bz;
      $calle.innerHTML = lastStreet.toUpperCase() + (bz ? `<div style="font-size:16px;color:#fff">${bz}</div>` : "");
    }
  }
  miniT -= dt;
  if (miniT <= 0) { miniT = 0.1; drawMini(focus.x, focus.y, player.car ? player.car.a : player.a); }
  const kmh = Math.round(spd * 3.6);
  $hud.innerHTML = (window.VIDA ? VIDA.hud() : "") + (player.car ? `<span class="v">${kmh}</span> km/h<br>Auto: ${Math.max(0, Math.round(player.car.hp))}%<br>` : "A pie<br>")
    + `Viento: ${Math.round(wind.s * 3.6)} km/h ${wind.s > 15 ? "⚠ ráfagas" : ""}<br>Altura: ${Math.round(heightAt(focus.x, focus.y))} m`
    + (player.car && Math.abs(player.car.slope || 0) > 0.03 ? ` · ${player.car.slope > 0 ? "subida" : "bajada"} ${Math.round(Math.abs(player.car.slope) * 100)}%` : "");
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $msg.style.opacity = 0; }
}

placeStartCar();
for (let i = 0; i < 6; i++) { // algunos estacionados cerca de la plaza
  const n = nearestNode(START.x + (Math.random() - .5) * 300, START.y + (Math.random() - .5) * 300);
  if (n < 0) continue; const nb = OUT[n][0];
  const a = Math.atan2(GN[nb][1] - GN[n][1], GN[nb][0] - GN[n][0]);
  const c = newCar(GN[n][0] - Math.sin(a) * 3.2 + Math.cos(a) * 8, GN[n][1] + Math.cos(a) * 3.2 + Math.sin(a) * 8, a); c.parked = true; cars.push(c);
}
for (let i = 0; i < NPC_MAX; i++) spawnNPC(player);
document.getElementById("carga").remove();
flash("PUNTA ARENAS", "#ffd84a");
setTimeout(() => { $ayuda.style.display = "none"; }, 20000); // la H la vuelve a mostrar
requestAnimationFrame(frame);
