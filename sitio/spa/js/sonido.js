// Casa Bruma · el sonido del lugar, sintetizado en el navegador (sin archivos de audio).
// Solo naturaleza, sin instrumentos: aves de varias clases, grillos, ranas, gotas de agua y lluvia.
// Todo son sonidos sueltos y suaves: nada de ruido continuo (suena a siseo o a soplar un micrófono).
// Cada aroma es un momento distinto del lago, y sus sonidos van en sintonía: pocos, separados y lejos.
// El navegador solo deja sonar audio después de un toque: por eso todo arranca en encender().

const AROMAS = ["lavanda", "bosque", "frutos", "eucalipto"];

export function crearSonido() {
  /** @type {AudioContext | null} */
  let ctx = null;
  let maestro, eco, pizca, entradaLluvia;
  let relojLluvia = 0;
  let aroma = "lavanda";
  let activo = false;
  let temporizadores = [];
  let ultimaGota = 0;

  // Un pedacito de ruido rosa: cada gota de lluvia es un instante de esto
  function crearPizca() {
    const largo = Math.floor(ctx.sampleRate * 0.12);
    const buf = ctx.createBuffer(1, largo, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < largo; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11;
    }
    return buf;
  }

  // Un eco corto y suave: da la sensación de estar al aire libre, junto al agua
  function crearEco() {
    const entrada = ctx.createGain();
    const retardo = ctx.createDelay(2);
    retardo.delayTime.value = 0.32;
    const vuelta = ctx.createGain();
    vuelta.gain.value = 0.28;
    const filtro = ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = 2600;
    const salida = ctx.createGain();
    salida.gain.value = 0.35;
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
    pizca = crearPizca();

    // La lluvia suena a gotas sobre hojas: se quitan graves y agudos para que no sisee
    entradaLluvia = ctx.createBiquadFilter();
    entradaLluvia.type = "bandpass";
    entradaLluvia.frequency.value = 3200;
    entradaLluvia.Q.value = 0.7;
    const nivel = ctx.createGain();
    nivel.gain.value = 0.7;
    entradaLluvia.connect(nivel).connect(maestro);

    document.addEventListener("visibilitychange", () => {
      if (!ctx) return;
      if (document.hidden) ctx.suspend();
      else if (activo) ctx.resume();
    });
    return true;
  }

  // ---------- Piezas ----------
  // Un tono con su curva de volumen; la frecuencia se puede mover después (aves, gotas)
  function tono(frecuencia, tipo, t, pico, ataque, caida, paneo = 0, conEco = true) {
    const o = ctx.createOscillator();
    o.type = tipo;
    o.frequency.setValueAtTime(frecuencia, t);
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

  const azar = (a, b) => a + Math.random() * (b - a);
  const lado = (ancho = 0.8) => azar(-ancho, ancho);

  // Gota que cae al agua: un "plic" que sube de tono
  function gotita(fuerza = 0.5) {
    const t = ctx.currentTime + 0.01;
    const f = azar(650, 1300);
    const o = tono(f, "sine", t, 0.01 + 0.03 * fuerza, 0.004, 0.12, lado(0.6));
    o.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.07);
  }

  // Pajarito: dos a cuatro piídos cortos que suben
  function pio() {
    const t = ctx.currentTime + 0.05;
    const n = 2 + Math.floor(Math.random() * 3);
    const paneo = lado();
    const base = azar(2600, 3600);
    for (let k = 0; k < n; k++) {
      const tk = t + k * azar(0.13, 0.19);
      const o = tono(base, "sine", tk, 0.014, 0.01, 0.1, paneo);
      o.frequency.exponentialRampToValueAtTime(base * 1.4, tk + 0.08);
    }
  }

  // Trino: una ráfaga rápida de notitas que bajan, como un canario a lo lejos
  function trino() {
    const t = ctx.currentTime + 0.05;
    const n = 6 + Math.floor(Math.random() * 7);
    const paneo = lado();
    const alto = azar(4200, 5200);
    for (let k = 0; k < n; k++) {
      const tk = t + k * 0.055;
      const f = alto * (1 - k * 0.012);
      const o = tono(f, "sine", tk, 0.008, 0.006, 0.04, paneo);
      o.frequency.exponentialRampToValueAtTime(f * 0.78, tk + 0.045);
    }
  }

  // Silbido de dos notas ("fiu-fiuu"), como un pájaro que llama desde otra orilla
  function silbido() {
    const t = ctx.currentTime + 0.05;
    const paneo = lado(0.9);
    const f = azar(1900, 2500);
    const a = tono(f, "sine", t, 0.012, 0.03, 0.22, paneo);
    a.frequency.exponentialRampToValueAtTime(f * 1.25, t + 0.2);
    const t2 = t + 0.34;
    const b = tono(f * 1.2, "sine", t2, 0.011, 0.04, 0.38, paneo);
    b.frequency.exponentialRampToValueAtTime(f * 0.9, t2 + 0.36);
  }

  // Grillo: unos pulsitos agudos muy suaves, lejos y sin eco
  function grillo() {
    const t = ctx.currentTime + 0.05;
    const f = azar(4300, 4700);
    const paneo = lado(0.9);
    const n = 2 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) tono(f, "sine", t + k * 0.045, 0.004, 0.004, 0.022, paneo, false);
  }

  // Rana: un "croac" grave hecho de pulsitos, con el agudo quitado para que suene redondo
  function rana() {
    const t = ctx.currentTime + 0.05;
    const f = azar(170, 240);
    const filtro = ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = 700;
    const p = ctx.createStereoPanner();
    p.pan.value = lado(0.9);
    filtro.connect(p).connect(maestro);
    p.connect(eco);
    const veces = Math.random() < 0.5 ? 1 : 2;
    for (let v = 0; v < veces; v++) {
      for (let k = 0; k < 5; k++) {
        const tk = t + v * 0.5 + k * 0.028;
        const o = ctx.createOscillator();
        o.type = "triangle";
        o.frequency.setValueAtTime(f, tk);
        o.frequency.linearRampToValueAtTime(f * 0.92, tk + 0.025);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, tk);
        g.gain.exponentialRampToValueAtTime(0.03, tk + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, tk + 0.024);
        o.connect(g).connect(filtro);
        o.start(tk);
        o.stop(tk + 0.04);
      }
    }
  }

  // Lluvia sobre hojas: muchas gotas cortitas y suaves, cada una en un lugar distinto
  function lluvia() {
    clearInterval(relojLluvia);
    relojLluvia = window.setInterval(() => {
      const t0 = ctx.currentTime + 0.05;
      const n = 3 + Math.floor(Math.random() * 4);
      for (let k = 0; k < n; k++) {
        const t = t0 + Math.random() * 0.1;
        const src = ctx.createBufferSource();
        src.buffer = pizca;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(azar(0.03, 0.11), t + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0001, t + azar(0.02, 0.05));
        const p = ctx.createStereoPanner();
        p.pan.value = lado(1);
        src.connect(g).connect(p).connect(entradaLluvia);
        src.start(t, Math.random() * 0.06, 0.06);
      }
    }, 100);
  }

  // Cada sonido suelto lleva su propio reloj al azar
  function repetir(fn, min, max, primero = min) {
    const id = window.setTimeout(() => {
      if (!activo) return;
      fn();
      repetir(fn, min, max, min + Math.random() * (max - min));
    }, primero);
    temporizadores.push(id);
  }

  function detener() {
    temporizadores.forEach(clearTimeout);
    temporizadores = [];
    clearInterval(relojLluvia);
  }

  // Cada aroma es un momento del lago
  function programar() {
    detener();
    if (!activo) return;
    if (aroma === "lavanda") {
      // Amanecer tranquilo: pajaritos, algún silbido lejano y el agua que gotea en el muelle
      repetir(pio, 4000, 9000, 600);
      repetir(silbido, 9000, 16000, 3500);
      repetir(() => gotita(0.3), 2500, 6000, 1500);
    }
    if (aroma === "bosque") {
      // Bosque nuboso con lluvia: gotas sobre hojas, ranas y aves que cantan bajo el agua
      lluvia();
      repetir(rana, 5000, 11000, 2500);
      repetir(pio, 3500, 8000, 1200);
      repetir(silbido, 12000, 20000, 6000);
    }
    if (aroma === "frutos") {
      // Mañana en el huerto: trinos alegres y muchos pajaritos
      repetir(trino, 3500, 7500, 500);
      repetir(pio, 2000, 5000, 1800);
      repetir(silbido, 8000, 14000, 4000);
    }
    if (aroma === "eucalipto") {
      // Tarde fresca: grillos, rocío que gotea y algún silbido
      repetir(grillo, 700, 1800, 300);
      repetir(() => gotita(0.35), 1500, 4000, 1000);
      repetir(silbido, 10000, 18000, 5000);
    }
  }

  return {
    get activo() { return activo; },
    encender() {
      if (!ctx && !montar()) return false;
      activo = true;
      ctx.resume();
      maestro.gain.cancelScheduledValues(ctx.currentTime);
      maestro.gain.setTargetAtTime(0.9, ctx.currentTime, 1.5);
      programar();
      return true;
    },
    apagar() {
      if (!ctx) return;
      activo = false;
      detener();
      maestro.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
      window.setTimeout(() => { if (!activo) ctx.suspend(); }, 2500);
    },
    aroma(nuevo) {
      if (!AROMAS.includes(nuevo)) return;
      aroma = nuevo;
      if (ctx && activo) programar();
    },
    gota(fuerza = 1) {
      if (!ctx || !activo) return;
      const ahora = performance.now();
      if (ahora - ultimaGota < 120) return;
      ultimaGota = ahora;
      gotita(fuerza);
    },
    // Al elegir un ritual responde un pájaro (antes sonaba un cuenco)
    campana() {
      if (!ctx || !activo) return;
      silbido();
    },
  };
}
