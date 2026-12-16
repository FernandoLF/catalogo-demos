// Clínica Sonrisa Viva · interacción de la página
// El recorrido avanza de lado mientras bajas: se detiene en cada sala y en el consultorio se repara un diente en 3D.

const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;
const PAUSA = 0.45; // parte de cada tramo de scroll en que la sala se queda quieta antes de pasar a la siguiente

document.addEventListener("DOMContentLoaded", () => {
  iniciarMenu();
  iniciarFormulario();
  const consultorio = { fijar: () => {} };
  iniciarRecorrido(consultorio);
  cargarConsultorio(consultorio);
});

function iniciarMenu() {
  const boton = document.querySelector(".barra__menu");
  const lista = document.querySelector(".barra__enlaces");
  if (!boton || !lista) return;
  const cerrar = () => {
    lista.classList.remove("abierto");
    boton.setAttribute("aria-expanded", "false");
    boton.setAttribute("aria-label", "Abrir menú");
  };
  boton.addEventListener("click", () => {
    const abierto = lista.classList.toggle("abierto");
    boton.setAttribute("aria-expanded", String(abierto));
    boton.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
  });
  lista.querySelectorAll("a").forEach((a) => a.addEventListener("click", cerrar));

  // Marca en el menú la sección donde vas
  const enlaces = new Map([...lista.querySelectorAll("a")].map((a) => [a.getAttribute("href").slice(1), a]));
  const observador = new IntersectionObserver(
    (entradas) => {
      for (const e of entradas) {
        if (e.isIntersecting) enlaces.forEach((a, id) => a.setAttribute("aria-current", String(id === e.target.id)));
      }
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  enlaces.forEach((_, id) => {
    const s = document.getElementById(id);
    if (s) observador.observe(s);
  });
}

function iniciarRecorrido(consultorio) {
  const seccion = document.querySelector(".recorrido");
  const pista = seccion?.querySelector(".recorrido__pista");
  const salas = [...(seccion?.querySelectorAll(".sala") ?? [])];
  const plano = seccion?.querySelector(".plano__salas");
  const pasos = [...document.querySelectorAll(".pasos li")];
  if (!seccion || !pista || salas.length < 2 || !plano) return;

  // Botones del plano: uno por sala
  const botones = salas.map((sala, i) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = sala.dataset.sala ?? `Sala ${i + 1}`;
    b.setAttribute("aria-label", `Ir a ${b.textContent}`);
    li.append(b);
    plano.append(li);
    return b;
  });

  const n = salas.length;
  const indiceConsultorio = salas.findIndex((s) => s.classList.contains("sala--consultorio"));

  // Con "reducir movimiento" las salas quedan una debajo de otra (sin moverse de lado)
  if (sinMovimiento) {
    plano.closest(".plano")?.remove();
    consultorio.fijar(1);
    pasos.forEach((p) => p.classList.add("hecho"));
    return;
  }

  seccion.classList.add("recorrido--lateral");
  // Cada sala ocupa una pantalla de scroll; la última se queda un poco más
  const ajustarAlto = () => seccion.style.setProperty("height", `${(n - 1 + PAUSA + 1) * innerHeight}px`);
  ajustarAlto();
  addEventListener("resize", ajustarAlto);

  const tramo = () => (seccion.offsetHeight - innerHeight) / (n - 1 + PAUSA);
  botones.forEach((b, i) =>
    b.addEventListener("click", () => scrollTo({ top: seccion.offsetTop + tramo() * i, behavior: "smooth" }))
  );
  // Con teclado: si el foco entra a una sala que no se ve, se avanza hasta ella
  salas.forEach((sala, i) =>
    sala.addEventListener("focusin", () => scrollTo({ top: seccion.offsetTop + tramo() * i, behavior: "instant" }))
  );

  let actual = -1;
  let pendiente = false;
  function actualizar() {
    pendiente = false;
    const bruto = Math.min(Math.max((scrollY - seccion.offsetTop) / tramo(), 0), n - 1 + PAUSA);
    const i = Math.min(Math.floor(bruto), n - 1);
    const f = bruto - i;
    // Quieta al inicio de cada tramo, luego pasa suave a la siguiente
    const mov = i >= n - 1 ? 0 : suave((f - PAUSA) / (1 - PAUSA));
    const visual = i + mov;
    pista.style.transform = `translate3d(${-visual * 100}vw, 0, 0)`;

    const cerca = Math.round(visual);
    if (cerca !== actual) {
      actual = cerca;
      salas.forEach((s, k) => s.classList.toggle("actual", k === cerca));
      botones.forEach((b, k) => b.setAttribute("aria-current", String(k === cerca)));
    }

    // Historia del diente: se cuenta mientras el consultorio está quieto
    if (indiceConsultorio >= 0) {
      const historia = i < indiceConsultorio ? 0 : i > indiceConsultorio ? 1 : Math.min(f / PAUSA, 1);
      consultorio.fijar(historia, visual - indiceConsultorio);
      const paso = historia < 0.34 ? 0 : historia < 0.72 ? 1 : 2;
      pasos.forEach((p, k) => {
        p.classList.toggle("activo", k === paso && historia < 1);
        p.classList.toggle("hecho", k < paso || historia >= 1);
      });
    }
  }
  const pedir = () => {
    if (!pendiente) {
      pendiente = true;
      requestAnimationFrame(actualizar);
    }
  };
  addEventListener("scroll", pedir, { passive: true });
  addEventListener("resize", pedir);
  actualizar();
}

function suave(x) {
  const t = Math.min(Math.max(x, 0), 1);
  return t * t * (3 - 2 * t);
}

function iniciarFormulario() {
  const form = document.getElementById("formulario-cita");
  const aviso = document.getElementById("aviso-demo");
  if (!form || !aviso || typeof aviso.showModal !== "function") return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    let primero = null;
    for (const campo of form.elements) {
      if (!(campo instanceof HTMLInputElement || campo instanceof HTMLSelectElement)) continue;
      const ok = campo.checkValidity();
      campo.setAttribute("aria-invalid", String(!ok));
      if (!ok && !primero) primero = campo;
    }
    if (primero) {
      primero.focus();
      return;
    }
    form.reset();
    aviso.showModal();
  });
}

async function cargarConsultorio(consultorio) {
  const canvas = document.querySelector(".consultorio__lienzo");
  const ahorro = navigator.connection && navigator.connection.saveData;
  if (!canvas || ahorro || !soportaWebGL()) return;
  try {
    const { iniciarConsultorio } = await import("./consultorio.js?v=dbefa1914d");
    const escena = await iniciarConsultorio(canvas, { sinMovimiento });
    consultorio.fijar = escena.fijar;
    if (sinMovimiento) escena.fijar(1, 0);
    dispatchEvent(new Event("scroll"));
  } catch (error) {
    // Sin 3D la sala sigue funcionando: se ve el fondo y los pasos
    console.warn("Consultorio 3D no disponible:", error);
  }
}

function soportaWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
