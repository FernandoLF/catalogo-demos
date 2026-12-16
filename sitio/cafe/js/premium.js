// Cerro Alto · Premium. Cuatro partes:
//   1) Portada: cerros en capas que se separan al bajar, niebla y cerezas de café flotando en 3 profundidades.
//   2) El mapa del cafetal: tocas una región, la ruta va de la finca al tostador y su bolsa aparece.
//   3) Tu café ideal: 4 preguntas que arman tu rueda de sabores y te dicen cuál es el tuyo.
//   4) Arma tu bolsa: tueste, molienda y tamaño en una bolsa que giras con el dedo.
import { CAFES, SABORES, buscarCafe, nombreTueste, precioBolsa, quetzales } from "./datos.js?v=0c66fcc78f";
import { crearBolsa, actualizarBolsa } from "./bolsa.js?v=fd9ce6e1b8";
import { crearTarjeta } from "./tarjeta.js?v=9f160391eb";
import { agregar } from "./canasta.js?v=8aa6c0abb2";
import { grupoChips, quieto } from "./comun.js?v=c8ca3f922f";

const amortiguar = (actual, meta, dt, k) => actual + (meta - actual) * (1 - Math.exp(-dt * k));

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-bolsa]").forEach((c) => c.append(crearBolsa(buscarCafe(c.getAttribute("data-bolsa")))));
  iniciarPortada();
  iniciarCerezas();
  const taller = iniciarTaller();
  iniciarMapa(taller);
  iniciarQuiz(taller);
  const lista = document.querySelector("[data-cafes-premium]");
  if (lista) {
    lista.append(...CAFES.map((cafe) => crearTarjeta(cafe, { boton: "Ármala", abrir: () => taller(cafe), alTocar: () => taller(cafe) })));
    if (quieto || !("IntersectionObserver" in window)) lista.querySelectorAll(".aparece").forEach((el) => el.classList.add("visible"));
    else {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); } }), { threshold: 0.12 });
      lista.querySelectorAll(".aparece").forEach((el) => io.observe(el));
    }
  }
});

// ---------- 1) Portada ----------
function iniciarPortada() {
  const portada = document.querySelector(".portada");
  if (!portada) return;
  const capas = [...portada.querySelectorAll("[data-capa]")].map((el) => ({ el, k: Number(el.getAttribute("data-capa")) }));
  const texto = portada.querySelector("[data-capa-texto]");
  const bolsa = portada.querySelector("[data-inclina] .bolsa");
  let y = 0, metaY = 0, rx = 0, ry = 0, metaRx = 0, metaRy = 0, previo = performance.now();
  if (quieto) return;
  window.addEventListener("scroll", () => { metaY = Math.min(window.scrollY, window.innerHeight * 1.2); }, { passive: true });
  portada.addEventListener("pointermove", (e) => {
    const r = portada.getBoundingClientRect();
    metaRy = ((e.clientX - r.left) / r.width - 0.5) * 30;
    metaRx = -((e.clientY - r.top) / r.height - 0.5) * 16;
  });
  portada.addEventListener("pointerleave", () => { metaRx = 0; metaRy = 0; });
  const cuadro = (t) => {
    const dt = Math.min(0.05, (t - previo) / 1000);
    previo = t;
    y = amortiguar(y, metaY, dt, 6);
    rx = amortiguar(rx, metaRx, dt, 4);
    ry = amortiguar(ry, metaRy, dt, 4);
    // Los cerros de atrás bajan despacio y los de adelante rápido: se separan y abren el paso
    capas.forEach(({ el, k }) => { el.style.transform = `translateY(${(y * k * 0.6).toFixed(1)}px)`; });
    if (texto instanceof HTMLElement) {
      texto.style.transform = `translateY(${(y * -0.18).toFixed(1)}px)`;
      texto.style.opacity = String(Math.max(0, 1 - y / (window.innerHeight * 0.75)));
    }
    if (bolsa instanceof HTMLElement) {
      const vaiven = Math.sin(t / 1600) * 4;
      bolsa.style.transform = `translateY(${(y * -0.32 + vaiven).toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${(ry + vaiven).toFixed(2)}deg)`;
      bolsa.style.setProperty("--luz", `${(30 + ry * 1.6).toFixed(1)}%`);
    }
    requestAnimationFrame(cuadro);
  };
  requestAnimationFrame(cuadro);
}

// Cerezas de café en 3 capas: atrás chicas, borrosas y lentas; adelante grandes y nítidas
function iniciarCerezas() {
  const lienzo = document.querySelector(".portada__cerezas");
  if (!(lienzo instanceof HTMLCanvasElement) || quieto) return;
  const ctx = lienzo.getContext("2d");
  if (!ctx) return;
  const capas = [
    { n: 14, r: [3, 5], v: 8, blur: 3, alfa: 0.45 },
    { n: 10, r: [6, 9], v: 16, blur: 1, alfa: 0.75 },
    { n: 6, r: [11, 15], v: 28, blur: 0, alfa: 0.95 },
  ];
  let ancho = 0, alto = 0, enVista = true, previo = performance.now();
  const colores = ["#b53d2a", "#c9512f", "#8f2c1d", "#6f9178", "#d8a13a"];
  const cerezas = capas.flatMap((c, z) => Array.from({ length: c.n }, () => ({
    z, x: Math.random(), y: Math.random(), r: c.r[0] + Math.random() * (c.r[1] - c.r[0]), fase: Math.random() * 6.28,
    color: colores[Math.floor(Math.random() * colores.length)],
  })));
  const medir = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    ancho = lienzo.clientWidth;
    alto = lienzo.clientHeight;
    lienzo.width = Math.round(ancho * dpr);
    lienzo.height = Math.round(alto * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  medir();
  window.addEventListener("resize", medir);
  new IntersectionObserver((e) => { enVista = e[0]?.isIntersecting ?? true; }).observe(lienzo);
  const cuadro = (t) => {
    const dt = Math.min(0.05, (t - previo) / 1000);
    previo = t;
    if (enVista) {
      ctx.clearRect(0, 0, ancho, alto);
      for (const c of cerezas) {
        const capa = capas[c.z];
        c.y -= (capa.v * dt) / alto;
        if (c.y < -0.05) { c.y = 1.05; c.x = Math.random(); }
        const px = c.x * ancho + Math.sin(t / 2200 + c.fase) * 18 * (c.z + 1);
        const py = c.y * alto - window.scrollY * 0.12 * (c.z + 1);
        ctx.globalAlpha = capa.alfa;
        ctx.filter = capa.blur ? `blur(${capa.blur}px)` : "none";
        ctx.fillStyle = c.color;
        ctx.beginPath();
        ctx.ellipse(px, py, c.r, c.r * 0.86, Math.sin(c.fase) * 0.6, 0, Math.PI * 2);
        ctx.fill();
        // brillo de la cereza
        ctx.globalAlpha = capa.alfa * 0.5;
        ctx.fillStyle = "#fff4e6";
        ctx.beginPath();
        ctx.arc(px - c.r * 0.35, py - c.r * 0.35, c.r * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.filter = "none";
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(cuadro);
  };
  requestAnimationFrame(cuadro);
}

// ---------- 2) El mapa del cafetal ----------
const TOSTADOR = [194, 349];
const MAPA = { ancho: 427, alto: 451 };

function iniciarMapa(taller) {
  const lienzo = document.querySelector(".mapa__lienzo");
  const pines = document.querySelector(".mapa__pines");
  const ficha = document.querySelector(".ficha");
  if (!lienzo || !pines || !ficha) return;
  const pais = lienzo.querySelector(".mapa__pais");
  pais?.setAttribute("pathLength", "1");
  const ruta = lienzo.querySelector(".mapa__ruta");
  ruta?.setAttribute("pathLength", "1");
  if ("IntersectionObserver" in window && !quieto) {
    const io = new IntersectionObserver((e) => { if (e[0]?.isIntersecting) { lienzo.classList.add("dibujado"); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(lienzo);
  } else lienzo.classList.add("dibujado");

  let actual = CAFES[3];
  const botones = CAFES.map((cafe) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `pin c-${cafe.id}`;
    b.style.setProperty("--x", `${(cafe.mapa[0] / MAPA.ancho) * 100}%`);
    b.style.setProperty("--y", `${(cafe.mapa[1] / MAPA.alto) * 100}%`);
    b.setAttribute("aria-label", `${cafe.region}, ${cafe.altura}`);
    const punto = document.createElement("span");
    punto.className = "pin__punto";
    punto.setAttribute("aria-hidden", "true");
    const nombre = document.createElement("span");
    nombre.className = "pin__nombre";
    nombre.textContent = cafe.region;
    nombre.setAttribute("aria-hidden", "true");
    b.append(punto, nombre);
    b.addEventListener("click", () => elegir(cafe));
    return b;
  });
  pines.append(...botones);
  // En el teléfono los puntos quedan juntos: debajo del mapa van también como botones grandes
  const lista = document.createElement("div");
  lista.className = "chips mapa__lista";
  lista.setAttribute("aria-hidden", "true");
  const chips = CAFES.map((cafe) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.tabIndex = -1;
    b.textContent = cafe.region;
    b.addEventListener("click", () => elegir(cafe));
    return b;
  });
  lista.append(...chips);
  lienzo.after(lista);

  const cajaBolsa = ficha.querySelector(".ficha__bolsa");
  const poner = (sel, v) => { const n = ficha.querySelector(sel); if (n) n.textContent = v; };
  let bolsa = null;
  const elegir = (cafe, primera = false) => {
    actual = cafe;
    botones.forEach((b, i) => b.setAttribute("aria-pressed", String(CAFES[i] === cafe)));
    chips.forEach((b, i) => b.setAttribute("aria-pressed", String(CAFES[i] === cafe)));
    ficha.className = `ficha aparece visible c-${cafe.id}`;
    poner(".ficha__finca", `${cafe.finca} · ${cafe.altura}`);
    poner(".ficha__region", cafe.region);
    poner(".ficha__historia", cafe.historia);
    ficha.querySelector(".ficha__notas")?.replaceChildren(...cafe.notas.map((n, i) => {
      const li = document.createElement("li");
      li.textContent = `${cafe.iconos[i]} ${n}`;
      return li;
    }));
    // La bolsa nueva entra y la anterior se va
    const nueva = crearBolsa(cafe);
    nueva.classList.add("entra");
    if (bolsa && !quieto) {
      const vieja = bolsa;
      vieja.classList.add("sale");
      window.setTimeout(() => vieja.remove(), 450);
    } else bolsa?.remove();
    cajaBolsa?.append(nueva);
    bolsa = nueva;
    // La ruta del café: de la finca al tostador de la capital
    const [x, y] = cafe.mapa;
    const [tx, ty] = TOSTADOR;
    const cx = (x + tx) / 2;
    const cy = Math.min(y, ty) - 40 - Math.abs(tx - x) * 0.15;
    if (ruta) {
      ruta.setAttribute("d", `M${x} ${y}Q${cx.toFixed(0)} ${cy.toFixed(0)} ${tx} ${ty}`);
      ruta.classList.remove("viaja");
      void (/** @type {SVGElement} */ (ruta)).getBoundingClientRect();
      ruta.classList.add("viaja");
    }
    if (!primera) ficha.classList.add("cambia");
    window.setTimeout(() => ficha.classList.remove("cambia"), 500);
  };
  ficha.querySelector("[data-ficha-agregar]")?.addEventListener("click", () => {
    agregar({ cafe: actual.id, tamano: "340", molienda: "grano", tueste: actual.tueste, suscrito: false }, { desde: bolsa });
  });
  ficha.querySelector("[data-ficha-taller]")?.addEventListener("click", () => taller(actual));
  elegir(actual, true);
}

// ---------- 3) Tu café ideal ----------
const PREGUNTAS = [
  {
    texto: "¿Cómo te tomas el café?",
    opciones: [
      { icono: "☕", texto: "Negro", corta: "negro", efecto: { acidez: 1, frutal: 1 } },
      { icono: "🥛", texto: "Con leche", corta: "con leche", efecto: { cuerpo: 2, chocolate: 1, acidez: -1 } },
      { icono: "🧊", texto: "Frío", corta: "frío", efecto: { dulzor: 1, frutal: 1 } },
      { icono: "⚡", texto: "Espresso", corta: "en espresso", efecto: { cuerpo: 2, chocolate: 1 } },
    ],
  },
  {
    texto: "¿Qué sabor te gusta más?",
    opciones: [
      { icono: "🍫", texto: "Chocolate y caramelo", corta: "lo dulce y achocolatado", efecto: { chocolate: 2, dulzor: 1, frutal: -1 } },
      { icono: "🍒", texto: "Frutas y flores", corta: "lo frutal", efecto: { frutal: 2, acidez: 1, chocolate: -1 } },
      { icono: "🌰", texto: "Nueces y especias", corta: "las nueces y especias", efecto: { cuerpo: 1, chocolate: 1 } },
    ],
  },
  {
    texto: "¿Cómo te cae lo ácido, como un limón suave?",
    opciones: [
      { icono: "😖", texto: "Nada, gracias", corta: "", efecto: { acidez: -2 } },
      { icono: "🙂", texto: "Un poquito", corta: "", efecto: {} },
      { icono: "🍋", texto: "Me encanta", corta: "", efecto: { acidez: 2 } },
    ],
  },
  {
    texto: "¿Con qué lo preparas?",
    opciones: [
      { icono: "🫖", texto: "Cafetera de goteo", corta: "", efecto: {}, molienda: "goteo" },
      { icono: "🧉", texto: "Prensa francesa", corta: "", efecto: { cuerpo: 1 }, molienda: "prensa" },
      { icono: "⚙️", texto: "Máquina de espresso", corta: "", efecto: { cuerpo: 1 }, molienda: "espresso" },
      { icono: "🫘", texto: "Lo muelo yo", corta: "", efecto: {}, molienda: "grano" },
    ],
  },
];

const RADIO = 110;
const CENTRO = 150;
const punto = (i, v) => {
  const a = ((-90 + i * 72) * Math.PI) / 180;
  return [CENTRO + Math.cos(a) * RADIO * (v / 5), CENTRO + Math.sin(a) * RADIO * (v / 5)];
};
const puntos = (vals) => vals.map((v, i) => punto(i, v).map((n) => n.toFixed(1)).join(",")).join(" ");

function iniciarQuiz(taller) {
  const caja = document.querySelector(".quiz__caja");
  const svg = document.querySelector(".rueda__svg");
  if (!caja || !svg) return;
  const NS = "http://www.w3.org/2000/svg";
  // La red de la rueda: 5 pentágonos y los nombres de cada sabor
  const red = svg.querySelector(".rueda__red");
  for (let n = 1; n <= 5; n++) {
    const p = document.createElementNS(NS, "polygon");
    p.setAttribute("points", puntos([n, n, n, n, n]));
    red?.append(p);
  }
  SABORES.forEach((_, i) => {
    const l = document.createElementNS(NS, "line");
    const [x, y] = punto(i, 5);
    l.setAttribute("x1", String(CENTRO));
    l.setAttribute("y1", String(CENTRO));
    l.setAttribute("x2", x.toFixed(1));
    l.setAttribute("y2", y.toFixed(1));
    red?.append(l);
  });
  const nombres = svg.querySelector(".rueda__nombres");
  SABORES.forEach((s, i) => {
    const t = document.createElementNS(NS, "text");
    const [x, y] = punto(i, 6.1);
    t.setAttribute("x", x.toFixed(1));
    t.setAttribute("y", (y + 5).toFixed(1));
    t.setAttribute("text-anchor", Math.abs(x - CENTRO) < 10 ? "middle" : x > CENTRO ? "start" : "end");
    t.textContent = s.nombre;
    nombres?.append(t);
  });
  const tu = svg.querySelector(".rueda__tu");
  const delCafe = svg.querySelector(".rueda__cafe");
  const claveCafe = document.querySelector(".rueda__clave--cafe");

  const paso = caja.querySelector(".quiz__paso");
  const barra = caja.querySelector(".quiz__barra span");
  const pregunta = caja.querySelector(".quiz__pregunta");
  const opciones = caja.querySelector(".quiz__opciones");
  const resultado = caja.querySelector(".resultado");
  let perfil, respuestas, actual = [3, 3, 3, 3, 3], metaRueda = [3, 3, 3, 3, 3], metaCafe = null, cafeActual = [0, 0, 0, 0, 0];
  let animando = false, previo = 0;

  const animar = (t) => {
    const dt = Math.min(0.05, (t - previo) / 1000);
    previo = t;
    let falta = false;
    actual = actual.map((v, i) => { const n = amortiguar(v, metaRueda[i], dt, 6); if (Math.abs(n - metaRueda[i]) > 0.01) falta = true; return n; });
    if (metaCafe) cafeActual = cafeActual.map((v, i) => { const n = amortiguar(v, metaCafe[i], dt, 4); if (Math.abs(n - metaCafe[i]) > 0.01) falta = true; return n; });
    tu?.setAttribute("points", puntos(actual));
    delCafe?.setAttribute("points", puntos(cafeActual));
    if (falta) requestAnimationFrame(animar);
    else animando = false;
  };
  const moverRueda = () => {
    if (quieto) { actual = [...metaRueda]; if (metaCafe) cafeActual = [...metaCafe]; tu?.setAttribute("points", puntos(actual)); delCafe?.setAttribute("points", puntos(cafeActual)); return; }
    if (!animando) { animando = true; previo = performance.now(); requestAnimationFrame(animar); }
  };

  const empezar = () => {
    perfil = { dulzor: 3, acidez: 3, cuerpo: 3, frutal: 3, chocolate: 3 };
    respuestas = [];
    metaCafe = [0, 0, 0, 0, 0];
    if (claveCafe instanceof HTMLElement) claveCafe.hidden = true;
    metaRueda = SABORES.map((s) => perfil[s.id]);
    moverRueda();
    if (resultado instanceof HTMLElement) resultado.hidden = true;
    mostrar(0);
  };

  const mostrar = (n) => {
    const q = PREGUNTAS[n];
    if (paso) paso.textContent = `Pregunta ${n + 1} de ${PREGUNTAS.length}`;
    if (barra instanceof HTMLElement) barra.style.width = `${(n / PREGUNTAS.length) * 100}%`;
    if (pregunta instanceof HTMLElement) { pregunta.hidden = false; pregunta.textContent = q.texto; }
    if (!(opciones instanceof HTMLElement)) return;
    opciones.hidden = false;
    opciones.classList.remove("entra");
    void opciones.offsetWidth;
    opciones.classList.add("entra");
    opciones.replaceChildren(...q.opciones.map((o) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "respuesta";
      const i = document.createElement("span");
      i.className = "respuesta__icono";
      i.setAttribute("aria-hidden", "true");
      i.textContent = o.icono;
      b.append(i, o.texto);
      b.addEventListener("click", () => responder(n, o));
      return b;
    }));
    if (n > 0) /** @type {HTMLElement | undefined} */ (opciones.querySelector("button"))?.focus({ preventScroll: true });
  };

  const responder = (n, o) => {
    respuestas[n] = o;
    for (const [k, v] of Object.entries(o.efecto)) perfil[k] = Math.max(0, Math.min(5, perfil[k] + v));
    metaRueda = SABORES.map((s) => perfil[s.id]);
    moverRueda();
    if (n + 1 < PREGUNTAS.length) mostrar(n + 1);
    else terminar();
  };

  const terminar = () => {
    const distancia = (c) => Math.sqrt(SABORES.reduce((s, x) => s + (c.perfil[x.id] - perfil[x.id]) ** 2, 0));
    const mejor = [...CAFES].sort((a, b) => distancia(a) - distancia(b))[0];
    const coincide = Math.round(Math.max(72, Math.min(98, 100 - distancia(mejor) * 7)));
    const molienda = respuestas[3]?.molienda ?? "grano";
    metaCafe = SABORES.map((s) => mejor.perfil[s.id]);
    if (claveCafe instanceof HTMLElement) { claveCafe.hidden = false; claveCafe.textContent = mejor.region; }
    moverRueda();
    if (barra instanceof HTMLElement) barra.style.width = "100%";
    if (paso) paso.textContent = "¡Listo! Este es tu café";
    if (pregunta instanceof HTMLElement) pregunta.hidden = true;
    if (opciones instanceof HTMLElement) opciones.hidden = true;
    if (!(resultado instanceof HTMLElement)) return;
    resultado.hidden = false;
    resultado.className = `resultado c-${mejor.id}`;
    const bolsa = crearBolsa(mejor);
    resultado.querySelector(".resultado__bolsa")?.replaceChildren(bolsa);
    const poner = (sel, v) => { const x = resultado.querySelector(sel); if (x) x.textContent = v; };
    poner(".resultado__coincide", `${coincide} % de coincidencia`);
    poner(".resultado__region", mejor.region);
    poner(".resultado__por-que", `Lo tomas ${respuestas[0].corta} y te gusta ${respuestas[1].corta}. ${mejor.region} sabe a ${mejor.notas.join(", ").toLowerCase()}, y te lo molemos para ${molienda === "grano" ? "que lo muelas tú" : "tu " + (molienda === "espresso" ? "máquina de espresso" : molienda === "prensa" ? "prensa francesa" : "cafetera de goteo")}.`);
    const agregarB = resultado.querySelector("[data-resultado-agregar]");
    const tallerB = resultado.querySelector("[data-resultado-taller]");
    if (agregarB) agregarB.replaceWith(agregarB.cloneNode(true));
    if (tallerB) tallerB.replaceWith(tallerB.cloneNode(true));
    resultado.querySelector("[data-resultado-agregar]")?.addEventListener("click", () => agregar({ cafe: mejor.id, tamano: "340", molienda, tueste: mejor.tueste, suscrito: false }, { desde: bolsa }));
    resultado.querySelector("[data-resultado-taller]")?.addEventListener("click", () => taller(mejor, { molienda }));
    /** @type {HTMLElement | null} */ (resultado.querySelector("[data-resultado-agregar]"))?.focus({ preventScroll: true });
  };

  caja.querySelector("[data-quiz-otra]")?.addEventListener("click", empezar);
  empezar();
}

// ---------- 4) Arma tu bolsa ----------
function iniciarTaller() {
  const d = /** @type {HTMLDialogElement | null} */ (document.getElementById("taller"));
  if (!d || typeof d.showModal !== "function") return () => {};
  const giro = d.querySelector(".taller__giro");
  const rango = /** @type {HTMLInputElement | null} */ (d.querySelector(".tueste"));
  const nombreT = d.querySelector(".taller__tueste-nombre");
  const precio = d.querySelector(".taller__precio");
  const suscribir = /** @type {HTMLInputElement | null} */ (d.querySelector("[data-suscribir]"));
  const elegido = { cafe: CAFES[0], tueste: 2, tamano: "340", molienda: "grano", suscrito: false };
  let bolsa = null;
  const ponedores = {};
  d.querySelectorAll("[data-elige]").forEach((g) => {
    const clave = g.getAttribute("data-elige") ?? "";
    ponedores[clave] = grupoChips(g, (v) => { elegido[clave] = v; pintar(); });
  });
  const pintar = () => {
    if (!bolsa) return;
    actualizarBolsa(bolsa, elegido);
    if (nombreT) nombreT.textContent = nombreTueste(elegido.tueste);
    if (rango) rango.setAttribute("aria-valuetext", nombreTueste(elegido.tueste));
    if (precio) {
      precio.textContent = quetzales(precioBolsa(elegido.tamano, elegido.suscrito)) + (elegido.suscrito ? " al mes" : "");
      if (elegido.suscrito) { const s = document.createElement("s"); s.textContent = quetzales(precioBolsa(elegido.tamano, false)); precio.append(" ", s); }
    }
  };
  rango?.addEventListener("input", () => {
    elegido.tueste = Number(rango.value);
    pintar();
    if (bolsa && !quieto) bolsa.animate([{ filter: "brightness(1.25) saturate(1.2)" }, { filter: "none" }], { duration: 600, easing: "ease-out" });
  });
  suscribir?.addEventListener("change", () => { elegido.suscrito = suscribir.checked; pintar(); });
  d.querySelectorAll("[data-cerrar]").forEach((b) => b.addEventListener("click", () => d.close()));
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
  d.querySelector("[data-taller-agregar]")?.addEventListener("click", () => {
    agregar({ cafe: elegido.cafe.id, tueste: elegido.tueste, tamano: elegido.tamano, molienda: elegido.molienda, suscrito: elegido.suscrito }, { desde: bolsa });
    d.close();
  });

  // Girar la bolsa con el dedo (o el ratón); cuando la sueltas vuelve sola, amortiguada
  let rot = 0, meta = 0, arrastrando = false, x0 = 0, rot0 = 0, previo = performance.now(), corre = false;
  const cuadro = (t) => {
    const dt = Math.min(0.05, (t - previo) / 1000);
    previo = t;
    if (!arrastrando) meta = Math.sin(t / 1400) * 14;
    rot = amortiguar(rot, meta, dt, arrastrando ? 14 : 3);
    if (bolsa) {
      bolsa.style.transform = `rotateY(${rot.toFixed(2)}deg)`;
      bolsa.style.setProperty("--luz", `${(30 + rot * 1.2).toFixed(1)}%`);
    }
    if (d.open) requestAnimationFrame(cuadro);
    else corre = false;
  };
  giro?.addEventListener("pointerdown", (e) => {
    arrastrando = true;
    x0 = /** @type {PointerEvent} */ (e).clientX;
    rot0 = rot;
    giro.setPointerCapture(/** @type {PointerEvent} */ (e).pointerId);
  });
  giro?.addEventListener("pointermove", (e) => { if (arrastrando) meta = Math.max(-40, Math.min(40, rot0 + (/** @type {PointerEvent} */ (e).clientX - x0) * 0.5)); });
  const soltar = () => { arrastrando = false; };
  giro?.addEventListener("pointerup", soltar);
  giro?.addEventListener("pointercancel", soltar);

  /** @param {Cafe} cafe @param {{ molienda?: string }} [op] */
  return (cafe, op = {}) => {
    elegido.cafe = cafe;
    elegido.tueste = cafe.tueste;
    elegido.suscrito = false;
    if (suscribir) suscribir.checked = false;
    if (rango) rango.value = String(cafe.tueste);
    d.className = `taller c-${cafe.id}`;
    const poner = (sel, v) => { const n = d.querySelector(sel); if (n) n.textContent = v; };
    poner(".taller__region", cafe.region);
    poner(".taller__finca", `${cafe.finca} · ${cafe.altura}`);
    bolsa = crearBolsa(cafe);
    giro?.replaceChildren(bolsa);
    ponedores.tamano?.("340");
    ponedores.molienda?.(op.molienda ?? "grano");
    pintar();
    d.showModal();
    if (!quieto && !corre) { corre = true; previo = performance.now(); requestAnimationFrame(cuadro); }
  };
}
