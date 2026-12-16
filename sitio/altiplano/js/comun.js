// Altiplano · lo que comparten los 3 niveles: aparecer suave, menú del teléfono, fotos con silueta mientras
// cargan, botón flotante y el formulario «Cotiza tu viaje» con avisos amables y confirmación con tus datos.

const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

document.addEventListener("DOMContentLoaded", () => {
  iniciarApariciones();
  iniciarMenu();
  iniciarEsqueletos();
  iniciarFlotante();
  document.querySelectorAll("form[data-cotiza]").forEach(iniciarFormulario);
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
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") poner(false); });
}

function iniciarEsqueletos() {
  for (const img of document.querySelectorAll(".foto")) {
    if (!(img instanceof HTMLImageElement)) continue;
    const listo = () => img.classList.add("cargada");
    if (img.complete && img.naturalWidth) listo();
    else img.addEventListener("load", listo, { once: true });
  }
}

// La acción principal siempre a la mano: aparece al bajar y se esconde donde ya está el formulario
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

// ---------- Cotiza tu viaje ----------
const AVISOS = {
  nombre: () => "Escribe tu nombre para saber a quién le armamos el viaje.",
  whatsapp: (c) => (c.validity.patternMismatch ? "Revisa tu número: son 8 dígitos (ej. 5555 1234)." : "Escribe tu WhatsApp: por ahí te mandamos la cotización."),
};

function iniciarFormulario(form) {
  const dialogo = document.getElementById("gracias");
  const campos = [...form.querySelectorAll("input[required]")];
  const boton = form.querySelector("button[type=submit]");
  const textoBoton = boton?.textContent ?? "";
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
    if (malos.length) { malos[0].focus(); return; }
    if (boton instanceof HTMLButtonElement) { boton.disabled = true; boton.classList.add("enviando"); boton.textContent = "Armando tu cotización…"; }
    window.setTimeout(() => {
      if (boton instanceof HTMLButtonElement) { boton.disabled = false; boton.classList.remove("enviando"); boton.textContent = textoBoton; }
      if (dialogo instanceof HTMLDialogElement && typeof dialogo.showModal === "function") {
        resumir(form, dialogo);
        dialogo.showModal();
      }
    }, quieto ? 300 : 1300);
  });
  dialogo?.querySelectorAll("[data-cerrar]").forEach((b) => b.addEventListener("click", () => /** @type {HTMLDialogElement} */ (dialogo).close()));
}

// La confirmación repite lo que la persona pidió
export function resumir(form, dialogo, extra = []) {
  const datos = new FormData(form);
  const nombre = String(datos.get("nombre") ?? "").trim().split(" ")[0];
  const titulo = dialogo.querySelector("h2");
  if (titulo) titulo.textContent = `¡Listo${nombre ? ", " + nombre : ""}! Ya armamos tu viaje`;
  const filas = [
    ...[...form.querySelectorAll("input[data-etiqueta]")].map((i) => [i.getAttribute("data-etiqueta") ?? "", i.value]),
    ...[...form.querySelectorAll("select")].map((s) => [s.closest(".campo")?.querySelector("label")?.textContent ?? "", s.value]),
    ...extra,
    ["Te escribimos a", String(datos.get("whatsapp") ?? "")],
  ];
  dialogo.querySelector("dl")?.replaceChildren(...filas.flatMap(([k, v]) => {
    const dt = document.createElement("dt");
    dt.textContent = k;
    const dd = document.createElement("dd");
    dd.textContent = v;
    return [dt, dd];
  }));
}
