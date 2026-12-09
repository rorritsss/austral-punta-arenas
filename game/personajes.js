// Personas con cuerpo y animaciones reales de Quaternius (CC0): Universal Base Characters (cuerpo base hombre/mujer) +
// Universal Animation Library (caminar, trotar, correr, golpe, sentarse, conversar...). El cuerpo viene sin ropa: la ropa
// se "pinta" en el shader según la zona del cuerpo en su pose de referencia (zapatos, pantalón, parka con mangas, bufanda,
// pelo/gorro) y se infla un poco hacia afuera para que parezca tela. Expone la misma interfaz que makeHuman de vista3d.js
// (userData.walk / reset / saludo / golpe / antebrazo) más userData.estado(nombre) y una actualización por frame.
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";

let T = null, listo = false, cuerpos = {}, clips = {};
const vivos = new Set();
export const personasListas = () => listo;

export function cargarPersonas(THREE) {
  T = THREE; const L = new GLTFLoader(), base = "modelos/q/";
  const carga = (u) => new Promise((ok, mal) => L.load(base + u, ok, undefined, mal));
  return Promise.all([carga("Superhero_Male_FullBody.gltf"), carga("Superhero_Female_FullBody.gltf"), carga("animaciones.glb")]).then(([h, m, a]) => {
    cuerpos = { h: h.scene, m: m.scene };
    for (const c of a.animations) clips[c.name] = c;
    // geometrías y materiales del modelo base son compartidos por todos los clones: que liberar() de vista3d no los borre
    for (const k in cuerpos) cuerpos[k].traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; o.geometry.userData.comp = true; for (const mt of [].concat(o.material)) { mt.userData.comp = true; if (mt.map) mt.map.userData.comp = true; } } });
    listo = true; return true;
  });
}

// --- material con la ropa pintada por zonas (coordenadas de la pose de referencia, en metros; alto H)
function materialRopa(o, H) {
  const C = (h, d) => new T.Color(h || d);
  // estampados para variar: parka lisa / acolchada (la típica de Punta Arenas) / cuadrillé / polar; pantalón liso / jeans / buzo
  const r = Math.random();
  const patPar = o.patron ?? (o.raya ? 0 : r < 0.42 ? 1 : r < 0.56 ? 2 : r < 0.66 ? 3 : 0);
  const jeans = !o.raya && Math.random() < 0.5;
  const pan = jeans ? ["#2d3e5c", "#3b4f73", "#25324a", "#4a5f86"][Math.random() * 4 | 0] : o.pants;
  const u = { cZap: { value: C(o.zapas, "#1b1b1b") }, cPan: { value: C(pan, "#2b3442") }, cPar: { value: C(o.jacket, "#2c4a7a") }, cPiel: { value: C(o.skin, "#d6a07c") },
    cPelo: { value: C(o.beanie || o.hair, "#2a1d14") }, cBuf: { value: C(o.scarf || o.jacket, "#2c4a7a") }, cRaya: { value: C(o.raya, "#ffffff") },
    cPat: { value: C(["#f2f2f2", "#111111", "#c8a23a", "#7a1c1c"][Math.random() * 4 | 0]) },
    fH: { value: H }, fCoat: { value: o.coat ? 1 : 0 }, fBuf: { value: o.scarf ? 1 : 0 }, fGorro: { value: o.beanie ? 1 : 0 }, fLargo: { value: o.largo ? 1 : 0 },
    fRaya: { value: o.raya ? 1 : 0 }, fMasc: { value: o.mascara ? 1 : 0 }, fPatPar: { value: patPar }, fJeans: { value: jeans ? 1 : 0 }, fHolgura: { value: o.flaite ? 0.9 : 1.0 } };
  const m = new T.MeshStandardMaterial({ roughness: 0.88, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    const fn = `
      uniform float fH, fCoat, fBuf, fGorro, fLargo, fRaya, fMasc, fPatPar, fJeans, fHolgura;
      float zonaDe(vec3 p) {
        float h = p.y / fH, ax = abs(p.x) / fH, z = 0.0; // 0 piel, 1 zapato, 2 pantalón, 3 parka, 4 pelo/gorro, 5 bufanda, 6 franja
        if (h < 0.065) z = 1.0;
        else if (h < 0.535) z = (fCoat > 0.5 && h > 0.40) ? 3.0 : 2.0;
        else if (ax < 0.385 && (h < 0.835 || (ax > 0.12 && h < 0.87) || (h < 0.85 && ax < 0.075 && p.z < 0.03))) z = 3.0; // hombros y parte de arriba de los brazos también
        if (fBuf > 0.5 && h > 0.79 && h < 0.85 && ax < 0.075) z = 5.0;
        if (h > (p.z > 0.02 ? 0.962 : 0.935) || (h > 0.875 && p.z < -0.03) || (fLargo > 0.5 && h > 0.80 && p.z < -0.02 && ax < 0.07)) z = 4.0;
        if (fMasc > 0.5 && h > 0.845 && h < 0.915 && p.z > 0.02) z = 5.0;
        if (fRaya > 0.5 && z == 2.0 && abs(abs(p.x) - 0.115 * fH / 1.81) < 0.012 && p.z < -0.02) z = 6.0;
        if (fRaya > 0.5 && z == 3.0 && ax > 0.13 && abs(p.y - 1.47 * fH / 1.81) < 0.012) z = 6.0;
        return z; }
      // ROPA HOLGADA: lleva cada punto de la tela al menos hasta una forma lisa (elipse del torso, cilindro de manga y
      // de pierna). Tapa la musculatura y que la piel se asome; devuelve también la normal lisa de la tela.
      vec3 holgar(vec3 p, float z, inout vec3 nrm) {
        float s = fH / 1.81, h = p.y / fH, ax = abs(p.x);
        if (z == 3.0 || z == 5.0 || (z == 2.0 && h > 0.47)) {
          if (ax < 0.20 * s || z == 2.0) { // torso / cadera: elipse
            float rx = (h > 0.74 ? 0.215 : h > 0.66 ? 0.195 : h > 0.58 ? 0.185 : 0.19) * s * fHolgura, rz = (h > 0.6 ? 0.152 : 0.138) * s * fHolgura;
            vec2 d = vec2(p.x, p.z + 0.02 * s); float q = length(d / vec2(rx, rz));
            if (q < 1.0 && q > 0.001) { p.xz = d / q - vec2(0.0, 0.02 * s); nrm = normalize(mix(nrm, normalize(vec3(p.x / (rx * rx), 0.0, (p.z + 0.02 * s) / (rz * rz))), 0.85)); }
          } else { // manga: cilindro a lo largo de X
            float t = clamp((ax - 0.2 * s) / (0.5 * s), 0.0, 1.0), r = mix(0.088, 0.064, t) * s * fHolgura;
            vec2 d = vec2(p.y - 1.435 * s, p.z + 0.07 * s); float q = length(d) / r;
            if (q < 1.0 && q > 0.001) { vec2 e = d / q; p.y = e.x + 1.435 * s; p.z = e.y - 0.07 * s; nrm = normalize(mix(nrm, vec3(0.0, d.x, d.y) / max(length(d), 1e-4), 0.85)); }
          }
        } else if (z == 2.0 || z == 6.0) { // pierna del pantalón: cilindro vertical
          float t = clamp((h - 0.07) / 0.40, 0.0, 1.0), r = mix(0.068, 0.1, t) * s * fHolgura, zc = mix(-0.085, -0.035, t) * s;
          vec2 c = vec2(sign(p.x) * 0.115 * s, zc), d = p.xz - c; float q = length(d) / r;
          if (q < 1.0 && q > 0.001) { p.xz = c + d / q; nrm = normalize(mix(nrm, vec3(d.x, 0.0, d.y) / max(length(d), 1e-4), 0.85)); }
        }
        return p; }`;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>
        varying vec3 vBind; ${fn}`)
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
        float zR = zonaDe(position); vec3 pRopa = position;
        if (zR >= 2.0) pRopa = holgar(position, zR, objectNormal);`)
      .replace("#include <begin_vertex>", `vec3 transformed = pRopa;
        { vBind = position; float inf = zR == 3.0 ? 0.012 : zR == 2.0 ? 0.006 : zR == 1.0 ? 0.012 : zR == 5.0 ? 0.02 : (zR == 4.0 && fGorro > 0.5) ? 0.018 : zR == 4.0 ? 0.006 : 0.0;
          transformed += objectNormal * inf; }`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform vec3 cZap, cPan, cPar, cPiel, cPelo, cBuf, cRaya, cPat; varying vec3 vBind; ${fn}
        float ruido(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        { float z = zonaDe(vBind); vec3 col = z == 1.0 ? cZap : z == 2.0 ? cPan : z == 3.0 ? cPar : z == 4.0 ? cPelo : z == 5.0 ? cBuf : z == 6.0 ? cRaya : cPiel;
          if (z == 3.0) {
            if (fPatPar == 1.0) col *= 0.78 + 0.22 * smoothstep(0.0, 0.35, abs(sin(vBind.y * 34.0)));                 // acolchada: franjas infladas
            else if (fPatPar == 2.0) { float a = step(0.5, fract(vBind.y * 9.0)), b = step(0.5, fract(vBind.x * 9.0 + vBind.z * 9.0)); // cuadrillé
              col = mix(col, cPat, 0.28 * (a + b)); col *= 1.0 - 0.15 * a * b; }
            else if (fPatPar == 3.0) col *= 0.9 + 0.1 * ruido(floor(vBind.xy * 220.0));                                    // polar
            if (abs(vBind.x) < 0.006 && vBind.z > 0.0) col *= 0.5;                                                          // cierre
          }
          if (z == 2.0 && fJeans > 0.5) { col *= 0.85 + 0.15 * ruido(floor(vBind.xy * 300.0 + vBind.z * 50.0));
            if (abs(abs(vBind.x) - 0.115 * fH / 1.81) < 0.004 && vBind.z > -0.02) col = mix(col, vec3(0.75, 0.55, 0.25), 0.6); } // costura
          if (z == 2.0 || z == 3.0) col *= 0.95 + 0.05 * sin(vBind.y * 90.0 + vBind.x * 40.0);
          diffuseColor.rgb = col; }`);
  };
  m.customProgramCacheKey = () => "ropaQ2";
  return m;
}

const cejas = {};
const cejaMat = (c) => cejas[c || "#2a1d14"] || (cejas[c || "#2a1d14"] = Object.assign(new T.MeshStandardMaterial({ color: c || "#2a1d14", roughness: 0.9 }), { userData: { comp: true } }));
export function crearPersona(o) {
  const mujer = o.mujer ?? (o.largo && Math.random() < 0.85);
  const raiz = new T.Group(), cuerpo = SkeletonUtils.clone(cuerpos[mujer ? "m" : "h"]);
  let H = 1.8;
  cuerpo.traverse(m => { if (m.isSkinnedMesh && m.geometry.attributes.position.count > 3000) { m.geometry.computeBoundingBox(); H = m.geometry.boundingBox.max.y; } });
  const mat = materialRopa(o, H);
  cuerpo.traverse(m => { if (!m.isMesh) return; if (m.geometry.attributes.position.count > 3000) m.material = mat; else if (/Eyebrow/i.test(m.name) || (m.geometry.attributes.position.count > 600 && m.geometry.attributes.position.count < 700)) m.visible = false; }); // cejas: eran una tarjeta con transparencia (sin su textura se veían como una franja negra)
  const esc = (o.alto || 1) * (mujer ? 1.0 : 0.97); cuerpo.scale.set(esc * 0.93 * (o.ancho || 1) ** 0.3, esc, esc * 0.95); // menos "superhéroe": más angosto
  cuerpo.rotation.y = Math.PI / 2; // el modelo mira hacia +z; en el juego "adelante" es +x
  raiz.add(cuerpo);
  const mixer = new T.AnimationMixer(cuerpo), acc = {};
  const act = (n) => acc[n] || (clips[n] && (acc[n] = mixer.clipAction(clips[n])));
  const LOOPS = { idle: "Idle_Loop", walk: "Walk_Loop", jog: "Jog_Fwd_Loop", sprint: "Sprint_Loop", talk: "Idle_Talking_Loop", sit: "Sitting_Idle_Loop", drive: "Driving_Loop" };
  let actual = null, quiere = "idle", velAnim = 1, golpeando = 0, fase = Math.random() * 10;
  const ir = (n, fade = 0.25) => { if (n === actual) return; const a = act(LOOPS[n]); if (!a) return; a.reset().play(); a.time = fase % a.getClip().duration; if (actual && act(LOOPS[actual])) act(LOOPS[actual]).crossFadeTo(a, fade, false); actual = n; };
  ir("idle", 0);
  let forzado = null;
  raiz.userData.walk = (ph, amt) => { quiere = amt <= 0.05 ? "idle" : amt < 1.25 ? "walk" : amt < 1.5 ? "jog" : "sprint"; velAnim = quiere === "walk" ? Math.max(0.6, Math.min(1.5, amt)) : 1; };
  raiz.userData.reset = () => { forzado = null; };
  raiz.userData.saludo = () => { forzado = "talk"; };
  raiz.userData.golpe = (t) => { if (t > 0.05 && golpeando <= 0) { const a = act(Math.random() < 0.5 ? "Punch_Jab" : "Punch_Cross"); if (a) { a.reset(); a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = false; a.weight = 1; a.fadeIn(0.05).play(); golpeando = a.getClip().duration * 0.9; setTimeout(() => a.fadeOut(0.15), golpeando * 1000); } } };
  raiz.userData.estado = (e) => { forzado = e === "sentado" ? "sit" : (e === "charla" || e === "llama" || e === "saluda") ? "talk" : e === "maneja" ? "drive" : forzado; };
  let mano = null; cuerpo.traverse(b => { if (b.isBone && b.name === "hand_r") mano = b; });
  raiz.userData.antebrazo = mano; raiz.userData.esQ = true;
  raiz.userData.tick = (dt, cerca) => {
    golpeando -= dt; if (!cerca) return;
    ir(forzado || quiere); const a = act(LOOPS[actual]); if (a) a.timeScale = velAnim;
    mixer.update(dt); fase += dt;
  };
  raiz.userData.liberar = () => { mat.dispose(); vivos.delete(raiz); mixer.stopAllAction(); };
  vivos.add(raiz);
  return raiz;
}
// avanza las animaciones de las personas cercanas a la cámara (las lejanas se quedan quietas: ahorro de CPU)
export function actualizarPersonas(dt, cam) {
  for (const r of vivos) { if (!r.parent) { vivos.delete(r); continue; } const d = r.visible ? Math.hypot(r.position.x - cam.x, r.position.z - cam.z) : 1e9; r.userData.tick(dt, d < 90); }
}
