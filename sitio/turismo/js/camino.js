// Camino Chapín · el camino de papel en 3D
// Caminas en primera persona por una vereda; a los lados están las maquetas de cada destino.
// Al llegar a una, la cabeza voltea a verla. El cielo cambia de color en cada parada.

import * as THREE from "../../vendor/three.module.min.js?v=08fd7545d1";
import { pintarEscena, pintarArbol, pintarNube, pintarCerros, pintarPapel } from "./papel.js?v=9d729dacf1";

// La ilustración de cada parada (papel recortado, sin fondo) y su proporción ancho / alto.
// Si una parada no tiene imagen, se usa el dibujo hecho con código (papel.js).
const IMAGENES = {
  antigua: ["img/paradas/antigua.webp", 1.396],
  atitlan: ["img/paradas/atitlan.webp", 1.43],
  chichicastenango: ["img/paradas/chichicastenango.webp", 1.407],
  semuc: ["img/paradas/semuc.webp", 1.404],
  tikal: ["img/paradas/tikal.webp", 1.381],
  livingston: ["img/paradas/livingston.webp", 1.453],
};

// Cielo de cada parada: arriba, horizonte y cuánta luz hay
const CIELOS = {
  inicio: { arriba: "#7cc6f0", abajo: "#fde7c4", luz: 1 },
  antigua: { arriba: "#6fb6ea", abajo: "#ffe3b8", luz: 1 },
  atitlan: { arriba: "#a98ad8", abajo: "#ffc8b0", luz: 0.92 },
  chichicastenango: { arriba: "#4aa8ec", abajo: "#e6f4ff", luz: 1.05 },
  semuc: { arriba: "#5cc6c8", abajo: "#e9fbe8", luz: 1 },
  tikal: { arriba: "#e2557d", abajo: "#ffb35c", luz: 0.85 },
  livingston: { arriba: "#14204a", abajo: "#5a4a8a", luz: 0.5 },
};

const INICIO = 26; // metros de camino antes de la primera parada
const ENTRE = 46; // metros entre paradas
const FINAL = 40; // metros después de la última
const ALTURA = 1.7; // los ojos de quien camina

export async function iniciarCamino(canvas, { paradas, sinMovimiento = false, fin = 0.6 }) {
  const esTel = matchMedia("(max-width: 760px), (pointer: coarse)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !esTel, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, esTel ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(58, 1, 0.1, 400);
  const niebla = new THREE.Fog(0xffffff, 30, 140);
  escena.fog = niebla;

  const luzCielo = new THREE.HemisphereLight(0xffffff, 0x9a8a6a, 1.6);
  const sol = new THREE.DirectionalLight(0xfff1d6, 1.3);
  sol.position.set(-20, 40, 10);
  escena.add(luzCielo, sol);

  const textura = (lienzo, repetir = 0) => {
    const t = new THREE.CanvasTexture(lienzo);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (repetir) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repetir, repetir);
    }
    return t;
  };

  // ---------- El cielo: un domo con degradado ----------
  const uCielo = { uArriba: { value: new THREE.Color() }, uAbajo: { value: new THREE.Color() } };
  const domo = new THREE.Mesh(
    new THREE.SphereGeometry(300, 32, 16),
    new THREE.ShaderMaterial({
      uniforms: uCielo,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader:
        "uniform vec3 uArriba; uniform vec3 uAbajo; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y * 2.2, 0.0, 1.0); gl_FragColor = vec4(mix(uAbajo, uArriba, pow(h, 0.7)), 1.0); }",
    })
  );
  escena.add(domo);

  // ---------- La vereda ----------
  const n = paradas.length;
  const largo = INICIO + (n - 1) * ENTRE + FINAL;
  const puntos = [];
  for (let d = 0; d <= largo + 20; d += 14) puntos.push(new THREE.Vector3(Math.sin(d * 0.045) * 7 + Math.sin(d * 0.013) * 5, 0, -d));
  const curva = new THREE.CatmullRomCurve3(puntos);
  const total = curva.getLength();
  const en = (d) => curva.getPointAt(Math.min(Math.max(d / total, 0), 1));
  const tangente = (d) => curva.getTangentAt(Math.min(Math.max(d / total, 0), 1));
  const ARRIBA = new THREE.Vector3(0, 1, 0);
  const lado = (d) => new THREE.Vector3().crossVectors(tangente(d), ARRIBA).normalize(); // hacia la derecha

  const papel = textura(pintarPapel(), 6);
  function cinta(ancho, y, color) {
    const pos = [];
    const uv = [];
    const idx = [];
    const pasos = 500;
    for (let k = 0; k <= pasos; k++) {
      const d = (k / pasos) * total;
      const p = en(d);
      const s = lado(d).multiplyScalar(ancho / 2);
      pos.push(p.x - s.x, y, p.z - s.z, p.x + s.x, y, p.z + s.z);
      uv.push(0, d / 6, 1, d / 6);
      if (k < pasos) idx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, map: papel }));
    escena.add(m);
  }
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(600, 900), new THREE.MeshLambertMaterial({ color: 0x8cc46b, map: textura(pintarPapel(), 60) }));
  suelo.rotation.x = -Math.PI / 2;
  suelo.position.set(0, 0, -largo / 2);
  escena.add(suelo);
  cinta(3.4, 0.02, 0xb88a52); // orilla
  cinta(2.8, 0.04, 0xf0dcae); // la vereda

  // ---------- Las maquetas de cada parada ----------
  const estaciones = [];
  const matLaminas = []; // las maquetas no reciben luz: se ven con sus colores de papel
  const cargador = new THREE.TextureLoader();
  paradas.forEach((p, i) => {
    const d = INICIO + i * ENTRE;
    const lad = p.lado === "izq" ? -1 : 1;
    const base = en(d).add(lado(d).multiplyScalar(lad * 8.5));
    const grupo = new THREE.Group();
    grupo.position.copy(base);
    // Mira hacia un punto del camino un poco antes: así queda de frente a quien llega
    const mira = en(d - 10);
    grupo.lookAt(mira.x, 0, mira.z);

    const ancho = 11;
    const imagen = IMAGENES[p.id];
    const alto = ancho / (imagen ? imagen[1] : 1.5);
    const mat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, opacity: imagen ? 0 : 1 }); // invisible hasta que cargue la imagen
    matLaminas.push(mat);
    if (imagen) {
      cargador.load(imagen[0], (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        mat.map = t;
        mat.opacity = 1;
        mat.needsUpdate = true;
      });
    } else mat.map = textura(pintarEscena(p.id));
    const lamina = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), mat);
    lamina.position.set(0, alto / 2 + 0.35, 0);
    // La base de cartón donde se para la maqueta
    const carton = new THREE.Mesh(new THREE.BoxGeometry(ancho + 0.8, 0.35, 2.6), new THREE.MeshLambertMaterial({ color: 0xd9b886, map: papel }));
    carton.position.set(0, 0.17, 0.6);
    // Un letrero de madera con el número de la parada
    const letrero = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.08), new THREE.MeshLambertMaterial({ map: textura(pintarLetrero(i + 1)) }));
    letrero.position.set(-lad * (ancho / 2 + 1.4), 1.6, 1.6);
    const poste = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 0.12), new THREE.MeshLambertMaterial({ color: 0x7a5634 }));
    poste.position.set(letrero.position.x, 0.8, 1.6);
    grupo.add(lamina, carton, letrero, poste);
    escena.add(grupo);
    estaciones.push({ d, centro: base.clone().setY(alto / 2), cielo: CIELOS[p.id] ?? CIELOS.inicio, lamina });
  });

  // ---------- Árboles, cerros y nubes de papel ----------
  const tipos = {
    pino: [pintarArbol("pino", "#2f7a4f"), pintarArbol("pino", "#3f8f5b")],
    redondo: [pintarArbol("redondo", "#3f9a5a"), pintarArbol("redondo", "#6bb85e")],
    palmera: [pintarArbol("palmera", "#2f8f5b")],
    arbusto: [pintarArbol("arbusto", "#4f9e57")],
  };
  const matArboles = {};
  for (const [k, lista] of Object.entries(tipos)) matArboles[k] = lista.map((c) => new THREE.SpriteMaterial({ map: textura(c), transparent: true, alphaTest: 0.1 }));
  const sprites = [];
  // Qué árboles hay en cada tramo del camino (según la parada más cercana)
  const flora = { antigua: ["redondo", "arbusto", "pino"], atitlan: ["pino", "redondo"], chichicastenango: ["pino", "pino", "arbusto"], semuc: ["redondo", "palmera", "arbusto"], tikal: ["redondo", "palmera", "redondo"], livingston: ["palmera", "palmera", "arbusto"] };
  let semilla = 7;
  const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
  for (let d = -10; d < largo + 30; d += 2.6) {
    const cerca = paradas[Math.min(Math.max(Math.round((d - INICIO) / ENTRE), 0), n - 1)];
    const opciones = flora[cerca.id] ?? ["redondo"];
    for (const lad of [-1, 1]) {
      if (azar() < 0.35) continue;
      const sep = 3.2 + azar() * 16;
      const p = en(d).add(lado(d).multiplyScalar(lad * sep));
      if (estaciones.some((e) => Math.hypot(e.centro.x - p.x, e.centro.z - p.z) < 8)) continue;
      // Ni junto a donde se detiene quien camina (taparía la vista de la maqueta)
      if (estaciones.some((e) => {
        const ojo = en(e.d - 9);
        return Math.hypot(ojo.x - p.x, ojo.z - p.z) < 9;
      })) continue;
      const tipo = opciones[Math.floor(azar() * opciones.length)];
      const mats = matArboles[tipo];
      const s = new THREE.Sprite(mats[Math.floor(azar() * mats.length)]);
      const alto = tipo === "arbusto" ? 1.2 + azar() * 0.8 : 3.5 + azar() * 3.5;
      s.scale.set(alto * (256 / 384), alto, 1);
      s.center.set(0.5, 0.02);
      s.position.copy(p);
      escena.add(s);
      sprites.push(s);
    }
  }
  // Cerros en capas a lo lejos (con volcanes, como en Guatemala)
  const colores = ["#6fae68", "#5a9c60", "#4a8a58"];
  const matCerros = [];
  for (let d = 0; d < largo + 80; d += 34) {
    for (const lad of [-1, 1]) {
      const k = Math.floor(azar() * 3);
      const conVolcan = azar() < 0.45;
      const mat = new THREE.MeshBasicMaterial({ map: textura(pintarCerros(colores[k], Math.floor(azar() * 1000), conVolcan)), transparent: true, alphaTest: 0.05, fog: true });
      matCerros.push(mat);
      const lamina = new THREE.Mesh(new THREE.PlaneGeometry(80, 20), mat);
      const p = en(d).add(lado(d).multiplyScalar(lad * (40 + k * 14)));
      lamina.position.set(p.x, 9.6, p.z);
      lamina.lookAt(en(d).x, 9.6, en(d).z);
      escena.add(lamina);
    }
  }
  // Estrellas: solo se ven cuando cae la noche (en Livingston)
  const posEstrellas = [];
  for (let k = 0; k < 500; k++) {
    const a = azar() * Math.PI * 2;
    const h = 0.15 + azar() * 0.85;
    const r = 280;
    posEstrellas.push(Math.cos(a) * r * Math.sqrt(1 - h * h), h * r, Math.sin(a) * r * Math.sqrt(1 - h * h));
  }
  const geoEstrellas = new THREE.BufferGeometry();
  geoEstrellas.setAttribute("position", new THREE.Float32BufferAttribute(posEstrellas, 3));
  const estrellas = new THREE.Points(geoEstrellas, new THREE.PointsMaterial({ color: 0xfff6d8, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  escena.add(estrellas);
  const matTodos = [...Object.values(matArboles).flat(), ...matCerros];
  const matNube = new THREE.SpriteMaterial({ map: textura(pintarNube()), transparent: true, fog: false, depthWrite: false });
  const nubes = [];
  for (let k = 0; k < 26; k++) {
    const s = new THREE.Sprite(matNube);
    const d = azar() * (largo + 60);
    const p = en(d).add(lado(d).multiplyScalar((azar() - 0.5) * 120));
    s.position.set(p.x, 26 + azar() * 22, p.z - 30);
    const t = 10 + azar() * 12;
    s.scale.set(t, t / 2, 1);
    escena.add(s);
    nubes.push(s);
  }

  // ---------- Tamaño ----------
  function ajustar() {
    const w = canvas.clientWidth || innerWidth;
    const h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    camara.fov = camara.aspect < 0.8 ? 72 : 58;
    camara.updateProjectionMatrix();
  }
  addEventListener("resize", ajustar);
  ajustar();

  // ---------- Recorrido ----------
  // y: avance del scroll. 0 = al inicio de la vereda; i a i+1 = caminar hasta la parada i y quedarse viéndola;
  // de n a n+fin = seguir caminando y subir para ver todo el camino.
  const paradaEn = (i) => estaciones[i].d - 9; // dónde se detiene quien camina (antes de la maqueta, para verla de frente)
  const PASO = 0.62; // parte de cada tramo en que se camina; el resto se queda viendo la maqueta
  function estado(y) {
    if (y <= 0) return { d: 0, mirar: 0, i: -1, subir: 0 };
    if (y >= n) {
      const f = Math.min((y - n) / fin, 1);
      return { d: paradaEn(n - 1) + (largo - paradaEn(n - 1)) * suave(f), mirar: 1 - suave(f * 3), i: n - 1, subir: suave(f) };
    }
    const i = Math.floor(y);
    const f = y - i;
    const desde = i === 0 ? 0 : paradaEn(i - 1);
    const caminar = suave(f / PASO);
    // Voltea hacia la maqueta al llegar y regresa la vista al camino al seguir
    const mirar = Math.min(suave((f - PASO * 0.6) / (PASO * 0.4)), 1) * (1 - suave((f - 0.93) / 0.07));
    const salir = i > 0 ? 1 - suave(f / (PASO * 0.35)) : 0; // al arrancar todavía mira un poco la anterior
    return { d: desde + (paradaEn(i) - desde) * caminar, mirar, i, salir, subir: 0 };
  }

  let posicion = 0;
  let suavizada = 0;
  let visible = false;
  let t = 0;
  let pasoAnterior = 0;
  const reloj = new THREE.Clock();
  const ojo = new THREE.Vector3();
  const vista = new THREE.Vector3();
  const destino = new THREE.Vector3();
  const cieloB = new THREE.Color();
  const puntero = new THREE.Vector2();
  const punteroMeta = new THREE.Vector2();
  addEventListener("pointermove", (e) => punteroMeta.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true });

  function cuadro(saltar = false) {
    const dt = Math.min(reloj.getDelta(), 0.05);
    t += dt;
    const k = saltar ? 1 : 1 - Math.exp(-dt * 3.5);
    suavizada += (posicion - suavizada) * k;
    if (Math.abs(posicion - suavizada) < 0.0005) suavizada = posicion;
    puntero.lerp(punteroMeta, saltar ? 1 : 1 - Math.exp(-dt * 3));
    const e = estado(suavizada);

    // Al caminar la cabeza sube y baja un poquito (más mientras más rápido)
    const velocidad = Math.min(Math.abs(e.d - pasoAnterior) / Math.max(dt, 0.001), 8);
    pasoAnterior = e.d;
    const bamboleo = Math.sin(e.d * 1.9) * 0.05 * Math.min(velocidad / 3, 1);
    ojo.copy(en(e.d)).setY(ALTURA + bamboleo + e.subir * 5);
    camara.position.copy(ojo);
    estrellas.position.copy(ojo);
    domo.position.copy(ojo);

    vista.copy(en(e.d + 8 + e.subir * 30)).setY(ALTURA * 0.9 + e.subir * 1.5);
    const est = estaciones[Math.max(e.i, 0)];
    if (est && e.i >= 0) {
      destino.copy(est.centro);
      vista.lerp(destino, e.mirar * 0.62);
    }
    if (e.salir && e.i > 0) vista.lerp(estaciones[e.i - 1].centro, e.salir * 0.4);
    vista.x += puntero.x * 1.2;
    vista.y -= puntero.y * 0.6;
    camara.lookAt(vista);

    // El cielo pasa del color de la parada anterior al de la siguiente mientras caminas
    const desde = e.i <= 0 ? CIELOS.inicio : estaciones[e.i - 1].cielo;
    const hasta = e.i < 0 ? CIELOS.inicio : estaciones[e.i].cielo;
    const f = e.i < 0 ? 0 : Math.min(suave((suavizada - e.i) / PASO), 1);
    uCielo.uArriba.value.set(desde.arriba).lerp(cieloB.set(hasta.arriba), f);
    uCielo.uAbajo.value.set(desde.abajo).lerp(cieloB.set(hasta.abajo), f);
    niebla.color.copy(uCielo.uAbajo.value);
    const luz = THREE.MathUtils.lerp(desde.luz, hasta.luz, f);
    luzCielo.intensity = 1.6 * luz;
    sol.intensity = 1.3 * luz;
    const tinte = Math.min(1, 0.35 + luz * 0.65);
    for (const m of matTodos) m.color.setScalar(tinte);
    for (const m of matLaminas) m.color.setScalar(Math.min(1, 0.55 + luz * 0.45));
    estrellas.material.opacity = Math.min(Math.max((0.8 - luz) * 2.5, 0), 1);
    estrellas.visible = estrellas.material.opacity > 0.01;
    matNube.color.setScalar(Math.min(1, 0.4 + luz * 0.6));

    nubes.forEach((s, j) => (s.position.x += Math.sin(t * 0.05 + j) * dt * 0.3));
    renderer.render(escena, camara);
  }

  if (sinMovimiento) {
    return {
      fijar(y) {
        posicion = suavizada = y;
        cuadro(true);
      },
    };
  }

  const correr = () => renderer.setAnimationLoop(visible && !document.hidden ? () => cuadro() : null);
  document.addEventListener("visibilitychange", () => {
    reloj.getDelta();
    correr();
  });
  cuadro(true);
  return {
    // y: avance (ver estado); ver: si el camino está en pantalla
    fijar(y, ver = true) {
      posicion = y;
      if (ver !== visible) {
        visible = ver;
        if (visible) suavizada = y;
        reloj.getDelta();
        correr();
      }
    },
  };
}

function suave(x) {
  const t = Math.min(Math.max(x, 0), 1);
  return t * t * (3 - 2 * t);
}

function pintarLetrero(numero) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 160;
  const g = c.getContext("2d");
  g.fillStyle = "#a8743f";
  g.fillRect(0, 0, 256, 160);
  g.fillStyle = "rgba(0,0,0,0.12)";
  for (let y = 12; y < 160; y += 22) g.fillRect(0, y, 256, 3);
  g.strokeStyle = "#7a5634";
  g.lineWidth = 10;
  g.strokeRect(5, 5, 246, 150);
  g.fillStyle = "#fff6dc";
  g.font = "700 96px Georgia, serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(String(numero), 128, 86);
  return c;
}
