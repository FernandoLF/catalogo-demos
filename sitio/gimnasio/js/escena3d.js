// Recorre Brío: el gimnasio en 3D, dibujado a mano en un canvas (sin librerías).
// Cuatro zonas (fuerza, funcional, boxeo y yoga); se gira arrastrando y al tocar una zona la cámara va hacia ella.

const ZONAS = {
  fuerza: { cx: -5, cz: -3.5 },
  funcional: { cx: 5, cz: -3.5 },
  boxeo: { cx: -5, cz: 3.5 },
  yoga: { cx: 5, cz: 3.5 },
};
const LUZ = normalizar([-0.45, 1, -0.35]);

function normalizar([x, y, z]) { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }

// Una caja: 5 caras (sin la de abajo), cada una con su normal hacia afuera
function caja(x0, x1, y0, y1, z0, z1, zona, tono) {
  const v = (x, y, z) => [x, y, z];
  return [
    { p: [v(x0, y1, z0), v(x1, y1, z0), v(x1, y1, z1), v(x0, y1, z1)], n: [0, 1, 0] },
    { p: [v(x0, y0, z0), v(x1, y0, z0), v(x1, y1, z0), v(x0, y1, z0)], n: [0, 0, -1] },
    { p: [v(x1, y0, z1), v(x0, y0, z1), v(x0, y1, z1), v(x1, y1, z1)], n: [0, 0, 1] },
    { p: [v(x0, y0, z1), v(x0, y0, z0), v(x0, y1, z0), v(x0, y1, z1)], n: [-1, 0, 0] },
    { p: [v(x1, y0, z0), v(x1, y0, z1), v(x1, y1, z1), v(x1, y1, z0)], n: [1, 0, 0] },
  ].map((c) => ({ ...c, zona, tono }));
}

function armarMundo() {
  const caras = [];
  const meter = (...cs) => cs.forEach((c) => caras.push(...c));
  // Piso de cada zona (se usa también para saber qué zona tocaste)
  const pisos = {};
  for (const [z, { cx, cz }] of Object.entries(ZONAS)) {
    const piso = { p: [[cx - 4.6, 0, cz - 3.1], [cx + 4.6, 0, cz - 3.1], [cx + 4.6, 0, cz + 3.1], [cx - 4.6, 0, cz + 3.1]], n: [0, 1, 0], zona: z, tono: 0.16, piso: true };
    pisos[z] = piso;
  }
  // Paredes del fondo, bajitas para ver adentro
  meter(caja(-10, 10, 0, 2.6, -7.2, -7, null, 0.32), caja(-10.2, -10, 0, 2.6, -7.2, 7, null, 0.3));
  // Fuerza: 3 racks con barra y discos
  for (const x of [-8, -5, -2]) {
    meter(
      caja(x - 0.9, x - 0.75, 0, 2.6, -5.6, -5.4, "fuerza", 0.75), caja(x + 0.75, x + 0.9, 0, 2.6, -5.6, -5.4, "fuerza", 0.75),
      caja(x - 0.9, x + 0.9, 2.5, 2.6, -5.6, -5.4, "fuerza", 0.75),
      caja(x - 1.2, x + 1.2, 1.4, 1.48, -5.3, -5.22, "fuerza", 0.95),
      caja(x - 1.15, x - 1.0, 1.05, 1.85, -5.65, -4.87, "fuerza", 1), caja(x + 1.0, x + 1.15, 1.05, 1.85, -5.65, -4.87, "fuerza", 1),
    );
  }
  meter(caja(-8.6, -1.4, 0, 0.08, -2.6, -1.2, "fuerza", 0.5)); // plataforma
  // Funcional: cajones de salto y pesas rusas
  for (const [x, z, h] of [[2, -5.2, 0.9], [3.6, -5.2, 0.6], [5.2, -5.2, 0.9]]) meter(caja(x - 0.6, x + 0.6, 0, h, z - 0.5, z + 0.5, "funcional", 0.85));
  for (let i = 0; i < 6; i++) {
    const x = 2 + i * 1.25, z = -2;
    meter(caja(x - 0.25, x + 0.25, 0, 0.42, z - 0.25, z + 0.25, "funcional", 1), caja(x - 0.12, x + 0.12, 0.42, 0.6, z - 0.05, z + 0.05, "funcional", 1));
  }
  meter(caja(7.6, 9.4, 0, 1.6, -6.4, -5.8, "funcional", 0.7)); // repisa
  // Boxeo: ring y sacos colgando
  meter(caja(-9.2, -4.4, 0, 0.35, 0.8, 5.2, "boxeo", 0.6));
  for (const [x, z] of [[-9.1, 0.9], [-4.5, 0.9], [-9.1, 5.1], [-4.5, 5.1]]) meter(caja(x - 0.1, x + 0.1, 0.35, 1.7, z - 0.1, z + 0.1, "boxeo", 0.9));
  for (const x of [-3.2, -1.6]) for (const z of [1.6, 4.4]) meter(caja(x - 0.32, x + 0.32, 0.5, 2.2, z - 0.32, z + 0.32, "boxeo", 1), caja(x - 0.03, x + 0.03, 2.2, 3.1, z - 0.03, z + 0.03, "boxeo", 0.6));
  // Yoga: tapetes en filas y una planta
  for (let f = 0; f < 3; f++) for (let c = 0; c < 4; c++) {
    const x = 1.6 + c * 1.9, z = 1.4 + f * 1.9;
    meter(caja(x - 0.5, x + 0.5, 0, 0.05, z - 0.85, z + 0.85, "yoga", 0.9));
  }
  meter(caja(9, 9.6, 0, 0.6, 6, 6.6, "yoga", 0.5), caja(9.05, 9.55, 0.6, 1.7, 6.05, 6.55, "yoga", 0.75));
  return { caras, pisos };
}

export function crearEscena3d(lienzo, { quieto = false, nombres, alTocar } = {}) {
  const ctx = lienzo.getContext("2d");
  if (!ctx) return null;
  const { caras, pisos } = armarMundo();
  let yaw = -0.6, yawMeta = yaw, pitch = 0.62, ancho = 0, alto = 0, dpr = 1;
  let elegida = "fuerza", visible = false, arrastrando = false, quietoHasta = 0, cuadro = 0;
  let acento = [255, 90, 54];

  const leerAcento = () => {
    const v = getComputedStyle(document.body).getPropertyValue("--acento-rgb").trim().split(/\s+/).map(Number);
    if (v.length === 3 && v.every((n) => !Number.isNaN(n))) acento = v;
  };

  const medir = () => {
    const r = lienzo.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    ancho = r.width; alto = r.height;
    lienzo.width = Math.round(ancho * dpr); lienzo.height = Math.round(alto * dpr);
    dibujar();
  };

  const camara = () => {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const dist = 26, foco = Math.min(ancho, alto * 1.45) * 1.2;
    const giro = ([x, y, z]) => {
      const x1 = x * cy - z * sy, z1 = x * sy + z * cy;
      return [x1, y * cp + z1 * sp, -y * sp + z1 * cp];
    };
    const proyectar = (v) => {
      const [x, y, z] = giro([v[0], v[1] - 0.6, v[2]]);
      const k = foco / (z + dist);
      return [ancho / 2 + x * k, alto * 0.56 - y * k, z + dist];
    };
    return { giro, proyectar };
  };

  const color = (base, luz, extra = 1) => `rgb(${base.map((c) => Math.round(c * luz * extra)).join(" ")})`;

  function dibujar() {
    if (!ancho) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, ancho, alto);
    const { giro, proyectar } = camara();
    const pulso = quieto ? 0.5 : 0.5 + 0.5 * Math.sin(performance.now() / 420);
    const lista = [];
    for (const c of [...Object.values(pisos), ...caras]) {
      const pts = c.p.map(proyectar);
      const nc = giro(c.n);
      const centro = c.p.reduce((a, v) => [a[0] + v[0] / 4, a[1] + v[1] / 4, a[2] + v[2] / 4], [0, 0, 0]);
      const cc = giro([centro[0], centro[1] - 0.6, centro[2]]);
      cc[2] += 26;
      if (!c.piso && nc[0] * cc[0] + nc[1] * cc[1] + nc[2] * cc[2] >= 0) continue; // cara de espaldas
      lista.push({ c, pts, z: c.piso ? 999 : pts.reduce((s, p) => s + p[2], 0) / 4 });
    }
    lista.sort((a, b) => b.z - a.z);
    for (const { c, pts } of lista) {
      const luz = 0.42 + 0.58 * Math.max(0, c.n[0] * LUZ[0] + c.n[1] * LUZ[1] + c.n[2] * LUZ[2]);
      const mia = c.zona === elegida;
      let fondo;
      if (c.piso) fondo = mia ? `rgb(${acento.join(" ")} / ${0.18 + 0.14 * pulso})` : "rgba(244, 241, 234, .045)";
      else if (!c.zona) fondo = color([58, 62, 72], luz);
      else fondo = mia ? color(acento, luz, 0.55 + 0.45 * c.tono) : color([150, 150, 158], luz, 0.38 + 0.4 * c.tono);
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = fondo;
      ctx.fill();
      ctx.strokeStyle = c.piso ? (mia ? `rgb(${acento.join(" ")} / .8)` : "rgba(244, 241, 234, .14)") : "rgba(10, 10, 12, .35)";
      ctx.lineWidth = c.piso && mia ? 1.6 : 0.7;
      ctx.stroke();
    }
    // Nombre de cada zona flotando sobre ella
    const letra = Math.max(11, Math.min(14, ancho / 50));
    ctx.font = `700 ${letra}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const [z, { cx, cz }] of Object.entries(ZONAS)) {
      const [x, y] = proyectar([cx, 1.8, cz]);
      const texto = (nombres?.()[z] ?? z).toUpperCase();
      const w = ctx.measureText(texto).width + 20, h = letra + 12;
      const mia = z === elegida;
      ctx.fillStyle = mia ? `rgb(${acento.join(" ")})` : "rgba(20, 22, 26, .78)";
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
      ctx.fill();
      ctx.fillStyle = mia ? "#14161a" : "#f4f1ea";
      ctx.fillText(texto, x, y + 0.5);
    }
  }

  // Zona tocada: el piso proyectado que contiene el punto
  const zonaEn = (px, py) => {
    const { proyectar } = camara();
    for (const [z, piso] of Object.entries(pisos)) {
      const pts = piso.p.map(proyectar);
      let dentro = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) dentro = !dentro;
      }
      if (dentro) return z;
    }
    return null;
  };

  const mirarA = (z) => {
    const { cx, cz } = ZONAS[z];
    let meta = Math.atan2(-cx, -cz) + 0.5;
    while (meta - yaw > Math.PI) meta -= Math.PI * 2;
    while (meta - yaw < -Math.PI) meta += Math.PI * 2;
    yawMeta = meta;
  };

  function bucle(t) {
    cuadro = 0;
    if (!visible) return;
    if (!arrastrando) {
      if (t > quietoHasta && !quieto) yawMeta += 0.0018;
      yaw += (yawMeta - yaw) * (quieto ? 1 : 0.08);
    }
    dibujar();
    cuadro = requestAnimationFrame(bucle);
  }
  const arrancar = () => { if (!cuadro && visible) cuadro = requestAnimationFrame(bucle); };

  // Arrastrar para girar; un toque sin arrastre elige la zona
  let x0 = 0, y0 = 0, yaw0 = 0, pitch0 = 0, movido = false;
  lienzo.addEventListener("pointerdown", (e) => {
    arrastrando = true; movido = false;
    x0 = e.clientX; y0 = e.clientY; yaw0 = yaw; pitch0 = pitch;
    lienzo.setPointerCapture(e.pointerId);
  });
  lienzo.addEventListener("pointermove", (e) => {
    if (!arrastrando) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (Math.abs(dx) + Math.abs(dy) > 6) movido = true;
    yaw = yaw0 - dx * 0.008;
    pitch = Math.max(0.3, Math.min(1.1, pitch0 + dy * 0.004));
    yawMeta = yaw;
    if (quieto) dibujar();
  });
  const soltar = (e) => {
    if (!arrastrando) return;
    arrastrando = false;
    quietoHasta = performance.now() + 4000;
    if (!movido) {
      const r = lienzo.getBoundingClientRect();
      const z = zonaEn(e.clientX - r.left, e.clientY - r.top);
      if (z) { elegir(z); alTocar?.(z); }
    }
  };
  lienzo.addEventListener("pointerup", soltar);
  lienzo.addEventListener("pointercancel", () => { arrastrando = false; });

  function elegir(z) {
    if (!ZONAS[z]) return;
    elegida = z;
    quietoHasta = performance.now() + 5000;
    mirarA(z);
    if (quieto) { yaw = yawMeta; dibujar(); }
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) arrancar(); }, { rootMargin: "80px" }).observe(lienzo);
  } else { visible = true; arrancar(); }
  addEventListener("resize", medir);
  leerAcento();
  medir();
  mirarA(elegida);
  yaw = yawMeta;
  dibujar();

  return {
    elegir,
    color() { leerAcento(); dibujar(); },
    redibujar: dibujar,
  };
}
