// Cerro Alto · tarjeta de un café (bolsa, región, notas y precio). La usan el sitio web y el Premium.
import { quetzales, TAMANOS } from "./datos.js?v=0c66fcc78f";
import { crearBolsa } from "./bolsa.js?v=fd9ce6e1b8";

/**
 * @param {Cafe} cafe
 * @param {{ href?: string, boton: string, alTocar: (bolsa: HTMLElement, boton: HTMLButtonElement) => void, abrir?: () => void }} op
 */
export function crearTarjeta(cafe, op) {
  const li = document.createElement("li");
  li.className = "aparece";
  const art = document.createElement("article");
  art.className = `tarjeta c-${cafe.id}`;
  const foto = document.createElement("div");
  foto.className = "tarjeta__foto";
  const bolsa = crearBolsa(cafe);
  foto.append(bolsa);
  const h3 = document.createElement("h3");
  if (op.href) {
    const a = document.createElement("a");
    a.className = "tarjeta__enlace";
    a.href = op.href;
    a.textContent = cafe.region;
    h3.append(a);
  } else if (op.abrir) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tarjeta__enlace tarjeta__abrir";
    b.textContent = cafe.region;
    b.addEventListener("click", op.abrir);
    h3.append(b);
  } else {
    h3.textContent = cafe.region;
  }
  const lugar = document.createElement("p");
  lugar.className = "tarjeta__lugar";
  lugar.textContent = `${cafe.finca} · ${cafe.altura}`;
  const notas = document.createElement("ul");
  notas.className = "notas";
  notas.setAttribute("aria-label", "Notas de sabor");
  notas.append(...cafe.notas.map((n, i) => {
    const x = document.createElement("li");
    x.textContent = `${cafe.iconos[i] ?? ""} ${n}`.trim();
    return x;
  }));
  const pie = document.createElement("div");
  pie.className = "tarjeta__pie";
  const precio = document.createElement("p");
  precio.className = "tarjeta__precio";
  precio.textContent = quetzales(TAMANOS[0].precio);
  const chico = document.createElement("small");
  chico.textContent = "340 g · 1 lb a " + quetzales(TAMANOS[1].precio);
  precio.append(chico);
  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "boton";
  boton.textContent = op.boton;
  boton.setAttribute("aria-label", `${op.boton}: ${cafe.region}`);
  boton.addEventListener("click", () => op.alTocar(bolsa, boton));
  pie.append(precio, boton);
  art.append(foto, h3, lugar, notas, pie);
  li.append(art);
  return li;
}
