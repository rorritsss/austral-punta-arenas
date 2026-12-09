// Choques con reacción: si chocas fuerte a un auto, el conductor se baja, camina hacia ti y te reclama a gritos
// ("te voy a funar..."). Si te vas, te grita la patente. Después vuelve a su auto y sigue. Usa el estado "reclama"
// de los peatones (vida.js lo deriva aquí) y la animación de brazos de vista3d.js.
"use strict";
(() => {
  const pick = (a) => a[Math.random() * a.length | 0];
  const NORMAL = ["¡Oye! ¿¡Estás ciego!? ¡Mira cómo me dejaste el auto!", "¡Te voy a funar en el grupo de Facebook de Punta Arenas!",
    "¡Vas a salir en el matinal, te voy a funar en la tele!", "¿Y el seguro? ¿Tenís seguro o no tenís?", "¡Más encima con el viento que hay, irresponsable!",
    "¡Voy a llamar a los pacos!", "¡Esto me lo pagai, ah! ¡Recién lo saqué de la mantención!", "¡Mi señora me va a matar!"];
  const FLAITE = ["¡Wena, loco! ¿¡Me chocaste la nave!?", "¡Te voy a funar en todos lados, perkin!", "¡¿Sabís cuánto me costó el alerón?!",
    "¡Bájate si erís tan choro!", "¡Te voy a subir a TikTok, vai a quedar como chaleco de mono!"];
  const SEÑORA = ["¡Ay, por Dios! ¡Casi me mata este joven!", "¡Le voy a contar a todo el grupo de la junta de vecinos!", "¡Lo voy a funar en Facebook, va a ver!"];
  const huida = (c) => `¡Anoté tu patente, ah! ¡${c && c.patente ? c.patente : "te vi la cara"}! ¡Te voy a funar igual!`;

  function choque(o, v) {
    if (window.EVENTO && v > 7) EVENTO("choque", o.x, o.y);
    if (o.reclamo || o.dead || o.serv === "micro" || o.serv === "samu" || v < 6) return;
    if (o.serv === "carab") { if (typeof buscado !== "undefined" && buscado < 5) { try { buscado = Math.min(5, buscado + 1); } catch (e) {} } sub("<b>Carabinero</b>: ¡Alto ahí! ¡Detenga el vehículo!", 3); return; }
    if (Math.random() < 0.15) { sub("<b>Conductor</b>: *toca la bocina como loco*", 2.5); return; }
    // se baja por la puerta del conductor (lado izquierdo)
    const lx = Math.cos(o.a + Math.PI / 2) * -1.6, ly = Math.sin(o.a + Math.PI / 2) * -1.6;
    const ropa = o.flaite && window.ropaFlaite ? ropaFlaite() : ropaNueva();
    const p = { x: o.x + lx, y: o.y + ly, a: o.a, ropa, estado: "reclama", fase: "baja", timer: 0.8, auto: o, walk: 0, spd: o.flaite ? 2.2 : 1.6,
      dialogo: o.flaite ? FLAITE.slice() : ropa.coat && Math.random() < 0.5 ? SEÑORA.slice() : NORMAL.slice(), quien: o.flaite ? "Flaite" : "Conductor", sinVereda: true };
    p.dialogo.sort(() => Math.random() - 0.5);
    gente.push(p); o.reclamo = p; o.stun = 60;
  }
  function peaton(p, dt) {
    const f = player.car || player, o = p.auto, dx = f.x - p.x, dy = f.y - p.y, d = Math.hypot(dx, dy);
    p.mov = false; p.gritando = false; p.timer -= dt;
    if (p.fase === "baja") { if (p.timer <= 0) p.fase = "va"; return; }
    if (p.fase === "va") {
      if (d > 30) { sub(`<b>${p.quien}</b>: ${huida(player.car)}`, 3.5); p.fase = "vuelve"; return; }
      if (d > 2.6) { p.a = Math.atan2(dy, dx); p.x += dx / d * p.spd * dt; p.y += dy / d * p.spd * dt; p.walk += dt * p.spd * 4.5; p.mov = true; }
      else { p.fase = "grita"; p.timer = 0; p.n = 0; }
      return;
    }
    if (p.fase === "grita") {
      p.a = Math.atan2(dy, dx); p.gritando = true;
      if (d > 12) { sub(`<b>${p.quien}</b>: ${huida(player.car)}`, 3.5); p.fase = "vuelve"; return; }
      if (p.timer <= 0) { if (p.n >= 3) { p.fase = "vuelve"; sub(`<b>${p.quien}</b>: ¡Tenga cuidado la próxima vez!`, 2.5); return; }
        sub(`<b>${p.quien}</b>: ${p.dialogo[p.n % p.dialogo.length]}`, 3); p.n++; p.timer = 3.2; }
      return;
    }
    if (p.fase === "vuelve") {
      if (!o || o.dead || !cars.includes(o)) { p.estado = "huye"; p.timer = 4; p.r = null; quitarPeaton(p); return; }
      const ex = o.x - p.x, ey = o.y - p.y, e = Math.hypot(ex, ey);
      if (e < 1.8) { quitarPeaton(p); o.reclamo = null; o.stun = 0.6; return; }
      p.a = Math.atan2(ey, ex); p.x += ex / e * p.spd * 1.3 * dt; p.y += ey / e * p.spd * 1.3 * dt; p.walk += dt * p.spd * 6; p.mov = true;
    }
  }
  // si al que reclamaba lo botaron o desapareció, el auto no queda detenido para siempre
  setInterval(() => { for (const c of cars) if (c.reclamo && (!gente.includes(c.reclamo) || c.reclamo.estado !== "reclama")) { c.reclamo = null; c.stun = 1; } }, 1000);
  window.CHOQUES = { choque, peaton };
})();
