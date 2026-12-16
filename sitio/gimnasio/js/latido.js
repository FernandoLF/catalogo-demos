// Brío · el sonido del cuerpo, sintetizado en el navegador (sin archivos ni música).
// Un latido (lub-dub grave) y una respiración suave, en 3D binaural (HRTF): el corazón se siente
// al centro del pecho y la respiración cerca, al frente. Los dos aceleran con tus semanas de entreno.
// La respiración son soplos cortos y cálidos con silencio entre uno y otro: nunca un siseo continuo.
// El navegador solo deja sonar audio después de un toque: por eso todo arranca en encender().

const META = {
  // tono del golpe (Hz), fuerza del golpe, respiraciones por cada latido y volumen del aire
  fuerza: { tono: 46, golpe: 1.15, aire: 0.85, ritmoAire: 1 },
  energia: { tono: 54, golpe: 0.95, aire: 0.9, ritmoAire: 1.1 },
  peso: { tono: 50, golpe: 1, aire: 1.2, ritmoAire: 1.15 },
  flexibilidad: { tono: 50, golpe: 0.85, aire: 1, ritmoAire: 0.7 },
};

export function crearLatido({ alGolpe } = {}) {
  /** @type {AudioContext | null} */
  let ctx = null;
  let maestro, pecho, boca, aire;
  let activo = false;
  let meta = "fuerza";
  let ppm = 64, ppmMeta = 64, esfuerzo = 0.3;
  let proximoGolpe = 0, proximoAire = 0, reloj = 0;

  function ruido(segundos) {
    const largo = Math.floor(ctx.sampleRate * segundos);
    const buf = ctx.createBuffer(1, largo, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < largo; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.12;
    }
    return buf;
  }

  function lugar(x, y, z) {
    const p = ctx.createPanner();
    p.panningModel = "HRTF";
    p.distanceModel = "inverse";
    p.refDistance = 1;
    if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z);
    p.connect(maestro);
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
    pecho = lugar(0, -0.4, -0.3); // el corazón: al centro, abajo
    boca = lugar(0, 0.05, -0.45); // la respiración: cerca, al frente
    aire = ruido(3);
    document.addEventListener("visibilitychange", () => {
      if (!ctx) return;
      if (document.hidden) ctx.suspend();
      else if (activo) ctx.resume();
    });
    return true;
  }

  // Un golpe del corazón: un seno grave que cae de tono, con un poco de cuerpo arriba
  function golpe(t, tono, volumen) {
    for (const [mult, peso] of [[1, 1], [2.1, 0.22]]) {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(tono * mult * 1.7, t);
      o.frequency.exponentialRampToValueAtTime(tono * mult, t + 0.05);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(volumen * peso, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(g).connect(pecho);
      o.start(t);
      o.stop(t + 0.25);
    }
  }

  // Un soplo de aire: entra (más agudo) o sale (más grave y largo), filtrado para que suene cálido
  function soplo(t, dura, entra, volumen) {
    const src = ctx.createBufferSource();
    src.buffer = aire;
    const banda = ctx.createBiquadFilter();
    banda.type = "bandpass";
    banda.Q.value = 0.9;
    banda.frequency.setValueAtTime(entra ? 650 : 520, t);
    banda.frequency.linearRampToValueAtTime(entra ? 900 : 420, t + dura);
    const suave = ctx.createBiquadFilter();
    suave.type = "lowpass";
    suave.frequency.value = 1500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(volumen, t + dura * (entra ? 0.55 : 0.3));
    g.gain.linearRampToValueAtTime(0.0001, t + dura);
    src.connect(banda).connect(suave).connect(g).connect(boca);
    src.start(t, Math.random() * 1.5, dura + 0.05);
  }

  // Programador: deja agendados los sonidos de los próximos 200 ms
  function programar() {
    if (!activo) return;
    const m = META[meta];
    const ahora = ctx.currentTime;
    while (proximoGolpe < ahora + 0.2) {
      ppm += (ppmMeta - ppm) * 0.25; // el corazón cambia de ritmo poco a poco
      const periodo = 60 / ppm;
      const v = 0.55 * m.golpe * (0.75 + 0.35 * esfuerzo);
      golpe(proximoGolpe, m.tono, v);
      golpe(proximoGolpe + Math.min(0.3, periodo * 0.36), m.tono * 1.18, v * 0.62);
      const espera = Math.max(0, (proximoGolpe - ahora) * 1000);
      window.setTimeout(() => activo && alGolpe?.(ppm), espera);
      proximoGolpe += periodo;
    }
    while (proximoAire < ahora + 0.2) {
      // respiraciones por minuto: tranquilo ~11, entrenando ~26
      const rpm = (10 + Math.max(0, ppm - 60) * 0.24) * m.ritmoAire;
      const ciclo = 60 / rpm;
      const vol = 0.05 * m.aire * (0.6 + 0.8 * esfuerzo);
      soplo(proximoAire, ciclo * 0.38, true, vol * 0.8);
      soplo(proximoAire + ciclo * 0.45, ciclo * 0.45, false, vol);
      proximoAire += ciclo;
    }
  }

  return {
    get activo() { return activo; },
    encender() {
      if (!ctx && !montar()) return false;
      activo = true;
      ctx.resume();
      maestro.gain.cancelScheduledValues(ctx.currentTime);
      maestro.gain.setTargetAtTime(1, ctx.currentTime, 0.8);
      proximoGolpe = ctx.currentTime + 0.1;
      proximoAire = ctx.currentTime + 0.4;
      clearInterval(reloj);
      reloj = window.setInterval(programar, 50);
      return true;
    },
    apagar() {
      if (!ctx) return;
      activo = false;
      clearInterval(reloj);
      maestro.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
      window.setTimeout(() => { if (!activo) ctx.suspend(); }, 1500);
    },
    // ppm: latidos por minuto; e: esfuerzo de 0 (tranquilo) a 1 (entrenando)
    ritmo(nuevo, e = esfuerzo) { ppmMeta = nuevo; esfuerzo = e; },
    meta(m) { if (META[m]) meta = m; },
  };
}
