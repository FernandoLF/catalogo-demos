// Casa Bruma · el sonido del lugar, sintetizado en el navegador (sin archivos de audio).
// Solo naturaleza, sin instrumentos: aves de varias clases, grillos, ranas, gotas de agua y lluvia.
// Todo son sonidos sueltos y suaves: nada de ruido continuo (suena a siseo o a soplar un micrófono).
// Sonido 3D (binaural, modo HRTF del navegador): con audífonos cada sonido tiene su lugar alrededor
// de quien escucha (delante, detrás, a un lado, arriba) y algunos pájaros pasan volando.
// Quien escucha mira al lago: delante está el agua (gotas y ranas), arriba y alrededor, las aves.
// El navegador solo deja sonar audio después de un toque: por eso todo arranca en encender().

const AROMAS = ["lavanda", "bosque", "frutos", "eucalipto"];
const RAD = Math.PI / 180;

export function crearSonido() {
  /** @type {AudioContext | null} */
  let ctx = null;
  let maestro, eco, pizca;
  let gotasDeLluvia = [];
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
    salida.gain.value = 0.3;
    entrada.connect(retardo).connect(filtro).connect(vuelta).connect(retardo);
    filtro.connect(salida).connect(maestro);
    return entrada;
  }

  // ---------- El espacio 3D ----------
  // Un punto alrededor de quien escucha: rumbo (0 = al frente, 90 = derecha, 180 = detrás),
  // altura en grados y distancia en metros
  function punto(rumbo, altura, distancia) {
    const r = rumbo * RAD, a = altura * RAD;
    return [distancia * Math.sin(r) * Math.cos(a), distancia * Math.sin(a), -distancia * Math.cos(r) * Math.cos(a)];
  }

  function mover(panner, [x, y, z], t, deslizar = false) {
    if (panner.positionX) {
      const ejes = [panner.positionX, panner.positionY, panner.positionZ];
      [x, y, z].forEach((v, i) => (deslizar ? ejes[i].linearRampToValueAtTime(v, t) : ejes[i].setValueAtTime(v, t)));
    } else if (!deslizar) {
      panner.setPosition(x, y, z); // navegadores viejos: sin vuelo, pero con lugar
    }
  }

  // Un lugar en el espacio: lo que se conecta aquí suena desde ese punto
  function lugar(pos, conEco = true) {
    const p = ctx.createPanner();
    p.panningModel = "HRTF";
    p.distanceModel = "inverse";
    p.refDistance = 2.5;
    p.rolloffFactor = 0.8;
    mover(p, pos, ctx.currentTime);
    p.connect(maestro);
    if (conEco) p.connect(eco);
    return p;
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

    // La lluvia cae a tu alrededor: diez lugares fijos en círculo, cada gota sale de uno al azar.
    // Se quitan graves y agudos para que suene a gotas sobre hojas y no a siseo.
    gotasDeLluvia = Array.from({ length: 10 }, (_, i) => {
      const filtro = ctx.createBiquadFilter();
      filtro.type = "bandpass";
      filtro.frequency.value = 3200;
      filtro.Q.value = 0.7;
      filtro.connect(lugar(punto(i * 36, i % 2 ? 35 : 5, 2.5 + (i % 3)), false));
      return filtro;
    });

    document.addEventListener("visibilitychange", () => {
      if (!ctx) return;
      if (document.hidden) ctx.suspend();
      else if (activo) ctx.resume();
    });
    return true;
  }

  // ---------- Piezas ----------
  // Un tono con su curva de volumen, que sale por un lugar; la frecuencia se puede mover después
  function tono(frecuencia, tipo, t, pico, ataque, caida, destino) {
    const o = ctx.createOscillator();
    o.type = tipo;
    o.frequency.setValueAtTime(frecuencia, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(pico, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + caida);
    o.connect(g).connect(destino);
    o.start(t);
    o.stop(t + ataque + caida + 0.1);
    return o;
  }

  const azar = (a, b) => a + Math.random() * (b - a);
  // Aves en cualquier rumbo, también detrás; casi siempre algo arriba
  const enLasRamas = (lejos = 6) => punto(azar(0, 360), azar(8, 45), azar(lejos * 0.5, lejos));

  // Gota que cae al agua, delante y abajo (el lago): un "plic" que sube de tono
  function gotita(fuerza = 0.5) {
    const t = ctx.currentTime + 0.01;
    const f = azar(650, 1300);
    const aqui = lugar(punto(azar(-45, 45), -25, azar(1.5, 3)));
    const o = tono(f, "sine", t, 0.012 + 0.035 * fuerza, 0.004, 0.12, aqui);
    o.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.07);
  }

  // Pajarito: dos a cuatro piídos cortos que suben
  function pio(aqui = lugar(enLasRamas())) {
    const t = ctx.currentTime + 0.05;
    const n = 2 + Math.floor(Math.random() * 3);
    const base = azar(2600, 3600);
    for (let k = 0; k < n; k++) {
      const tk = t + k * azar(0.13, 0.19);
      const o = tono(base, "sine", tk, 0.02, 0.01, 0.1, aqui);
      o.frequency.exponentialRampToValueAtTime(base * 1.4, tk + 0.08);
    }
  }

  // Trino: una ráfaga rápida de notitas que bajan, como un canario en un árbol lejano
  function trino() {
    const t = ctx.currentTime + 0.05;
    const aqui = lugar(enLasRamas(8));
    const n = 6 + Math.floor(Math.random() * 7);
    const alto = azar(4200, 5200);
    for (let k = 0; k < n; k++) {
      const tk = t + k * 0.055;
      const f = alto * (1 - k * 0.012);
      const o = tono(f, "sine", tk, 0.012, 0.006, 0.04, aqui);
      o.frequency.exponentialRampToValueAtTime(f * 0.78, tk + 0.045);
    }
  }

  // Silbido de dos notas ("fiu-fiuu"), como un pájaro que llama desde otra orilla
  function silbido() {
    const t = ctx.currentTime + 0.05;
    const aqui = lugar(punto(azar(0, 360), azar(5, 25), azar(6, 10)));
    const f = azar(1900, 2500);
    const a = tono(f, "sine", t, 0.018, 0.03, 0.22, aqui);
    a.frequency.exponentialRampToValueAtTime(f * 1.25, t + 0.2);
    const t2 = t + 0.34;
    const b = tono(f * 1.2, "sine", t2, 0.016, 0.04, 0.38, aqui);
    b.frequency.exponentialRampToValueAtTime(f * 0.9, t2 + 0.36);
  }

  // Un pájaro que pasa volando por encima: cruza de un lado a otro (o de atrás hacia delante) cantando
  function vuelo() {
    const t = ctx.currentTime + 0.05;
    const desde = azar(0, 360);
    const giro = (Math.random() < 0.5 ? -1 : 1) * azar(120, 200);
    const duracion = azar(2.6, 3.8);
    const aqui = lugar(punto(desde, 20, 5));
    // la trayectoria en pasos: el ave da la vuelta por arriba sin acercarse demasiado
    for (let k = 1; k <= 6; k++) {
      const f = k / 6;
      mover(aqui, punto(desde + giro * f, 20 + 25 * Math.sin(f * Math.PI), 5 - 2 * Math.sin(f * Math.PI)), t + duracion * f, true);
    }
    for (let k = 0; k < 4; k++) window.setTimeout(() => activo && pio(aqui), (k * duracion * 1000) / 4);
  }

  // Grillo: unos pulsitos agudos muy suaves, entre la hierba, sin eco
  function grillo() {
    const t = ctx.currentTime + 0.05;
    const aqui = lugar(punto(azar(0, 360), azar(-15, 0), azar(2, 6)), false);
    const f = azar(4300, 4700);
    const n = 2 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) tono(f, "sine", t + k * 0.045, 0.006, 0.004, 0.022, aqui);
  }

  // Rana: un "croac" grave en la orilla, delante; con el agudo quitado para que suene redondo
  function rana() {
    const t = ctx.currentTime + 0.05;
    const f = azar(170, 240);
    const filtro = ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = 700;
    filtro.connect(lugar(punto(azar(-80, 80), -15, azar(3, 6))));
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
        g.gain.exponentialRampToValueAtTime(0.04, tk + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, tk + 0.024);
        o.connect(g).connect(filtro);
        o.start(tk);
        o.stop(tk + 0.04);
      }
    }
  }

  // Lluvia sobre hojas: muchas gotas cortitas y suaves, cada una desde un lugar distinto a tu alrededor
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
        g.gain.exponentialRampToValueAtTime(azar(0.04, 0.14), t + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0001, t + azar(0.02, 0.05));
        src.connect(g).connect(gotasDeLluvia[Math.floor(Math.random() * gotasDeLluvia.length)]);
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
      // Amanecer tranquilo: pajaritos alrededor, uno que pasa volando y el agua que gotea en el muelle
      repetir(() => pio(), 4000, 9000, 600);
      repetir(vuelo, 16000, 28000, 7000);
      repetir(silbido, 9000, 16000, 3500);
      repetir(() => gotita(0.3), 2500, 6000, 1500);
    }
    if (aroma === "bosque") {
      // Bosque nuboso con lluvia: gotas sobre hojas por todos lados, ranas en la orilla y aves
      lluvia();
      repetir(rana, 5000, 11000, 2500);
      repetir(() => pio(), 3500, 8000, 1200);
      repetir(silbido, 12000, 20000, 6000);
    }
    if (aroma === "frutos") {
      // Mañana en el huerto: trinos alegres, muchos pajaritos y aves que cruzan
      repetir(trino, 3500, 7500, 500);
      repetir(() => pio(), 2000, 5000, 1800);
      repetir(vuelo, 12000, 22000, 4000);
      repetir(silbido, 8000, 14000, 6000);
    }
    if (aroma === "eucalipto") {
      // Tarde fresca: grillos en la hierba, rocío que gotea y algún silbido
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
      maestro.gain.setTargetAtTime(1, ctx.currentTime, 1.5);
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
    // Al elegir un ritual pasa volando un pájaro
    campana() {
      if (!ctx || !activo) return;
      vuelo();
    },
  };
}
