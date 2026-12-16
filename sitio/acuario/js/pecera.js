// Acuario Azulmar · la pecera 3D
// Los peces usan modelos 3D (carpeta modelos/): el payaso salió de TRELLIS y los demás de una foto (scripts/inflar_pez.py).
// Un buzo (también de TRELLIS) baja con el scroll hasta el fondo.
// En todos, el cuerpo ondula al nadar, la boca se abre y salen burbujas.
// El pez grande del inicio mira hacia el mouse y, si tocas la pecera, sopla burbujas.
// Si un modelo no carga, ese pez se hace con código y la página sigue igual.

import * as THREE from "../../vendor/three.module.min.js?v=08fd7545d1";

const L = 1.6; // medio largo del pez (cabeza en +X)
const H = 0.74; // medio alto
const W = 0.36; // medio ancho
const FOV = 40;
const CAM_Z = 10;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));

const NIEBLA_ARRIBA = new THREE.Color(0x0a4d78);
const NIEBLA_ABAJO = new THREE.Color(0x01060f);

const ESPECIES = {
  payaso: { cuerpo: 0xff7417, lomo: 0xd9480f, vientre: 0xffb36b, aleta: 0xff7a1f, cola: 0xff7a1f, bandas: [0.8, 0.52, 0.2] },
  cirujano: { cuerpo: 0x2f6fe6, lomo: 0x0b1f55, vientre: 0x5ea6ff, aleta: 0x163a8f, cola: 0xffcf1f, mancha: true },
  amarillo: { cuerpo: 0xffcf0d, lomo: 0xf0b400, vientre: 0xfff27a, aleta: 0xffd21a, cola: 0xffd21a, espina: true },
};

export async function iniciarPecera(canvas, { sinMovimiento = false } = {}) {
  // Los modelos se descargan a la vez; el que falle se reemplaza por el pez hecho con código
  const modelos = {};
  await Promise.all(
    Object.entries(MODELOS).map(async ([especie, { archivo }]) => {
      try {
        modelos[especie] = await cargarModelo(new URL(`../modelos/${archivo}`, import.meta.url));
      } catch (error) {
        console.warn(`Modelo ${archivo} no disponible, se usa el pez hecho con código:`, error);
      }
    })
  );
  const nuevoPez = (especie) =>
    modelos[especie] ? crearPezModelo(modelos[especie], MODELOS[especie]) : crearPez(especie, texEscamas);

  const esTel = matchMedia("(max-width: 760px), (pointer: coarse)").matches;
  let aspecto = innerWidth / Math.max(1, innerHeight);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !esTel, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, esTel ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  camara.position.set(0, 0, CAM_Z);
  const colorNiebla = new THREE.Color();
  escena.fog = new THREE.FogExp2(0x0a4d78, 0.03);
  escena.environment = crearEntorno(renderer);

  const hemi = new THREE.HemisphereLight(0xbdf0ff, 0x1d4c6b, 1.3);
  const sol = new THREE.DirectionalLight(0xfff4dc, 2.6);
  sol.position.set(2, 8, 5);
  const contra = new THREE.DirectionalLight(0x4fd1ff, 1.3);
  contra.position.set(-5, 2, -6);
  const frente = new THREE.DirectionalLight(0xffffff, 1.2);
  frente.position.set(1.5, 1, 10);
  escena.add(hemi, sol, contra, frente);

  const texEscamas = texturaEscamas();
  const texBurbuja = texturaBurbuja();
  const texPunto = texturaPunto();

  // ---------- Peces ----------
  const peces = [];
  const cantidad = sinMovimiento ? 5 : esTel ? 6 : 11;
  for (let i = 0; i < cantidad; i++) {
    const r = Math.random();
    // El betta y el iridiscente solo existen como modelo: si no cargan, sale un cirujano hecho con código
    const especie = r < 0.4 ? "payaso" : r < 0.65 ? "cirujano" : r < 0.85 ? "iridiscente" : "betta";
    const pez = nuevoPez(modelos[especie] || ESPECIES[especie] ? especie : "cirujano");
    pez.especie = especie;
    reiniciarFondo(pez, true);
    escena.add(pez.grupo);
    peces.push(pez);
  }
  const heroe = nuevoPez("payaso");
  heroe.esHeroe = true;
  const ancla = document.querySelector(".hero__ancla");
  escena.add(heroe.grupo);
  peces.push(heroe);

  // ---------- Burbujas ----------
  const burbujas = [];
  const impulso = new THREE.Vector3();
  function soltarBurbuja(pos, vel, tam) {
    let b = burbujas.find((x) => !x.activa);
    if (!b) {
      if (burbujas.length > 160) return;
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBurbuja, transparent: true, depthWrite: false }));
      escena.add(sprite);
      b = { sprite, vel: new THREE.Vector3() };
      burbujas.push(b);
    }
    b.activa = true;
    b.sprite.visible = true;
    b.sprite.position.copy(pos);
    b.vel.copy(vel);
    b.tam = tam;
    b.vida = 0;
    b.fase = Math.random() * 6.28;
  }

  // ---------- Buzo ----------
  // Se descarga aparte (pesa más) para no atrasar a los peces. Baja con el scroll y llega al fondo al final de la página.
  let buzo = null;
  cargarModelo(new URL("../modelos/buzo.glb", import.meta.url))
    .then((m) => {
      buzo = crearBuzo(m, texPunto, esTel);
      escena.add(buzo.grupo);
      if (sinMovimiento) requestAnimationFrame(cuadro);
    })
    .catch((error) => console.warn("Modelo del buzo no disponible:", error));

  // ---------- Nieve marina y bioluminiscencia ----------
  const nieve = crearParticulas(esTel ? 160 : 320, 0xd8f4ff, 0.045, 0.5, texPunto, false);
  const biolum = crearParticulas(esTel ? 70 : 140, null, 0.12, 0, texPunto, true);
  escena.add(nieve.puntos, biolum.puntos);

  // ---------- Mouse / toque ----------
  const puntero = new THREE.Vector2(0.3, 0);
  let tienePuntero = false;
  let ultimoPuntero = -10;
  addEventListener(
    "pointermove",
    (e) => {
      puntero.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      tienePuntero = true;
      ultimoPuntero = t;
    },
    { passive: true }
  );
  addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button, input, dialog, summary")) return;
    puntero.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    tienePuntero = true;
    ultimoPuntero = t;
    abrirBoca(heroe, 6);
  });

  // ---------- Tamaño ----------
  function ajustar() {
    renderer.setSize(innerWidth, innerHeight, false);
    aspecto = innerWidth / innerHeight;
    camara.aspect = aspecto;
    camara.updateProjectionMatrix();
  }
  addEventListener("resize", ajustar);
  ajustar();
  const medioAlto = (z) => TAN * (CAM_Z - z);
  const medioAncho = (z) => medioAlto(z) * aspecto;

  // ---------- Animación ----------
  const reloj = new THREE.Clock();
  const tmp = new THREE.Vector3();
  const objetivo = new THREE.Vector3();
  const guia = new THREE.Object3D();
  let t = 0;

  function reiniciarFondo(pez, alInicio) {
    const z = -2.5 - Math.random() * 6.5;
    pez.z = z;
    pez.dir = Math.random() < 0.5 ? 1 : -1;
    pez.vel = 0.5 + Math.random() * 0.9;
    pez.escala = esTel ? 0.16 + Math.random() * 0.16 : 0.22 + Math.random() * 0.28;
    pez.fase = Math.random() * 6.28;
    pez.amp = 0.15 + Math.random() * 0.4;
    pez.proximaBoca = 2 + Math.random() * 6;
    // Hasta qué profundidad baja (0 a 1 de la página): los peces de arrecife no llegan al abismo
    const [desde, hasta] = ZONAS[pez.especie] ?? [0.3, 0.45];
    pez.profMax = desde + Math.random() * (hasta - desde);
    const hh = TAN * (CAM_Z - z);
    pez.yBase = (Math.random() * 2 - 1) * hh * 0.85;
    const hw = hh * (aspecto || 1.6);
    pez.grupo.position.set(alInicio ? (Math.random() * 2 - 1) * hw : -pez.dir * (hw + 2.5), pez.yBase, z);
    pez.grupo.scale.setScalar(pez.escala);
  }

  function abrirBoca(pez, burbujasPorSoltar) {
    if (pez.boca.anim > 0) {
      // Ya está abierta: suelta las burbujas extra en esta misma bocanada
      pez.boca.pendientes = Math.min(pez.boca.pendientes + burbujasPorSoltar, 12);
      return;
    }
    pez.boca.anim = 0.0001;
    pez.boca.pendientes = burbujasPorSoltar;
    pez.boca.soltadas = 0;
  }

  function actualizarBoca(pez, dt) {
    const b = pez.boca;
    if (b.anim <= 0) return;
    b.anim += dt / 1.1;
    const apertura = Math.sin(Math.min(1, b.anim) * Math.PI);
    b.fijar(apertura);
    // Las burbujas salen mientras la boca está abierta
    const debe = Math.floor(THREE.MathUtils.clamp((b.anim - 0.25) / 0.5, 0, 1) * b.pendientes);
    while (b.soltadas < debe) {
      b.soltadas++;
      b.marca.getWorldPosition(tmp);
      pez.grupo.getWorldDirection(impulso); // hacia donde mira la cabeza
      impulso.multiplyScalar(0.5 + Math.random() * 0.3);
      impulso.y += 0.25;
      const s = pez.grupo.scale.x;
      soltarBurbuja(tmp, impulso, (0.1 + Math.random() * 0.12) * (0.5 + s * 0.7));
    }
    if (b.anim >= 1) {
      b.anim = 0;
      b.fijar(0);
    }
  }

  // El buzo: a la derecha, baja (o sube) siguiendo el scroll, mira hacia donde va y patea con las aletas
  function moverBuzo(dt, prof) {
    const p = buzo.grupo.position;
    const z = -1.4;
    const hh = medioAlto(z);
    const hw = medioAncho(z);
    const metaY = THREE.MathUtils.lerp(hh * 0.62, -hh * 0.6, THREE.MathUtils.clamp(prof / 0.97, 0, 1));
    const antes = p.y;
    p.y += (metaY - p.y) * (1 - Math.exp(-dt * 1.8));
    p.x = hw * (esTel ? 0.5 : 0.64) + Math.sin(t * 0.25) * 0.3;
    p.z = z;
    const vy = (p.y - antes) / Math.max(dt, 1e-3);
    buzo.vy += (vy - buzo.vy) * (1 - Math.exp(-dt * 3));
    // Como un buzo de verdad: baja de cabeza (unos 60°), sube con la cabeza arriba y se endereza al llegar al fondo.
    // Recuerda el último sentido, para no acostarse cada vez que el scroll se detiene.
    if (buzo.vy < -0.05) buzo.sentido = -1;
    else if (buzo.vy > 0.05) buzo.sentido = 1;
    const enFondo = prof > 0.95;
    const metaAng = enFondo ? 0 : buzo.sentido < 0 ? -1.05 : 0.6;
    buzo.ang += (metaAng - buzo.ang) * (1 - Math.exp(-dt * 1.5));
    objetivo.set(p.x - Math.cos(buzo.ang), p.y + Math.sin(buzo.ang), p.z + 0.35);
    guia.position.copy(p);
    guia.lookAt(objetivo);
    buzo.grupo.quaternion.slerp(guia.quaternion, 1 - Math.exp(-dt * 2.5));
    buzo.uniforms.uTiempo.value += dt * (1 + Math.min(Math.abs(buzo.vy), 2) * 1.2);
    // Respira por el regulador: cada pocos segundos suelta una fila de burbujas
    buzo.proxima -= dt;
    if (buzo.proxima <= 0 && Math.abs(p.y) < hh + 0.5) {
      buzo.regulador.getWorldPosition(tmp);
      for (let i = 0; i < 5; i++) {
        impulso.set((Math.random() - 0.5) * 0.15, 0.3 + i * 0.12, (Math.random() - 0.5) * 0.15);
        soltarBurbuja(tmp, impulso, 0.06 + Math.random() * 0.08);
      }
      buzo.proxima = 3 + Math.random() * 2;
    }
    // La lámpara se enciende en lo profundo
    buzo.luz.material.opacity = THREE.MathUtils.smoothstep(prof, 0.5, 0.85) * (0.85 + 0.15 * Math.sin(t * 7));
  }

  // Pez principal: nada de verdad (velocidad y aceleración), nunca se teletransporta.
  // - Si mueves el mouse (o tocas la pantalla), va a buscarlo y da la vuelta de frente cuando cambias de lado.
  // - Si no, pasea en el hueco del inicio (.hero__ancla); al bajar la página se queda acompañando, más pequeño.
  const velHeroe = new THREE.Vector3();
  const metaHeroe = new THREE.Vector3();
  let miraHeroe = -1; // -1 = hacia la izquierda, 1 = hacia la derecha
  let escalaHeroe = 0.8;
  let profActual = 0;
  heroe.grupo.position.set(medioAncho(0) * 0.45, 0, 0);
  function moverHeroe(dt) {
    const hh = medioAlto(0);
    const hw = medioAncho(0);
    const p = heroe.grupo.position;
    const caja = ancla ? ancla.getBoundingClientRect() : null;
    const anclaVisible = caja && caja.bottom > innerHeight * 0.25 && caja.top < innerHeight * 0.75;

    // Tamaño: el del hueco del inicio; más pequeño cuando acompaña el resto de la página
    const metaEscala = anclaVisible ? THREE.MathUtils.clamp(((caja.width / innerWidth) * 2 * hw) / 4.6, 0.42, 1.05) : esTel ? 0.38 : 0.55;
    escalaHeroe += (metaEscala - escalaHeroe) * (1 - Math.exp(-dt * 1.5));
    heroe.grupo.scale.setScalar(escalaHeroe);

    const salidaHeroe = THREE.MathUtils.smoothstep(profActual, 0.3, 0.42);
    const persigue = tienePuntero && t - ultimoPuntero < 3.5 && salidaHeroe < 0.2;
    if (persigue) {
      // Se detiene un poco antes del puntero, con la boca hacia él, para no taparlo
      const px = puntero.x * hw;
      const py = puntero.y * hh;
      const lado = p.x > px ? 1 : -1;
      metaHeroe.set(px + lado * 1.7 * escalaHeroe, py, 0);
    } else if (anclaVisible) {
      const cx = ((caja.left + caja.width / 2) / innerWidth) * 2 - 1;
      const cy = -(((caja.top + caja.height / 2) / innerHeight) * 2 - 1);
      metaHeroe.set(cx * hw + Math.sin(t * 0.35) * 0.6 * escalaHeroe, cy * hh + Math.sin(t * 0.8) * 0.2, 0);
    } else {
      metaHeroe.set(hw * 0.55 + Math.sin(t * 0.2) * hw * 0.2, Math.sin(t * 0.27) * hh * 0.45, 0);
    }
    // Que no se salga de la pantalla
    const margenX = 1.7 * escalaHeroe;
    const margenY = 1.1 * escalaHeroe;
    metaHeroe.x = THREE.MathUtils.clamp(metaHeroe.x, -hw + margenX, hw - margenX);
    metaHeroe.y = THREE.MathUtils.clamp(metaHeroe.y, -hh + margenY, hh - margenY - 0.4);
    // El pez payaso vive en el arrecife: pasando el arrecife se despide nadando hacia arriba
    // y vuelve nadando cuando regresas
    metaHeroe.y += salidaHeroe * hh * 2.6;
    heroe.grupo.visible = !(salidaHeroe > 0.95 && p.y > hh + 2.5);

    // Nado: acelera hacia la meta con una velocidad máxima y frena al llegar
    tmp.subVectors(metaHeroe, p);
    const dist = tmp.length();
    const maxVel = (persigue ? 4.2 : 1.6) * (0.6 + escalaHeroe * 0.6);
    tmp.setLength(Math.min(maxVel, dist * 1.6));
    velHeroe.lerp(tmp, 1 - Math.exp(-dt * (persigue ? 2.4 : 1.4)));
    p.addScaledVector(velHeroe, dt);
    p.z = 0;

    // Hacia dónde mira: hacia donde nada; si está casi quieto, hacia el puntero
    const rapidez = velHeroe.length();
    if (velHeroe.x > 0.35) miraHeroe = 1;
    else if (velHeroe.x < -0.35) miraHeroe = -1;
    else if (persigue && Math.abs(puntero.x * hw - p.x) > 0.6) miraHeroe = Math.sign(puntero.x * hw - p.x);
    // El 0.3 hacia la cámara hace que al dar la vuelta pase de frente, como un pez real
    objetivo.set(p.x + miraHeroe, p.y + THREE.MathUtils.clamp(velHeroe.y * 0.35, -0.75, 0.75), p.z + 0.3);
    guia.position.copy(p);
    guia.lookAt(objetivo);
    heroe.grupo.quaternion.slerp(guia.quaternion, 1 - Math.exp(-dt * 3.2));
    // La cola late más rápido y más fuerte cuando nada rápido
    heroe.uniforms.uTiempo.value += dt * (1.3 + rapidez * 1.1);
    heroe.uniforms.uAmp.value = 0.06 + Math.min(rapidez, 3) * 0.025;
  }

  function cuadro() {
    const dt = Math.min(reloj.getDelta(), 0.05);
    t += dt;
    const alto = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const prof = THREE.MathUtils.clamp(scrollY / alto, 0, 1);
    profActual = prof;

    // Luz y color del agua según la profundidad
    hemi.intensity = THREE.MathUtils.lerp(1.4, 0.3, prof);
    sol.intensity = THREE.MathUtils.lerp(2.6, 0.12, Math.min(1, prof * 1.6));
    colorNiebla.copy(NIEBLA_ARRIBA).lerp(NIEBLA_ABAJO, prof);
    escena.fog.color.copy(colorNiebla);
    escena.fog.density = THREE.MathUtils.lerp(0.03, 0.08, prof);
    frente.intensity = THREE.MathUtils.lerp(1.2, 0.35, prof);

    // Peces de fondo
    for (const pez of peces) {
      if (pez.esHeroe) continue;
      const p = pez.grupo.position;
      p.x += pez.dir * pez.vel * dt;
      const vy = Math.cos(t * 0.6 + pez.fase) * pez.amp * 0.6;
      // Más abajo de su zona se quedan arriba: al bajar la página "suben" y salen de la vista
      const hz = medioAlto(p.z);
      const fuera = THREE.MathUtils.smoothstep(prof, pez.profMax, pez.profMax + 0.18);
      p.y = pez.yBase + Math.sin(t * 0.6 + pez.fase) * pez.amp + fuera * hz * 2.3;
      pez.grupo.visible = fuera < 0.98;
      if (!pez.grupo.visible) continue;
      objetivo.set(p.x + pez.dir, p.y + vy * 0.5, p.z);
      guia.position.copy(p);
      guia.lookAt(objetivo);
      pez.grupo.quaternion.slerp(guia.quaternion, 1 - Math.exp(-dt * 4));
      pez.uniforms.uTiempo.value += dt * (1.3 + pez.vel);
      if (Math.abs(p.x) > medioAncho(p.z) + 3) reiniciarFondo(pez, false);
      pez.proximaBoca -= dt;
      if (pez.proximaBoca <= 0) {
        abrirBoca(pez, 2 + Math.floor(Math.random() * 3));
        pez.proximaBoca = 4 + Math.random() * 7;
      }
      aletear(pez, t);
      actualizarBoca(pez, dt);
      ocultarOjoTrasero(pez, camara);
    }

    moverHeroe(dt);
    heroe.proximaBoca = (heroe.proximaBoca ?? 2.5) - dt;
    if (heroe.proximaBoca <= 0) {
      abrirBoca(heroe, 4);
      heroe.proximaBoca = 5 + Math.random() * 3;
    }
    aletear(heroe, t);
    actualizarBoca(heroe, dt);
    ocultarOjoTrasero(heroe, camara);

    if (buzo) moverBuzo(dt, prof);

    // Burbujas: suben, se mecen, crecen un poco y desaparecen arriba
    for (const b of burbujas) {
      if (!b.activa) continue;
      b.vida += dt;
      b.vel.x *= 1 - dt * 1.8;
      b.vel.z *= 1 - dt * 1.8;
      b.vel.y = Math.min(b.vel.y + dt * 1.8, 0.9 + b.tam * 6);
      const s = b.sprite.position;
      s.addScaledVector(b.vel, dt);
      s.x += Math.sin(b.vida * 6 + b.fase) * 0.006;
      const tam = b.tam * (1 + Math.min(b.vida * 0.3, 0.7));
      b.sprite.scale.set(tam, tam * 0.94, 1);
      if (s.y > medioAlto(s.z) + 0.6 || b.vida > 12) {
        b.activa = false;
        b.sprite.visible = false;
      }
    }

    // Burbujas sueltas que suben del fondo
    if (!esTel || Math.random() < 0.5) {
      if (Math.random() < dt * 1.2) {
        const z = -1 - Math.random() * 5;
        tmp.set((Math.random() * 2 - 1) * medioAncho(z), -medioAlto(z) - 0.3, z);
        soltarBurbuja(tmp, impulso.set(0, 0.4, 0), 0.06 + Math.random() * 0.08);
      }
    }

    nieve.mover(dt, t, medioAlto, medioAncho);
    nieve.material.opacity = 0.45 * (1 - prof * 0.4);
    biolum.mover(dt * 0.3, t, medioAlto, medioAncho);
    biolum.material.opacity = THREE.MathUtils.smoothstep(prof, 0.55, 0.9) * (0.75 + 0.25 * Math.sin(t * 2));

    renderer.render(escena, camara);
  }

  if (sinMovimiento) {
    cuadro();
    addEventListener("scroll", () => requestAnimationFrame(cuadro), { passive: true });
    addEventListener("resize", () => requestAnimationFrame(cuadro));
    return;
  }

  // Pausa cuando la pestaña no se ve: no gasta batería
  const correr = () => renderer.setAnimationLoop(document.hidden ? null : cuadro);
  document.addEventListener("visibilitychange", () => {
    reloj.getDelta();
    correr();
  });
  correr();
}

// =====================================================================
// Construcción de un pez
// =====================================================================

// Grosor del pez a lo largo del cuerpo: t = 0 en la cola, 1 en la punta de la cabeza
function perfil(t) {
  const c = 0.6;
  if (t >= c) return Math.sqrt(Math.max(0, 1 - ((t - c) / (1 - c)) ** 2));
  const u = t / c;
  return 0.12 + 0.88 * Math.pow(Math.sin((u * Math.PI) / 2), 1.25);
}

function colorDe(especie, t, yn, out, tmp) {
  const e = ESPECIES[especie];
  out.setHex(e.cuerpo);
  if (yn > 0) out.lerp(tmp.setHex(e.lomo), Math.pow(Math.min(1, yn * 1.1), 1.6));
  else out.lerp(tmp.setHex(e.vientre), Math.pow(Math.min(1, -yn), 1.2) * 0.9);

  if (e.bandas) {
    for (const b of e.bandas) {
      const centro = b + 0.03 * (1 - yn * yn);
      const ancho = b > 0.7 ? 0.05 : b < 0.3 ? 0.032 : 0.058;
      const d = Math.abs(t - centro);
      if (d < ancho) out.setHex(0xfbfbf7);
      else if (d < ancho + 0.014) out.setHex(0x14100e);
    }
    if (t < 0.06) out.lerp(tmp.setHex(0x1a120e), 0.7);
  }
  if (e.mancha) {
    // La "paleta" oscura del pez cirujano
    const borde = 0.12 + 0.55 * Math.abs(t - 0.52) * 1.6;
    if (yn > borde && t > 0.18 && t < 0.86) out.lerp(tmp.setHex(0x060d26), 0.9);
    if (t < 0.12) out.setHex(0xffcf1f);
  }
  if (e.espina && t < 0.09 && Math.abs(yn) < 0.35) out.setHex(0xffffff);
  return out;
}

function geometriaCuerpo(especie) {
  const g = new THREE.SphereGeometry(1, 72, 40);
  const pos = g.attributes.position;
  const colores = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const sx = pos.getX(i);
    const sy = pos.getY(i);
    const sz = pos.getZ(i);
    const r = Math.hypot(sx, sz);
    const t = (sy + 1) / 2;
    const p = perfil(t);
    const ny = r > 1e-5 ? sx / r : 0;
    const nz = r > 1e-5 ? sz / r : 0;
    let Y = ny * H * p;
    if (Y < 0) Y *= 0.88; // vientre un poco más plano
    pos.setXYZ(i, sy * L, Y, nz * W * p);
    colorDe(especie, t, ny, c, tmp);
    colores.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colores, 3));
  g.computeVertexNormals();
  return g;
}

// Aleta a partir de un contorno (en coordenadas del pez, para que ondule junto con el cuerpo)
function geometriaAleta(puntos) {
  const forma = new THREE.Shape();
  puntos.forEach(([x, y], i) => (i ? forma.lineTo(x, y) : forma.moveTo(x, y)));
  return new THREE.ShapeGeometry(forma, 12);
}

function contornoDorsal(t0, t1, alto, abajo) {
  const pts = [];
  const n = 18;
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n;
    const borde = H * perfil(t) * (abajo ? -0.82 : 0.93);
    const k = i / n;
    const crecimiento = Math.pow(Math.sin(Math.PI * Math.min(1, k * 1.15)), 0.7);
    pts.push([(2 * t - 1) * L - k * 0.18, borde + (abajo ? -1 : 1) * alto * crecimiento]);
  }
  for (let i = n; i >= 0; i--) {
    const t = t0 + ((t1 - t0) * i) / n;
    pts.push([(2 * t - 1) * L, H * perfil(t) * (abajo ? -0.7 : 0.8)]);
  }
  return pts;
}

function contornoCola() {
  const b = -L * 0.94;
  const pts = [[b, 0.11]];
  const curva = (x0, y0, cx, cy, x1, y1, n = 10) => {
    for (let i = 1; i <= n; i++) {
      const k = i / n;
      const x = (1 - k) * (1 - k) * x0 + 2 * (1 - k) * k * cx + k * k * x1;
      const y = (1 - k) * (1 - k) * y0 + 2 * (1 - k) * k * cy + k * k * y1;
      pts.push([x, y]);
    }
  };
  curva(b, 0.11, b - 0.4, 0.38, b - 0.82, 0.74);
  curva(b - 0.82, 0.74, b - 0.6, 0.2, b - 0.58, 0);
  curva(b - 0.58, 0, b - 0.6, -0.2, b - 0.82, -0.74);
  curva(b - 0.82, -0.74, b - 0.4, -0.38, b, -0.11);
  return pts;
}

// El cuerpo, la cola y las aletas ondulan con una onda que crece hacia la cola
function ondular(material, uniforms) {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uTiempo = uniforms.uTiempo;
    sh.uniforms.uAmp = uniforms.uAmp;
    sh.vertexShader =
      "uniform float uTiempo;\nuniform float uAmp;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        float cola = clamp((${L.toFixed(2)} - position.x) / ${(2 * L).toFixed(2)}, 0.0, 1.4);
        transformed.z += sin(position.x * 2.1 - uTiempo * 6.5) * uAmp * cola * cola;`
      );
  };
  material.customProgramCacheKey = () => "pez-ondula";
}

function crearPez(especie, texEscamas) {
  const e = ESPECIES[especie];
  const uniforms = { uTiempo: { value: Math.random() * 10 }, uAmp: { value: 0.11 } };
  const interno = new THREE.Group();
  interno.rotation.y = -Math.PI / 2; // la cabeza (+X) pasa a mirar hacia +Z, para usar lookAt

  const matCuerpo = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.36,
    clearcoat: 0.8,
    clearcoatRoughness: 0.22,
    iridescence: 0.35,
    iridescenceIOR: 1.35,
    bumpMap: texEscamas,
    bumpScale: 1.6,
    envMapIntensity: 0.9,
  });
  ondular(matCuerpo, uniforms);
  interno.add(new THREE.Mesh(geometriaCuerpo(especie), matCuerpo));

  const matAleta = (color) => {
    const m = new THREE.MeshPhysicalMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.86,
      roughness: 0.45,
      sheen: 0.6,
      sheenColor: new THREE.Color(0xffffff),
      envMapIntensity: 0.6,
    });
    ondular(m, uniforms);
    return m;
  };
  interno.add(new THREE.Mesh(geometriaAleta(contornoCola()), matAleta(e.cola)));
  interno.add(new THREE.Mesh(geometriaAleta(contornoDorsal(0.3, 0.74, 0.42, false)), matAleta(e.aleta)));
  interno.add(new THREE.Mesh(geometriaAleta(contornoDorsal(0.22, 0.46, 0.3, true)), matAleta(e.aleta)));

  // Aletas pectorales: se mueven solas, como remos
  const pectorales = [];
  const formaPec = new THREE.Shape();
  formaPec.moveTo(0, 0.04);
  formaPec.quadraticCurveTo(-0.18, 0.22, -0.46, 0.12);
  formaPec.quadraticCurveTo(-0.34, -0.04, 0, -0.05);
  const geoPec = new THREE.ShapeGeometry(formaPec, 10);
  const matPec = new THREE.MeshPhysicalMaterial({ color: e.aleta, side: THREE.DoubleSide, transparent: true, opacity: 0.8, roughness: 0.5 });
  for (const lado of [1, -1]) {
    const pivote = new THREE.Group();
    pivote.position.set(L * 0.36, -H * 0.18, lado * W * 0.78);
    pivote.add(new THREE.Mesh(geoPec, matPec));
    pivote.userData.lado = lado;
    interno.add(pivote);
    pectorales.push(pivote);
  }

  const ojos = agregarOjos(interno, L * 0.66, H * 0.22, 0.205, 1);

  // Boca: labio de arriba fijo, mandíbula que gira, y la garganta oscura que se ve al abrir
  const colorCabeza = colorDe(especie, 0.97, 0, new THREE.Color(), new THREE.Color());
  const matLabio = new THREE.MeshPhysicalMaterial({ color: colorCabeza, roughness: 0.4, clearcoat: 0.6 });
  const geoEsfera = new THREE.SphereGeometry(1, 20, 12);
  const labio = new THREE.Mesh(geoEsfera, matLabio);
  labio.scale.set(0.075, 0.03, 0.06);
  labio.position.set(L * 0.975, -0.035, 0);
  const garganta = new THREE.Mesh(geoEsfera, new THREE.MeshStandardMaterial({ color: 0x1c0404, roughness: 0.9 }));
  garganta.scale.set(0.05, 0.036, 0.046);
  garganta.position.set(L * 0.955, -0.062, 0);
  const pivote = new THREE.Group();
  pivote.position.set(L * 0.925, -0.068, 0);
  const mandibula = new THREE.Mesh(geoEsfera, matLabio);
  mandibula.scale.set(0.072, 0.024, 0.05);
  mandibula.position.set(0.07, -0.008, 0);
  pivote.add(mandibula);
  const marca = new THREE.Object3D(); // de aquí salen las burbujas
  marca.position.set(L * 1.04, -0.06, 0);
  interno.add(labio, garganta, pivote, marca);

  const grupo = new THREE.Group();
  grupo.add(interno);
  const fijar = (apertura) => (pivote.rotation.z = -0.62 * apertura);
  return { grupo, uniforms, pectorales, ojos, boca: { fijar, marca, anim: 0, pendientes: 0, soltadas: 0 } };
}

// =====================================================================
// Pez con el modelo 3D generado con IA
// =====================================================================

// Lee el .glb a mano: es un solo objeto con posiciones, normales, UV y una textura JPEG.
// Así no hace falta traer el cargador completo de Three.js.
async function cargarModelo(url) {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const buf = await resp.arrayBuffer();
  const vista = new DataView(buf);
  if (vista.getUint32(0, true) !== 0x46546c67) throw new Error("No es un archivo glb");
  const largoJson = vista.getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, largoJson)));
  const inicioBin = 20 + largoJson + 8;
  const bytesDe = (indiceVista) => {
    const v = gltf.bufferViews[indiceVista];
    return buf.slice(inicioBin + (v.byteOffset || 0), inicioBin + (v.byteOffset || 0) + v.byteLength);
  };
  const acceso = (i, Tipo) => new Tipo(bytesDe(gltf.accessors[i].bufferView));

  const prim = gltf.meshes?.[0]?.primitives?.[0];
  if (!prim) throw new Error("El modelo no trae geometría");
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(acceso(prim.attributes.POSITION, Float32Array), 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(acceso(prim.attributes.NORMAL, Float32Array), 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(acceso(prim.attributes.TEXCOORD_0, Float32Array), 2));
  const TiposIndice = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array };
  geo.setIndex(new THREE.BufferAttribute(acceso(prim.indices, TiposIndice[gltf.accessors[prim.indices].componentType]), 1));

  const imagen = gltf.images[0];
  const mapa = new THREE.Texture(await createImageBitmap(new Blob([bytesDe(imagen.bufferView)], { type: imagen.mimeType })));
  mapa.flipY = false; // en glTF la textura ya viene orientada
  mapa.colorSpace = THREE.SRGBColorSpace;
  mapa.anisotropy = 4;
  mapa.needsUpdate = true;
  // La boca viene en los "extras" del modelo (la pone scripts/inflar_pez.py); si no, la del pez payaso
  const boca = gltf.nodes?.[0]?.extras?.boca ?? [1.4, 0.095];
  return { geo, mapa, boca: new THREE.Vector2(boca[0], boca[1]) };
}

// Zona de cada especie: de qué profundidad a qué profundidad (0 a 1 de la página) pueden dejar de verse.
// Arrecife (0 – 30 m): payaso y cirujano. Mar abierto: el iridiscente baja un poco más. En el abismo solo queda el buzo.
const ZONAS = { payaso: [0.28, 0.38], cirujano: [0.3, 0.45], betta: [0.25, 0.35], iridiscente: [0.42, 0.58] };

// Cada especie con modelo 3D. "ojo" tapa el ojo del modelo cuando sale feo (x, y, z, escala); null = se deja el de la foto.
// "foto" = modelo inflado desde una foto (scripts/inflar_pez.py): la foto ya trae su luz, así que lleva menos brillo.
const MODELOS = {
  payaso: { archivo: "pez-payaso.glb", ojo: [1.2, 0.192, 0.3, 1.05] },
  cirujano: { archivo: "pez-cirujano.glb", ojo: null, foto: true },
  iridiscente: { archivo: "pez-iridiscente.glb", ojo: null, foto: true },
  betta: { archivo: "pez-betta.glb", ojo: null, foto: true },
};

function crearPezModelo({ geo, mapa, boca }, { ojo, foto }) {
  const uniforms = {
    uTiempo: { value: Math.random() * 10 },
    uAmp: { value: 0.11 },
    uBoca: { value: 0 },
    uBocaPos: { value: boca }, // punto sobre el que gira la mandíbula (la cabeza está en +X)
  };
  const mat = new THREE.MeshPhysicalMaterial(
    foto
      ? { map: mapa, roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.4, envMapIntensity: 0.45 }
      : { map: mapa, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25, sheen: 0.3, sheenColor: new THREE.Color(0xffe2c4), envMapIntensity: 0.85 }
  );
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader =
      "uniform float uTiempo;\nuniform float uAmp;\nuniform float uBoca;\nuniform vec2 uBocaPos;\nvarying float vBoca;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        // Mandíbula: la parte de abajo de la punta gira hacia abajo; el labio de arriba sube un poco
        vec2 rb = position.xy - uBocaPos;
        float punta = smoothstep(-0.04, 0.08, rb.x);
        float abajo = punta * (1.0 - smoothstep(-0.04, 0.01, rb.y)) * smoothstep(-0.55, -0.35, rb.y);
        float arriba = punta * smoothstep(0.01, 0.06, rb.y) * (1.0 - smoothstep(0.22, 0.4, rb.y));
        float ang = -0.65 * uBoca * abajo + 0.2 * uBoca * arriba;
        transformed.xy = uBocaPos + mat2(cos(ang), sin(ang), -sin(ang), cos(ang)) * (transformed.xy - uBocaPos);
        // La piel que se estira entre los labios es la garganta: se pinta oscura
        vBoca = uBoca * punta * (1.0 - abajo) * (1.0 - arriba) * step(-0.3, rb.y) * step(rb.y, 0.2);
        // Nado: una onda que crece hacia la cola
        float cola = clamp((${L.toFixed(2)} - position.x) / ${(2 * L).toFixed(2)}, 0.0, 1.4);
        transformed.z += sin(position.x * 2.1 - uTiempo * 6.5) * uAmp * cola * cola;`
      );
    sh.fragmentShader =
      "varying float vBoca;\n" +
      sh.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.09, 0.01, 0.01), clamp(vBoca * 1.6, 0.0, 0.92));`
      );
  };
  mat.customProgramCacheKey = () => "pez-modelo";

  const malla = new THREE.Mesh(geo, mat);
  const interno = new THREE.Group();
  interno.rotation.y = -Math.PI / 2; // la cabeza (+X) pasa a mirar hacia +Z, para usar lookAt
  interno.scale.setScalar(0.9);
  const marca = new THREE.Object3D(); // de aquí salen las burbujas
  marca.position.set(boca.x + 0.25, boca.y, 0);
  interno.add(malla, marca);
  const ojos = ojo ? agregarOjos(interno, ...ojo) : [];
  const grupo = new THREE.Group();
  grupo.add(interno);
  const fijar = (apertura) => (uniforms.uBoca.value = apertura);
  return { grupo, uniforms, pectorales: [], ojos, boca: { fijar, marca, anim: 0, pendientes: 0, soltadas: 0 } };
}

// Ojos: globo negro brillante con un aro dorado (el iris) y un punto de luz
const matOjo = new THREE.MeshPhysicalMaterial({ color: 0x050505, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 });
const matIris = new THREE.MeshPhysicalMaterial({ color: 0xc8901e, roughness: 0.3, metalness: 0.2, clearcoat: 0.8 });
const matBrillo = new THREE.MeshBasicMaterial({ color: 0xffffff });
const geoOjo = new THREE.SphereGeometry(0.07, 24, 16);
const geoIris = new THREE.TorusGeometry(0.056, 0.013, 10, 28);
const geoBrillo = new THREE.SphereGeometry(0.012, 8, 6);

function agregarOjos(interno, x, y, z, escala) {
  const ojos = [];
  for (const lado of [1, -1]) {
    const ojo = new THREE.Group();
    ojo.position.set(x, y, lado * z);
    ojo.scale.setScalar(escala);
    const iris = new THREE.Mesh(geoIris, matIris);
    iris.position.z = lado * 0.04;
    const brillo = new THREE.Mesh(geoBrillo, matBrillo);
    brillo.position.set(0.02, 0.024, lado * 0.066);
    ojo.add(new THREE.Mesh(geoOjo, matOjo), iris, brillo);
    ojo.userData.lado = lado;
    interno.add(ojo);
    ojos.push(ojo);
  }
  return ojos;
}

// =====================================================================
// Buzo (modelo de TRELLIS optimizado con scripts/optimizar_glb.py: cabeza hacia +Z, espalda hacia +Y, mide 1 de largo)
// =====================================================================

function crearBuzo({ geo, mapa }, texPunto, esTel) {
  const uniforms = { uTiempo: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({ map: mapa, roughness: 0.6, envMapIntensity: 0.6 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader =
      "uniform float uTiempo;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        // Patada de aletas: las piernas suben y bajan, una contra la otra, más fuerte hacia las puntas
        float pierna = 1.0 - smoothstep(-0.45, -0.1, position.z);
        float lado = position.x > 0.0 ? 1.0 : -1.0;
        transformed.y += sin(uTiempo * 4.0 + lado * 1.5708) * 0.07 * pierna * pierna;`
      );
  };
  mat.customProgramCacheKey = () => "buzo";

  const interno = new THREE.Group();
  interno.scale.setScalar(esTel ? 1.1 : 1.8);
  const regulador = new THREE.Object3D();
  regulador.position.set(0, 0.17, 0.47);
  const luz = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texPunto, color: 0xfff1b0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })
  );
  luz.position.set(0, -0.2, 0.5);
  luz.scale.setScalar(0.5);
  interno.add(new THREE.Mesh(geo, mat), regulador, luz);
  const grupo = new THREE.Group();
  grupo.add(interno);
  grupo.position.set(3, 8, -1.4); // empieza arriba, fuera de la pantalla
  return { grupo, uniforms, regulador, luz, vy: 0, sentido: -1, ang: -1.05, proxima: 2 };
}

// El ojo del lado de atrás se esconde: si no, asoma por el borde cuando el pez gira hacia la cámara
const _haciaCamara = new THREE.Vector3();
const _afuera = new THREE.Vector3();
function ocultarOjoTrasero(pez, camara) {
  for (const ojo of pez.ojos) {
    ojo.getWorldPosition(_haciaCamara);
    _haciaCamara.subVectors(camara.position, _haciaCamara);
    ojo.getWorldDirection(_afuera).multiplyScalar(ojo.userData.lado);
    ojo.visible = _afuera.dot(_haciaCamara) > 0;
  }
}

function aletear(pez, t) {
  const v = 5 + (pez.vel || 0.6) * 2;
  for (const p of pez.pectorales) p.rotation.y = p.userData.lado * (0.55 + Math.sin(t * v + p.userData.lado) * 0.35);
}

// =====================================================================
// Texturas hechas con canvas (sin descargar imágenes)
// =====================================================================

function texturaEscamas() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#7a7a7a";
  g.fillRect(0, 0, 256, 256);
  const s = 32;
  for (let fila = -1; fila <= 17; fila++) {
    for (let col = -1; col <= 9; col++) {
      const x = col * s + (fila % 2 ? s / 2 : 0);
      const y = fila * s * 0.5;
      const grad = g.createRadialGradient(x, y - s * 0.1, s * 0.05, x, y, s * 0.62);
      grad.addColorStop(0, "#b4b4b4");
      grad.addColorStop(0.75, "#8c8c8c");
      grad.addColorStop(1, "#3c3c3c");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x, y, s * 0.62, 0, Math.PI);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(7, 12);
  return t;
}

function texturaBurbuja() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 10, 64, 64, 62);
  grad.addColorStop(0, "rgba(255,255,255,0.03)");
  grad.addColorStop(0.68, "rgba(190,240,255,0.16)");
  grad.addColorStop(0.9, "rgba(240,253,255,0.95)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.beginPath();
  g.arc(64, 64, 62, 0, Math.PI * 2);
  g.fill();
  // Reflejo de luz arriba a la izquierda
  g.fillStyle = "rgba(255,255,255,0.85)";
  g.beginPath();
  g.ellipse(44, 40, 14, 8, -0.7, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "rgba(255,255,255,0.5)";
  g.beginPath();
  g.arc(84, 90, 5, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function texturaPunto() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.55)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// Entorno con degradado (luz de la superficie arriba, oscuridad abajo) para los reflejos
function crearEntorno(renderer) {
  const s = new THREE.Scene();
  const geo = new THREE.SphereGeometry(10, 32, 16);
  const p = geo.attributes.position;
  const colores = [];
  const arriba = new THREE.Color(0xc8f6ff);
  const medio = new THREE.Color(0x1a7fb5);
  const abajo = new THREE.Color(0x020b18);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 10;
    if (y > 0) c.copy(medio).lerp(arriba, Math.pow(y, 0.6));
    else c.copy(medio).lerp(abajo, Math.pow(-y, 0.7));
    colores.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colores, 3));
  s.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.04).texture;
  pm.dispose();
  return tex;
}

// Partículas que flotan: nieve marina (blanca) o bioluminiscencia (cian y violeta, solo en lo profundo)
function crearParticulas(n, color, tam, opacidad, mapa, brillo) {
  const pos = new Float32Array(n * 3);
  const vel = new Float32Array(n);
  const geo = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() * 2 - 1) * 12;
    pos[i * 3 + 1] = (Math.random() * 2 - 1) * 6;
    pos[i * 3 + 2] = -8 + Math.random() * 10;
    vel[i] = 0.05 + Math.random() * 0.15;
  }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const material = new THREE.PointsMaterial({
    size: tam,
    map: mapa,
    transparent: true,
    opacity: opacidad,
    depthWrite: false,
    sizeAttenuation: true,
  });
  if (brillo) {
    const colores = new Float32Array(n * 3);
    const a = new THREE.Color(0x3fe0ff);
    const b = new THREE.Color(0x9b7bff);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      c.copy(a).lerp(b, Math.random());
      colores.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colores, 3));
    material.vertexColors = true;
    material.blending = THREE.AdditiveBlending;
    material.fog = false;
  } else {
    material.color = new THREE.Color(color);
  }
  const puntos = new THREE.Points(geo, material);
  return {
    puntos,
    material,
    mover(dt, t, medioAlto, medioAncho) {
      for (let i = 0; i < n; i++) {
        const z = pos[i * 3 + 2];
        pos[i * 3 + 1] -= vel[i] * dt;
        pos[i * 3] += Math.sin(t * 0.3 + i) * 0.04 * dt;
        const hh = medioAlto(z) + 0.5;
        if (pos[i * 3 + 1] < -hh) {
          pos[i * 3 + 1] = hh;
          pos[i * 3] = (Math.random() * 2 - 1) * medioAncho(z);
        }
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
