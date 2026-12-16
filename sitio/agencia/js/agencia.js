// Rumbo Quetzal · interacción de la página
// Al bajar, el globo gira y un avión sale de Guatemala hacia cada destino; la tarjeta de ese destino aparece al lado.

const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;
const VUELO = 0.55; // parte de cada tramo de scroll en que el avión vuela; el resto se queda en el destino
const PORTADA = 0.7; // scroll que la portada (Guatemala) se queda antes del primer vuelo
const ORIGEN = { nombre: "Guatemala", lat: 14.58, lon: -90.53 };

document.addEventListener("DOMContentLoaded", () => {
  iniciarMenu();
  iniciarTablero();
  iniciarAterrizaje();
  iniciarCotizacion();
  const globo = { fijar: (_y, _ver) => {} };
  const destinos = iniciarRuta(globo);
  cargarGlobo(globo, destinos);
});

// Menú: la ventanilla abre la cabina del avión; cada ventanilla de la cabina lleva a una sección
function iniciarMenu() {
  const boton = document.querySelector(".ventanilla");
  const cabina = document.getElementById("cabina");
  if (!boton || !(cabina instanceof HTMLDialogElement) || typeof cabina.showModal !== "function") return;
  boton.setAttribute("aria-expanded", "false");
  boton.addEventListener("click", () => {
    cabina.showModal();
    boton.setAttribute("aria-expanded", "true");
    // Las persianas suben un momento después de abrir, para que se vea el movimiento
    requestAnimationFrame(() => requestAnimationFrame(() => cabina.classList.add("lista")));
  });
  cabina.addEventListener("close", () => {
    cabina.classList.remove("lista");
    boton.setAttribute("aria-expanded", "false");
  });
  cabina.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => cabina.close()));
}

// Tablero de salidas: muestra dónde vas; al cambiar, cada letra gira hasta la nueva
const LETRAS = 12;
const tablero = (() => {
  const caja = document.querySelector(".tablero__letras");
  if (!caja) return { poner() {} };
  const paletas = Array.from({ length: LETRAS }, () => {
    const p = document.createElement("span");
    p.className = "paleta";
    return p;
  });
  caja.replaceChildren(...paletas);
  const ABC = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
  let actual = "";
  let vuelta = 0;
  return {
    poner(texto) {
      const corto = texto.toUpperCase().slice(0, LETRAS);
      const nuevo = corto.padStart(corto.length + Math.floor((LETRAS - corto.length) / 2), " ").padEnd(LETRAS, " "); // centrado
      if (nuevo === actual) return;
      actual = nuevo;
      const esta = ++vuelta;
      paletas.forEach((p, k) => {
        const fin = nuevo[k];
        if (sinMovimiento || p.textContent === fin) {
          p.textContent = fin;
          return;
        }
        let pasos = 3 + k; // las de la derecha giran un poco más, como en el aeropuerto
        const girar = () => {
          if (esta !== vuelta) return;
          p.classList.remove("gira");
          void p.offsetWidth; // reinicia la animación del giro
          p.classList.add("gira");
          p.textContent = --pasos > 0 ? ABC[Math.floor(Math.random() * ABC.length)] : fin;
          if (pasos > 0) setTimeout(girar, 55);
        };
        setTimeout(girar, k * 25);
      });
    },
  };
})();

// Qué dice el tablero: en la ruta, la parada actual; abajo, la sección donde vas
let zona = "inicio";
let paradaNombre = "Guatemala";
function iniciarTablero() {
  const nombres = { paquetes: "Paquetes", beneficios: "Beneficios", opiniones: "Opiniones", cotiza: "Cotiza" };
  const observador = new IntersectionObserver(
    (entradas) => {
      for (const e of entradas) {
        if (!e.isIntersecting) continue;
        zona = e.target.id;
        tablero.poner(zona === "inicio" ? paradaNombre : nombres[zona] ?? "");
      }
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  ["inicio", ...Object.keys(nombres)].forEach((id) => {
    const s = document.getElementById(id);
    if (s) observador.observe(s);
  });
  tablero.poner(paradaNombre);
}

// La ruta: parada 0 es Guatemala (la portada) y luego un destino por parada
function iniciarRuta(globo) {
  const seccion = document.querySelector(".ruta");
  const paradas = [...(seccion?.querySelectorAll(".parada") ?? [])];
  const lista = seccion?.querySelector(".itinerario__paradas");
  const destinos = paradas
    .filter((p) => p.dataset.lat)
    .map((p) => ({ nombre: p.dataset.parada ?? "", lat: Number(p.dataset.lat), lon: Number(p.dataset.lon) }));
  if (!seccion || paradas.length < 2 || !lista) return destinos;

  // Botones del itinerario: uno por parada
  const botones = paradas.map((p, i) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = p.dataset.parada ?? `Parada ${i + 1}`;
    b.setAttribute("aria-label", i === 0 ? "Volver a Guatemala" : `Volar a ${b.textContent}`);
    li.append(b);
    lista.append(li);
    return b;
  });

  if (sinMovimiento) {
    // Sin animación: las tarjetas van una debajo de otra y el globo muestra todas las rutas
    lista.closest(".itinerario")?.remove();
    seccion.classList.add("ruta--quieta");
    globo.fijar(destinos.length);
    return destinos;
  }

  seccion.classList.add("ruta--viva");
  const itinerario = seccion.querySelector(".itinerario");
  const n = paradas.length - 1; // destinos
  const ajustarAlto = () => seccion.style.setProperty("height", `${(PORTADA + n + 1) * innerHeight}px`);
  ajustarAlto();
  addEventListener("resize", ajustarAlto);

  const tramo = () => (seccion.offsetHeight - innerHeight) / (PORTADA + n);
  // Cada botón lleva al momento en que el avión ya llegó a ese destino
  const irA = (i, comportamiento = "smooth") =>
    scrollTo({ top: seccion.offsetTop + tramo() * (i === 0 ? 0 : PORTADA + i - 1 + VUELO + 0.02), behavior: comportamiento });
  botones.forEach((b, i) => b.addEventListener("click", () => irA(i)));
  // Con teclado: si el foco entra a una tarjeta que no se ve, se avanza hasta ella
  paradas.forEach((p, i) => p.addEventListener("focusin", () => irA(i, "instant")));

  let actual = -1;
  let enPantalla = true;
  new IntersectionObserver(([e]) => {
    enPantalla = e.isIntersecting;
    actualizar();
  }).observe(seccion);

  let pendiente = false;
  function actualizar() {
    pendiente = false;
    const x = Math.min(Math.max((scrollY - seccion.offsetTop) / tramo(), 0), PORTADA + n);
    // Primero la portada; luego un tramo por destino: el avión vuela y después se queda en el destino
    const y = x - PORTADA;
    const i = Math.min(Math.max(Math.floor(y), 0), n - 1);
    const destino = y < 0 ? -1 : i;
    globo.fijar(y, enPantalla);
    // Al terminar el recorrido la barra de destinos se desvanece (no se cruza con el logo al subir)
    itinerario?.classList.toggle("fin", scrollY > seccion.offsetTop + seccion.offsetHeight - innerHeight * 1.02);

    const parada = destino < 0 ? 0 : i + 1;
    if (parada !== actual) {
      actual = parada;
      paradaNombre = paradas[parada].dataset.parada ?? "";
      if (zona === "inicio") tablero.poner(paradaNombre);
      paradas.forEach((p, k) => {
        p.classList.toggle("actual", k === parada);
        p.classList.toggle("pasada", k < parada);
        p.toggleAttribute("inert", k !== parada); // las tarjetas ocultas no reciben clics ni foco
      });
      botones.forEach((b, k) => b.setAttribute("aria-current", String(k === parada)));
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
  return destinos;
}

// Aterrizaje: al bajar, el sol sube y las nubes se abren (una variable CSS de 0 a 1)
function iniciarAterrizaje() {
  const banda = document.querySelector(".aterrizaje");
  if (!banda || sinMovimiento) return;
  let pendiente = false;
  const pintar = () => {
    pendiente = false;
    const r = banda.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const avance = Math.min(Math.max((innerHeight - r.top) / (innerHeight + r.height), 0), 1);
    banda.style.setProperty("--subida", avance.toFixed(3));
  };
  addEventListener("scroll", () => {
    if (!pendiente) {
      pendiente = true;
      requestAnimationFrame(pintar);
    }
  }, { passive: true });
  pintar();
}

// Pase de abordar: el código del destino cambia al elegirlo, y los botones "Cotizar" de cada destino lo dejan elegido
function iniciarCotizacion() {
  const form = document.getElementById("formulario-cotiza");
  const aviso = document.getElementById("aviso-demo");
  const destino = form?.elements.namedItem("destino");
  const codigo = document.querySelector(".pase__codigo--destino");
  const ciudad = document.querySelector(".pase__ciudad--destino");
  if (!form || !(destino instanceof HTMLSelectElement)) return;

  const pintar = () => {
    const op = destino.selectedOptions[0];
    if (codigo) codigo.textContent = op?.dataset.codigo ?? "???";
    if (ciudad) ciudad.textContent = op?.value ? op.value : "Elige tu destino";
  };
  destino.addEventListener("change", pintar);
  pintar();

  document.querySelectorAll("[data-cotizar]").forEach((a) =>
    a.addEventListener("click", () => {
      destino.value = a.getAttribute("data-cotizar") ?? "";
      pintar();
    })
  );

  if (!aviso || typeof aviso.showModal !== "function") return;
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
    pintar();
    aviso.showModal();
  });
}

async function cargarGlobo(globo, destinos) {
  const canvas = document.querySelector(".ruta__lienzo");
  const ahorro = navigator.connection && navigator.connection.saveData;
  if (!canvas || ahorro || !soportaWebGL()) return;
  try {
    const { iniciarGlobo } = await import("./globo.js?v=c8fbbf5c4a");
    const escena = await iniciarGlobo(canvas, { origen: ORIGEN, destinos, sinMovimiento, parteVuelo: VUELO });
    globo.fijar = escena.fijar;
    if (sinMovimiento) escena.fijar(destinos.length);
    document.querySelector(".ruta")?.classList.add("ruta--globo");
    dispatchEvent(new Event("scroll"));
  } catch (error) {
    // Sin 3D la página sigue funcionando: se ven las tarjetas sobre el cielo estrellado
    console.warn("Globo 3D no disponible:", error);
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
