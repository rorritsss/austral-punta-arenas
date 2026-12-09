// Radio del auto con emisoras reales por internet (directorio público radio-browser.info).
// Dentro de un auto: ruedita del mouse = cambiar emisora (incluye APAGADA). K = silenciar también la radio.
"use strict";
(() => {
  const EMISORAS = [
    { n: "APAGADA" },
    { n: "Digital FM 99.1 · Punta Arenas", u: "https://radio.digitalfm.cl:8000/ptaarenas" },
    { n: "Carnaval · Punta Arenas", u: "http://sonando.us.digitalproserver.com/carnaval_puntaarenas.aac" },
    { n: "Radio Presidente Ibáñez · Punta Arenas", u: "https://ibanez.servercl.com:8000/ibanez" },
    { n: "Radio Bío-Bío", u: "https://unlimited3-cl.dps.live/biobiosantiago/mp3/icecast.audio" },
    { n: "Radio Cooperativa", u: "https://unlimited3-cl.dps.live/cooperativafm/mp3/icecast.audio" },
    { n: "ADN Radio", u: "https://playerservices.streamtheworld.com/api/livestream-redirect/ADNAAC.aac" },
    { n: "Radio Futuro", u: "https://playerservices.streamtheworld.com/api/livestream-redirect/FUTUROAAC.aac" },
    { n: "Pudahuel", u: "http://26673.live.streamtheworld.com/PUDAHUEL_SC" },
    { n: "Radio Corazón", u: "https://24503.live.streamtheworld.com/CORAZON_SC" },
    { n: "FM Dos", u: "http://27403.live.streamtheworld.com:3690/FMDOSAAC_SC" },
    { n: "Rock & Pop", u: "https://playerservices.streamtheworld.com/api/livestream-redirect/ROCK_AND_POPAAC_SC" },
    { n: "Radio Imagina", u: "https://playerservices.streamtheworld.com/api/livestream-redirect/IMAGINA_SC" },
    { n: "Radio Carolina", u: "http://stream.zeno.fm/sri2de2qdlivv" },
  ];
  const audio = new Audio(); audio.preload = "none"; audio.volume = 0.55;
  let idx = +(localStorage.getItem("austral_radio") || 1) % EMISORAS.length, sonando = -1, enAuto = false;
  const cartel = document.createElement("div");
  cartel.style.cssText = "position:fixed;top:14%;left:50%;transform:translateX(-50%);font:900 26px 'Arial Black',Arial;color:#ffd84a;text-shadow:0 0 4px #000,2px 2px 0 #000;pointer-events:none;opacity:0;transition:opacity .4s;z-index:50;text-align:center";
  document.body.appendChild(cartel);
  let cartelT = 0;
  function mostrar(txt) { cartel.innerHTML = "📻 " + txt; cartel.style.opacity = 1; clearTimeout(cartelT); cartelT = setTimeout(() => cartel.style.opacity = 0, 2200); }
  function mudo() { return localStorage.getItem("austral_mudo") === "1"; }
  function aplicar() {
    const quiere = enAuto && EMISORAS[idx].u && !mudo() ? idx : -1;
    if (quiere === sonando) return;
    sonando = quiere;
    if (quiere < 0) { audio.pause(); audio.removeAttribute("src"); audio.load(); return; }
    audio.src = EMISORAS[quiere].u;
    audio.play().catch(() => mostrar(EMISORAS[quiere].n + " · sin señal"));
  }
  audio.addEventListener("error", () => { if (sonando >= 0) mostrar(EMISORAS[sonando].n + " · sin señal"); });
  addEventListener("wheel", e => {
    if (!player.car || mapaOn || window.MENU_ABIERTO) return;
    idx = (idx + (e.deltaY > 0 ? 1 : -1) + EMISORAS.length) % EMISORAS.length;
    localStorage.setItem("austral_radio", idx); mostrar(EMISORAS[idx].n); sonando = -2; aplicar();
  }, { passive: true });
  addEventListener("keydown", e => { if (e.code === "KeyK") setTimeout(() => { sonando = -2; aplicar(); }, 0); });
  setInterval(() => { // detecta subir/bajar del auto
    const a = !!player.car;
    if (a !== enAuto) { enAuto = a; if (a) mostrar(EMISORAS[idx].n); sonando = -2; aplicar(); }
  }, 250);
  window.RADIO = { EMISORAS, get actual() { return EMISORAS[idx].n; } };
})();
