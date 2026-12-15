// Casa Bruma · el sonido del lugar, sintetizado en el navegador (sin archivos de audio).
// Base musical: un acorde suave que respira (como música de spa) y un cuenco tibetano cada tanto.
// Encima, el lugar con sonidos sueltos: gotitas, pájaros, campanitas y lluvia hecha de gotas sobre hojas.
// Sin ruido continuo (agua o viento hechos con ruido suenan a siseo o a soplar un micrófono).
// El navegador solo deja sonar audio después de un toque: por eso todo arranca en encender().

const MEZCLA = {
  lavanda: { musica: 1, lluvia: 0 },
  bosque: { musica: 0.75, lluvia: 1 },
  frutos: { musica: 1, lluvia: 0 },
  eucalipto: { musica: 0.9, lluvia: 0 },
};

// Dos acordes que se alternan despacio (Re mayor 9 y Si menor 7): abiertos y tranquilos
const ACORDES = [
  [146.83, 220.0, 293.66, 369.99, 329.63],
  [123.47, 185.0, 246.94, 293.66, 440.0],
];

export function crearSonido() {
  /** @type {AudioContext | null} */
  let ctx = null;
  let maestro, eco, pizca, capas = {}, voces = [];
  let relojLluvia = 0;
  let aroma = "lavanda";
  let activo = false;
  let temporizadores = [];
  let ultimaGota = 0;
  let acorde = 0;

  // Ruido rosa (más suave y natural que el blanco) ya sin graves
  function ruidoRosa(segundos) {
    const largo = Math.floor(ctx.sampleRate * segundos);
    const buf = ctx.createBuffer(2, largo, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < largo; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      }
      // el bucle empieza y termina en silencio para que no se oiga el "clic" de la vuelta
      const borde = Math.floor(ctx.sampleRate * 0.05);
      for (let i = 0; i < borde; i++) { d[i] *= i / borde; d[largo - 1 - i] *= i / borde; }
    }
    return buf;
  }

  // Un eco largo y suave que da sensación de espacio abierto
  function crearEco() {
    const entrada = ctx.createGain();
    const retardo = ctx.createDelay(2);
    retardo.delayTime.value = 0.42;
    const vuelta = ctx.createGain();
    vuelta.gain.value = 0.38;
    const filtro = ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = 2200;
    const salida = ctx.createGain();
    salida.gain.value = 0.5;
    entrada.connect(retardo).connect(filtro).connect(vuelta).connect(retardo);
    filtro.connect(salida).connect(maestro);
    return entrada;
  }

  function montar() {
    const Contexto = window.AudioContext || window.webkitAudioContext;
    if (!Contexto) return false;
    ctx = new Contexto();
    maestro = ctx.createGain();
    maestro.gain.value = 0;
    const compresor = ctx.createDynamicsCompressor();
    maestro.connect(compresor).connect(ctx.destination);
    eco = crearEco();

    pizca = ruidoRosa(0.12); // un pedacito de ruido: cada gota de lluvia es un instante de esto
    capas.lluvia = { nivel: ctx.createGain() };
    capas.lluvia.nivel.gain.value = 0;
    const brilloLluvia = ctx.createBiquadFilter();
    brilloLluvia.type = "bandpass";
    brilloLluvia.frequency.value = 3800;
    brilloLluvia.Q.value = 0.6;
    capas.lluvia.entrada = brilloLluvia;
    brilloLluvia.connect(capas.lluvia.nivel).connect(maestro);

    // Música: cada voz es un par de senos casi iguales (se mecen solos) por un filtro suave
    const filtroMusica = ctx.createBiquadFilter();
    filtroMusica.type = "lowpass";
    filtroMusica.frequency.value = 1100;
    capas.musica = { nivel: ctx.createGain() };
    capas.musica.nivel.gain.value = 0;
    filtroMusica.connect(capas.musica.nivel).connect(maestro);
    capas.musica.nivel.connect(eco);
    voces = ACORDES[0].map((f) => {
      const g = ctx.createGain();
      g.gain.value = 0;
      for (const desv of [0, 0.8]) {
        const o = ctx.createOscillator();
        o.type = "sine";
        o.frequency.value = f + desv;
        o.connect(g);
        o.start();
        g.osc = g.osc || [];
        g.osc.push({ o, desv });
      }
      g.connect(filtroMusica);
      return g;
    });

    document.addEventListener("visibilitychange", () => {
      if (!ctx) return;
      if (document.hidden) ctx.suspend();
      else if (activo) ctx.resume();
    });
    return true;
  }

  function aplicarMezcla(suave = 1.6) {
    const m = MEZCLA[aroma];
    const t = ctx.currentTime;
    for (const k of ["lluvia", "musica"]) capas[k].nivel.gain.setTargetAtTime(m[k] ?? 0, t, suave);
  }

  // ---------- Música que respira ----------
  function tocarAcorde() {
    const t = ctx.currentTime;
    const notas = ACORDES[acorde];
    voces.forEach((g, i) => {
      // cada voz se apaga despacio, cambia de nota en silencio y vuelve a entrar desfasada
      const entra = t + 3 + i * 0.9;
      g.gain.setTargetAtTime(0.0001, t, 1.2);
      for (const { o, desv } of g.osc) o.frequency.setValueAtTime(notas[i] + desv, t + 2.8);
      g.gain.setTargetAtTime(i === 0 ? 0.035 : 0.022, entra, 2.5);
    });
    acorde = (acorde + 1) % ACORDES.length;
  }

  // ---------- Sonidos sueltos ----------
  function tono(frecuencia, tipo, t, pico, ataque, caida, paneo = 0, conEco = true) {
    const o = ctx.createOscillator();
    o.type = tipo;
    o.frequency.value = frecuencia;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(pico, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + caida);
    const p = ctx.createStereoPanner();
    p.pan.value = paneo;
    o.connect(g).connect(p).connect(maestro);
    if (conEco) p.connect(eco);
    o.start(t);
    o.stop(t + ataque + caida + 0.1);
    return o;
  }

  function cuenco() {
    if (!activo) return;
    const t = ctx.currentTime + 0.05;
    const base = 196 + Math.random() * 8;
    tono(base, "sine", t, 0.09, 0.02, 9);
    tono(base * 1.004, "sine", t, 0.06, 0.02, 9);
    tono(base * 2.76, "sine", t, 0.03, 0.02, 6);
    tono(base * 5.4, "sine", t, 0.01, 0.01, 3);
  }

  function gotita(fuerza = 0.5) {
    const t = ctx.currentTime + 0.01;
    const f = 700 + Math.random() * 700;
    const o = tono(f, "sine", t, 0.012 + 0.03 * fuerza, 0.004, 0.12, Math.random() * 1.2 - 0.6);
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.07);
  }

  function pajaro() {
    const t = ctx.currentTime + 0.05;
    const n = 2 + Math.floor(Math.random() * 3);
    const paneo = Math.random() * 1.6 - 0.8;
    const base = 2600 + Math.random() * 1200;
    for (let k = 0; k < n; k++) {
      const o = tono(base, "sine", t + k * 0.16, 0.018, 0.01, 0.1, paneo);
      o.frequency.setValueAtTime(base, t + k * 0.16);
      o.frequency.exponentialRampToValueAtTime(base * 1.45, t + k * 0.16 + 0.08);
    }
  }

  function campanita() {
    const notas = [1174.7, 1318.5, 1480, 1760, 1975.5]; // pentatónica de Re: siempre suena bien
    const t = ctx.currentTime + 0.05;
    const f = notas[Math.floor(Math.random() * notas.length)];
    tono(f, "sine", t, 0.016, 0.005, 2.6, Math.random() * 1.4 - 0.7);
  }

  // Lluvia sobre hojas: muchas gotas cortitas y suaves, cada una en un lugar distinto del espacio
  function lluviaDeGotas() {
    clearInterval(relojLluvia);
    if (!activo || aroma !== "bosque") return;
    relojLluvia = window.setInterval(() => {
      const t0 = ctx.currentTime + 0.05;
      const n = 3 + Math.floor(Math.random() * 4);
      for (let k = 0; k < n; k++) {
        const t = t0 + Math.random() * 0.1;
        const src = ctx.createBufferSource();
        src.buffer = pizca;
        const g = ctx.createGain();
        const pico = 0.04 + Math.random() * 0.1;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(pico, t + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.02 + Math.random() * 0.03);
        const p = ctx.createStereoPanner();
        p.pan.value = Math.random() * 2 - 1;
        src.connect(g).connect(p).connect(capas.lluvia.entrada);
        src.start(t, Math.random() * 0.06, 0.06);
      }
    }, 100);
  }

  // Cada sonido suelto lleva su propio reloj al azar
  function repetir(fn, min, max) {
    const id = window.setTimeout(() => {
      if (!activo) return;
      fn();
      repetir(fn, min, max);
    }, min + Math.random() * (max - min));
    temporizadores.push(id);
  }

  function programar() {
    temporizadores.forEach(clearTimeout);
    temporizadores = [];
    clearInterval(relojLluvia);
    if (!activo) return;
    repetir(tocarAcorde, 14000, 18000);
    if (aroma === "lavanda") { repetir(cuenco, 14000, 20000); repetir(() => gotita(0.35), 2500, 6000); }
    if (aroma === "bosque") { repetir(pajaro, 2500, 6500); lluviaDeGotas(); }
    if (aroma === "frutos") { repetir(campanita, 1800, 4200); repetir(() => gotita(0.3), 3000, 7000); }
    if (aroma === "eucalipto") { repetir(cuenco, 16000, 24000); repetir(() => gotita(0.35), 1500, 4000); }
  }

  return {
    get activo() { return activo; },
    encender() {
      if (!ctx && !montar()) return false;
      activo = true;
      ctx.resume();
      maestro.gain.cancelScheduledValues(ctx.currentTime);
      maestro.gain.setTargetAtTime(0.9, ctx.currentTime, 1.8);
      aplicarMezcla(1);
      tocarAcorde();
      cuenco();
      programar();
      return true;
    },
    apagar() {
      if (!ctx) return;
      activo = false;
      temporizadores.forEach(clearTimeout);
      temporizadores = [];
      clearInterval(relojLluvia);
      maestro.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
      window.setTimeout(() => { if (!activo) ctx.suspend(); }, 2500);
    },
    aroma(nuevo) {
      if (!MEZCLA[nuevo]) return;
      aroma = nuevo;
      if (!ctx || !activo) return;
      aplicarMezcla();
      programar();
    },
    gota(fuerza = 1) {
      if (!ctx || !activo) return;
      const ahora = performance.now();
      if (ahora - ultimaGota < 120) return;
      ultimaGota = ahora;
      gotita(fuerza);
    },
    campana() {
      if (!ctx || !activo) return;
      cuenco();
    },
  };
}
