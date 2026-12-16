// Cerro Alto · lo que comparten los 3 niveles: aparecer suave, menú del teléfono, botón flotante
// y la niebla del encabezado que se aclara al bajar.

export const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

document.addEventListener("DOMContentLoaded", () => {
  iniciarApariciones();
  iniciarMenu();
  iniciarFlotante();
  iniciarCabecera();
});

function iniciarApariciones() {
  const items = document.querySelectorAll(".aparece");
  if (quieto || !("IntersectionObserver" in window)) { items.forEach((el) => el.classList.add("visible")); return; }
  const io = new IntersectionObserver((entradas) => entradas.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
  }), { threshold: 0.12 });
  items.forEach((el) => io.observe(el));
}

function iniciarMenu() {
  const boton = document.querySelector(".menu-boton");
  const nav = document.getElementById(boton?.getAttribute("aria-controls") || "");
  if (!boton || !nav) return;
  const poner = (abierto) => {
    nav.classList.toggle("abierta", abierto);
    boton.setAttribute("aria-expanded", String(abierto));
    boton.textContent = abierto ? "✕" : "☰";
    boton.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
  };
  boton.addEventListener("click", () => poner(!nav.classList.contains("abierta")));
  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => poner(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") poner(false); });
}

// La acción principal siempre a la mano: aparece al bajar y se esconde donde ya está
function iniciarFlotante() {
  const boton = document.querySelector(".flotante");
  const tapan = [...document.querySelectorAll("[data-tapa-flotante]")];
  if (!boton || !tapan.length || !("IntersectionObserver" in window)) return;
  const enVista = new Map();
  const io = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => enVista.set(e.target, e.isIntersecting));
    boton.classList.toggle("visible", !tapan.some((t) => enVista.get(t)));
  }, { threshold: 0.05 });
  tapan.forEach((t) => io.observe(t));
}

function iniciarCabecera() {
  const cabecera = document.querySelector(".cabecera");
  if (!cabecera) return;
  const poner = () => cabecera.classList.toggle("con-fondo", window.scrollY > 40);
  window.addEventListener("scroll", poner, { passive: true });
  poner();
}

/** Botones tipo chip de un grupo (radiogroup hecho con botones aria-pressed). */
export function grupoChips(caja, alElegir) {
  const botones = [...caja.querySelectorAll("button[data-valor]")];
  const elegir = (b) => {
    botones.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    alElegir(b.getAttribute("data-valor") ?? "");
  };
  botones.forEach((b) => b.addEventListener("click", () => elegir(b)));
  return (valor) => { const b = botones.find((x) => x.getAttribute("data-valor") === valor); if (b) elegir(b); };
}
