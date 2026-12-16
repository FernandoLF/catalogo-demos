// Brío · tu silueta hecha de partículas.
// Semana 1: polvo suelto y tenue por toda la pantalla. Con el scroll, cada partícula viaja a su lugar
// en la silueta de tu meta, se hace más grande y toma el color de la meta. Late al ritmo del corazón.
// Al cambiar de meta, las partículas se reacomodan suave en la nueva silueta.

const suavizar = (k, dt) => 1 - Math.exp(-dt * k);
const curva = (x) => x * x * (3 - 2 * x);

export function crearSilueta(lienzo, siluetas, { quieto = false, meta = "fuerza" } = {}) {
  const ctx = lienzo.getContext("2d");
  const N = siluetas[meta].length / 2;
  const disperso = new Float32Array(N * 2); // dónde está cada partícula en la semana 1
  const desde = new Float32Array(N * 2); // silueta anterior (para el cambio de meta)
  const hacia = new Float32Array(N * 2); // silueta de la meta actual
  const fase = new Float32Array(N);
  const tam = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    disperso[i * 2] = (Math.random() - 0.5) * 2.6;
    disperso[i * 2 + 1] = (Math.random() - 0.5) * 1.5;
    fase[i] = Math.random() * Math.PI * 2;
    tam[i] = 0.6 + Math.random() * 0.8;
  }
  const cargar = (m, destino) => { const s = siluetas[m]; for (let i = 0; i < N * 2; i++) destino[i] = s[i] / 1000; };
  cargar(meta, desde);
  cargar(meta, hacia);

  let ancho = 0, alto = 0, dpr = 1, escala = 1, cx = 0, cy = 0;
  let meta_p = 0, mostrado = 0; // progreso pedido y progreso dibujado (amortiguado)
  let cambio = 1; // 0 → 1 mientras se reacomoda en otra silueta
  let color = [255, 90, 54];
  let periodo = 60 / 64, golpe = 0; // latido: segundos por golpe y momento del último golpe
  let reloj = 0, ultimo = 0, corriendo = false, visible = false, cuadro = 0;

  function medir() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    ancho = lienzo.clientWidth;
    alto = lienzo.clientHeight;
    lienzo.width = Math.round(ancho * dpr);
    lienzo.height = Math.round(alto * dpr);
    const telefono = ancho < 700;
    escala = (telefono ? Math.min(alto * 0.46, ancho * 0.95) : alto * 0.72) * dpr;
    cx = (ancho / 2) * dpr;
    cy = (telefono ? alto * 0.52 : alto * 0.5) * dpr;
    if (!corriendo) dibujar(0);
  }

  function leerColor() {
    const v = getComputedStyle(document.body).getPropertyValue("--acento-rgb").trim().split(/\s+/).map(Number);
    if (v.length === 3 && v.every((n) => !Number.isNaN(n))) color = v;
  }

  function dibujar(dt) {
    reloj += dt;
    mostrado += (meta_p - mostrado) * (quieto ? 1 : suavizar(5, dt));
    cambio = Math.min(1, cambio + (quieto ? 1 : dt * 0.9));
    const t = curva(Math.min(1, mostrado / 0.92));
    const c = curva(cambio);
    // el latido: un empujón corto al golpe que se apaga rápido
    const desdeGolpe = (reloj - golpe) % periodo;
    const pulso = quieto ? 0 : Math.exp(-desdeGolpe * 9) * t;
    const s = escala * (1 + 0.018 * pulso);
    const tiembla = quieto ? 0 : (1 - t) * 0.035;

    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    ctx.globalCompositeOperation = "lighter";
    // del polvo gris al color de la meta
    const r = Math.round(150 + (color[0] - 150) * t), g = Math.round(150 + (color[1] - 150) * t), b = Math.round(155 + (color[2] - 155) * t);
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.22 + 0.55 * t})`;
    const base = (0.9 + 1.5 * t) * dpr;
    for (let i = 0; i < N; i++) {
      const j = i * 2;
      const ox = desde[j] + (hacia[j] - desde[j]) * c;
      const oy = desde[j + 1] + (hacia[j + 1] - desde[j + 1]) * c;
      const x = disperso[j] + (ox - disperso[j]) * t + Math.sin(reloj * 0.6 + fase[i]) * tiembla;
      const y = disperso[j + 1] + (oy - disperso[j + 1]) * t + Math.cos(reloj * 0.5 + fase[i] * 1.3) * tiembla;
      const z = base * tam[i];
      ctx.fillRect(cx + x * s - z / 2, cy + y * s - z / 2, z, z);
    }
    ctx.globalCompositeOperation = "source-over";
  }

  function bucle(ahora) {
    if (!corriendo) return;
    const dt = Math.min(0.05, (ahora - ultimo) / 1000 || 0);
    ultimo = ahora;
    dibujar(dt);
    cuadro = requestAnimationFrame(bucle);
  }
  function arrancar() {
    if (corriendo || quieto || !visible || document.hidden) return;
    corriendo = true;
    ultimo = performance.now();
    cuadro = requestAnimationFrame(bucle);
  }
  function parar() { corriendo = false; cancelAnimationFrame(cuadro); }

  // Solo se anima mientras la sección está en pantalla
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? arrancar() : parar(); }).observe(lienzo);
  document.addEventListener("visibilitychange", () => (document.hidden ? parar() : arrancar()));
  new ResizeObserver(medir).observe(lienzo);
  leerColor();
  medir();

  return {
    progreso(p) { meta_p = Math.max(0, Math.min(1, p)); if (quieto) dibujar(0); },
    meta(m) {
      if (!siluetas[m]) return;
      // la silueta de donde parte es la que se ve ahora mismo (aunque estuviera a medio cambio)
      const c = curva(cambio);
      for (let i = 0; i < N * 2; i++) desde[i] = desde[i] + (hacia[i] - desde[i]) * c;
      cargar(m, hacia);
      cambio = 0;
      leerColor();
      if (quieto) dibujar(0);
    },
    latido(ppm) { periodo = 60 / ppm; },
    golpe() { golpe = reloj; },
  };
}

// Polvo de magnesio flotando en la luz: pocas motas cálidas que suben despacio
export function crearPolvo(lienzo) {
  const ctx = lienzo.getContext("2d");
  const motas = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), v: 0.004 + Math.random() * 0.012, r: 0.5 + Math.random() * 1.8, f: Math.random() * 6.28, a: 0.15 + Math.random() * 0.35 }));
  let w = 0, h = 0, dpr = 1, ultimo = 0, cuadro = 0;
  const medir = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = lienzo.width = Math.round(innerWidth * dpr);
    h = lienzo.height = Math.round(innerHeight * dpr);
  };
  const bucle = (ahora) => {
    const dt = Math.min(0.05, (ahora - ultimo) / 1000 || 0);
    ultimo = ahora;
    ctx.clearRect(0, 0, w, h);
    for (const m of motas) {
      m.y -= m.v * dt;
      m.f += dt * 0.4;
      if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
      const x = (m.x + Math.sin(m.f) * 0.01) * w;
      ctx.fillStyle = `rgba(255, 228, 196, ${m.a * (0.6 + 0.4 * Math.sin(m.f * 1.7))})`;
      ctx.beginPath();
      ctx.arc(x, m.y * h, m.r * dpr, 0, Math.PI * 2);
      ctx.fill();
    }
    cuadro = requestAnimationFrame(bucle);
  };
  addEventListener("resize", medir);
  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(cuadro);
    if (!document.hidden) { ultimo = performance.now(); cuadro = requestAnimationFrame(bucle); }
  });
  medir();
  cuadro = requestAnimationFrame(bucle);
}
