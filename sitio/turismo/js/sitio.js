// Camino Chapín · lo que comparten todas las páginas: el menú de la camioneta y el aviso de demo

document.addEventListener("DOMContentLoaded", () => {
  iniciarMenu();
  iniciarAvisos();
});

// El rótulo abre el frente de la camioneta; al tocar una parada se cierra
function iniciarMenu() {
  const boton = document.querySelector(".rotulo");
  const menu = document.getElementById("menu-ruta");
  if (!boton || !(menu instanceof HTMLDialogElement) || typeof menu.showModal !== "function") return;
  boton.setAttribute("aria-expanded", "false");
  boton.addEventListener("click", () => {
    menu.showModal();
    boton.setAttribute("aria-expanded", "true");
  });
  menu.addEventListener("close", () => boton.setAttribute("aria-expanded", "false"));
  // Un clic fuera del frente (en el fondo oscuro) también lo cierra
  menu.addEventListener("click", (e) => {
    if (e.target === menu) menu.close();
  });
  menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => menu.close()));
}

// Formularios de demo: revisan los campos y muestran el aviso en vez de enviar
function iniciarAvisos() {
  const aviso = document.getElementById("aviso-demo");
  if (!(aviso instanceof HTMLDialogElement) || typeof aviso.showModal !== "function") return;
  document.querySelectorAll("form[data-demo]").forEach((form) =>
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let primero = null;
      for (const campo of form.elements) {
        if (!(campo instanceof HTMLInputElement || campo instanceof HTMLSelectElement || campo instanceof HTMLTextAreaElement)) continue;
        if (campo.type === "checkbox" || campo.type === "range") continue;
        const ok = campo.checkValidity();
        campo.setAttribute("aria-invalid", String(!ok));
        if (!ok && !primero) primero = campo;
      }
      if (primero) {
        primero.focus();
        return;
      }
      aviso.showModal();
    })
  );
}
