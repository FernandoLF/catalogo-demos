// Casa Bruma · la página: respirar al entrar, elegir aroma, tocar piedras, vivir un día y escribir una carta.
// El lago (3D), las partículas y el sonido se cargan aparte; si algo falla, la página sigue funcionando.

const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

const AROMAS = {
  lavanda: {
    titulo: "Lavanda y flor de orquídea",
    texto: "Calma la mente y prepara el cuerpo para un sueño profundo. Pétalos lila cayendo, pajaritos al amanecer y gotas sobre el lago.",
  },
  bosque: {
    titulo: "Bosque nuboso después de la lluvia",
    texto: "Hojas mojadas, tierra fresca y aire limpio. Una lluvia tropical cae sobre el lago mientras cantan los pájaros.",
  },
  frutos: {
    titulo: "Naranja, lima y frambuesa",
    texto: "Dulce y despierto, para recargar energía. Gajos de fruta que caen despacio, destellos dorados y el trino alegre de los pájaros.",
  },
  eucalipto: {
    titulo: "Eucalipto y menta",
    texto: "Abre la respiración y despeja la cabeza. Hojas que giran al caer y vapor que sube y grillos al caer la tarde.",
  },
};

const RITUALES = [
  { nombre: "Masaje con piedras volcánicas", tiempo: "90 min", precio: "Q650", texto: "Piedras del lago, calientes, que recorren tu espalda y deshacen cada nudo. Terminas con aceite tibio de lavanda." },
  { nombre: "Temazcal maya", tiempo: "60 min", precio: "Q400", texto: "El baño de vapor de nuestros abuelos, con hierbas del huerto y una guía que te acompaña en cada ronda de calor." },
  { nombre: "Facial de lavanda y miel", tiempo: "50 min", precio: "Q450", texto: "Arcilla de lavanda, miel de la zona y rodillo de jade. Tu piel respira y tú también." },
  { nombre: "Baño de flores", tiempo: "45 min", precio: "Q380", texto: "Una tina de piedra con agua tibia de leche y pétalos frescos, a la luz de las velas." },
  { nombre: "Yoga en el muelle", tiempo: "60 min", precio: "Q150", texto: "Al amanecer, sobre el agua, con el sol saliendo entre los volcanes. Para todos los niveles." },
  { nombre: "Aromaterapia", tiempo: "40 min", precio: "Q300", texto: "Elegimos contigo los aceites del día: lavanda, eucalipto o cítricos, en un masaje suave de manos y cuello." },
];

document.addEventListener("DOMContentLoaded", async () => {
  const escena = { particulas: null, lago: null, sonido: null };

  // El sonido se prepara (sin sonar) para que la entrada lo pueda encender con el primer toque
  try {
    const { crearSonido } = await import("./sonido.js?v=b973b77c3d");
    escena.sonido = crearSonido();
  } catch { /* sin sonido */ }

  iniciarEntrada(escena);
  iniciarBotonSonido(escena);
  iniciarAromas(escena);
  iniciarRituales();
  iniciarDia();
  iniciarCarta(escena);
  iniciarMenu(escena);
  iniciarApariciones();
  iniciarReservar();
  iniciarEsqueletos();

  if (quieto) return;
  try {
    const { crearParticulas } = await import("./particulas.js?v=0063540e5a");
    escena.particulas = crearParticulas({
      fondo: document.querySelector(".capa--fondo"),
      medio: document.querySelector(".capa--medio"),
      frente: document.querySelector(".capa--frente"),
    });
  } catch { /* sin partículas */ }
  try {
    const { iniciarLago } = await import("./lago.js?v=f51714d9ec");
    const lienzo = document.getElementById("lago");
    const zona = document.querySelector(".portada");
    if (lienzo && zona) {
      escena.lago = iniciarLago(lienzo, { zona, alTocar: (f) => escena.sonido?.gota(f) });
      escena.lago?.lluvia(document.body.dataset.aroma === "bosque");
    }
  } catch { /* se queda la foto fija */ }
  iniciarDesvanecerLago(escena);
});

// ---------- Entrada: tres respiraciones ----------
function iniciarEntrada(escena) {
  const entrada = document.getElementById("entrada");
  const guia = entrada?.querySelector(".entrada__guia");
  if (!entrada || !guia) return;
  document.body.classList.add("spa--respirando");
  let abierta = false;

  const abrir = (conSonido) => {
    if (abierta) return;
    abierta = true;
    if (conSonido && escena.sonido?.encender()) marcarSonido(true);
    entrada.classList.add("abierta");
    document.body.classList.remove("spa--respirando");
    window.setTimeout(() => { entrada.hidden = true; }, 2600);
  };
  entrada.querySelectorAll("[data-entrar]").forEach((b) =>
    b.addEventListener("click", () => abrir(b.getAttribute("data-entrar") === "sonido"))
  );
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") abrir(false); });

  if (quieto) { guia.textContent = "Respira"; return; }
  // El ciclo dura 10 s como la animación de la esfera: inhala 4 s, exhala 6 s
  const inicio = performance.now();
  let fase = "inhala";
  let ciclos = 0;
  const cambiar = (texto) => {
    guia.classList.add("cambiando");
    window.setTimeout(() => { guia.textContent = texto; guia.classList.remove("cambiando"); }, 700);
  };
  const vigilar = () => {
    if (abierta) return;
    const t = ((performance.now() - inicio) / 1000) % 10;
    const ahora = t < 4 ? "inhala" : "exhala";
    if (ahora !== fase) {
      fase = ahora;
      if (ahora === "inhala") ciclos++;
      if (ciclos >= 3) { abrir(false); return; } // después de tres respiraciones se abre sola, en silencio
      cambiar(ahora === "inhala" ? "Inhala…" : "Exhala…");
    }
    requestAnimationFrame(vigilar);
  };
  requestAnimationFrame(vigilar);
}

// ---------- Botón de sonido ----------
function marcarSonido(si) {
  const b = document.querySelector(".sonido");
  if (!b) return;
  b.setAttribute("aria-pressed", String(si));
  b.setAttribute("aria-label", si ? "Silenciar sonido" : "Activar sonido");
}
function iniciarBotonSonido(escena) {
  const b = document.querySelector(".sonido");
  if (!b) return;
  if (!escena.sonido) { b.hidden = true; return; }
  b.addEventListener("click", () => {
    if (escena.sonido.activo) { escena.sonido.apagar(); marcarSonido(false); }
    else if (escena.sonido.encender()) marcarSonido(true);
  });
}

// ---------- Aromas ----------
function iniciarAromas(escena) {
  const frascos = [...document.querySelectorAll(".frasco")];
  const nota = document.querySelector(".aroma-nota");
  const titulo = nota?.querySelector(".aroma-nota__titulo");
  const texto = nota?.querySelector(".aroma-nota__texto");
  frascos.forEach((f) =>
    f.addEventListener("click", () => {
      const aroma = f.getAttribute("data-aroma") ?? "lavanda";
      if (document.body.dataset.aroma === aroma || !AROMAS[aroma]) return;
      document.body.dataset.aroma = aroma;
      frascos.forEach((x) => x.setAttribute("aria-pressed", String(x === f)));
      escena.particulas?.aroma(aroma);
      escena.sonido?.aroma(aroma);
      escena.lago?.lluvia(aroma === "bosque");
      if (nota && titulo && texto) {
        nota.classList.add("cambiando");
        window.setTimeout(() => {
          titulo.textContent = AROMAS[aroma].titulo;
          texto.textContent = AROMAS[aroma].texto;
          nota.classList.remove("cambiando");
        }, 600);
      }
    })
  );
}

// ---------- Rituales: tocar una piedra ----------
function iniciarRituales() {
  const piedras = [...document.querySelectorAll(".piedra-ritual")];
  const ficha = document.querySelector(".ritual");
  const fotos = [...document.querySelectorAll(".ritual__foto")];
  const nombre = ficha?.querySelector(".ritual__nombre");
  const tiempo = ficha?.querySelector(".ritual__tiempo");
  const precio = ficha?.querySelector(".ritual__precio");
  const texto = ficha?.querySelector(".ritual__texto");
  if (!ficha || !nombre || !tiempo || !precio || !texto) return;
  let espera = 0;
  piedras.forEach((p) =>
    p.addEventListener("click", () => {
      const i = Number(p.getAttribute("data-ritual"));
      const r = RITUALES[i];
      if (!r) return;
      piedras.forEach((x) => x.setAttribute("aria-pressed", String(x === p)));
      fotos.forEach((f, k) => f.classList.toggle("es-visible", k === i));
      ficha.classList.add("cambiando");
      clearTimeout(espera);
      espera = window.setTimeout(() => {
        nombre.textContent = r.nombre;
        tiempo.textContent = r.tiempo;
        precio.textContent = r.precio;
        texto.textContent = r.texto;
        ficha.classList.remove("cambiando");
      }, 500);
    })
  );
}

// ---------- Un día: el cielo cambia con el scroll ----------
const CIELOS = [
  // hora, tinte que multiplica la foto (rgb), fuerza del tinte, brillo, saturación, tono, sol visible
  [5.5, [70, 62, 140], 0.8, 0.6, 0.7, -10, 0],
  [6.6, [255, 196, 212], 0.35, 1.02, 0.95, -6, 1],
  [9, [196, 222, 255], 0.5, 1.2, 0.62, -18, 1],
  [13, [212, 232, 255], 0.55, 1.3, 0.55, -22, 1],
  [16, [255, 222, 196], 0.32, 1.12, 0.85, -4, 1],
  [18.4, [255, 255, 255], 0, 1, 1.08, 0, 0.4],
  [19.6, [92, 78, 170], 0.72, 0.72, 0.85, -8, 0],
  [21, [38, 38, 102], 0.88, 0.55, 0.7, -12, 0],
];
const mezclar = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function iniciarDia() {
  const seccion = document.querySelector(".dia");
  const cielo = seccion?.querySelector(".cielo");
  const hora = seccion?.querySelector(".dia__hora");
  const items = [...(seccion?.querySelectorAll(".horario li") ?? [])];
  const sol = seccion?.querySelector(".astro--sol");
  const luna = seccion?.querySelector(".astro--luna");
  if (!seccion || !cielo || !hora || !sol || !luna) return;
  let actual = 5.5, meta = 5.5, corriendo = false, previo = 0;
  const escenas = [...seccion.querySelectorAll(".escena")];
  const pie = seccion.querySelector(".escenas__pie");
  let escenaActual = 0, esperaPie = 0;

  const pintar = (h) => {
    let i = 0;
    while (i < CIELOS.length - 2 && h > CIELOS[i + 1][0]) i++;
    const c0 = CIELOS[i], c1 = CIELOS[i + 1];
    const k = Math.min(1, Math.max(0, (h - c0[0]) / (c1[0] - c0[0])));
    const entre = (j) => c0[j] + (c1[j] - c0[j]) * k;
    const tinte = mezclar(c0[1], c1[1], k);
    cielo.style.setProperty("--tinte", `${tinte[0]} ${tinte[1]} ${tinte[2]}`);
    cielo.style.setProperty("--tinte-a", entre(2).toFixed(3));
    cielo.style.setProperty("--brillo", entre(3).toFixed(3));
    cielo.style.setProperty("--sat", entre(4).toFixed(3));
    cielo.style.setProperty("--tono", `${entre(5).toFixed(1)}deg`);
    cielo.style.setProperty("--sol", entre(6).toFixed(3));
    const noche = Math.max(suave(18.8, 20, h), 1 - suave(5.5, 6.3, h));
    cielo.style.setProperty("--noche", noche.toFixed(3));
    // el sol hace un arco de 6:00 a 18:30; la luna sale después
    const w = cielo.clientWidth, al = cielo.clientHeight;
    const s = (h - 6) / 12.5;
    sol.style.setProperty("--x", `${(0.06 + 0.88 * s) * w}px`);
    sol.style.setProperty("--y", `${al * 0.64 - Math.sin(Math.PI * Math.min(1, Math.max(0, s))) * al * 0.5}px`);
    const m = Math.min(1, Math.max(0, (h - 18.6) / 3));
    luna.style.setProperty("--x", `${(0.9 - 0.25 * m) * w}px`);
    luna.style.setProperty("--y", `${al * 0.6 - m * al * 0.42}px`);
    cielo.style.setProperty("--luna-x", `${(0.9 - 0.25 * m) * 100}%`);
    const hh = Math.floor(h), mm = Math.floor((h - hh) * 4) * 15;
    hora.textContent = `${hh}:${String(mm).padStart(2, "0")}`;
    let activo = 0;
    items.forEach((li, k) => { if (h >= Number(li.getAttribute("data-hora")) - 0.5) activo = k; });
    items.forEach((li, k) => { li.classList.toggle("ahora", k === activo); li.classList.toggle("vecina", k === activo + 1); });
    if (activo !== escenaActual) {
      escenaActual = activo;
      escenas.forEach((img, k) => img.classList.toggle("es-visible", k === activo));
      if (pie) {
        pie.classList.add("cambiando");
        clearTimeout(esperaPie);
        esperaPie = window.setTimeout(() => { pie.textContent = items[activo]?.getAttribute("data-escena") ?? ""; pie.classList.remove("cambiando"); }, 500);
      }
    }
  };

  const animar = (t) => {
    const dt = Math.min(0.05, (t - previo) / 1000);
    previo = t;
    actual += (meta - actual) * (1 - Math.exp(-dt * 5)); // el tiempo corre suave, nunca a saltos
    pintar(actual);
    if (Math.abs(meta - actual) > 0.002) requestAnimationFrame(animar);
    else corriendo = false;
  };
  const medir = () => {
    const r = seccion.getBoundingClientRect();
    const recorrido = r.height - window.innerHeight;
    const p = recorrido > 0 ? Math.min(1, Math.max(0, -r.top / recorrido)) : 0;
    meta = 5.5 + p * 15.3;
    if (quieto) { actual = meta; pintar(actual); return; }
    if (!corriendo) { corriendo = true; previo = performance.now(); requestAnimationFrame(animar); }
  };
  window.addEventListener("scroll", medir, { passive: true });
  window.addEventListener("resize", medir);
  pintar(actual);
  medir();
}

// ---------- Reserva: la carta ----------
// Qué decir de cada campo cuando falta algo: en palabras de la carta, sin tecnicismos
const AVISOS = {
  nombre: () => "Escribe tu nombre para firmar la carta.",
  fecha: (c) => (c.validity.rangeUnderflow ? "Elige un día a partir de hoy." : "Elige el día de tu llegada."),
  correo: (c) => (c.validity.typeMismatch ? "Revisa tu correo: parece que le falta algo (ej. nombre@correo.com)." : "Escribe tu correo para poder responderte."),
};

function iniciarCarta(escena) {
  const carta = document.getElementById("carta");
  const aviso = document.getElementById("aviso-demo");
  const lista = document.getElementById("carta-avisos");
  if (!(carta instanceof HTMLFormElement)) return;
  const nombre = carta.querySelector("#c-nombre");
  const fecha = carta.querySelector("#c-fecha");
  const firma = carta.querySelector(".carta__nombre");
  const boton = carta.querySelector(".carta__enviar");
  const textoBoton = carta.querySelector(".carta__enviar-texto");
  const campos = [...carta.querySelectorAll("input[required]")];
  nombre?.addEventListener("input", () => { if (firma) firma.textContent = nombre.value.trim() || "…"; });

  // No se puede llegar ayer: la fecha empieza hoy
  if (fecha instanceof HTMLInputElement) {
    const hoy = new Date();
    hoy.setMinutes(hoy.getMinutes() - hoy.getTimezoneOffset());
    fecha.min = hoy.toISOString().slice(0, 10);
  }

  // Los avisos salen al terminar un campo (no mientras se escribe) y se van solos apenas se corrige
  const revisados = new Set();
  const pintarAvisos = () => {
    if (!lista) return;
    lista.replaceChildren(...campos.filter((c) => revisados.has(c) && !c.checkValidity()).map((c) => {
      const li = document.createElement("li");
      li.textContent = AVISOS[c.name]?.(c) ?? "Revisa este dato.";
      return li;
    }));
  };
  const revisar = (c) => {
    revisados.add(c);
    c.setAttribute("aria-invalid", String(!c.checkValidity()));
    pintarAvisos();
  };
  for (const c of campos) {
    c.addEventListener("blur", () => { if (c.value) revisar(c); });
    c.addEventListener("input", () => { if (revisados.has(c)) revisar(c); });
  }

  carta.addEventListener("submit", (e) => {
    e.preventDefault();
    campos.forEach(revisar);
    const primero = campos.find((c) => !c.checkValidity());
    if (primero) { primero.focus(); return; }

    // Mientras la linterna sube, el botón dice que la carta se está enviando
    boton?.setAttribute("disabled", "");
    boton?.classList.add("enviando");
    if (textoBoton) textoBoton.textContent = "Enviando tu carta…";
    carta.classList.remove("enviada");
    void carta.offsetWidth; // reinicia la animación de la linterna
    carta.classList.add("enviada");
    escena.sonido?.campana();
    window.setTimeout(() => {
      boton?.removeAttribute("disabled");
      boton?.classList.remove("enviando");
      if (textoBoton) textoBoton.textContent = "Enviar mi carta";
      if (aviso instanceof HTMLDialogElement && typeof aviso.showModal === "function") {
        resumirCarta(carta);
        aviso.showModal();
      }
    }, quieto ? 300 : 1800);
  });
}

// La confirmación repite lo que la persona pidió, con sus palabras
function resumirCarta(carta) {
  const datos = new FormData(carta);
  const nombre = String(datos.get("nombre") ?? "").trim();
  const titulo = document.getElementById("aviso-titulo");
  if (titulo) titulo.textContent = `🏮 ${nombre ? nombre + ", tu" : "Tu"} carta va en camino`;
  const dia = String(datos.get("fecha") ?? "");
  const fecha = dia ? new Date(`${dia}T12:00`).toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" }) : "";
  const filas = [
    ["Llegada", fecha],
    ["Personas", String(datos.get("personas") ?? "")],
    ["Ritual", String(datos.get("ritual") ?? "")],
    ["Te respondemos a", String(datos.get("correo") ?? "")],
  ];
  document.getElementById("aviso-resumen")?.replaceChildren(...filas.flatMap(([k, v]) => {
    const dt = document.createElement("dt");
    dt.textContent = k;
    const dd = document.createElement("dd");
    dd.textContent = v;
    return [dt, dd];
  }));
}

// ---------- Reservar siempre a la mano: aparece al bajar y se esconde en la portada y en la carta ----------
function iniciarReservar() {
  const boton = document.querySelector(".reservar");
  const portada = document.getElementById("inicio");
  const reserva = document.getElementById("reserva");
  if (!boton || !portada || !reserva || !("IntersectionObserver" in window)) return;
  const enVista = new Map();
  const io = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => enVista.set(e.target, e.isIntersecting));
    boton.classList.toggle("visible", !enVista.get(portada) && !enVista.get(reserva));
  }, { threshold: 0.15 });
  io.observe(portada);
  io.observe(reserva);
}

// ---------- Fotos: una silueta suave mientras cargan ----------
function iniciarEsqueletos() {
  for (const img of document.querySelectorAll(".ritual__foto, .escena")) {
    if (!(img instanceof HTMLImageElement)) continue;
    const listo = () => img.classList.add("cargada");
    if (img.complete && img.naturalWidth) listo();
    else img.addEventListener("load", listo, { once: true });
  }
}

// ---------- Menú: piedrita y hojas de loto ----------
function iniciarMenu(escena) {
  const piedra = document.querySelector(".piedrita");
  const loto = document.getElementById("menu-loto");
  if (!piedra || !(loto instanceof HTMLDialogElement) || typeof loto.showModal !== "function") return;
  let cerrando = 0;
  const abrir = () => {
    clearTimeout(cerrando);
    loto.showModal();
    piedra.setAttribute("aria-expanded", "true");
    escena.sonido?.gota(1);
    requestAnimationFrame(() => requestAnimationFrame(() => loto.classList.add("abierto")));
  };
  const cerrar = () => {
    if (!loto.open) return;
    loto.classList.remove("abierto");
    piedra.setAttribute("aria-expanded", "false");
    cerrando = window.setTimeout(() => loto.close(), quieto ? 0 : 900);
  };
  piedra.addEventListener("click", abrir);
  loto.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(); });
  loto.querySelector("form")?.addEventListener("submit", (e) => { e.preventDefault(); cerrar(); });
  loto.addEventListener("click", (e) => { if (e.target === loto || e.target === loto.querySelector(".loto__agua")) cerrar(); });
  loto.querySelectorAll(".hoja").forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      const destino = document.querySelector(a.getAttribute("href") ?? "");
      cerrar();
      window.setTimeout(() => destino?.scrollIntoView({ behavior: quieto ? "auto" : "smooth" }), quieto ? 0 : 500);
    })
  );
}

// ---------- El lago se desvanece al bajar y deja ver el fondo del aroma ----------
function iniciarDesvanecerLago(escena) {
  const escenario = document.querySelector(".escenario");
  if (!escenario) return;
  let visible = true;
  const medir = () => {
    const k = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.9)));
    const v = 1 - k * k * (3 - 2 * k);
    escenario.style.setProperty("--lago", v.toFixed(3));
    const ahora = v > 0.01;
    if (ahora !== visible) { visible = ahora; escena.lago?.visible(ahora); }
  };
  window.addEventListener("scroll", medir, { passive: true });
  medir();
}

// ---------- Las tarjetas de cristal aparecen despacio ----------
function iniciarApariciones() {
  const items = document.querySelectorAll(".cristal");
  if (!("IntersectionObserver" in window) || quieto) { items.forEach((el) => el.classList.add("visible")); return; }
  const io = new IntersectionObserver(
    (entradas) => entradas.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); } }),
    { threshold: 0.2 }
  );
  items.forEach((el) => io.observe(el));
}
