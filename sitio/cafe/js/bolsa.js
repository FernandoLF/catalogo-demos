// Cerro Alto · la bolsa de café dibujada con HTML y CSS (sin fotos): papel kraft, etiqueta del color de su
// región y una ventanita que deja ver los granos. El color del grano cambia con el tueste y lo lleno, con el tamaño.
import { buscarTamano, colorTueste, nombreTueste } from "./datos.js?v=0c66fcc78f";

const NS = "http://www.w3.org/2000/svg";

function el(tag, clase, texto) {
  const n = document.createElement(tag);
  if (clase) n.className = clase;
  if (texto) n.textContent = texto;
  return n;
}

function cerrito() {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 40 16");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("bolsa__cerro");
  const p = document.createElementNS(NS, "path");
  p.setAttribute("d", "M0 16 12 3l6 6 5-5 17 12z");
  svg.append(p);
  return svg;
}

/**
 * @param {Cafe} cafe
 * @param {{ tueste?: number, tamano?: string, chica?: boolean }} [op]
 */
export function crearBolsa(cafe, op = {}) {
  const bolsa = el("div", `bolsa c-${cafe.id}${op.chica ? " bolsa--chica" : ""}`);
  bolsa.dataset.cafe = cafe.id;
  const cuerpo = el("div", "bolsa__cuerpo");
  const etiqueta = el("div", "bolsa__etiqueta");
  etiqueta.append(
    el("span", "bolsa__marca", "Cerro Alto"),
    cerrito(),
    el("b", `bolsa__region${cafe.region.length > 10 ? " bolsa__region--larga" : ""}`, cafe.region),
    el("span", "bolsa__altura", cafe.altura),
    el("span", "bolsa__tueste", ""),
  );
  const ventana = el("span", "bolsa__ventana");
  ventana.append(el("span", "bolsa__granos"));
  cuerpo.append(el("span", "bolsa__pliegue"), el("span", "bolsa__valvula"), etiqueta, ventana, el("span", "bolsa__brillo"));
  bolsa.append(cuerpo, el("span", "bolsa__sombra"));
  actualizarBolsa(bolsa, { tueste: op.tueste ?? cafe.tueste, tamano: op.tamano ?? "340" });
  return bolsa;
}

/** @param {HTMLElement} bolsa @param {{ tueste: number, tamano: string }} op */
export function actualizarBolsa(bolsa, op) {
  bolsa.style.setProperty("--grano", colorTueste(op.tueste));
  bolsa.style.setProperty("--lleno", String(buscarTamano(op.tamano).lleno));
  bolsa.classList.toggle("bolsa--libra", op.tamano === "lb");
  const t = bolsa.querySelector(".bolsa__tueste");
  if (t) t.textContent = "Tueste " + nombreTueste(op.tueste).toLowerCase();
}
