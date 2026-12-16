// Cerro Alto · la canasta (carrito) que comparten el sitio web y el Premium. Se guarda en el navegador
// (localStorage); la base de datos llega después. Dos pasos en el mismo panel: «Tu canasta» y «Tus datos».
import { buscarCafe, buscarMolienda, buscarTamano, nombreTueste, precioBolsa, quetzales, ENVIO, ENVIO_GRATIS, CAFES } from "./datos.js?v=0c66fcc78f";
import { crearBolsa } from "./bolsa.js?v=fd9ce6e1b8";

const CLAVE = "cerro-alto-canasta";
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** @typedef {{ cafe: string, tamano: string, molienda: string, tueste: number, suscrito: boolean, cantidad: number }} Item */

/** @returns {Item[]} */
function leer() {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
    return Array.isArray(datos) ? datos.filter((i) => i && typeof i.cafe === "string" && i.cantidad > 0) : [];
  } catch {
    return [];
  }
}

let items = leer();
const llave = (i) => [i.cafe, i.tamano, i.molienda, i.tueste, i.suscrito].join("|");

function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(items)); } catch { /* sin espacio: la canasta vive solo en esta visita */ }
  pintar();
  document.dispatchEvent(new CustomEvent("canasta:cambio", { detail: { items } }));
}

export const totales = () => {
  const subtotal = items.reduce((s, i) => s + precioBolsa(i.tamano, i.suscrito) * i.cantidad, 0);
  const envio = subtotal === 0 || subtotal >= ENVIO_GRATIS ? 0 : ENVIO;
  return { subtotal, envio, total: subtotal + envio, bolsas: items.reduce((s, i) => s + i.cantidad, 0) };
};

export const detalleItem = (i) => [
  buscarTamano(i.tamano).nombre,
  buscarMolienda(i.molienda).nombre,
  "Tueste " + nombreTueste(i.tueste).toLowerCase(),
  ...(i.suscrito ? ["Cada mes"] : []),
].join(" · ");

/**
 * Agrega una bolsa. Si llega `desde` (la bolsa que se ve en pantalla), vuela hasta la canasta.
 * @param {Omit<Item, "cantidad"> & { cantidad?: number }} nuevo
 * @param {{ desde?: Element | null }} [op]
 */
export function agregar(nuevo, op = {}) {
  const item = { ...nuevo, cantidad: nuevo.cantidad ?? 1 };
  const ya = items.find((i) => llave(i) === llave(item));
  if (ya) ya.cantidad = Math.min(20, ya.cantidad + item.cantidad);
  else items.push(item);
  volar(op.desde ?? null);
  guardar();
  avisar(`${buscarCafe(item.cafe).region} · ${buscarTamano(item.tamano).nombre} va en tu canasta`);
}

// ---------- La bolsa vuela a la canasta ----------
function volar(desde) {
  const destino = [...document.querySelectorAll("[data-abrir-canasta]")].find((b) => b.getBoundingClientRect().width > 0);
  if (!destino) return;
  const golpe = () => destino.animate([{ scale: 1 }, { scale: 1.25 }, { scale: 1 }], { duration: 420, easing: "cubic-bezier(.3,1.6,.5,1)" });
  if (!desde || quieto) { golpe(); return; }
  const a = desde.getBoundingClientRect();
  const b = destino.getBoundingClientRect();
  const copia = /** @type {HTMLElement} */ (desde.cloneNode(true));
  copia.classList.add("volando");
  copia.style.width = `${a.width}px`;
  copia.style.height = `${a.height}px`;
  copia.style.left = `${a.left}px`;
  copia.style.top = `${a.top}px`;
  document.body.append(copia);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const vuelo = copia.animate([
    { transform: "translate(0,0) scale(1) rotate(0deg)", opacity: 1 },
    { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 120}px) scale(0.55) rotate(-14deg)`, opacity: 1, offset: 0.55 },
    { transform: `translate(${dx}px, ${dy}px) scale(0.12) rotate(8deg)`, opacity: 0.2 },
  ], { duration: 900, easing: "cubic-bezier(.45,.05,.35,1)" });
  vuelo.finished.then(() => { copia.remove(); golpe(); }).catch(() => copia.remove());
}

// ---------- Avisos cortos ----------
let temporizador = 0;
function avisar(texto) {
  let aviso = document.getElementById("aviso");
  if (!aviso) {
    aviso = document.createElement("div");
    aviso.id = "aviso";
    aviso.className = "aviso";
    aviso.setAttribute("role", "status");
    const p = document.createElement("p");
    const ver = document.createElement("button");
    ver.type = "button";
    ver.className = "aviso__ver";
    ver.textContent = "Ver canasta";
    ver.addEventListener("click", () => abrir());
    aviso.append(p, ver);
    document.body.append(aviso);
  }
  const p = aviso.querySelector("p");
  if (p) p.textContent = texto;
  aviso.classList.add("visible");
  clearTimeout(temporizador);
  temporizador = window.setTimeout(() => aviso?.classList.remove("visible"), 3600);
}

// ---------- Panel ----------
const $ = (s, r = document) => r.querySelector(s);
const dialogo = () => /** @type {HTMLDialogElement | null} */ (document.getElementById("canasta"));

export function abrir(paso = "lista") {
  const d = dialogo();
  if (!d || typeof d.showModal !== "function") return;
  ponerPaso(paso);
  if (!d.open) d.showModal();
}

function ponerPaso(paso) {
  const d = dialogo();
  if (!d) return;
  d.dataset.paso = paso;
  d.querySelectorAll("[data-paso]").forEach((p) => { if (p instanceof HTMLElement) p.hidden = p.dataset.paso !== paso; });
}

function boton(texto, clase, etiqueta) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = clase;
  b.textContent = texto;
  if (etiqueta) b.setAttribute("aria-label", etiqueta);
  return b;
}

function pintar() {
  const { subtotal, envio, total, bolsas } = totales();
  document.querySelectorAll("[data-abrir-canasta]").forEach((b) => {
    const cuenta = $(".canasta-boton__cuenta", b);
    if (cuenta) cuenta.textContent = String(bolsas);
    b.classList.toggle("con-bolsas", bolsas > 0);
    b.setAttribute("aria-label", `Abrir tu canasta: ${bolsas} ${bolsas === 1 ? "bolsa" : "bolsas"}`);
  });
  const d = dialogo();
  if (!d) return;
  const lista = $(".canasta__items", d);
  const vacia = $(".canasta__vacia", d);
  const pie = $(".canasta__pie", d);
  if (vacia instanceof HTMLElement) vacia.hidden = items.length > 0;
  if (pie instanceof HTMLElement) pie.hidden = items.length === 0;
  lista?.replaceChildren(...items.map((i) => {
    const cafe = buscarCafe(i.cafe);
    const li = document.createElement("li");
    li.className = "renglon";
    const texto = document.createElement("div");
    texto.className = "renglon__texto";
    const nombre = document.createElement("b");
    nombre.textContent = cafe.region;
    const det = document.createElement("small");
    det.textContent = detalleItem(i);
    const cant = document.createElement("div");
    cant.className = "cantidad";
    const menos = boton("−", "cantidad__boton", `Quitar una bolsa de ${cafe.region}`);
    const num = document.createElement("output");
    num.textContent = String(i.cantidad);
    const mas = boton("+", "cantidad__boton", `Agregar una bolsa de ${cafe.region}`);
    menos.addEventListener("click", () => { i.cantidad -= 1; items = items.filter((x) => x.cantidad > 0); guardar(); });
    mas.addEventListener("click", () => { i.cantidad = Math.min(20, i.cantidad + 1); guardar(); });
    cant.append(menos, num, mas);
    texto.append(nombre, det, cant);
    const precio = document.createElement("span");
    precio.className = "renglon__precio";
    precio.textContent = quetzales(precioBolsa(i.tamano, i.suscrito) * i.cantidad);
    const quitar = boton("Quitar", "renglon__quitar", `Quitar ${cafe.region} de la canasta`);
    quitar.addEventListener("click", () => { items = items.filter((x) => x !== i); guardar(); });
    li.append(crearBolsa(cafe, { tueste: i.tueste, tamano: i.tamano, chica: true }), texto, precio, quitar);
    return li;
  }) ?? []);
  const poner = (sel, v) => { const n = $(sel, d); if (n) n.textContent = v; };
  poner("[data-subtotal]", quetzales(subtotal));
  poner("[data-envio]", envio ? quetzales(envio) : "Gratis");
  poner("[data-total]", quetzales(total));
  const falta = ENVIO_GRATIS - subtotal;
  poner(".canasta__falta", items.length === 0 ? `Envío gratis desde ${quetzales(ENVIO_GRATIS)}` : falta > 0 ? `Te faltan ${quetzales(falta)} para el envío gratis` : "¡Tu envío es gratis! 🎉");
  const barra = $(".canasta__barra span", d);
  if (barra instanceof HTMLElement) barra.style.width = `${Math.min(100, (subtotal / ENVIO_GRATIS) * 100)}%`;
  const resumen = $(".pago__resumen", d);
  if (resumen) resumen.textContent = `${bolsas} ${bolsas === 1 ? "bolsa" : "bolsas"} · total ${quetzales(total)}${envio ? " con envío" : " con envío gratis"}`;
}

// Sin resultados, alternativas: la canasta vacía sugiere dos cafés
function sugerencias(d) {
  const caja = $(".canasta__sugeridos", d);
  if (!caja) return;
  caja.replaceChildren(...["antigua", "huehuetenango"].map((id) => {
    const cafe = CAFES.find((c) => c.id === id) ?? CAFES[0];
    const b = boton(`+ ${cafe.region} · ${quetzales(75)}`, "chip");
    b.addEventListener("click", () => agregar({ cafe: cafe.id, tamano: "340", molienda: "grano", tueste: cafe.tueste, suscrito: false }));
    return b;
  }));
}

// ---------- Tus datos y confirmación ----------
const AVISOS = {
  nombre: () => "Escribe tu nombre para saber a quién le llevamos el café.",
  whatsapp: (c) => (c.validity.patternMismatch ? "Revisa tu número: son 8 dígitos (ej. 5555 1234)." : "Escribe tu WhatsApp: por ahí te avisamos cuando salga tu pedido."),
  direccion: () => "Escribe tu dirección: calle, número y zona o colonia.",
};

function fechaEntrega() {
  const f = new Date();
  let dias = 2;
  while (dias > 0) { f.setDate(f.getDate() + 1); if (f.getDay() !== 0) dias -= 1; }
  return f.toLocaleDateString("es-GT", { weekday: "long", day: "numeric", month: "long" });
}

function iniciarPago(d) {
  const form = $("form.pago", d);
  if (!(form instanceof HTMLFormElement)) return;
  const campos = [...form.querySelectorAll("input[required]")];
  const enviar = $("button[type=submit]", form);
  const texto = enviar?.textContent ?? "";
  const revisados = new Set();
  const revisar = (c) => {
    revisados.add(c);
    const ok = c.checkValidity();
    c.setAttribute("aria-invalid", String(!ok));
    const aviso = document.getElementById(c.getAttribute("aria-describedby") || "");
    if (aviso) aviso.textContent = ok ? "" : AVISOS[c.name]?.(c) ?? "Revisa este dato.";
    return ok;
  };
  for (const c of campos) {
    c.addEventListener("blur", () => { if (c.value) revisar(c); });
    c.addEventListener("input", () => { if (revisados.has(c)) revisar(c); });
  }
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const malos = campos.filter((c) => !revisar(c));
    if (malos.length) { /** @type {HTMLElement} */ (malos[0]).focus(); return; }
    if (enviar instanceof HTMLButtonElement) { enviar.disabled = true; enviar.textContent = "Tostando tu pedido…"; }
    window.setTimeout(() => {
      if (enviar instanceof HTMLButtonElement) { enviar.disabled = false; enviar.textContent = texto; }
      confirmar(form);
    }, quieto ? 300 : 1400);
  });
}

function confirmar(form) {
  const gracias = /** @type {HTMLDialogElement | null} */ (document.getElementById("gracias"));
  const datos = new FormData(form);
  const nombre = String(datos.get("nombre") ?? "").trim().split(" ")[0];
  const { total, envio } = totales();
  const numero = "CA-" + (1000 + Math.floor(Math.random() * 9000));
  if (gracias) {
    const t = $("h2", gracias);
    if (t) t.textContent = `¡Listo${nombre ? ", " + nombre : ""}! Tu café va en camino`;
    const filas = [
      ["Pedido", numero],
      ...items.map((i) => [`${i.cantidad} × ${buscarCafe(i.cafe).region}`, detalleItem(i)]),
      ["Total", quetzales(total) + (envio ? " (incluye envío)" : " (envío gratis)")],
      ["Llega el", fechaEntrega()],
      ["Pagas", String(datos.get("pago") ?? "")],
      ["Te avisamos al", String(datos.get("whatsapp") ?? "")],
    ];
    $("dl", gracias)?.replaceChildren(...filas.flatMap(([k, v]) => {
      const dt = document.createElement("dt");
      dt.textContent = k;
      const dd = document.createElement("dd");
      dd.textContent = v;
      return [dt, dd];
    }));
  }
  items = [];
  guardar();
  form.reset();
  dialogo()?.close();
  if (gracias && typeof gracias.showModal === "function") gracias.showModal();
}

// ---------- Arranque ----------
document.addEventListener("DOMContentLoaded", () => {
  const d = dialogo();
  document.querySelectorAll("[data-abrir-canasta]").forEach((b) => b.addEventListener("click", () => abrir()));
  if (d) {
    sugerencias(d);
    iniciarPago(d);
    d.querySelectorAll("[data-cerrar]").forEach((b) => b.addEventListener("click", () => d.close()));
    $("[data-ir-pagar]", d)?.addEventListener("click", () => { ponerPaso("datos"); /** @type {HTMLElement | null} */ ($("form.pago input", d))?.focus(); });
    $("[data-volver]", d)?.addEventListener("click", () => ponerPaso("lista"));
    // Tocar fuera del panel lo cierra
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
  }
  const gracias = document.getElementById("gracias");
  gracias?.querySelectorAll("[data-cerrar]").forEach((b) => b.addEventListener("click", () => /** @type {HTMLDialogElement} */ (gracias).close()));
  pintar();
  // Si otra pestaña cambia la canasta, esta se pone al día
  window.addEventListener("storage", (e) => { if (e.key === CLAVE) { items = leer(); pintar(); } });
});
