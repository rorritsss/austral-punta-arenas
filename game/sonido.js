// Sonido procedural (Web Audio, sin archivos): motor, viento, mar, gaviotas, neumáticos, choques, bocina,
// pasos, tráfico, celular y caja registradora. K = silenciar. Se activa con la primera tecla/clic (regla del navegador).
"use strict";
(() => {
  const CLAVE_MUDO = (typeof LS === "string" ? LS : "austral_") + "mudo"; // LS: prefijo de vida.js (otro en la pestaña de pruebas)
  let A = null, master, mudo = localStorage.getItem(CLAVE_MUDO) === "1";
  const S = {};
  function ruido(seg = 2) { // buffer de ruido blanco en bucle
    const b = A.createBuffer(1, A.sampleRate * seg, A.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function fuenteRuido(buf) { const s = A.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; }
  function gain(v, dest = master) { const g = A.createGain(); g.gain.value = v; g.connect(dest); return g; }
  function iniciar() {
    if (A) { if (A.state === "suspended") A.resume(); return; }
    A = new (window.AudioContext || window.webkitAudioContext)();
    master = A.createGain(); master.gain.value = mudo ? 0 : 0.8; master.connect(A.destination);
    const nb = ruido(3);
    // --- motor: dos sierras desafinadas + filtro pasa bajos
    S.motorG = gain(0);
    S.motorF = A.createBiquadFilter(); S.motorF.type = "lowpass"; S.motorF.frequency.value = 600; S.motorF.connect(S.motorG);
    S.o1 = A.createOscillator(); S.o1.type = "sawtooth"; S.o1.connect(S.motorF); S.o1.start();
    S.o2 = A.createOscillator(); S.o2.type = "square"; S.o2.detune.value = 7; const g2 = A.createGain(); g2.gain.value = 0.35; S.o2.connect(g2); g2.connect(S.motorF); S.o2.start();
    // --- viento: ruido filtrado pasa banda con barrido lento
    S.vientoG = gain(0);
    S.vientoF = A.createBiquadFilter(); S.vientoF.type = "bandpass"; S.vientoF.Q.value = 0.7; S.vientoF.frequency.value = 500; S.vientoF.connect(S.vientoG);
    fuenteRuido(nb).connect(S.vientoF);
    // --- mar: ruido grave con oleaje (LFO en volumen)
    S.marG = gain(0);
    S.marF = A.createBiquadFilter(); S.marF.type = "lowpass"; S.marF.frequency.value = 420; S.marF.connect(S.marG);
    fuenteRuido(nb).connect(S.marF);
    // --- neumáticos: ruido agudo pasa banda
    S.rueG = gain(0);
    const rf = A.createBiquadFilter(); rf.type = "bandpass"; rf.frequency.value = 2400; rf.Q.value = 3; rf.connect(S.rueG);
    fuenteRuido(nb).connect(rf);
    // --- tráfico: zumbido grave de motores cercanos
    S.traG = gain(0);
    S.traO = A.createOscillator(); S.traO.type = "sawtooth"; S.traO.frequency.value = 55;
    const tf = A.createBiquadFilter(); tf.type = "lowpass"; tf.frequency.value = 260; S.traO.connect(tf); tf.connect(S.traG); S.traO.start();
    // --- lluvia: ruido agudo constante
    S.lluG = gain(0); const lf = A.createBiquadFilter(); lf.type = "highpass"; lf.frequency.value = 3200; lf.connect(S.lluG); fuenteRuido(nb).connect(lf);
    // --- sirena de Carabineros: tono que sube y baja (LFO sobre la frecuencia); el volumen depende de la distancia
    S.sirG = gain(0);
    const sf = A.createBiquadFilter(); sf.type = "lowpass"; sf.frequency.value = 2200; sf.connect(S.sirG);
    S.sirO = A.createOscillator(); S.sirO.type = "square"; S.sirO.frequency.value = 950; S.sirO.connect(sf); S.sirO.start();
    S.sirL = A.createOscillator(); S.sirL.type = "triangle"; S.sirL.frequency.value = 0.4;
    const sl = A.createGain(); sl.gain.value = 330; S.sirL.connect(sl); sl.connect(S.sirO.frequency); S.sirL.start();
    S.ruidoBuf = nb;
  }
  addEventListener("keydown", iniciar); addEventListener("mousedown", iniciar);
  // pestaña oculta: el juego se detiene (requestAnimationFrame), el audio también
  document.addEventListener("visibilitychange", () => { if (A) { if (document.hidden) A.suspend(); else A.resume(); } });

  // --- sonidos cortos
  function tono(f, dur, tipo = "sine", vol = 0.3, f2 = null, t0 = 0) {
    if (!A || mudo) return;
    const t = A.currentTime + t0, o = A.createOscillator(), g = A.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function golpeRuido(dur, vol, frec = 800, tipo = "lowpass") {
    if (!A || mudo) return;
    const s = A.createBufferSource(); s.buffer = S.ruidoBuf;
    const f = A.createBiquadFilter(); f.type = tipo; f.frequency.value = frec;
    const g = A.createGain(), t = A.currentTime;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  const SND = {
    choque(n) { golpeRuido(0.25 + Math.min(0.5, n / 60), Math.min(1, 0.25 + n / 40), 900); tono(90, 0.25, "square", Math.min(0.4, n / 60), 40); },
    explosion() { golpeRuido(1.4, 1, 300); tono(60, 1.2, "sawtooth", 0.5, 25); },
    bocina() { tono(415, 0.45, "square", 0.18); tono(520, 0.45, "square", 0.14); },
    caja() { tono(1318, 0.12, "triangle", 0.25); tono(1760, 0.25, "triangle", 0.25, null, 0.1); golpeRuido(0.15, 0.2, 5000, "highpass"); },
    cel() { tono(880, 0.08, "sine", 0.2); tono(1320, 0.1, "sine", 0.2, null, 0.09); },
    viaje() { tono(660, 0.12, "sine", 0.25); tono(990, 0.12, "sine", 0.25, null, 0.13); tono(1320, 0.2, "sine", 0.25, null, 0.26); },
    alarma() { for (let i = 0; i < 6; i++) tono(i % 2 ? 900 : 650, 0.22, "square", 0.08, null, i * 0.22); },
    paso() { golpeRuido(0.06, 0.08, 600); },
    golpe() { golpeRuido(0.12, 0.5, 400); tono(120, 0.12, "sine", 0.4, 60); },
    splash() { golpeRuido(1.2, 0.7, 1200); golpeRuido(0.6, 0.5, 300); },
    gaviota() { const f = 1400 + Math.random() * 600; tono(f, 0.25, "sawtooth", 0.035, f * 0.7); tono(f * 1.05, 0.3, "sawtooth", 0.03, f * 0.65, 0.3); },
    marcha() { tono(150, 0.08, "sine", 0.12, 90); },
    sirena: () => sirV, // volumen actual de la sirena (0 = no se oye), para depurar
    _ctx: () => A, _master: () => master, _ruido: () => S.ruidoBuf,
  };
  window.SND = SND;

  // --- enganches a eventos del juego (sin tocar su lógica)
  const _flash = window.flash;
  window.flash = function (t, col) {
    if (/^\+/.test(t)) SND.caja();
    else if (/ROBADO/.test(t)) SND.alarma();
    else if (/^¡AL /.test(t)) SND.splash();
    else if (/DESTRUIDO/.test(t)) SND.explosion();
    else if (/CUIDADO/.test(t)) SND.golpe();
    return _flash(t, col);
  };
  flash = window.flash; // la llamada global de game.js usa esta versión
  const _damage = window.damage;
  window.damage = function (c, n) { if (c === player.car || Math.hypot(c.x - (player.car || player).x, c.y - (player.car || player).y) < 40) SND.choque(n); return _damage(c, n); };
  damage = window.damage;
  addEventListener("keydown", e => {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.code === "KeyB" && player.car) SND.bocina();
    if (e.code === "KeyT") SND.cel();
    if (e.code === "KeyK") { mudo = !mudo; localStorage.setItem(CLAVE_MUDO, mudo ? "1" : "0"); if (master) master.gain.value = mudo ? 0 : 0.8; window.flash(mudo ? "SONIDO OFF" : "SONIDO ON", "#ffd84a"); }
  });
  const $cel = document.getElementById("cel");
  let ofertaAntes = false;
  new MutationObserver(() => { const hay = /NUEVO VIAJE/.test($cel.innerText); if (hay && !ofertaAntes) SND.viaje(); ofertaAntes = hay; }).observe($cel, { childList: true, subtree: true });

  // --- mezcla continua según el estado del juego
  let sirV = 0;
  let ladT = 4, distMar = 999, marT = 0, gavT = 3, pasoAnt = 0, golpeAnt = 0, marchaAnt = 0;
  function medirMar() {
    const f = player.car || player; let d = 999;
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2;
      for (const r of [15, 40, 80, 150, 260]) { if (r >= d) break; if (inSea(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r)) { d = r; break; } } }
    distMar = d;
  }
  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!A || mudo) return;
    const t = A.currentTime, c = player.car, rampa = (p, v) => p.setTargetAtTime(v, t, 0.08);
    // motor
    if (c && !c.dead) {
      const v = Math.hypot(c.vx, c.vy), acel = keys.KeyW || keys.ArrowUp;
      const marcha = Math.min(4, Math.floor(v / 9)), rel = (v - marcha * 9) / 9; // 5 marchas
      if (marcha !== marchaAnt && acel) SND.marcha(); marchaAnt = marcha;
      const rpm = 0.25 + rel * 0.75 + (acel ? 0.1 : 0);
      rampa(S.o1.frequency, 38 + rpm * 85 + marcha * 6); rampa(S.o2.frequency, (38 + rpm * 85 + marcha * 6) * 0.5);
      rampa(S.motorF.frequency, 350 + rpm * 900 + (acel ? 400 : 0));
      rampa(S.motorG.gain, view === 2 ? 0.16 : 0.11 + (acel ? 0.05 : 0));
      // derrape
      const fx = Math.cos(c.a), fy = Math.sin(c.a), lat = Math.abs(-fy * c.vx + fx * c.vy);
      rampa(S.rueG.gain, lat > 3.5 && v > 6 ? Math.min(0.25, (lat - 3.5) * 0.05) : 0);
    } else { rampa(S.motorG.gain, 0); rampa(S.rueG.gain, 0); }
    // viento: más fuerte a pie, apagado dentro del auto
    const w = wind.s;
    rampa(S.vientoG.gain, Math.min(0.5, w / 30 * (c ? 0.18 : 0.55)));
    rampa(S.vientoF.frequency, 300 + w * 25 + Math.sin(t * 0.7) * 120);
    rampa(S.lluG.gain, window.CLIMA ? CLIMA.lluvia * (c ? 0.09 : 0.16) : 0);
    // mar y gaviotas
    marT -= dt; if (marT <= 0) { marT = 0.5; medirMar(); }
    const cerca = Math.max(0, 1 - distMar / 260);
    rampa(S.marG.gain, cerca * (0.22 + 0.16 * Math.sin(t * 0.9)) * (c ? 0.5 : 1));
    gavT -= dt; if (gavT <= 0) { gavT = 2 + Math.random() * 6; if (cerca > 0.3 && Math.random() < 0.7) SND.gaviota(); }
    // tráfico cercano
    let dmin = 99; for (const o of cars) if (o.npc && o !== c) { const d = Math.hypot(o.x - (c || player).x, o.y - (c || player).y); if (d < dmin) dmin = d; }
    rampa(S.traG.gain, dmin < 40 ? (1 - dmin / 40) * 0.07 : 0);
    // sirena: la patrulla con c.sirena más cercana; se oye hasta ~320 m y de cerca pasa de "wail" a "yelp"
    let ds = 999; for (const o of cars) if (o.sirena && !o.dead) { const d = Math.hypot(o.x - (c || player).x, o.y - (c || player).y); if (d < ds) ds = d; }
    sirV = ds < 320 ? Math.pow(1 - ds / 320, 1.7) * (c ? 0.085 : 0.12) + 0.004 : 0;
    rampa(S.sirG.gain, sirV); if (sirV) rampa(S.sirL.frequency, ds < 45 ? 3.2 : 0.4);
    // pasos del jugador
    if (!c) { const ph = Math.floor(player.walk / Math.PI); if (ph !== pasoAnt) SND.paso(); pasoAnt = ph; }
    // ladridos de quiltros cercanos
    ladT -= dt; if (ladT <= 0) { ladT = 5 + Math.random() * 9; const f0 = c || player;
      if ((window.gente || []).some(g => g.perro && Math.hypot(g.x - f0.x, g.y - f0.y) < 28)) { const v = c ? 0.05 : 0.11; tono(520, 0.09, "sawtooth", v, 330); tono(540, 0.1, "sawtooth", v, 320, 0.17); if (Math.random() < 0.5) tono(500, 0.1, "sawtooth", v, 300, 0.36); } }
    // (el golpe ya no suena solo al hacer clic: combate.js pone el sonido del material y vida.js el de pegar/robar del menú)
  }
  requestAnimationFrame(loop);
})();
