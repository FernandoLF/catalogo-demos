// Camino Chapín · la página de inicio
// Primero el mapa; al bajar la cámara se mete en él (hacia Antigua) y aparece el camino en 3D.
// Luego, un tramo de scroll por parada: caminas hasta la maqueta, volteas a verla y aparece su tarjeta.

const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;
const MAPA = 1; // scroll que dura la entrada al mapa
const FIN = 0.6; // scroll después de la última parada (la cámara sube a ver todo el camino)

document.addEventListener("DOMContentLoaded", () => {
  const camino = { fijar: (_y, _ver) => {} };
  const paradas = iniciarViaje(camino);
  if (paradas.length && !sinMovimiento) cargarCamino(camino, paradas);
});

function iniciarViaje(camino) {
  const seccion = document.querySelector(".viaje");
  const portada = seccion?.querySelector(".portada");
  const svg = seccion?.querySelector(".mapa__svg");
  const paradas = [...(seccion?.querySelectorAll(".parada") ?? [])];
  const lista = seccion?.querySelector(".cinta__nudos");
  const cinta = seccion?.querySelector(".cinta");
  const datos = paradas.map((p) => ({ id: p.dataset.id ?? "", lado: p.dataset.lado ?? "izq" }));
  if (!seccion || !portada || !lista || !cinta || paradas.length === 0 || sinMovimiento) return datos;

  const n = paradas.length;
  seccion.classList.add("viaje--viva");

  // Un nudo de la cinta por parada
  const nudos = paradas.map((p, i) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = String(i + 1);
    const nombre = p.querySelector("h2")?.textContent ?? `Parada ${i + 1}`;
    b.dataset.nombre = nombre;
    b.setAttribute("aria-label", `Ir a ${nombre}`);
    b.addEventListener("click", () => irA(i));
    li.append(b);
    lista.append(li);
    return b;
  });

  const ajustarAlto = () => seccion.style.setProperty("height", `${(MAPA + n + FIN + 1) * innerHeight}px`);
  const tramo = () => (seccion.offsetHeight - innerHeight) / (MAPA + n + FIN);
  // El punto del mapa hacia donde se hace el zoom: Antigua, la primera parada
  const ajustarZoom = () => {
    if (!svg) return;
    const w = svg.clientWidth;
    const h = svg.clientHeight;
    const vb = svg.viewBox.baseVal;
    const escala = Math.min(w / vb.width, h / vb.height);
    const x = (w - vb.width * escala) / 2 + (157 - vb.x) * escala;
    const y = (h - vb.height * escala) / 2 + (341 - vb.y) * escala;
    seccion.style.setProperty("--ox", `${x}px`);
    seccion.style.setProperty("--oy", `${y}px`);
  };
  ajustarAlto();
  ajustarZoom();
  addEventListener("resize", () => {
    ajustarAlto();
    ajustarZoom();
    pedir();
  });

  // Cada parada: el momento en que ya llegaste y la tarjeta está abierta
  function irA(i, comportamiento = "smooth") {
    scrollTo({ top: seccion.offsetTop + tramo() * (MAPA + i + 0.8), behavior: comportamiento });
  }
  // Enlaces a una parada (desde el menú o desde otra página): van a ese punto del camino
  const indice = new Map(paradas.map((p, i) => [p.id, i]));
  document.addEventListener("click", (e) => {
    const a = e.target instanceof Element ? e.target.closest("a[href*='#']") : null;
    if (!a) return;
    const url = new URL(a.href);
    if (url.pathname !== location.pathname) return;
    const id = url.hash.slice(1);
    if (indice.has(id)) {
      e.preventDefault();
      irA(indice.get(id) ?? 0);
    }
  });
  const desdeHash = () => {
    const i = indice.get(location.hash.slice(1));
    if (i !== undefined) requestAnimationFrame(() => irA(i, "instant"));
  };
  desdeHash();
  // Con teclado: si el foco entra a una tarjeta que no se ve, se avanza hasta ella
  paradas.forEach((p, i) => p.addEventListener("focusin", () => {
    if (!p.classList.contains("actual")) irA(i, "instant");
  }));

  let enPantalla = true;
  new IntersectionObserver(([e]) => {
    enPantalla = e.isIntersecting;
    actualizar();
  }).observe(seccion);

  let actual = -2;
  let pendiente = false;
  function actualizar() {
    pendiente = false;
    const x = Math.min(Math.max((scrollY - seccion.offsetTop) / tramo(), 0), MAPA + n + FIN);
    // La entrada al mapa
    const zoom = suave(x / MAPA);
    const salida = suave((x - MAPA * 0.55) / (MAPA * 0.45));
    seccion.style.setProperty("--zoom", zoom.toFixed(4));
    seccion.style.setProperty("--salida", salida.toFixed(4));
    portada.classList.toggle("fuera", salida >= 1);
    portada.toggleAttribute("inert", salida > 0.5);

    // El camino
    const y = x - MAPA;
    camino.fijar(y, enPantalla);
    const i = Math.min(Math.max(Math.floor(y), 0), n - 1);
    const f = y - Math.floor(y);
    let parada = y < 0 ? -1 : f >= 0.5 || y >= n ? i : i - 1;
    if (y >= n + FIN * 0.5) parada = -1;
    cinta.classList.toggle("escondida", y < 0.2 || y > n + FIN * 0.5);

    if (parada !== actual) {
      actual = parada;
      paradas.forEach((p, k) => {
        p.classList.toggle("actual", k === parada);
        p.toggleAttribute("inert", k !== parada); // las tarjetas ocultas no reciben clics ni foco
      });
      nudos.forEach((b, k) => {
        b.setAttribute("aria-current", String(k === parada));
        b.classList.toggle("visitada", k < parada);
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
  actualizar();
  return datos;
}

function suave(x) {
  const t = Math.min(Math.max(x, 0), 1);
  return t * t * (3 - 2 * t);
}

async function cargarCamino(camino, paradas) {
  const canvas = document.querySelector(".viaje__lienzo");
  const ahorro = navigator.connection && navigator.connection.saveData;
  if (!canvas || ahorro || !soportaWebGL()) return;
  try {
    const { iniciarCamino } = await import("./camino.js?v=b52cf93ad8");
    const escena = await iniciarCamino(canvas, { paradas, sinMovimiento, fin: FIN });
    camino.fijar = escena.fijar;
    document.querySelector(".viaje")?.classList.add("viaje--3d");
    dispatchEvent(new Event("scroll"));
  } catch (error) {
    // Sin 3D la página sigue funcionando: las tarjetas aparecen sobre el cielo de colores
    console.warn("Camino 3D no disponible:", error);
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
