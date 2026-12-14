// Acuario Azulmar · interacción de la página (menú, profundímetro, apariciones, diálogo de demo)
// La pecera 3D se carga aparte y solo si el navegador puede con ella.

const raiz = document.documentElement;
const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;
const METROS_MAX = 240;

document.addEventListener("DOMContentLoaded", () => {
  iniciarMenu();
  iniciarProfundimetro();
  iniciarApariciones();
  iniciarAvisoDemo();
  cargarPecera();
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
}

// El fondo se oscurece y el profundímetro baja según el scroll: de 0 m (superficie) a 240 m (abismo)
function iniciarProfundimetro() {
  const metros = document.querySelector("[data-metros]");
  const zona = document.querySelector("[data-zona]");
  const secciones = [...document.querySelectorAll("main [data-zona]")];
  const enlaces = new Map(
    [...document.querySelectorAll(".barra__enlaces a")].map((a) => [a.getAttribute("href").slice(1), a])
  );
  let pendiente = false;

  const actualizar = () => {
    pendiente = false;
    const alto = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const prof = Math.min(1, Math.max(0, scrollY / alto));
    raiz.style.setProperty("--prof", prof.toFixed(4));
    if (metros) metros.textContent = String(Math.round(prof * METROS_MAX));

    let actual = secciones[0];
    for (const s of secciones) if (s.getBoundingClientRect().top < innerHeight * 0.5) actual = s;
    if (zona && actual) zona.textContent = actual.dataset.zona;
    enlaces.forEach((a, id) => a.setAttribute("aria-current", String(actual?.id === id)));
  };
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

function iniciarApariciones() {
  const items = document.querySelectorAll(".revelar");
  if (sinMovimiento || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("visible"));
    return;
  }
  const io = new IntersectionObserver(
    (entradas) =>
      entradas.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("visible");
          io.unobserve(e.target);
        }
      }),
    { threshold: 0.15 }
  );
  items.forEach((el) => io.observe(el));
}

function iniciarAvisoDemo() {
  const aviso = document.getElementById("aviso-demo");
  if (!aviso || typeof aviso.showModal !== "function") return;
  document.querySelectorAll("[data-demo]").forEach((b) => b.addEventListener("click", () => aviso.showModal()));
}

async function cargarPecera() {
  const canvas = document.querySelector(".pecera");
  const ahorro = navigator.connection && navigator.connection.saveData;
  if (!canvas || ahorro || !soportaWebGL()) return;
  try {
    const { iniciarPecera } = await import("./pecera.js?v=4ee4f04655");
    await iniciarPecera(canvas, { sinMovimiento });
  } catch (error) {
    // Si la pecera falla, la página sigue funcionando con el fondo de agua en CSS
    console.warn("Pecera 3D no disponible:", error);
  }
}

function soportaWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
