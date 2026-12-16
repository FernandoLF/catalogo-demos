// Cerro Alto · sitio web: bolsas del encabezado, tienda con filtros (y alternativas si no hay resultados)
// y la página de cada café con tamaño, molienda y suscripción.
import { CAFES, SABORES, buscarCafe, nombreTueste, precioBolsa, quetzales } from "./datos.js?v=0c66fcc78f";
import { crearBolsa, actualizarBolsa } from "./bolsa.js?v=fd9ce6e1b8";
import { crearTarjeta } from "./tarjeta.js?v=9f160391eb";
import { agregar } from "./canasta.js?v=8aa6c0abb2";
import { grupoChips } from "./comun.js?v=c8ca3f922f";

const agregarRapido = (cafe) => (bolsa) => agregar({ cafe: cafe.id, tamano: "340", molienda: "grano", tueste: cafe.tueste, suscrito: false }, { desde: bolsa });
const tarjeta = (cafe) => crearTarjeta(cafe, { href: `producto.html?cafe=${cafe.id}`, boton: "Agregar", alTocar: agregarRapido(cafe) });

// Las tarjetas creadas después de cargar también aparecen suave
function mostrar(lista) {
  requestAnimationFrame(() => lista.querySelectorAll(".aparece").forEach((el, i) => window.setTimeout(() => el.classList.add("visible"), i * 70)));
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-bolsas]").forEach((caja) => {
    caja.append(...(caja.getAttribute("data-bolsas") ?? "").split(",").map((id) => crearBolsa(buscarCafe(id))));
  });
  const actual = buscarCafe(new URLSearchParams(location.search).get("cafe") ?? "");
  document.querySelectorAll("[data-cafes]").forEach((lista) => {
    const cual = lista.getAttribute("data-cafes") ?? "";
    if (cual === "todos") { iniciarTienda(lista); return; }
    const cafes = cual === "otros" ? CAFES.filter((c) => c.id !== actual.id).slice(0, 3) : cual.split(",").map(buscarCafe);
    lista.append(...cafes.map(tarjeta));
    mostrar(lista);
  });
  if (document.querySelector("[data-producto-bolsa]")) iniciarProducto(actual);
});

// ---------- Tienda ----------
const TUESTE = { claro: (t) => t <= 1, medio: (t) => t === 2, oscuro: (t) => t >= 3 };
const SABOR = { frutal: (c) => c.perfil.frutal >= 4, chocolate: (c) => c.perfil.chocolate >= 4, cuerpo: (c) => c.perfil.cuerpo >= 4 };

function iniciarTienda(lista) {
  const filtro = { tueste: "", sabor: "" };
  const cuenta = document.querySelector(".filtros__cuenta");
  const vacio = document.querySelector(".sin-cafes");
  const opciones = document.querySelector(".sin-cafes__opciones");
  const ponedores = {};
  const pintar = () => {
    const cafes = CAFES.filter((c) => (!filtro.tueste || TUESTE[filtro.tueste](c.tueste)) && (!filtro.sabor || SABOR[filtro.sabor](c)));
    lista.replaceChildren(...cafes.map(tarjeta));
    mostrar(lista);
    if (cuenta) cuenta.textContent = cafes.length === CAFES.length ? "Los 6 cafés" : `${cafes.length} ${cafes.length === 1 ? "café" : "cafés"} con lo que elegiste`;
    if (vacio instanceof HTMLElement) vacio.hidden = cafes.length > 0;
    if (!cafes.length && opciones) {
      // Sin resultados, alternativas: quitar un filtro o ver el café más parecido
      const quitarTueste = document.createElement("button");
      quitarTueste.type = "button";
      quitarTueste.className = "chip";
      quitarTueste.textContent = "Cualquier tueste";
      quitarTueste.addEventListener("click", () => ponedores.tueste?.(""));
      const quitarSabor = document.createElement("button");
      quitarSabor.type = "button";
      quitarSabor.className = "chip";
      quitarSabor.textContent = "Cualquier sabor";
      quitarSabor.addEventListener("click", () => ponedores.sabor?.(""));
      const parecido = CAFES.find((c) => SABOR[filtro.sabor]?.(c)) ?? CAFES[0];
      const ver = document.createElement("a");
      ver.className = "chip";
      ver.href = `producto.html?cafe=${parecido.id}`;
      ver.textContent = `Ver ${parecido.region} (${nombreTueste(parecido.tueste).toLowerCase()})`;
      opciones.replaceChildren(quitarTueste, quitarSabor, ver);
    }
  };
  document.querySelectorAll("[data-filtro]").forEach((grupo) => {
    const clave = grupo.getAttribute("data-filtro") ?? "";
    ponedores[clave] = grupoChips(grupo, (v) => { filtro[clave] = v; pintar(); });
  });
  pintar();
}

// ---------- Página de un café ----------
function iniciarProducto(cafe) {
  const elegido = { tamano: "340", molienda: "grano", suscrito: false };
  document.title = `${cafe.region} | Cerro Alto · Sitio web · Demo KaFeIA`;
  const caja = document.querySelector("[data-producto-bolsa]");
  const bolsa = crearBolsa(cafe);
  caja?.append(bolsa);
  caja?.classList.add(`c-${cafe.id}`);
  const poner = (sel, texto) => { const n = document.querySelector(sel); if (n) n.textContent = texto; };
  poner("[data-producto-region]", cafe.region);
  poner("[data-producto-finca]", `${cafe.finca} · ${cafe.altura} · tueste ${nombreTueste(cafe.tueste).toLowerCase()}`);
  poner("[data-producto-historia]", cafe.historia);
  document.querySelector("[data-producto-notas]")?.replaceChildren(...cafe.notas.map((n, i) => {
    const li = document.createElement("li");
    li.textContent = `${cafe.iconos[i]} ${n}`;
    return li;
  }));
  // Perfil de sabor en barras de 5 puntos
  document.querySelector("[data-producto-perfil]")?.replaceChildren(...SABORES.flatMap((s) => {
    const dt = document.createElement("dt");
    dt.textContent = s.nombre;
    const dd = document.createElement("dd");
    const barra = document.createElement("span");
    barra.className = "perfil__barra";
    barra.style.setProperty("--valor", String(cafe.perfil[s.id] / 5));
    dd.append(barra);
    dd.setAttribute("aria-label", `${cafe.perfil[s.id]} de 5`);
    return [dt, dd];
  }));
  const precio = document.querySelector("[data-producto-precio]");
  const pintar = () => {
    actualizarBolsa(bolsa, { tueste: cafe.tueste, tamano: elegido.tamano });
    if (!precio) return;
    const p = precioBolsa(elegido.tamano, elegido.suscrito);
    precio.textContent = quetzales(p) + (elegido.suscrito ? " al mes" : "");
    if (elegido.suscrito) {
      const antes = document.createElement("s");
      antes.textContent = quetzales(precioBolsa(elegido.tamano, false));
      precio.append(" ", antes);
    }
  };
  document.querySelectorAll("[data-elige]").forEach((g) => {
    const clave = g.getAttribute("data-elige") ?? "";
    grupoChips(g, (v) => { elegido[clave] = v; pintar(); });
  });
  document.querySelector("[data-suscribir]")?.addEventListener("change", (e) => { elegido.suscrito = /** @type {HTMLInputElement} */ (e.target).checked; pintar(); });
  document.querySelector("[data-producto-agregar]")?.addEventListener("click", () => agregar({ cafe: cafe.id, tueste: cafe.tueste, ...elegido }, { desde: bolsa }));
  pintar();
}
