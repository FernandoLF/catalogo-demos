// Casa Bruma · lo que flota en el aire, en tres capas de profundidad.
// Fondo: pequeñas, borrosas y lentas (se pierden en la bruma). Medio: normales. Frente: grandes, nítidas y rápidas.
// Al cambiar de aroma, lo que había se desvanece mientras entra lo nuevo: nunca un corte.

const CELDA = 192; // cada tira de imágenes tiene piezas de 192×192 (la versión "lejos" va a la mitad y ya desenfocada)
const TIRAS = {
  lavanda: { src: "img/particulas/lavanda.webp", piezas: 10 },
  bosque: { src: "img/particulas/bosque.webp", piezas: 10 },
  frutos: { src: "img/particulas/frutos.webp", piezas: 12 },
  eucalipto: { src: "img/particulas/eucalipto.webp", piezas: 10 },
};

// Cómo se comporta cada aroma. "piezas" = imágenes; "extra" = gotas de lluvia, destellos o vapor.
const RECETAS = {
  lavanda: { piezas: 1, tam: 30, caida: [26, 48], giro: 0.6, volteo: [0.8, 1.8], vaiven: 34, extra: null },
  bosque: { piezas: 0.22, tam: 40, caida: [55, 85], giro: 0.9, volteo: [0.6, 1.4], vaiven: 24, extra: "gota" },
  frutos: { piezas: 0.7, tam: 30, caida: [18, 34], giro: 0.4, volteo: [0.3, 0.8], vaiven: 22, extra: "chispa" },
  eucalipto: { piezas: 0.85, tam: 34, caida: [34, 58], giro: 1.1, volteo: [1.2, 2.4], vaiven: 40, extra: "vapor" },
};

// Profundidad: escala del tamaño, de la velocidad y cuántas por cada 100.000 px² de pantalla
const CAPAS = [
  { clave: "fondo", escala: 0.42, vel: 0.45, densidad: 3.2, alfa: 0.6, lejos: true },
  { clave: "medio", escala: 1, vel: 1, densidad: 1.7, alfa: 0.95 },
  { clave: "frente", escala: 2.1, vel: 1.9, densidad: 0.32, alfa: 0.9 },
];

const azar = (a, b) => a + Math.random() * (b - a);

export function crearParticulas(lienzos) {
  const imagenes = {};
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  let ancho = 0, alto = 0;
  let aroma = "lavanda";
  let previo = performance.now();
  let corriendo = true;

  const capas = CAPAS.map((c) => {
    const cv = lienzos[c.clave];
    return { ...c, cv, ctx: cv ? cv.getContext("2d") : null, lista: [] };
  }).filter((c) => c.ctx);

  function cargar(nombre) {
    if (imagenes[nombre]) return;
    const crear = (src) => { const img = new Image(); img.decoding = "async"; img.src = src; return img; };
    imagenes[nombre] = { cerca: crear(TIRAS[nombre].src), lejos: crear(TIRAS[nombre].src.replace(".webp", "-lejos.webp")) };
  }

  function medir() {
    ancho = window.innerWidth;
    alto = window.innerHeight;
    for (const c of capas) {
      const r = c.lejos ? 1 : dpr; // lo lejano va borroso: no necesita más resolución
      c.cv.width = Math.round(ancho * r);
      c.cv.height = Math.round(alto * r);
      c.ctx.setTransform(r, 0, 0, r, 0, 0);
    }
  }

  function cuantas(c, tipo) {
    const base = (ancho * alto) / 100000 * c.densidad;
    const r = RECETAS[aroma];
    if (tipo === "pieza") return Math.round(base * r.piezas);
    if (r.extra === "gota") return Math.round(base * (c.clave === "frente" ? 2 : 5));
    if (r.extra === "chispa") return Math.round(base * 0.9);
    if (r.extra === "vapor") return c.clave === "frente" ? 0 : Math.round(base * 0.18);
    return 0;
  }

  function nueva(c, tipo, alInicio) {
    const r = RECETAS[aroma];
    const p = { tipo, aroma, alfa: 0, sale: false, x: azar(-40, ancho + 40), y: 0, fase: azar(0, 6.28) };
    if (tipo === "pieza") {
      p.tam = r.tam * c.escala * azar(0.75, 1.3);
      p.vy = azar(...r.caida) * c.vel;
      p.vx = azar(-8, 8) * c.vel;
      p.rot = azar(0, 6.28);
      p.vrot = azar(-r.giro, r.giro);
      p.vfase = azar(...r.volteo);
      p.vaiven = r.vaiven * c.escala;
      p.celda = Math.floor(Math.random() * TIRAS[aroma].piezas);
      p.y = alInicio ? azar(-p.tam, alto) : -p.tam - azar(0, alto * 0.3);
    } else if (tipo === "gota") {
      p.largo = azar(12, 26) * c.escala;
      p.vy = azar(620, 900) * c.vel;
      p.vx = p.vy * 0.1;
      p.grosor = Math.max(0.6, 1.1 * c.escala);
      p.y = alInicio ? azar(-alto * 0.2, alto) : -azar(10, alto * 0.6);
    } else if (tipo === "chispa") {
      p.tam = azar(1.4, 3.2) * Math.sqrt(c.escala) * 1.4;
      p.vy = -azar(8, 22) * c.vel;
      p.vx = azar(-6, 6);
      p.vfase = azar(1.2, 2.6);
      p.y = alInicio ? azar(0, alto) : alto + azar(0, 60);
    } else if (tipo === "vapor") {
      p.tam = azar(80, 160) * (c.clave === "fondo" ? 1.6 : 1);
      p.vy = -azar(14, 30);
      p.vx = azar(-6, 6);
      p.vida = 0;
      p.dura = azar(9, 15);
      p.y = alInicio ? azar(alto * 0.4, alto * 1.1) : alto + p.tam * 0.4;
    }
    return p;
  }

  // Llena cada capa hasta la cantidad del aroma actual, poco a poco (para que lo nuevo entre suave)
  function completar(c, alInicio) {
    for (const tipo of ["pieza", "gota", "chispa", "vapor"]) {
      const meta = cuantas(c, tipo);
      if (!meta) continue;
      const hay = c.lista.filter((p) => p.tipo === tipo && !p.sale).length;
      const faltan = meta - hay;
      const tanda = alInicio ? faltan : Math.min(faltan, Math.ceil(meta / 40) + 1);
      // lo nuevo nace repartido en toda la pantalla y aparece con fundido (no tarda en bajar desde arriba)
      for (let i = 0; i < tanda; i++) c.lista.push(nueva(c, tipo, true));
    }
  }

  function fuera(p) {
    if (p.tipo === "chispa") return p.y < -20;
    if (p.tipo === "vapor") return p.vida > p.dura;
    return p.y > alto + 60 || p.x < -120 || p.x > ancho + 120;
  }

  function mover(c, dt, t) {
    const lista = c.lista;
    for (let i = lista.length - 1; i >= 0; i--) {
      const p = lista[i];
      // entra y sale con fundido
      p.alfa = p.sale ? p.alfa - dt / 1.6 : Math.min(1, p.alfa + dt / 1.2);
      if (p.sale && p.alfa <= 0) { lista.splice(i, 1); continue; }
      if (p.tipo === "pieza") {
        p.fase += p.vfase * dt;
        p.rot += p.vrot * dt;
        p.x += (p.vx + Math.sin(t * 0.6 + p.fase * 0.5) * p.vaiven * 0.6) * dt;
        p.y += p.vy * dt;
      } else if (p.tipo === "chispa") {
        p.fase += p.vfase * dt;
        p.x += (p.vx + Math.sin(t + p.fase) * 6) * dt;
        p.y += p.vy * dt;
      } else if (p.tipo === "vapor") {
        p.vida += dt;
        p.x += (p.vx + Math.sin(t * 0.3 + p.fase) * 8) * dt;
        p.y += p.vy * dt;
        p.tam += 6 * dt;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      if (fuera(p)) {
        if (p.sale || p.aroma !== aroma) lista.splice(i, 1);
        else lista[i] = Object.assign(nueva(c, p.tipo, false), { alfa: 1 });
      }
    }
  }

  function pintar(c) {
    const g = c.ctx;
    g.clearRect(0, 0, ancho, alto);
    for (const p of c.lista) {
      const a = Math.max(0, p.alfa) * c.alfa;
      if (a <= 0) continue;
      if (p.tipo === "pieza") {
        const img = imagenes[p.aroma]?.[c.lejos ? "lejos" : "cerca"];
        if (!img || !img.complete || !img.naturalWidth) continue;
        const celda = c.lejos ? CELDA / 2 : CELDA;
        g.save();
        g.globalAlpha = a;
        g.translate(p.x, p.y);
        g.rotate(p.rot);
        g.scale(0.35 + 0.65 * Math.abs(Math.cos(p.fase)), 1); // se voltea en el aire, como en 3D
        g.drawImage(img, p.celda * celda, 0, celda, celda, -p.tam / 2, -p.tam / 2, p.tam, p.tam);
        g.restore();
      } else if (p.tipo === "gota") {
        g.globalAlpha = a * 0.42;
        g.strokeStyle = "rgb(240, 244, 255)";
        g.lineWidth = p.grosor;
        g.beginPath();
        g.moveTo(p.x, p.y);
        g.lineTo(p.x - p.largo * 0.1, p.y - p.largo);
        g.stroke();
      } else if (p.tipo === "chispa") {
        const brillo = 0.5 + 0.5 * Math.sin(p.fase * 2);
        g.globalAlpha = a * brillo;
        const rad = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.tam * 4);
        rad.addColorStop(0, "rgba(255, 236, 180, 1)");
        rad.addColorStop(1, "rgba(255, 200, 120, 0)");
        g.fillStyle = rad;
        g.fillRect(p.x - p.tam * 4, p.y - p.tam * 4, p.tam * 8, p.tam * 8);
      } else if (p.tipo === "vapor") {
        const k = p.vida / p.dura;
        g.globalAlpha = a * Math.sin(Math.PI * Math.min(1, k)) * 0.34;
        const rad = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.tam);
        rad.addColorStop(0, "rgba(250, 255, 253, 1)");
        rad.addColorStop(1, "rgba(250, 255, 253, 0)");
        g.fillStyle = rad;
        g.fillRect(p.x - p.tam, p.y - p.tam, p.tam * 2, p.tam * 2);
      }
    }
    g.globalAlpha = 1;
  }

  function cuadro(ahora) {
    if (!corriendo) return;
    const dt = Math.min(0.05, (ahora - previo) / 1000);
    previo = ahora;
    const t = ahora / 1000;
    for (const c of capas) {
      completar(c, false);
      mover(c, dt, t);
      pintar(c);
    }
    requestAnimationFrame(cuadro);
  }

  medir();
  cargar(aroma);
  for (const c of capas) completar(c, true);
  window.addEventListener("resize", medir);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) corriendo = false;
    else if (!corriendo) { corriendo = true; previo = performance.now(); requestAnimationFrame(cuadro); }
  });
  requestAnimationFrame(cuadro);

  return {
    aroma(nuevo) {
      if (!RECETAS[nuevo] || nuevo === aroma) return;
      cargar(nuevo);
      aroma = nuevo;
      for (const c of capas) for (const p of c.lista) p.sale = true;
    },
  };
}
