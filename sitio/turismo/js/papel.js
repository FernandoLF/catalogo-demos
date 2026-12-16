// Camino Chapín · dibujos de papel recortado hechos con código.
// Sirven mientras llegan las ilustraciones: cada forma es una "capa de papel" con su sombrita.

export const COLORES = {
  papel: "#fbf4e6",
  tinta: "#2b2118",
  rojo: "#d6402b",
  maiz: "#f2b431",
  selva: "#2f8f5b",
  hoja: "#5fae5a",
  lago: "#2b7bb9",
  cielo: "#8fd0f0",
  morado: "#7b3f8f",
  rosa: "#e2557d",
  tierra: "#c98b4b",
  piedra: "#cdbfa6",
};

const SOMBRA = "rgba(70, 45, 20, 0.3)";

// Una capa de papel: rellena la forma y le pone sombra abajo, como si estuviera encima de la anterior
function capa(g, color, forma, sombra = 10, regla = "nonzero") {
  g.save();
  g.shadowColor = SOMBRA;
  g.shadowBlur = sombra;
  g.shadowOffsetY = sombra * 0.45;
  g.fillStyle = color;
  g.beginPath();
  forma(g);
  g.fill(regla);
  g.restore();
}

// Números "al azar" que siempre salen iguales (así el dibujo no cambia al recargar)
function azar(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------- Piezas ----------
function volcan(g, cx, base, w, h, color, nieve = null) {
  const forma = (c) => {
    c.moveTo(cx - w / 2, base);
    c.quadraticCurveTo(cx - w * 0.2, base - h * 0.4, cx - w * 0.06, base - h);
    c.lineTo(cx + w * 0.06, base - h);
    c.quadraticCurveTo(cx + w * 0.2, base - h * 0.4, cx + w / 2, base);
    c.closePath();
  };
  capa(g, color, forma, 14);
  if (nieve) {
    g.save();
    g.beginPath();
    forma(g);
    g.clip();
    capa(g, nieve, (c) => {
      c.moveTo(cx - w * 0.2, base - h * 0.62);
      for (let k = 0; k <= 6; k++) c.lineTo(cx - w * 0.2 + (k * w * 0.4) / 6, base - h * 0.62 + (k % 2 ? 10 : -4));
      c.lineTo(cx + w * 0.2, base - h - 10);
      c.lineTo(cx - w * 0.2, base - h - 10);
      c.closePath();
    }, 4);
    g.restore();
  }
}

function cerros(g, y, alto, color, semilla, ancho, abajo) {
  const r = azar(semilla);
  const f1 = 1.5 + r() * 2;
  const f2 = 4 + r() * 3;
  const fase = r() * 6;
  capa(g, color, (c) => {
    c.moveTo(0, abajo);
    for (let x = 0; x <= ancho; x += 8) {
      const t = x / ancho;
      c.lineTo(x, y - alto * (0.55 + 0.3 * Math.sin(t * f1 * Math.PI + fase) + 0.15 * Math.sin(t * f2 * Math.PI + fase * 2)));
    }
    c.lineTo(ancho, abajo);
    c.closePath();
  }, 12);
}

function suelo(g, w, h, color = COLORES.hoja) {
  capa(g, color, (c) => {
    c.moveTo(0, h);
    c.lineTo(0, h * 0.86);
    c.bezierCurveTo(w * 0.25, h * 0.8, w * 0.75, h * 0.9, w, h * 0.84);
    c.lineTo(w, h);
    c.closePath();
  }, 8);
}

function arbol(g, x, base, s, color) {
  capa(g, "#7a5634", (c) => c.rect(x - s * 0.06, base - s * 0.55, s * 0.12, s * 0.55), 4);
  capa(g, color, (c) => {
    c.arc(x, base - s * 0.75, s * 0.32, 0, Math.PI * 2);
    c.arc(x - s * 0.24, base - s * 0.58, s * 0.22, 0, Math.PI * 2);
    c.arc(x + s * 0.24, base - s * 0.6, s * 0.24, 0, Math.PI * 2);
  }, 8);
}

function pino(g, x, base, s, color) {
  capa(g, "#6b4a2c", (c) => c.rect(x - s * 0.05, base - s * 0.25, s * 0.1, s * 0.25), 3);
  for (let k = 0; k < 3; k++) {
    const y = base - s * (0.2 + k * 0.26);
    const a = s * (0.36 - k * 0.08);
    capa(g, color, (c) => {
      c.moveTo(x - a, y);
      c.lineTo(x, y - s * 0.42);
      c.lineTo(x + a, y);
      c.closePath();
    }, 6);
  }
}

function palmera(g, x, base, s, color = COLORES.selva) {
  g.save();
  g.shadowColor = SOMBRA;
  g.shadowBlur = 5;
  g.strokeStyle = "#8a6239";
  g.lineWidth = s * 0.07;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(x, base);
  g.quadraticCurveTo(x + s * 0.18, base - s * 0.5, x + s * 0.08, base - s);
  g.stroke();
  g.restore();
  const tx = x + s * 0.08;
  const ty = base - s;
  for (let k = 0; k < 7; k++) {
    const ang = -Math.PI * 0.95 + (k / 6) * Math.PI * 0.9 + (k > 3 ? 0.3 : 0);
    capa(g, k % 2 ? color : COLORES.hoja, (c) => {
      c.ellipse(tx + Math.cos(ang) * s * 0.28, ty + Math.sin(ang) * s * 0.18 + s * 0.05, s * 0.3, s * 0.07, ang, 0, Math.PI * 2);
    }, 5);
  }
}

function casa(g, x, base, w, h, pared, techo) {
  capa(g, pared, (c) => c.rect(x, base - h, w, h), 6);
  capa(g, techo, (c) => {
    c.moveTo(x - w * 0.08, base - h);
    c.lineTo(x + w / 2, base - h - h * 0.4);
    c.lineTo(x + w * 1.08, base - h);
    c.closePath();
  }, 6);
  capa(g, "rgba(60,40,25,0.75)", (c) => c.rect(x + w * 0.38, base - h * 0.55, w * 0.24, h * 0.55), 2);
}

function flores(g, x, y, ancho, semilla, colores = [COLORES.rosa, COLORES.maiz, COLORES.rojo, "#fff"]) {
  const r = azar(semilla);
  for (let k = 0; k < ancho / 9; k++) {
    capa(g, colores[k % colores.length], (c) => c.arc(x + r() * ancho, y - r() * 26, 4 + r() * 5, 0, Math.PI * 2), 3);
  }
}

function nube(g, x, y, s, color = "#ffffff") {
  capa(g, color, (c) => {
    c.arc(x, y, s * 0.35, 0, Math.PI * 2);
    c.arc(x + s * 0.35, y - s * 0.12, s * 0.42, 0, Math.PI * 2);
    c.arc(x + s * 0.75, y, s * 0.32, 0, Math.PI * 2);
    c.rect(x, y, s * 0.75, s * 0.3);
  }, 8);
}

function olas(g, y, w, color, alto = 10) {
  capa(g, color, (c) => {
    c.moveTo(0, y);
    for (let x = 0; x <= w; x += 30) c.quadraticCurveTo(x + 15, y - alto, x + 30, y);
    c.lineTo(w, y + 200);
    c.lineTo(0, y + 200);
    c.closePath();
  }, 6);
}

function lancha(g, x, y, s, color = COLORES.rojo) {
  capa(g, color, (c) => {
    c.moveTo(x, y);
    c.lineTo(x + s, y);
    c.lineTo(x + s * 0.85, y + s * 0.22);
    c.lineTo(x + s * 0.12, y + s * 0.22);
    c.closePath();
  }, 5);
  capa(g, "#fff", (c) => c.rect(x + s * 0.3, y - s * 0.2, s * 0.35, s * 0.2), 3);
}

// ---------- Escenas de cada parada (1024 × 683, fondo transparente) ----------
const ESCENAS = {
  antigua(g, w, h) {
    cerros(g, h * 0.62, h * 0.2, "#86b98a", 3, w, h);
    volcan(g, w * 0.62, h * 0.8, w * 0.75, h * 0.62, "#5f8fa3", "#e8f1f4");
    cerros(g, h * 0.74, h * 0.12, "#6fa96b", 7, w, h);
    const colores = [["#f4a259", COLORES.rojo], ["#5aa9c9", "#a3472f"], ["#f6d365", COLORES.rojo], ["#e88aa5", "#a3472f"], ["#9fd6a0", COLORES.rojo]];
    colores.forEach(([p, t], k) => casa(g, w * 0.04 + k * w * 0.19, h * 0.86, w * 0.15, h * 0.16, p, t));
    // El arco de Santa Catalina
    const ax = w * 0.3;
    const aw = w * 0.4;
    const ay = h * 0.86;
    capa(g, COLORES.maiz, (c) => {
      c.rect(ax, ay - h * 0.42, aw, h * 0.42);
      c.moveTo(ax + aw * 0.28, ay);
      c.lineTo(ax + aw * 0.28, ay - h * 0.2);
      c.arc(ax + aw / 2, ay - h * 0.2, aw * 0.22, Math.PI, 0);
      c.lineTo(ax + aw * 0.72, ay);
      c.closePath();
    }, 14, "evenodd");
    capa(g, "#e5a21f", (c) => c.rect(ax - 8, ay - h * 0.44, aw + 16, h * 0.04), 6);
    capa(g, COLORES.maiz, (c) => {
      c.rect(ax + aw * 0.4, ay - h * 0.56, aw * 0.2, h * 0.13);
      c.arc(ax + aw / 2, ay - h * 0.56, aw * 0.1, Math.PI, 0);
    }, 8);
    capa(g, "#fff", (c) => c.arc(ax + aw / 2, ay - h * 0.5, aw * 0.05, 0, Math.PI * 2), 3);
    capa(g, "#e1cfae", (c) => c.rect(0, h * 0.86, w, h * 0.14), 6);
    flores(g, w * 0.02, h * 0.86, w * 0.25, 11);
    flores(g, w * 0.74, h * 0.86, w * 0.24, 12);
  },
  atitlan(g, w, h) {
    volcan(g, w * 0.22, h * 0.66, w * 0.5, h * 0.48, "#7b8fb8");
    volcan(g, w * 0.55, h * 0.66, w * 0.55, h * 0.56, "#6a7fae");
    volcan(g, w * 0.82, h * 0.66, w * 0.45, h * 0.42, "#5c73a3");
    cerros(g, h * 0.68, h * 0.08, "#5c9a6a", 5, w, h);
    capa(g, "#2f80c0", (c) => c.rect(0, h * 0.66, w, h * 0.34), 10);
    olas(g, h * 0.74, w, "#3f95d2", 8);
    olas(g, h * 0.84, w, "#5aaee0", 8);
    lancha(g, w * 0.36, h * 0.78, w * 0.16);
    lancha(g, w * 0.7, h * 0.86, w * 0.1, COLORES.maiz);
    for (let k = 0; k < 6; k++) casa(g, w * 0.03 + k * w * 0.045, h * 0.67, w * 0.035, h * 0.05, ["#f4a259", "#fff", "#e88aa5"][k % 3], COLORES.rojo);
    suelo(g, w, h, "#7cbf6a");
    flores(g, w * 0.05, h * 0.95, w * 0.3, 21);
  },
  chichicastenango(g, w, h) {
    cerros(g, h * 0.55, h * 0.2, "#7fb07c", 9, w, h);
    pino(g, w * 0.08, h * 0.7, h * 0.4, "#2f7a4f");
    pino(g, w * 0.92, h * 0.68, h * 0.44, "#2f7a4f");
    // Iglesia de Santo Tomás con sus gradas
    const cx = w * 0.5;
    capa(g, "#f6f1e7", (c) => {
      c.rect(cx - w * 0.17, h * 0.3, w * 0.34, h * 0.36);
      c.moveTo(cx - w * 0.12, h * 0.3);
      c.lineTo(cx, h * 0.16);
      c.lineTo(cx + w * 0.12, h * 0.3);
      c.closePath();
    }, 14);
    capa(g, "#3b2a1e", (c) => {
      c.moveTo(cx - w * 0.035, h * 0.66);
      c.lineTo(cx - w * 0.035, h * 0.46);
      c.arc(cx, h * 0.46, w * 0.035, Math.PI, 0);
      c.lineTo(cx + w * 0.035, h * 0.66);
      c.closePath();
    }, 2);
    for (let k = 0; k < 5; k++) capa(g, k % 2 ? "#bdb2a0" : "#d4cab8", (c) => c.rect(cx - w * (0.2 + k * 0.025), h * (0.66 + k * 0.035), w * (0.4 + k * 0.05), h * 0.04), 4);
    // Humo del incienso
    g.save();
    g.strokeStyle = "rgba(255,255,255,0.85)";
    g.lineWidth = 7;
    g.lineCap = "round";
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      const x0 = cx - 40 + k * 40;
      g.moveTo(x0, h * 0.62);
      g.bezierCurveTo(x0 - 30, h * 0.5, x0 + 30, h * 0.42, x0 - 10, h * 0.3);
      g.stroke();
    }
    g.restore();
    // Puestos del mercado
    const toldos = [[COLORES.rojo, COLORES.maiz], [COLORES.lago, "#fff"], [COLORES.morado, COLORES.rosa], [COLORES.selva, COLORES.maiz]];
    toldos.forEach(([a, b], k) => {
      const x = (k < 2 ? w * 0.02 : w * 0.7) + (k % 2) * w * 0.15;
      const y = h * 0.82;
      capa(g, "#7a5634", (c) => {
        c.rect(x + 6, y - h * 0.18, 8, h * 0.18);
        c.rect(x + w * 0.13 - 14, y - h * 0.18, 8, h * 0.18);
      }, 3);
      for (let r = 0; r < 6; r++) capa(g, r % 2 ? a : b, (c) => c.rect(x + (r * w * 0.13) / 6, y - h * 0.24, w * 0.13 / 6 + 1, h * 0.07), 5);
      for (let r = 0; r < 4; r++) capa(g, [COLORES.rojo, COLORES.maiz, COLORES.lago, COLORES.rosa][(r + k) % 4], (c) => c.rect(x + 8 + r * w * 0.028, y - h * 0.08, w * 0.025, h * 0.08), 3);
    });
    suelo(g, w, h, "#d9c49c");
    flores(g, w * 0.3, h * 0.95, w * 0.4, 31, ["#f7d046", "#ff8a3d", "#fff"]);
  },
  semuc(g, w, h) {
    cerros(g, h * 0.4, h * 0.25, "#3f8a55", 13, w, h);
    cerros(g, h * 0.55, h * 0.2, "#2f7a4a", 17, w, h);
    // Cascadita
    capa(g, "#dff6f6", (c) => c.rect(w * 0.47, h * 0.36, w * 0.06, h * 0.3), 6);
    // Pozas escalonadas
    for (let k = 0; k < 4; k++) {
      const ancho = w * (0.42 + k * 0.14);
      const y = h * (0.56 + k * 0.08);
      capa(g, "#d9c9a8", (c) => c.roundRect(w / 2 - ancho / 2 - 10, y - 6, ancho + 20, h * 0.08, 30), 8);
      capa(g, k % 2 ? "#2fc1c4" : "#47d4cf", (c) => c.roundRect(w / 2 - ancho / 2, y, ancho, h * 0.06, 26), 4);
    }
    arbol(g, w * 0.08, h * 0.78, h * 0.4, COLORES.selva);
    arbol(g, w * 0.9, h * 0.8, h * 0.45, "#3f9a5a");
    palmera(g, w * 0.18, h * 0.85, h * 0.4);
    suelo(g, w, h, "#4f9e57");
    flores(g, w * 0.65, h * 0.95, w * 0.3, 41, [COLORES.rosa, "#fff", COLORES.maiz]);
  },
  tikal(g, w, h) {
    cerros(g, h * 0.62, h * 0.18, "#2e6e43", 19, w, h);
    // Templo I (el Gran Jaguar): cuerpos escalonados y la crestería arriba
    const cx = w * 0.5;
    for (let k = 0; k < 9; k++) {
      const ancho = w * (0.34 - k * 0.026);
      const y = h * (0.86 - k * 0.07);
      capa(g, k % 2 ? "#c8b89a" : "#d6c7a9", (c) => c.rect(cx - ancho / 2, y - h * 0.07, ancho, h * 0.07), 8);
    }
    capa(g, "#b8a888", (c) => c.rect(cx - w * 0.03, h * 0.3, w * 0.06, h * 0.56), 4);
    capa(g, "#d6c7a9", (c) => {
      c.rect(cx - w * 0.06, h * 0.1, w * 0.12, h * 0.14);
      c.rect(cx - w * 0.035, h * 0.03, w * 0.07, h * 0.08);
    }, 8);
    capa(g, "#4a3a2a", (c) => c.rect(cx - w * 0.015, h * 0.17, w * 0.03, h * 0.06), 2);
    for (let k = 0; k < 7; k++) arbol(g, w * (0.04 + k * 0.05) + (k > 3 ? w * 0.48 : 0), h * (0.9 - (k % 2) * 0.03), h * (0.34 + (k % 3) * 0.06), k % 2 ? "#2f8f5b" : "#3a7d4a");
    // Tucán en una rama
    const tx = w * 0.86;
    const ty = h * 0.42;
    capa(g, "#1d1d1d", (c) => c.ellipse(tx, ty, 22, 30, 0, 0, Math.PI * 2), 4);
    capa(g, "#fff3c4", (c) => c.ellipse(tx + 8, ty - 10, 12, 12, 0, 0, Math.PI * 2), 2);
    capa(g, "#ff8c1a", (c) => {
      c.moveTo(tx + 14, ty - 18);
      c.quadraticCurveTo(tx + 70, ty - 22, tx + 60, ty - 4);
      c.lineTo(tx + 16, ty - 6);
      c.closePath();
    }, 3);
    suelo(g, w, h, "#3f8a4f");
  },
  livingston(g, w, h) {
    capa(g, "#1f6fa8", (c) => c.rect(0, h * 0.5, w, h * 0.5), 10);
    olas(g, h * 0.6, w, "#2a8ac2", 10);
    olas(g, h * 0.7, w, "#3fa6d6", 10);
    lancha(g, w * 0.58, h * 0.6, w * 0.16, COLORES.maiz);
    // Casas de colores sobre pilotes
    [["#ff8a5c", "#2b7bb9"], ["#ffd447", COLORES.rojo], ["#6fd1b3", COLORES.morado]].forEach(([p, t], k) => {
      const x = w * (0.05 + k * 0.14);
      capa(g, "#7a5634", (c) => {
        c.rect(x + 8, h * 0.7, 8, h * 0.12);
        c.rect(x + w * 0.1 - 16, h * 0.7, 8, h * 0.12);
      }, 3);
      casa(g, x, h * 0.7, w * 0.1, h * 0.12, p, t);
    });
    capa(g, "#f1dfb5", (c) => {
      c.moveTo(0, h);
      c.lineTo(0, h * 0.82);
      c.bezierCurveTo(w * 0.3, h * 0.78, w * 0.7, h * 0.86, w, h * 0.8);
      c.lineTo(w, h);
      c.closePath();
    }, 8);
    palmera(g, w * 0.66, h * 0.86, h * 0.5);
    palmera(g, w * 0.86, h * 0.88, h * 0.6);
    // Tambores garífunas
    [[w * 0.44, COLORES.rojo], [w * 0.52, COLORES.maiz]].forEach(([x, col]) => {
      capa(g, col, (c) => c.roundRect(x, h * 0.8, w * 0.06, h * 0.12, 8), 6);
      capa(g, "#f6e9cf", (c) => c.ellipse(x + w * 0.03, h * 0.8, w * 0.03, 8, 0, 0, Math.PI * 2), 2);
    });
  },
};

export const ESCENA_IDS = Object.keys(ESCENAS);

// Dibuja la escena de una parada en un canvas (devuelve el canvas)
export function pintarEscena(id, canvas = document.createElement("canvas"), ancho = 1024) {
  const alto = Math.round((ancho * 2) / 3);
  canvas.width = ancho;
  canvas.height = alto;
  const g = canvas.getContext("2d");
  g.clearRect(0, 0, ancho, alto);
  g.save();
  g.scale(ancho / 1024, alto / 683);
  ESCENAS[id]?.(g, 1024, 683);
  g.restore();
  return canvas;
}

// ---------- Texturas sueltas para el camino 3D ----------
function lienzo(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
}

export function pintarArbol(tipo, color) {
  const [c, g] = lienzo(256, 384);
  if (tipo === "pino") pino(g, 128, 380, 360, color);
  else if (tipo === "palmera") palmera(g, 110, 380, 330, color);
  else if (tipo === "arbusto") {
    capa(g, color, (k) => {
      k.arc(128, 300, 90, Math.PI, 0);
      k.arc(70, 330, 55, 0, Math.PI * 2);
      k.arc(190, 330, 60, 0, Math.PI * 2);
      k.rect(20, 330, 220, 50);
    }, 8);
    flores(g, 40, 330, 180, 7);
  } else arbol(g, 128, 380, 330, color);
  return c;
}

export function pintarNube() {
  const [c, g] = lienzo(256, 128);
  nube(g, 50, 85, 160);
  return c;
}

export function pintarCerros(color, semilla, conVolcan = false, colorVolcan = "#8ea6c4") {
  const [c, g] = lienzo(1024, 256);
  if (conVolcan) volcan(g, 300 + (semilla % 5) * 90, 256, 420, 230, colorVolcan, "#eef3f6");
  cerros(g, 230, 140, color, semilla, 1024, 256);
  return c;
}

// Textura de papel: fibras y granitos muy suaves
export function pintarPapel(base = "#ffffff") {
  const [c, g] = lienzo(256, 256);
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  const r = azar(99);
  for (let k = 0; k < 1400; k++) {
    g.fillStyle = r() > 0.5 ? "rgba(0,0,0,0.035)" : "rgba(255,255,255,0.06)";
    g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1);
  }
  return c;
}
