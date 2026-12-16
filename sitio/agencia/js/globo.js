// Rumbo Quetzal · el globo terráqueo en 3D
// La Tierra gira hacia cada destino; un avioncito sale de Guatemala y dibuja la ruta en el cielo.
// Texturas de la Tierra: ejemplos de Three.js (licencia MIT), convertidas a WebP.

import * as THREE from "../../vendor/three.module.min.js?v=08fd7545d1";

const R = 1; // radio de la Tierra

export async function iniciarGlobo(canvas, { origen, destinos, sinMovimiento = false, parteVuelo = 0.55 }) {
  const esTel = matchMedia("(max-width: 760px), (pointer: coarse)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !esTel, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, esTel ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camara.position.set(0, 0, 4.2);

  // El sol viene de adelante y a la izquierda: el destino queda de día y el borde derecho de noche (con las luces de las ciudades)
  const sol = new THREE.Vector3(-1.1, 0.55, 1.3).normalize();
  const luzSol = new THREE.DirectionalLight(0xfff4e0, 3.2);
  luzSol.position.copy(sol).multiplyScalar(10);
  escena.add(luzSol, new THREE.AmbientLight(0x3a5a9a, 0.35));

  // ---------- La Tierra ----------
  const cargador = new THREE.TextureLoader();
  const cargar = (url, color = true) =>
    new Promise((ok, mal) =>
      cargador.load(
        url,
        (t) => {
          if (color) t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 4;
          ok(t);
        },
        undefined,
        mal
      )
    );
  const [dia, noche, mar, nubesTex, avionTex] = await Promise.all([
    cargar("img/tierra-dia.webp"),
    cargar("img/tierra-noche.webp"),
    cargar("img/tierra-mar.webp", false),
    cargar("img/nubes.webp", false),
    cargar("img/avion.webp"),
  ]);

  const uTierra = { uSolVista: { value: new THREE.Vector3() }, uMar: { value: mar } };
  const matTierra = new THREE.MeshStandardMaterial({ map: dia, roughness: 1, metalness: 0, emissiveMap: noche, emissive: 0xffc37a, emissiveIntensity: 1.6 });
  matTierra.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uTierra);
    sh.fragmentShader =
      "uniform vec3 uSolVista;\nuniform sampler2D uMar;\n" +
      sh.fragmentShader
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
          // El mar brilla con el sol; la tierra es mate
          roughnessFactor = mix(0.95, 0.62, texture2D(uMar, vMapUv).g);`
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          // Las luces de las ciudades solo se ven del lado de la noche
          float luzDia = dot(normal, uSolVista);
          totalEmissiveRadiance *= smoothstep(0.12, -0.25, luzDia);
          // Borde azul de la atmósfera
          float borde = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);
          totalEmissiveRadiance += vec3(0.25, 0.55, 1.0) * borde * 0.35;`
        );
  };
  matTierra.customProgramCacheKey = () => "tierra";

  const globo = new THREE.Group(); // gira para mostrar cada destino
  const tierra = new THREE.Mesh(new THREE.SphereGeometry(R, esTel ? 96 : 128, esTel ? 64 : 96), matTierra);
  globo.add(tierra);
  const nubes = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.012, 96, 64),
    new THREE.MeshStandardMaterial({ color: 0xffffff, alphaMap: nubesTex, transparent: true, opacity: 0.85, depthWrite: false, roughness: 1 })
  );
  globo.add(nubes);

  // Halo de la atmósfera (por detrás)
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.075, 64, 48),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec3 vN; void main(){ float i = pow(max(0.0, 0.68 - dot(vN, vec3(0.0, 0.0, 1.0))), 3.0); gl_FragColor = vec4(vec3(0.3, 0.62, 1.0) * i * 1.3, i); }`,
    })
  );
  const soporte = new THREE.Group(); // mueve y escala el globo según la pantalla
  soporte.add(globo, halo);
  escena.add(soporte);

  // Estrellas
  const nEstrellas = esTel ? 700 : 1500;
  const pe = new Float32Array(nEstrellas * 3);
  for (let i = 0; i < nEstrellas; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(25 + Math.random() * 30);
    if (v.z > 0) v.z *= -1; // detrás del globo
    pe.set([v.x, v.y, v.z], i * 3);
  }
  const geoEstrellas = new THREE.BufferGeometry();
  geoEstrellas.setAttribute("position", new THREE.BufferAttribute(pe, 3));
  const estrellas = new THREE.Points(
    geoEstrellas,
    new THREE.PointsMaterial({ color: 0xcfe2ff, size: 0.09, map: texturaPunto(), transparent: true, depthWrite: false, opacity: 0.85 })
  );
  escena.add(estrellas);

  // ---------- Pines, rutas y etiquetas ----------
  const vOrigen = latLon(origen.lat, origen.lon);
  const pinOrigen = crearPin(vOrigen, 0xffc566);
  globo.add(pinOrigen.grupo);
  const etiquetaOrigen = crearEtiqueta(origen.nombre);
  etiquetaOrigen.position.copy(vOrigen).multiplyScalar(1.05);
  globo.add(etiquetaOrigen);

  const rutas = destinos.map((d) => {
    const v = latLon(d.lat, d.lon);
    const pin = crearPin(v, 0xff7a59);
    const curva = arco(vOrigen, v);
    const segmentos = 160;
    const radiales = 6;
    const tubo = new THREE.Mesh(
      new THREE.TubeGeometry(curva, segmentos, 0.0055, radiales, false),
      new THREE.MeshBasicMaterial({ color: 0xffc566, transparent: true, opacity: 0, toneMapped: false, depthWrite: false })
    );
    tubo.geometry.setDrawRange(0, 0);
    const etiqueta = crearEtiqueta(d.nombre);
    etiqueta.position.copy(v).multiplyScalar(1.05);
    etiqueta.material.opacity = 0;
    globo.add(pin.grupo, tubo, etiqueta);
    return { d, v, pin, curva, tubo, porSegmento: radiales * 6, segmentos, etiqueta, mostrado: 0 };
  });

  // ---------- El avioncito ----------
  // Es el mismo avión 3D de la página (una imagen): siempre mira a la cámara y se gira hacia donde vuela.
  // Si va hacia la izquierda se usa la imagen en espejo, para que nunca vuele de cabeza.
  const avion = crearAvion(avionTex);
  avion.visible = false;
  globo.add(avion);
  const sombra = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0x000814, opacity: 0.55, transparent: true, depthWrite: false }));
  sombra.visible = false;
  globo.add(sombra);
  let rumbo = 0; // ángulo en pantalla hacia donde vuela
  let haciaDerecha = true;
  const p1 = new THREE.Vector3();
  const p2 = new THREE.Vector3();

  // ---------- Tamaño y posición según la pantalla ----------
  function ajustar() {
    const ancho = canvas.clientWidth || innerWidth;
    const alto = canvas.clientHeight || innerHeight;
    renderer.setSize(ancho, alto, false);
    camara.aspect = ancho / alto;
    camara.updateProjectionMatrix();
    const vertical = camara.aspect < 0.9;
    // En pantalla ancha el globo va a la derecha (la tarjeta a la izquierda); en teléfono, arriba
    soporte.position.set(vertical ? 0 : Math.min(1.45, camara.aspect * 0.76), vertical ? 0.8 : 0, 0);
    soporte.scale.setScalar(vertical ? 0.5 : 0.95);
  }
  addEventListener("resize", ajustar);
  ajustar();

  // ---------- Animación ----------
  // posicion: el avance del scroll (menos de 0 = en Guatemala; 0 a n = un tramo por destino).
  // El globo no la usa tal cual: la persigue con suavidad, así la rueda del ratón no da saltos.
  let posicion = -1;
  let suavizada = -1;
  let destino = -1;
  let vuelo = 0; // 0 a 1: cuánto ha volado el avión hacia el destino
  let regreso = 0; // 0 a 1: al final del tramo el globo vuelve a Guatemala para el siguiente vuelo
  const ultimo = destinos.length - 1;
  function leer(y) {
    if (y < 0) {
      destino = -1;
      vuelo = 0;
      regreso = 0;
      return;
    }
    destino = Math.min(Math.floor(y), ultimo);
    const f = y - destino;
    vuelo = suave(f / parteVuelo);
    regreso = destino < ultimo ? suave((f - 0.8) / 0.2) : 0;
  }
  let visible = false;
  let t = 0;
  const foco = { lat: origen.lat, lon: origen.lon };
  const reloj = new THREE.Clock();
  const puntero = new THREE.Vector2();
  const punteroMeta = new THREE.Vector2();
  addEventListener("pointermove", (e) => punteroMeta.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true });
  const tmp = new THREE.Vector3();
  const adelante = new THREE.Vector3();

  function cuadro(saltar = false) {
    const dt = Math.min(reloj.getDelta(), 0.05);
    t += dt;
    // Amortiguación exponencial: igual de suave a 30 o a 120 cuadros por segundo
    const k = saltar ? 1 : 1 - Math.exp(-dt * 5);
    suavizada += (posicion - suavizada) * k;
    if (Math.abs(posicion - suavizada) < 0.0005) suavizada = posicion;
    leer(suavizada);
    puntero.lerp(punteroMeta, saltar ? 1 : 1 - Math.exp(-dt * 3));

    // Rutas: la actual se dibuja con el avión; las ya visitadas quedan tenues
    rutas.forEach((r, i) => {
      const objetivo = i < destino ? 1 : i === destino ? vuelo : 0;
      r.mostrado = saltar ? objetivo : r.mostrado + (objetivo - r.mostrado) * (1 - Math.exp(-dt * 12));
      const n = Math.round(r.mostrado * r.segmentos) * r.porSegmento;
      r.tubo.geometry.setDrawRange(0, n);
      const meta = i === destino ? 1 - regreso * 0.65 : i < destino ? 0.35 : 0;
      r.tubo.material.opacity += (meta - r.tubo.material.opacity) * (saltar ? 1 : 1 - Math.exp(-dt * 6));
      r.etiqueta.material.opacity += ((i === destino && vuelo > 0.85 ? 1 : 0) - r.etiqueta.material.opacity) * Math.min(1, dt * 8);
      r.pin.latir(t, i === destino);
    });
    pinOrigen.latir(t, destino < 0 || regreso > 0.5);
    etiquetaOrigen.material.opacity += ((destino < 0 || vuelo < 0.15 ? 1 : 0) - etiquetaOrigen.material.opacity) * Math.min(1, dt * 8);

    // El avión sigue la ruta y el globo lo sigue a él
    let objetivo = { lat: origen.lat, lon: origen.lon };
    const r = rutas[destino];
    if (r && vuelo > 0.001 && vuelo < 0.999) {
      avion.visible = true;
      r.curva.getPointAt(vuelo, avion.position);
      r.curva.getPointAt(Math.min(vuelo + 0.01, 1), adelante);
      const escalaAvion = Math.max(0.001, Math.min(1, vuelo * 10, (1 - vuelo) * 10));
      avion.scale.setScalar(0.17 * escalaAvion);
      // La sombra en el suelo, debajo del avión: da la sensación de altura
      sombra.visible = true;
      sombra.position.copy(avion.position).setLength(R * 1.004);
      sombra.scale.setScalar(0.13 * escalaAvion);
      objetivo = aLatLon(tmp.copy(avion.position).normalize());
    } else {
      avion.visible = false;
      sombra.visible = false;
      if (r && vuelo >= 0.999) {
        // En el destino; al final del tramo el foco se desliza de vuelta a Guatemala
        const vd = r.v.clone().normalize();
        const vo = vOrigen.clone().normalize();
        objetivo = aLatLon(vd.lerp(vo, regreso).normalize());
      }
    }
    // Suavizado: el globo gira poco a poco hacia el objetivo (por el camino más corto)
    const kGiro = saltar ? 1 : 1 - Math.exp(-dt * 4);
    foco.lat += (objetivo.lat - foco.lat) * kGiro;
    foco.lon += angulo(objetivo.lon - foco.lon) * kGiro;
    const v = latLon(foco.lat, foco.lon);
    globo.rotation.set(THREE.MathUtils.degToRad(foco.lat) * 0.85 + puntero.y * 0.05, -Math.atan2(v.x, v.z) + puntero.x * 0.08, 0);
    nubes.rotation.y = t * 0.006;

    // Rumbo del avión en pantalla: hacia el siguiente punto de la ruta
    if (avion.visible) {
      globo.updateMatrixWorld(true);
      p1.copy(avion.position).applyMatrix4(globo.matrixWorld).project(camara);
      p2.copy(adelante).applyMatrix4(globo.matrixWorld).project(camara);
      const meta = Math.atan2(p2.y - p1.y, (p2.x - p1.x) * camara.aspect);
      rumbo = saltar ? meta : rumbo + angulo((meta * 180) / Math.PI - (rumbo * 180) / Math.PI) * (Math.PI / 180) * (1 - Math.exp(-dt * 8));
      const c = Math.cos(rumbo);
      if (c > 0.2) haciaDerecha = true;
      else if (c < -0.2) haciaDerecha = false;
      avion.material = haciaDerecha ? avion.userData.normal : avion.userData.espejo;
      // En la imagen la nariz apunta a la derecha y un poco abajo (unos 24°)
      const NARIZ = (-24 * Math.PI) / 180;
      avion.material.rotation = haciaDerecha ? rumbo - NARIZ : rumbo - (Math.PI - NARIZ);
    }
    estrellas.rotation.y = -THREE.MathUtils.degToRad(foco.lon) * 0.05;

    // En los vuelos largos la cámara se aleja un poco
    const lejos = r && vuelo < 0.999 ? Math.sin(Math.PI * Math.min(Math.max(vuelo, 0), 1)) * Math.min(1, r.v.angleTo(vOrigen) * 0.6) : 0;
    camara.position.z = 4.2 + lejos * 1.1;

    uTierra.uSolVista.value.copy(sol).transformDirection(camara.matrixWorldInverse);
    renderer.render(escena, camara);
  }

  if (sinMovimiento) {
    cuadro(true);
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
  return {
    // y: avance del scroll (ver arriba); ver: si el globo está en pantalla
    fijar(y, ver = true) {
      posicion = y;
      if (ver !== visible) {
        visible = ver;
        if (visible) suavizada = y; // al volver a la sección no se repite todo el viaje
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

// Latitud y longitud a un punto de la esfera (igual que el mapa de la textura)
function latLon(lat, lon, radio = R) {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  return new THREE.Vector3(-Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)).multiplyScalar(radio);
}

function aLatLon(v) {
  const lat = 90 - THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(v.y, -1, 1)));
  const lon = THREE.MathUtils.radToDeg(Math.atan2(v.z, -v.x)) - 180;
  return { lat, lon: angulo(lon) };
}

// Diferencia de ángulos entre -180 y 180
function angulo(a) {
  return ((((a + 180) % 360) + 360) % 360) - 180;
}

// Ruta en arco: sigue el círculo máximo y sube más mientras más largo es el vuelo
function arco(a, b) {
  const q = new THREE.Quaternion().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());
  const altura = 0.05 + a.angleTo(b) * 0.16;
  const puntos = [];
  for (let i = 0; i <= 64; i++) {
    const s = i / 64;
    const p = a.clone().normalize().applyQuaternion(new THREE.Quaternion().slerp(q, s));
    puntos.push(p.multiplyScalar(R * (1.004 + altura * Math.sin(Math.PI * s))));
  }
  return new THREE.CatmullRomCurve3(puntos);
}

// Pin: un punto brillante con un anillo que late
function crearPin(v, color) {
  const grupo = new THREE.Group();
  grupo.position.copy(v).multiplyScalar(1.003);
  grupo.lookAt(v.clone().multiplyScalar(2));
  const punto = new THREE.Mesh(new THREE.CircleGeometry(0.012, 20), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  const anillo = new THREE.Mesh(
    new THREE.RingGeometry(0.016, 0.022, 32),
    new THREE.MeshBasicMaterial({ color, transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide })
  );
  grupo.add(punto, anillo);
  return {
    grupo,
    latir(t, activo) {
      const ciclo = (t * 0.8) % 1;
      anillo.scale.setScalar(1 + ciclo * (activo ? 2.6 : 1.2));
      anillo.material.opacity = (1 - ciclo) * (activo ? 1 : 0.4);
      punto.scale.setScalar(activo ? 1.25 : 0.85);
    },
  };
}

// Etiqueta con el nombre del lugar (texto dibujado en un canvas)
function crearEtiqueta(texto) {
  const c = document.createElement("canvas");
  const g = c.getContext("2d");
  const fuente = "600 44px Outfit, 'Segoe UI', sans-serif";
  g.font = fuente;
  const ancho = Math.ceil(g.measureText(texto).width) + 48;
  c.width = ancho;
  c.height = 76;
  g.font = fuente;
  g.fillStyle = "rgba(8, 18, 38, 0.72)";
  g.beginPath();
  g.roundRect(2, 2, ancho - 4, 72, 36);
  g.fill();
  g.fillStyle = "#ffffff";
  g.textBaseline = "middle";
  g.fillText(texto, 24, 40);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false }));
  s.center.set(-0.08, 0.5);
  s.scale.set((0.075 * ancho) / 76, 0.075, 1);
  return s;
}

// Avión pequeño hecho con piezas simples: mira hacia +z
function crearAvion(textura) {
  textura.wrapS = THREE.RepeatWrapping;
  const espejoTex = textura.clone();
  espejoTex.repeat.x = -1;
  espejoTex.offset.x = 1;
  espejoTex.needsUpdate = true;
  const opciones = { transparent: true, depthTest: false, depthWrite: false };
  const normal = new THREE.SpriteMaterial({ map: textura, ...opciones });
  const espejo = new THREE.SpriteMaterial({ map: espejoTex, ...opciones });
  const avion = new THREE.Sprite(normal);
  avion.userData = { normal, espejo };
  avion.renderOrder = 10;
  return avion;
}

function texturaPunto() {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.4, "rgba(255,255,255,0.5)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}
