// Cerro Alto · landing: un solo café (Huehuetenango) y un pedido que se arma para WhatsApp.
import { buscarCafe, buscarMolienda, buscarTamano, precioBolsa, quetzales } from "./datos.js?v=0c66fcc78f";
import { crearBolsa, actualizarBolsa } from "./bolsa.js?v=fd9ce6e1b8";
import { quieto } from "./comun.js?v=c8ca3f922f";

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-bolsa]").forEach((caja) => caja.append(crearBolsa(buscarCafe(caja.getAttribute("data-bolsa")))));
  const form = document.querySelector("form[data-pedido]");
  if (form instanceof HTMLFormElement) iniciarPedido(form);
});

const AVISOS = {
  nombre: () => "Escribe tu nombre para saber a quién le llevamos el café.",
  whatsapp: (c) => (c.validity.patternMismatch ? "Revisa tu número: son 8 dígitos (ej. 5555 1234)." : "Escribe tu WhatsApp: por ahí confirmamos tu pedido."),
};

/** @param {HTMLFormElement} form */
function iniciarPedido(form) {
  const enviar = form.querySelector("button[type=submit]");
  const bolsa = document.querySelector("[data-sigue-tamano] .bolsa");
  const cafe = buscarCafe("huehuetenango");
  const leer = () => {
    const d = new FormData(form);
    return { tamano: String(d.get("tamano") ?? "340"), molienda: String(d.get("molienda") ?? "grano"), cantidad: Number(d.get("cantidad") ?? 1) };
  };
  const total = () => { const p = leer(); return precioBolsa(p.tamano, false) * p.cantidad; };
  const pintar = () => {
    if (enviar) enviar.textContent = `Pedir por WhatsApp · ${quetzales(total())}`;
    if (bolsa instanceof HTMLElement) actualizarBolsa(bolsa, { tueste: cafe.tueste, tamano: leer().tamano });
  };
  form.addEventListener("change", pintar);
  pintar();

  const campos = [...form.querySelectorAll("input[required]")];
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
  const gracias = /** @type {HTMLDialogElement | null} */ (document.getElementById("gracias"));
  gracias?.querySelectorAll("[data-cerrar]").forEach((b) => b.addEventListener("click", () => gracias.close()));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const malos = campos.filter((c) => !revisar(c));
    if (malos.length) { /** @type {HTMLElement} */ (malos[0]).focus(); return; }
    if (enviar instanceof HTMLButtonElement) { enviar.disabled = true; enviar.textContent = "Armando tu mensaje…"; }
    window.setTimeout(() => {
      if (enviar instanceof HTMLButtonElement) enviar.disabled = false;
      pintar();
      if (!gracias || typeof gracias.showModal !== "function") return;
      const d = new FormData(form);
      const p = leer();
      const nombre = String(d.get("nombre") ?? "").trim();
      const t = gracias.querySelector("h2");
      if (t) t.textContent = `¡Listo${nombre ? ", " + nombre.split(" ")[0] : ""}! Así nos llega tu pedido`;
      const filas = [
        ["Café", `${cafe.region} · ${cafe.altura}`],
        ["Pedido", `${p.cantidad} × ${buscarTamano(p.tamano).nombre}, ${buscarMolienda(p.molienda).nombre.toLowerCase()}`],
        ["Total", quetzales(total()) + (total() >= 250 ? " · envío gratis" : " + Q25 de envío")],
        ["Te escribimos al", String(d.get("whatsapp") ?? "")],
      ];
      gracias.querySelector("dl")?.replaceChildren(...filas.flatMap(([k, v]) => {
        const dt = document.createElement("dt");
        dt.textContent = k;
        const dd = document.createElement("dd");
        dd.textContent = v;
        return [dt, dd];
      }));
      gracias.showModal();
    }, quieto ? 300 : 1100);
  });
}
