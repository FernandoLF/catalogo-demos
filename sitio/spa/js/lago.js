// Casa Bruma · el lago que se toca.
// La foto del lago se pinta en un shader: solo el agua (según la máscara) se mueve.
// Al pasar el dedo o el mouse nacen ondas que se abren despacio; con el aroma "bosque" la lluvia también hace ondas.
// Encima pasa una bruma lenta por el horizonte y unas linternas suben al cielo.

import * as THREE from "../../vendor/three.module.min.js?v=08fd7545d1";

const ASPECTO_FOTO = 1672 / 941;
const MAX_ONDAS = 14;

const VERTICE = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const FRAGMENTO = /* glsl */ `
  precision highp float;
  uniform sampler2D uFoto;
  uniform sampler2D uAgua;
  uniform float uTiempo;
  uniform vec2 uEscala;   // recorte tipo "cover"
  uniform vec4 uOndas[${MAX_ONDAS}]; // x, y (uv de la foto), inicio, fuerza
  varying vec2 vUv;

  float azar(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ruido(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(azar(i), azar(i + vec2(1, 0)), u.x), mix(azar(i + vec2(0, 1)), azar(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * ruido(p); p *= 2.03; a *= 0.5; } return v; }

  void main() {
    vec2 uv = (vUv - 0.5) * uEscala + 0.5;
    float agua = texture2D(uAgua, uv).r;
    float cerca = clamp((0.5 - uv.y) / 0.5, 0.0, 1.0); // 0 en el horizonte, 1 al frente

    // el agua siempre respira un poquito: brillo horizontal que tiembla
    vec2 d = vec2(sin(uv.y * 380.0 + uTiempo * 1.1) * 0.0007 * (0.3 + cerca), 0.0);
    float brillo = 0.0;

    for (int i = 0; i < ${MAX_ONDAS}; i++) {
      vec4 o = uOndas[i];
      float edad = uTiempo - o.z;
      if (o.w <= 0.0 || edad < 0.0 || edad > 7.0) continue;
      vec2 q = uv - o.xy;
      q.x *= ${ASPECTO_FOTO.toFixed(4)};
      q.y *= 3.2;                       // en perspectiva el círculo se ve como óvalo
      float r = length(q);
      float frente = edad * 0.075;
      float banda = exp(-abs(r - frente) * 26.0);
      float onda = sin((r - frente) * 110.0) * banda * exp(-edad * 0.75) * o.w;
      d += normalize(q + 1e-5) * onda * 0.0045;
      brillo += onda * 0.07;
    }

    vec3 col = texture2D(uFoto, uv + d * agua).rgb;
    col += brillo * agua * vec3(1.0, 0.92, 1.0);

    // bruma lila que pasa lenta por el horizonte
    float franja = smoothstep(0.16, 0.0, abs(uv.y - 0.52));
    float n = fbm(vec2(uv.x * 3.0 + uTiempo * 0.018, uv.y * 7.0 - uTiempo * 0.01));
    col = mix(col, vec3(0.97, 0.89, 0.98), franja * smoothstep(0.35, 0.8, n) * 0.55);

    // linternas que suben al cielo
    for (int k = 0; k < 6; k++) {
      float fk = float(k);
      float vida = fract(uTiempo * 0.011 + fk * 0.173);
      vec2 pos = vec2(0.32 + fract(fk * 0.37) * 0.6 + sin(uTiempo * 0.2 + fk) * 0.01, 0.55 + vida * 0.5);
      vec2 dl = (uv - pos) * vec2(${ASPECTO_FOTO.toFixed(4)}, 1.0);
      float nucleo = exp(-length(dl) * 340.0);
      float halo = exp(-length(dl) * 70.0) * 0.35;
      float titila = 0.8 + 0.2 * sin(uTiempo * 7.0 + fk * 3.0);
      float aparece = smoothstep(0.0, 0.12, vida) * (1.0 - smoothstep(0.7, 1.0, vida));
      // naranja cálido de vela: se mezcla en vez de sumar, para que no se queme en blanco
      col = mix(col, vec3(1.0, 0.62, 0.28), clamp((nucleo * 1.2 + halo) * titila * aparece, 0.0, 0.85));
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function iniciarLago(canvas, { zona, alTocar }) {
  let render;
  try {
    render = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "low-power" });
  } catch {
    return null; // sin WebGL se queda la foto fija debajo
  }
  render.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  render.outputColorSpace = THREE.LinearSRGBColorSpace; // la foto sale tal cual, sin convertir colores

  const escena = new THREE.Scene();
  const camara = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const cargador = new THREE.TextureLoader();
  const ondas = Array.from({ length: MAX_ONDAS }, () => new THREE.Vector4(0, 0, -99, 0));
  const uniformes = {
    uFoto: { value: null },
    uAgua: { value: null },
    uTiempo: { value: 0 },
    uEscala: { value: new THREE.Vector2(1, 1) },
    uOndas: { value: ondas },
  };
  const material = new THREE.ShaderMaterial({ vertexShader: VERTICE, fragmentShader: FRAGMENTO, uniforms: uniformes, depthTest: false });
  escena.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

  let cargadas = 0;
  const lista = () => { if (++cargadas === 2) canvas.classList.add("listo"); };
  const foto = cargador.load("img/lago.webp", lista);
  const mascara = cargador.load("img/lago-agua.png", lista);
  for (const t of [foto, mascara]) { t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; }
  uniformes.uFoto.value = foto;
  uniformes.uAgua.value = mascara;

  // La máscara también en 2D, para saber si el dedo tocó agua (y sonar la gota solo ahí)
  let datosAgua = null;
  const img = new Image();
  img.src = "img/lago-agua.png";
  img.addEventListener("load", () => {
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    datosAgua = { ancho: c.width, alto: c.height, px: g.getImageData(0, 0, c.width, c.height).data };
  });

  function medir() {
    const w = window.innerWidth, h = window.innerHeight;
    render.setSize(w, h, false);
    const a = w / h;
    // "cover": si la pantalla es más ancha que la foto, se recorta arriba y abajo; si es más angosta, a los lados
    uniformes.uEscala.value.set(a > ASPECTO_FOTO ? 1 : a / ASPECTO_FOTO, a > ASPECTO_FOTO ? ASPECTO_FOTO / a : 1);
  }

  function aFoto(clienteX, clienteY) {
    const e = uniformes.uEscala.value;
    const u = (clienteX / window.innerWidth - 0.5) * e.x + 0.5;
    const v = (1 - clienteY / window.innerHeight - 0.5) * e.y + 0.5;
    return { u, v };
  }

  function esAgua(u, v) {
    if (!datosAgua || u < 0 || u > 1 || v < 0 || v > 1) return false;
    const x = Math.floor(u * (datosAgua.ancho - 1));
    const y = Math.floor((1 - v) * (datosAgua.alto - 1));
    return datosAgua.px[(y * datosAgua.ancho + x) * 4] > 140;
  }

  let siguiente = 0;
  function onda(u, v, fuerza) {
    ondas[siguiente].set(u, v, uniformes.uTiempo.value, fuerza);
    siguiente = (siguiente + 1) % MAX_ONDAS;
  }

  // ---------- Tocar el agua ----------
  let ultimo = { x: -999, y: -999, t: 0 };
  const tocar = (e, fuerte) => {
    const { u, v } = aFoto(e.clientX, e.clientY);
    if (!esAgua(u, v)) return;
    const ahora = performance.now();
    if (!fuerte) {
      const dist = Math.hypot(e.clientX - ultimo.x, e.clientY - ultimo.y);
      if (dist < 46 || ahora - ultimo.t < 150) return;
    }
    ultimo = { x: e.clientX, y: e.clientY, t: ahora };
    onda(u, v, fuerte ? 1 : 0.45);
    alTocar?.(fuerte ? 1 : 0.4);
  };
  zona.addEventListener("pointermove", (e) => tocar(e, false), { passive: true });
  zona.addEventListener("pointerdown", (e) => tocar(e, true), { passive: true });

  // ---------- Bucle ----------
  let lluvia = false;
  let visible = true;
  let corriendo = true;
  let proximaGota = 0;
  const reloj = new THREE.Clock();

  function cuadro() {
    if (!corriendo) return;
    requestAnimationFrame(cuadro);
    const t = reloj.getElapsedTime();
    uniformes.uTiempo.value = t;
    if (!visible) return;
    if (lluvia && t > proximaGota) {
      // gotas al azar sobre el agua: muchas ondas pequeñas
      for (let k = 0; k < 6; k++) {
        const u = Math.random(), v = Math.random() * 0.48;
        if (esAgua(u, v)) { onda(u, v, 0.22 + Math.random() * 0.15); break; }
      }
      proximaGota = t + 0.12 + Math.random() * 0.18;
    }
    render.render(escena, camara);
  }

  medir();
  window.addEventListener("resize", medir);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) corriendo = false;
    else if (!corriendo) { corriendo = true; requestAnimationFrame(cuadro); }
  });
  requestAnimationFrame(cuadro);

  return {
    lluvia(si) { lluvia = si; },
    visible(si) { visible = si; },
  };
}
