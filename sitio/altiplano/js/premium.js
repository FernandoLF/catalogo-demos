// Altiplano ★ Premium: 1) entras a Guatemala por sus letras con el scroll, 2) el paisaje de fondo cambia con
// cada destino, 3) tarjetas de vidrio en 3D para elegir paradas y 4) tu mochila con días y precio al momento.

const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

const DESTINOS = [
  { clave: "antigua", nombre: "Antigua Guatemala", corto: "Antigua", region: "Sacatepéquez", dias: 1, precio: 450, texto: "Calles empedradas, casas de colores y el volcán de Agua cuidando la ciudad.", incluye: "Guía local · transporte · almuerzo" },
  { clave: "atitlan", nombre: "Lago de Atitlán", corto: "Atitlán", region: "Sololá", dias: 2, precio: 1350, texto: "Un lago entre tres volcanes y pueblos que se visitan en lancha.", incluye: "Hotel 1 noche · lancha · guía" },
  { clave: "chichicastenango", nombre: "Chichicastenango", corto: "Chichi", region: "Quiché", dias: 1, precio: 550, texto: "El mercado más colorido del país: textiles, máscaras, flores e incienso.", incluye: "Transporte · guía k'iche' · almuerzo" },
  { clave: "semuc", nombre: "Semuc Champey", corto: "Semuc", region: "Alta Verapaz", dias: 3, precio: 1950, texto: "Pozas turquesa sobre un puente de piedra, en plena selva.", incluye: "Hotel 2 noches · 4x4 · cuevas" },
  { clave: "tikal", nombre: "Tikal", corto: "Tikal", region: "Petén", dias: 2, precio: 2400, texto: "Templos mayas que salen de la selva, entre monos y tucanes.", incluye: "Vuelo · hotel 1 noche · entrada" },
  { clave: "livingston", nombre: "Livingston", corto: "Livingston", region: "Izabal", dias: 2, precio: 1650, texto: "El Caribe guatemalteco: solo se llega en lancha por el Río Dulce.", incluye: "Hotel 1 noche · lancha · cena garífuna" },
];
const q = (n) => "Q" + n.toLocaleString("en-US");
const diasTxt = (n) => `${n} ${n === 1 ? "día" : "días"}`;
const crear = (tag, clase, texto) => {
  const el = document.createElement(tag);
  if (clase) el.className = clase;
  if (texto != null) el.textContent = texto;
  return el;
};

document.addEventListener("DOMContentLoaded", () => {
  const mochila = iniciarMochila();
  const vitrina = iniciarVitrina(mochila);
  iniciarCarrusel(vitrina);
  iniciarPuerta();
});

// ---------- 1. La puerta: las letras crecen desde el palo de la «T» hasta que entras al lago ----------
function iniciarPuerta() {
  const seccion = document.getElementById("inicio");
  const svg = seccion?.querySelector(".puerta__letras");
  const palabra = seccion?.querySelector(".puerta__palabra");
  const fuera = seccion?.querySelector(".puerta__fuera");
  const dentro = seccion?.querySelector(".puerta__dentro");
  const fijo = seccion?.querySelector(".puerta__fijo");
  const cabecera = document.querySelector(".cabecera--flota");
  if (!seccion || !(svg instanceof SVGSVGElement) || !(palabra instanceof SVGTextElement) || !fuera || !dentro || !fijo) return;

  // Dónde está el palo de la T (4.ª letra) en la pantalla: desde ahí crece la palabra
  const medirOrigen = () => {
    svg.style.removeProperty("transform");
    try {
      const e = palabra.getExtentOfChar(3);
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const punto = new DOMPoint(e.x + e.width / 2, 470).matrixTransform(ctm);
      const r = svg.getBoundingClientRect();
      svg.style.setProperty("--origen-x", `${(punto.x - r.left).toFixed(1)}px`);
      svg.style.setProperty("--origen-y", `${(punto.y - r.top).toFixed(1)}px`);
    } catch { /* sin medida: crece desde el centro */ }
    pintar();
  };

  const LN = Math.log(110);
  let dentroVisible = false;
  function pintar() {
    const r = seccion.getBoundingClientRect();
    const recorrido = seccion.offsetHeight - innerHeight;
    const p = recorrido > 0 ? Math.max(0, Math.min(1, -r.top / recorrido)) : 0;
    const z = Math.max(0, Math.min(1, (p - 0.05) / 0.6));
    const curva = z * z * z;
    if (!quieto) {
      svg.style.transform = `scale(${Math.exp(LN * curva).toFixed(4)})`;
      svg.style.visibility = curva > 0.995 ? "hidden" : "visible";
      fijo.style.setProperty("--foto-escala", (1.45 - 0.17 * z).toFixed(4));
    }
    fuera.style.opacity = String(Math.max(0, 1 - z * 3.5));
    const ver = !quieto && p > 0.68;
    if (ver !== dentroVisible) { dentroVisible = ver; dentro.classList.toggle("visible", ver); }
    // La cabecera: transparente sobre el papel, con fondo al entrar a la foto
    cabecera?.classList.toggle("con-fondo", (!quieto && z > 0.55) || r.bottom < 90);
  }

  addEventListener("scroll", pintar, { passive: true });
  addEventListener("resize", medirOrigen);
  (document.fonts?.ready ?? Promise.resolve()).then(medirOrigen);
  medirOrigen();
}

// ---------- 2. Carrusel: el fondo es el destino elegido; las postales esperan su turno ----------
function iniciarCarrusel(vitrina) {
  const raiz = document.getElementById("destinos");
  if (!raiz) return;
  const fondos = [...raiz.querySelectorAll(".carrusel__fondo")];
  const items = [...raiz.querySelectorAll(".carrusel__tarjetas li")];
  const texto = raiz.querySelector(".carrusel__texto");
  const region = raiz.querySelector(".carrusel__region");
  const nombre = raiz.querySelector(".carrusel__nombre");
  const desc = raiz.querySelector(".carrusel__desc");
  const numero = raiz.querySelector(".carrusel__numero");
  const barra = raiz.querySelector(".carrusel__barra");
  const n = DESTINOS.length;
  const DURA = 7000;
  let activo = 0, avance = 0, ultimo = 0, pausa = false, visible = false, espera = 0;
  const posiciones = items.map(() => 0);

  const colocar = () => {
    items.forEach((li, i) => {
      const pos = (i - activo + n) % n;
      // Si da la vuelta (de la primera a la última) se mueve sin animar para no cruzar la pantalla
      const salto = pos > posiciones[i] + 1;
      li.style.transition = salto ? "none" : "";
      li.style.setProperty("--pos", String(pos));
      li.style.setProperty("--opacidad", pos === 0 ? "0" : pos > 4 ? "0" : "1");
      li.style.setProperty("--escala", pos === 0 ? ".85" : "1");
      li.querySelector("button")?.setAttribute("tabindex", pos === 0 ? "-1" : "0");
      posiciones[i] = pos;
      if (salto) requestAnimationFrame(() => { li.style.transition = ""; });
    });
  };

  const ir = (i) => {
    activo = (i + n) % n;
    const d = DESTINOS[activo];
    fondos.forEach((f, k) => f.classList.toggle("activo", k === activo));
    colocar();
    if (numero) numero.textContent = String(activo + 1).padStart(2, "0");
    texto?.classList.add("cambiando");
    clearTimeout(espera);
    espera = window.setTimeout(() => {
      if (region) region.textContent = `${d.region} · ${diasTxt(d.dias)}`;
      if (nombre) nombre.textContent = d.nombre;
      if (desc) desc.textContent = d.texto;
      texto?.classList.remove("cambiando");
    }, quieto ? 0 : 380);
    avance = 0;
  };

  raiz.querySelectorAll(".postal").forEach((b) => b.addEventListener("click", () => ir(Number(b.getAttribute("data-i")))));
  raiz.querySelectorAll("[data-paso]").forEach((b) => b.addEventListener("click", () => ir(activo + Number(b.getAttribute("data-paso")))));
  raiz.querySelector("[data-ver-tour]")?.addEventListener("click", () => vitrina?.ir(activo));
  raiz.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") ir(activo + 1);
    if (e.key === "ArrowLeft") ir(activo - 1);
  });
  // Deslizar con el dedo
  let x0 = null;
  raiz.addEventListener("pointerdown", (e) => { x0 = e.clientX; });
  raiz.addEventListener("pointerup", (e) => {
    if (x0 == null) return;
    const dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 60) ir(activo + (dx < 0 ? 1 : -1));
  });
  raiz.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") pausa = true; });
  raiz.addEventListener("pointerleave", () => { pausa = false; });
  raiz.addEventListener("focusin", () => { pausa = true; });
  raiz.addEventListener("focusout", () => { pausa = false; });

  // Pasa solo cada 7 segundos mientras se ve (nunca para quien pidió menos movimiento)
  if (!quieto && "IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.4 }).observe(raiz);
    const bucle = (t) => {
      const dt = ultimo ? Math.min(100, t - ultimo) : 0;
      ultimo = t;
      if (visible && !pausa && !document.hidden) {
        avance += dt / DURA;
        if (avance >= 1) ir(activo + 1);
      }
      barra?.style.setProperty("--avance", avance.toFixed(4));
      requestAnimationFrame(bucle);
    };
    requestAnimationFrame(bucle);
  }
  ir(0);
}

// ---------- 3. Vitrina de vidrio: las tarjetas giran alrededor de la del centro ----------
function iniciarVitrina(mochila) {
  const raiz = document.getElementById("tours");
  const lista = raiz?.querySelector(".vitrina__cartas");
  const puntos = raiz?.querySelector(".vitrina__puntos");
  const fondo = raiz?.querySelector(".tours__fondo");
  if (!raiz || !lista) return null;
  let centro = 0;

  const cartas = DESTINOS.map((d, i) => {
    const li = crear("li", "carta");
    const img = crear("img");
    img.src = `img/${d.clave}.webp`;
    img.alt = "";
    img.width = 1280;
    img.height = 900;
    img.loading = "lazy";
    const cuerpo = crear("div", "carta__cuerpo");
    const pie = crear("div", "carta__pie");
    const precio = crear("b", null, q(d.precio));
    precio.append(crear("small", null, " por persona"));
    const agregar = crear("button", "agregar");
    agregar.type = "button";
    agregar.setAttribute("aria-pressed", "false");
    agregar.dataset.clave = d.clave;
    agregar.addEventListener("click", (e) => { e.stopPropagation(); mochila.alternar(d.clave); });
    pie.append(precio, agregar);
    cuerpo.append(crear("small", null, `${d.region} · ${diasTxt(d.dias)}`), crear("h3", null, d.nombre), crear("p", null, d.texto), crear("p", null, d.incluye), pie);
    li.append(img, cuerpo);
    li.addEventListener("click", () => { if (i !== centro) ir(i); });
    lista.append(li);
    puntos?.append(crear("i"));
    return li;
  });
  mochila.alCambiar(() => pintarBotones());

  function pintarBotones() {
    cartas.forEach((li, i) => {
      const b = li.querySelector(".agregar");
      const si = mochila.tiene(DESTINOS[i].clave);
      b?.setAttribute("aria-pressed", String(si));
      if (b) b.textContent = si ? "✓ En tu viaje" : "+ Agregar";
      b?.setAttribute("aria-label", si ? `Quitar ${DESTINOS[i].nombre} de tu viaje` : `Agregar ${DESTINOS[i].nombre} a tu viaje`);
    });
  }

  function ir(i) {
    centro = Math.max(0, Math.min(DESTINOS.length - 1, i));
    cartas.forEach((li, k) => {
      const d = k - centro, a = Math.abs(d);
      li.style.setProperty("--d", String(d));
      li.style.setProperty("--ad", String(a));
      li.style.setProperty("--z", String(10 - a));
      li.style.setProperty("--o", a > 2 ? "0" : String(1 - a * 0.18));
      li.dataset.centro = String(d === 0);
      li.setAttribute("aria-hidden", String(a > 0));
      li.querySelector(".agregar")?.setAttribute("tabindex", a > 0 ? "-1" : "0");
    });
    puntos?.querySelectorAll("i").forEach((p, k) => p.classList.toggle("activo", k === centro));
    if (fondo instanceof HTMLImageElement) {
      fondo.style.opacity = "0";
      window.setTimeout(() => { fondo.src = `img/${DESTINOS[centro].clave}.webp`; fondo.style.opacity = "1"; }, quieto ? 0 : 300);
    }
  }

  raiz.querySelectorAll("[data-carta]").forEach((b) => b.addEventListener("click", () => ir(centro + Number(b.getAttribute("data-carta")))));
  let x0 = null;
  lista.addEventListener("pointerdown", (e) => { x0 = e.clientX; });
  lista.addEventListener("pointerup", (e) => {
    if (x0 == null) return;
    const dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 50) ir(centro + (dx < 0 ? 1 : -1));
  });
  raiz.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") ir(centro + 1);
    if (e.key === "ArrowLeft") ir(centro - 1);
  });
  pintarBotones();
  ir(0);
  return { ir };
}

// ---------- 4. Tu mochila: lo que elegiste, cuántos días y desde cuánto ----------
function iniciarMochila() {
  const elegidos = new Set();
  const avisos = [];
  const lista = document.querySelector(".mochila");
  const dias = document.querySelector(".mochila__dias");
  const precio = document.querySelector(".mochila__precio");
  const cuenta = document.querySelector(".flotante__cuenta");
  const campoDestinos = document.querySelector('input[name="destinos"]');
  const campoTotal = document.querySelector('input[name="total"]');

  const pintar = () => {
    const sel = DESTINOS.filter((d) => elegidos.has(d.clave));
    lista?.replaceChildren(...sel.map((d) => {
      const li = crear("li");
      const img = crear("img");
      img.src = `img/${d.clave}.webp`;
      img.alt = "";
      img.width = 56;
      img.height = 44;
      const nombre = crear("span", null, d.nombre);
      nombre.append(crear("small", null, `${diasTxt(d.dias)} · ${q(d.precio)}`));
      const quitar = crear("button", null, "✕");
      quitar.type = "button";
      quitar.setAttribute("aria-label", `Quitar ${d.nombre}`);
      quitar.addEventListener("click", () => alternar(d.clave));
      li.append(img, nombre, quitar);
      return li;
    }));
    const totalDias = sel.reduce((s, d) => s + d.dias, 0);
    const total = sel.reduce((s, d) => s + d.precio, 0);
    if (dias) dias.textContent = diasTxt(totalDias);
    if (precio) precio.textContent = q(total);
    if (cuenta) { cuenta.hidden = !sel.length; cuenta.textContent = String(sel.length); }
    if (campoDestinos instanceof HTMLInputElement) campoDestinos.value = sel.length ? sel.map((d) => d.corto).join(" + ") : "Te ayudamos a elegir";
    if (campoTotal instanceof HTMLInputElement) campoTotal.value = sel.length ? `${q(total)} por persona · ${diasTxt(totalDias)}` : "Por cotizar";
    avisos.forEach((f) => f());
  };
  const alternar = (clave) => {
    if (elegidos.has(clave)) elegidos.delete(clave); else elegidos.add(clave);
    pintar();
  };
  document.querySelector("[data-sugerir]")?.addEventListener("click", () => { elegidos.add("antigua"); elegidos.add("atitlan"); pintar(); });
  pintar();
  return { alternar, tiene: (c) => elegidos.has(c), alCambiar: (f) => avisos.push(f) };
}
