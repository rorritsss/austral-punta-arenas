// MODO EDITOR (tecla O): apunta a algo, elimínalo (X) o escribe una nota para la IA (G).
// Las notas quedan en data/editor_pedidos.json (con coordenadas y enlace de Street View) y la IA las revisa y responde.
// Lo eliminado queda en game/ediciones.json y se aplica cada vez que carga el juego.
"use strict";
(() => {
  const API = "http://127.0.0.1:8766";
  let on = false, obj = null, pedidos = [], servidor = null;
  const $p = document.createElement("div");
  $p.style.cssText = "position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:7;display:none;background:#0d0f12ee;border:2px solid #4ab0ff;border-radius:10px;padding:10px 14px;font:14px/1.5 Arial;color:#fff;min-width:420px;max-width:60vw";
  const $mira = document.createElement("div");
  $mira.style.cssText = "position:fixed;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border:2px solid #4ab0ff;border-radius:50%;z-index:6;display:none;pointer-events:none;box-shadow:0 0 0 1px #000";
  const $in = document.createElement("div");
  $in.style.cssText = "position:fixed;left:50%;top:40%;transform:translateX(-50%);z-index:8;display:none;background:#0d0f12;border:2px solid #ffd84a;border-radius:10px;padding:14px;width:520px;font:14px Arial;color:#fff";
  $in.innerHTML = `<div style="margin-bottom:8px;color:#ffd84a;font-weight:bold">Nota para la IA sobre este lugar</div>
    <textarea rows="4" style="width:100%;box-sizing:border-box;font:14px Arial;background:#1b1f26;color:#fff;border:1px solid #444;border-radius:6px;padding:8px" placeholder="Ej: aquí no hay casa, es un estacionamiento · esta casa es de dos pisos y verde · falta el supermercado..."></textarea>
    <div style="margin-top:8px;color:#aaa">Enter = enviar · Esc = cancelar</div>`;
  document.body.append($p, $mira, $in);
  const $ta = $in.querySelector("textarea");
  // mientras se escribe, las teclas no llegan al juego
  for (const ev of ["keydown", "keyup", "keypress"]) $ta.addEventListener(ev, e => {
    e.stopPropagation();
    if (ev === "keydown" && e.key === "Escape") cerrarNota();
    if (ev === "keydown" && e.key === "Enter" && !e.shiftKey) { e.preventDefault(); enviarNota(); }
  });

  const tmp = [];
  function geo(x, z) { const [lat0, lon0] = M.origin, kx = Math.cos(lat0 * Math.PI / 180) * 111320; return [+(lat0 - z / 110540).toFixed(6), +(lon0 + x / kx).toFixed(6)]; }
  function edificioEn(x, z) { gQuery(bGrid, bSt, x, z, x, z, tmp); for (const i of tmp) { const b = blds[i]; if (b.p.length && x >= b.bb[0] && x <= b.bb[2] && z >= b.bb[1] && z <= b.bb[3] && pip(x, z, b.p)) return i; } return -1; }
  // qué está en la mira: en 3D se avanza por el rayo de la cámara; en 2D es el punto frente al jugador
  function apuntar() {
    let pt = null;
    if (view && window.VISTA3D && VISTA3D.rayo) {
      const r = VISTA3D.rayo();
      for (let d = 1; d < 160; d += 0.6) { const x = r.o[0] + r.d[0] * d, y = r.o[1] + r.d[1] * d, z = r.o[2] + r.d[2] * d, h = heightAt(x, z);
        const i = edificioEn(x, z); if (i >= 0 && y < h + blds[i].h + 2.5) { pt = { x, z, i }; break; }
        if (y <= h) { pt = { x, z, i: -1 }; break; } }
    } else { const f = player.car || player, a = player.car ? player.car.a : player.a; const x = f.x + Math.cos(a) * 6, z = f.y + Math.sin(a) * 6; pt = { x, z, i: edificioEn(x, z) }; }
    if (!pt) return null;
    let arbol = -1; if (pt.i < 0) for (let k = 0; k < trees.length; k++) { const t = trees[k]; if (Math.abs(t[0] - pt.x) < 2.5 && Math.abs(t[1] - pt.z) < 2.5) { arbol = k; break; } }
    const b = pt.i >= 0 ? blds[pt.i] : null;
    return { ...pt, arbol, tipo: b ? (b.x ? "casa" : "edificio") : arbol >= 0 ? "árbol" : "suelo", nombre: b && b.n ? b.n : "", calle: currentStreet(pt.x, pt.z) || "", barrio: currentBarrio(pt.x, pt.z) || "" };
  }
  function pintar() {
    if (!on) return;
    obj = apuntar();
    const d = obj ? `<b style="color:#4ab0ff">${obj.tipo.toUpperCase()}</b>${obj.nombre ? " · " + obj.nombre : ""} · ${obj.calle || "sin calle"}${obj.barrio ? " · " + obj.barrio : ""} <span style="color:#888">(${obj.x | 0}, ${obj.z | 0})</span>` : "Nada en la mira";
    const pend = pedidos.filter(p => p.estado === "pendiente").length, ult = pedidos.filter(p => p.respuesta).slice(-2);
    $p.innerHTML = `<div style="color:#4ab0ff;font-weight:bold">MODO EDITOR <span style="color:#888;font-weight:normal">· O para salir</span></div>
      <div>En la mira: ${d}</div>
      <div style="color:#ccc"><b>X</b> eliminar · <b>G</b> nota para la IA · <b>V</b> Street View · <b>Z</b> deshacer<br><b>J</b> teletransportarse a la mira · <b>M</b> + clic en el mapa = ir a ese lugar</div>
      <div style="color:${servidor === false ? "#ff6a5a" : "#9fe07a"}">${servidor === false ? "⚠ Servidor del editor apagado: abre el juego con abrir.bat" : `Notas enviadas: ${pedidos.length} · pendientes: ${pend}`}</div>` +
      ult.map(p => `<div style="margin-top:4px;border-left:3px solid #ffd84a;padding-left:8px;color:#ddd"><span style="color:#888">#${p.id} ${p.estado}:</span> ${p.respuesta}</div>`).join("");
  }
  async function api(ruta, cuerpo) {
    try { const r = await fetch(API + ruta, cuerpo ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) } : undefined); servidor = true; return await r.json(); }
    catch (e) { servidor = false; return null; }
  }
  async function refrescar() { const L = await api("/pedidos"); if (L) pedidos = L; }
  function borrarLocal(x, z, tipo) { // aplica un eliminado en el juego (choques y vista 2D al tiro; en 3D al reconstruir)
    if (tipo === "árbol") { for (const t of trees) if (Math.abs(t[0] - x) < 2.6 && Math.abs(t[1] - z) < 2.6) { t[0] = 1e7; } return; }
    const i = edificioEn(x, z); if (i < 0) return;
    blds[i].p = []; blds[i].h = 0; M.buildings[i].__borrado = true;
  }
  async function eliminar() {
    if (!obj || (obj.i < 0 && obj.arbol < 0)) { flash("NADA QUE ELIMINAR", "#ffd84a"); return; }
    const d = { tipo: obj.tipo, x: +obj.x.toFixed(1), z: +obj.z.toFixed(1), nota: obj.nombre || obj.calle };
    borrarLocal(d.x, d.z, d.tipo);
    const r = await api("/borrar", d);
    flash(r ? "ELIMINADO" : "ELIMINADO (SIN GUARDAR)", r ? "#9fe07a" : "#ff6a5a");
    sub(view ? "Eliminado. En la vista 3D desaparece al recargar (F5); los choques ya no cuentan." : "Eliminado.", 4);
  }
  function abrirNota() { if (!obj) return; if (document.pointerLockElement) document.exitPointerLock(); $in.style.display = "block"; $ta.value = ""; setTimeout(() => $ta.focus(), 30); $in._obj = obj; }
  function cerrarNota() { $in.style.display = "none"; $ta.blur(); }
  async function enviarNota() {
    const t = $ta.value.trim(), o = $in._obj; cerrarNota(); if (!t || !o) return;
    const [lat, lon] = geo(o.x, o.z), f = player.car || player, rumbo = ((Math.atan2(o.z - f.y, o.x - f.x) * 180 / Math.PI + 90) % 360 + 360) % 360 | 0;
    const [plat, plon] = geo(f.x, f.y);
    const r = await api("/pedido", { texto: t, x: +o.x.toFixed(1), z: +o.z.toFixed(1), lat, lon, rumbo, calle: o.calle, barrio: o.barrio, objeto: o.tipo + (o.nombre ? " " + o.nombre : ""),
      streetview: `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${plat},${plon}&heading=${rumbo}` });
    flash(r ? "NOTA ENVIADA A LA IA" : "NO SE PUDO ENVIAR", r ? "#9fe07a" : "#ff6a5a"); refrescar();
  }
  addEventListener("keydown", e => {
    if (e.code === "KeyO") { on = !on; $p.style.display = on ? "block" : "none"; $mira.style.display = on ? "block" : "none"; if (on) { refrescar(); flash("MODO EDITOR", "#4ab0ff"); } else cerrarNota(); }
    if (!on || $in.style.display === "block") return;
    if (e.code === "KeyX") eliminar();
    if (e.code === "KeyG") { e.preventDefault(); abrirNota(); }
    if (e.code === "KeyJ" && obj) teletransportar(obj.x, obj.z);
    if (e.code === "KeyZ") api("/deshacer", {}).then(r => flash(r ? "DESHECHO (recarga con F5)" : "SIN SERVIDOR", "#ffd84a"));
  });
  // teletransporte: J lleva al punto de la mira; con el mapa abierto (M), un clic lleva a ese lugar
  function teletransportar(x, z) {
    if (inSea(x, z) || edificioEn(x, z) >= 0) { const n = nearestNode(x, z, 600); if (n < 0) { flash("AHÍ NO SE PUEDE", "#ffd84a"); return; } x = GN[n][0]; z = GN[n][1]; }
    const c = player.car; if (c) { c.x = x; c.y = z; c.vx = c.vy = 0; } player.x = x; player.y = z; cam.x = x; cam.y = z;
    flash("TELETRANSPORTE", "#4ab0ff");
  }
  document.getElementById("mapa").addEventListener("mousedown", e => {
    if (!on || !window.__mapaT) return; e.stopPropagation();
    const t = window.__mapaT; teletransportar(BX0 + (e.clientX - t.ox) / t.k, BY0 + (e.clientY - t.oy) / t.k); toggleMapa();
  });
  setInterval(pintar, 150); setInterval(() => { if (on) refrescar(); }, 8000);
  // al cargar: aplicar lo ya eliminado
  fetch("ediciones.json?" + Date.now()).then(r => r.json()).then(E => { for (const b of E.borrados || []) borrarLocal(b.x, b.z, b.tipo);
    for (const z of E.sin_arboles || []) for (const t of trees) if (Math.hypot(t[0] - z.x, t[1] - z.z) < z.r) t[0] = 1e7; }) // zonas sin árboles.catch(() => {});
})();
