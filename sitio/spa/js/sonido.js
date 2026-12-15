// Casa Bruma · el sonido del lugar, sintetizado en el navegador (sin archivos de audio).
// Capas continuas (agua, viento, lluvia, vapor) que se mezclan según el aroma,
// y sonidos sueltos (cuenco, pájaros, campanitas, gotas) que aparecen cada tanto.
// El navegador solo deja sonar audio después de un toque: por eso todo arranca en encender().

const MEZCLA = {
  lavanda: { agua: 0.5, viento: 0.32, lluvia: 0, vapor: 0 },
  bosque: { agua: 0.3, viento: 0.12, lluvia: 0.34, vapor: 0 },
  frutos: { agua: 0.42, viento: 0.1, lluvia: 0.14, vapor: 0 },
  eucalipto: { agua: 0.28, viento: 0.06, lluvia: 0, vapor: 0.1 },
};

export function crearSonido() {
  /** @type {AudioContext | null} */
  let ctx = null;
  let maestro, capas = {};
  let aroma = "lavanda";
  let activo = false;
  let temporizador = 0;
  let ultimaGota = 0;

  function ruido(segundos, cafe) {
    const largo = Math.floor(ctx.sampleRate * segundos);
    const buf = ctx.createBuffer(2, largo, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let ultimo = 0;
      for (let i = 0; i < largo; i++) {
        const blanco = Math.random() * 2 - 1;
        if (cafe) {
          ultimo = (ultimo + 0.02 * blanco) / 1.02; // ruido café: grave, como agua o viento lejano
          d[i] = ultimo * 3.5;
        } else d[i] = blanco * 0.5;
      }
    }
    return buf;
  }

  function capa(buf, tipo, frecuencia, q) {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.playbackRate.value = 0.9 + Math.random() * 0.2;
    const filtro = ctx.createBiquadFilter();
    filtro.type = tipo;
    filtro.frequency.value = frecuencia;
    filtro.Q.value = q;
    const volumen = ctx.createGain();
    volumen.gain.value = 0;
    const salida = ctx.createGain(); // aquí entra el vaivén (LFO)
    salida.gain.value = 1;
    src.connect(filtro).connect(volumen).connect(salida).connect(maestro);
    src.start(ctx.currentTime + Math.random() * 0.5);
    return { filtro, volumen, salida };
  }

  function vaiven(param, frecuencia, profundidad) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = frecuencia;
    const g = ctx.createGain();
    g.gain.value = profundidad;
    lfo.connect(g).connect(param);
    lfo.start();
  }

  function montar() {
    const Contexto = window.AudioContext || window.webkitAudioContext;
    if (!Contexto) return false;
    ctx = new Contexto();
    maestro = ctx.createGain();
    maestro.gain.value = 0;
    const compresor = ctx.createDynamicsCompressor();
    maestro.connect(compresor).connect(ctx.destination);

    const cafe = ruido(6, true);
    const blanco = ruido(4, false);
    capas.agua = capa(cafe, "lowpass", 480, 0.6);
    vaiven(capas.agua.salida.gain, 0.11, 0.35); // olas que van y vienen
    capas.viento = capa(cafe, "bandpass", 520, 0.9);
    vaiven(capas.viento.filtro.frequency, 0.05, 260); // el viento sube y baja de tono
    capas.lluvia = capa(blanco, "highpass", 1500, 0.4);
    vaiven(capas.lluvia.salida.gain, 0.3, 0.15);
    capas.vapor = capa(blanco, "bandpass", 3400, 0.8);

    document.addEventListener("visibilitychange", () => {
      if (!ctx) return;
      if (document.hidden) ctx.suspend();
      else if (activo) ctx.resume();
    });
    return true;
  }

  function aplicarMezcla(suave = 1.4) {
    const m = MEZCLA[aroma];
    const t = ctx.currentTime;
    for (const k of Object.keys(capas)) capas[k].volumen.gain.setTargetAtTime(m[k] ?? 0, t, suave);
  }

  // ---------- Sonidos sueltos ----------
  function envolvente(nodo, t, pico, ataque, caida) {
    nodo.gain.setValueAtTime(0.0001, t);
    nodo.gain.exponentialRampToValueAtTime(pico, t + ataque);
    nodo.gain.exponentialRampToValueAtTime(0.0001, t + ataque + caida);
  }

  function tono(frecuencia, tipo, t, pico, ataque, caida, paneo = 0) {
    const o = ctx.createOscillator();
    o.type = tipo;
    o.frequency.value = frecuencia;
    const g = ctx.createGain();
    envolvente(g, t, pico, ataque, caida);
    const p = ctx.createStereoPanner();
    p.pan.value = paneo;
    o.connect(g).connect(p).connect(maestro);
    o.start(t);
    o.stop(t + ataque + caida + 0.1);
    return o;
  }

  function cuenco() {
    if (!activo) return;
    const t = ctx.currentTime + 0.05;
    const base = 174 + Math.random() * 20;
    // parciales de un cuenco tibetano; dos casi iguales hacen el "batido" que vibra
    tono(base, "sine", t, 0.11, 0.03, 8);
    tono(base * 1.006, "sine", t, 0.07, 0.03, 8);
    tono(base * 2.71, "sine", t, 0.035, 0.02, 5.5);
    tono(base * 5.1, "sine", t, 0.012, 0.01, 3);
  }

  function pajaro() {
    const t = ctx.currentTime + 0.05;
    const n = 2 + Math.floor(Math.random() * 4);
    const paneo = Math.random() * 1.6 - 0.8;
    const base = 2400 + Math.random() * 1400;
    for (let k = 0; k < n; k++) {
      const o = tono(base, "sine", t + k * 0.14, 0.035, 0.01, 0.09, paneo);
      o.frequency.setValueAtTime(base, t + k * 0.14);
      o.frequency.exponentialRampToValueAtTime(base * 1.55, t + k * 0.14 + 0.07);
    }
  }

  function campanita() {
    const notas = [1047, 1175, 1319, 1568, 1760, 2093];
    const t = ctx.currentTime + 0.05;
    const f = notas[Math.floor(Math.random() * notas.length)];
    const paneo = Math.random() * 1.4 - 0.7;
    tono(f, "sine", t, 0.03, 0.005, 2.4, paneo);
    tono(f * 2.01, "sine", t, 0.008, 0.005, 1.2, paneo);
  }

  function chorroDeVapor() {
    // agua sobre las piedras calientes del sauna: el siseo crece y se apaga
    const g = capas.vapor.volumen.gain;
    const t = ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0.42, t, 0.25);
    g.setTargetAtTime(MEZCLA.eucalipto.vapor, t + 1.6, 1.2);
  }

  function programar() {
    clearTimeout(temporizador);
    if (!activo) return;
    let espera = 4000;
    if (aroma === "lavanda") { cuenco(); espera = 11000 + Math.random() * 6000; }
    else if (aroma === "bosque") { pajaro(); espera = 2500 + Math.random() * 5000; }
    else if (aroma === "frutos") { campanita(); espera = 1400 + Math.random() * 2800; }
    else if (aroma === "eucalipto") { chorroDeVapor(); espera = 7000 + Math.random() * 4000; }
    temporizador = window.setTimeout(programar, espera);
  }

  return {
    get activo() { return activo; },
    encender() {
      if (!ctx && !montar()) return false;
      activo = true;
      ctx.resume();
      maestro.gain.cancelScheduledValues(ctx.currentTime);
      maestro.gain.setTargetAtTime(0.75, ctx.currentTime, 1.5);
      aplicarMezcla(0.8);
      cuenco();
      temporizador = window.setTimeout(programar, 4000);
      return true;
    },
    apagar() {
      if (!ctx) return;
      activo = false;
      clearTimeout(temporizador);
      maestro.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
      window.setTimeout(() => { if (!activo) ctx.suspend(); }, 2500);
    },
    aroma(nuevo) {
      if (!MEZCLA[nuevo]) return;
      aroma = nuevo;
      if (!ctx || !activo) return;
      aplicarMezcla();
      clearTimeout(temporizador);
      temporizador = window.setTimeout(programar, 900);
    },
    gota(fuerza = 1) {
      if (!ctx || !activo) return;
      const ahora = performance.now();
      if (ahora - ultimaGota < 120) return;
      ultimaGota = ahora;
      // "plop": un tono que sube rápido y se apaga, como una gota en el agua
      const t = ctx.currentTime + 0.01;
      const f = 520 + Math.random() * 260;
      const o = tono(f, "sine", t, 0.05 + 0.06 * fuerza, 0.005, 0.17, Math.random() * 0.8 - 0.4);
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * 2.6, t + 0.09);
    },
    campana() {
      if (!ctx || !activo) return;
      cuenco();
    },
  };
}
