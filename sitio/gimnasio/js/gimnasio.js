// Brío · gimnasio, demo de KaFeIA. «Tu yo del futuro»: eliges qué quieres sentir, ves tu silueta
// formarse en 12 semanas con el scroll y terminas con tu plan y tu precio.
// La silueta, el polvo y el sonido se cargan aparte; si algo falla, la página sigue funcionando.

const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Lo que vas a sentir, por etapa (semanas 1-3, 4-6, 7-9 y 10-12)
const FRASES = {
  fuerza: ["Aprendes la técnica, sin prisa.", "Cargar las bolsas del súper ya no pesa.", "Alguien te pregunta qué estás haciendo.", "Te ves fuerte, y lo sabes."],
  energia: ["Te cuesta, pero vuelves.", "Subes las gradas sin parar a respirar.", "Llegas al viernes con ganas.", "Corres 5 km y sonríes al final."],
  peso: ["Tu cuerpo despierta.", "Duermes mejor y tienes menos antojos.", "Tu ropa te queda distinto.", "Te miras al espejo y te reconoces."],
  flexibilidad: ["Respiras y te estiras sin dolor.", "Te agachas sin que nada duela.", "Tu espalda te lo agradece.", "Tocas el piso con las palmas."],
};
// Cuánto crece cada anillo (fuerza, energía, constancia) según la meta
const ANILLOS = {
  fuerza: [0.92, 0.7, 0.85], energia: [0.6, 0.95, 0.85], peso: [0.65, 0.85, 0.9], flexibilidad: [0.5, 0.75, 0.88],
};
const META_NOMBRE = { fuerza: "Fuerza", energia: "Energía", peso: "Bajar de peso", flexibilidad: "Flexibilidad" };
const META_CLASE = { fuerza: "fuerza", energia: "funcional", peso: "boxeo", flexibilidad: "yoga" };
// El horario de cada clase: días (0 = domingo) y franja
const LV = [1, 2, 3, 4, 5];
const CLASES = {
  fuerza: { nombre: "Fuerza", coach: "Andrea", horas: [{ dias: [1, 3, 5], franja: "manana", texto: "6:00" }, { dias: [1, 3, 5], franja: "noche", texto: "19:00" }] },
  funcional: { nombre: "Funcional", coach: "Andrea", horas: [{ dias: LV, franja: "manana", texto: "6:00" }, { dias: LV, franja: "mediodia", texto: "12:00" }, { dias: LV, franja: "noche", texto: "19:00" }] },
  boxeo: { nombre: "Boxeo", coach: "Marvin", horas: [{ dias: [2, 4], franja: "noche", texto: "19:00" }, { dias: [6], franja: "manana", texto: "9:00" }] },
  yoga: { nombre: "Yoga y movilidad", coach: "Lucía", horas: [{ dias: [1, 3, 5], franja: "manana", texto: "6:00" }, { dias: [6, 0], franja: "manana", texto: "8:00" }] },
};
const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const CORTO = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const FRANJA = { manana: "Mañana", mediodia: "Mediodía", noche: "Noche" };

document.addEventListener("DOMContentLoaded", async () => {
  const estado = { meta: "fuerza", dias: new Set([1, 3, 5]), franja: "manana", ppm: 64 };
  const escena = { silueta: null, sonido: null };

  try {
    const { crearLatido } = await import("./latido.js?v=d2a627c05a");
    escena.sonido = crearLatido({ alGolpe: () => escena.silueta?.golpe() });
  } catch { /* sin sonido */ }

  iniciarEntrada(escena);
  iniciarPulso(escena);
  iniciarMetas(estado, escena);
  iniciarSemanas(estado, escena);
  iniciarLatidoVisual(estado, escena);
  iniciarPlan(estado);
  iniciarInscripcion(estado);
  iniciarGratis();
  iniciarEsqueletos();
  pintarMeta(estado);

  // Modo receta: qué ingredientes lleva este sitio y cuánto cuesta (se carga aparte)
  import("./receta.js?v=1fefb38c72").then(({ crearReceta }) => crearReceta({ quieto })).catch(() => { /* sin receta */ });

  try {
    const [{ crearSilueta, crearPolvo }, { SILUETAS }] = await Promise.all([import("./silueta.js?v=896dea1af5"), import("./siluetas.js?v=e6164b82bc")]);
    const lienzo = document.querySelector(".silueta");
    if (lienzo instanceof HTMLCanvasElement) {
      escena.silueta = crearSilueta(lienzo, SILUETAS, { quieto, meta: estado.meta });
      escena.silueta.latido(estado.ppm);
      window.dispatchEvent(new Event("scroll"));
    }
    const polvo = document.querySelector(".polvo");
    if (!quieto && polvo instanceof HTMLCanvasElement) crearPolvo(polvo);
  } catch { /* sin partículas: se ven las fotos y los textos */ }
});

// ---------- Entrada: tu corazón hoy ----------
function iniciarEntrada(escena) {
  const entrada = document.getElementById("entrada");
  if (!entrada) return;
  document.body.classList.add("cerrado");
  let abierta = false;
  const abrir = (conSonido) => {
    if (abierta) return;
    abierta = true;
    if (conSonido && escena.sonido?.encender()) marcarPulso(true);
    entrada.classList.add("abierta");
    document.body.classList.remove("cerrado");
    window.setTimeout(() => entrada.remove(), 1400);
  };
  entrada.querySelectorAll("[data-entrar]").forEach((b) =>
    b.addEventListener("click", () => abrir(b.getAttribute("data-entrar") === "sonido"))
  );
  // Si no elige, a los 9 segundos entra en silencio: nadie se queda atrapado en la puerta
  window.setTimeout(() => abrir(false), 9000);
}

// ---------- El botón del pulso enciende o apaga el sonido ----------
function marcarPulso(si) {
  const b = document.querySelector(".pulso");
  b?.setAttribute("aria-pressed", String(si));
  b?.setAttribute("aria-label", si ? "Silenciar el latido" : "Escuchar el latido");
}
function iniciarPulso(escena) {
  document.querySelector(".pulso")?.addEventListener("click", () => {
    if (!escena.sonido) return;
    if (escena.sonido.activo) { escena.sonido.apagar(); marcarPulso(false); }
    else if (escena.sonido.encender()) marcarPulso(true);
  });
}

// ---------- Metas ----------
function iniciarMetas(estado, escena) {
  const botones = document.querySelectorAll(".meta");
  botones.forEach((b) => b.addEventListener("click", () => {
    const m = b.getAttribute("data-meta");
    if (!m || m === estado.meta) return;
    estado.meta = m;
    botones.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
    document.body.dataset.meta = m;
    escena.silueta?.meta(m);
    escena.sonido?.meta(m);
    pintarMeta(estado);
    window.dispatchEvent(new Event("scroll")); // refresca frase y anillos
  }));
}

function pintarMeta(estado) {
  const tuya = META_CLASE[estado.meta];
  document.querySelectorAll(".clase").forEach((c) => c.classList.toggle("es-tuya", c.getAttribute("data-clase") === tuya));
  pintarPlan(estado);
}

// ---------- Tus 12 semanas: todo sale del avance del scroll dentro de la sección ----------
function iniciarSemanas(estado, escena) {
  const seccion = document.getElementById("semanas");
  if (!seccion) return;
  const numero = seccion.querySelector(".semanas__n");
  const frase = seccion.querySelector(".semanas__frase");
  const fondos = seccion.querySelectorAll(".semanas__fondo");
  const anillos = seccion.querySelectorAll(".anillo");
  let semana = 0, etapa = -1, metaFrase = "", fondo = 0, espera = 0;

  const medir = () => {
    const r = seccion.getBoundingClientRect();
    const recorrido = seccion.offsetHeight - innerHeight;
    const p = Math.max(0, Math.min(1, -r.top / recorrido));
    const antes = r.top > innerHeight * 0.5; // aún en la portada
    const despues = r.bottom < innerHeight * 0.5; // ya en clases o plan

    escena.silueta?.progreso(p);

    const s = Math.min(12, 1 + Math.floor(p * 12));
    if (s !== semana && numero) { semana = s; numero.textContent = String(s); }

    const e = Math.min(3, Math.floor((s - 1) / 3));
    if ((e !== etapa || metaFrase !== estado.meta) && frase) {
      etapa = e;
      metaFrase = estado.meta;
      clearTimeout(espera);
      frase.classList.add("cambiando");
      espera = window.setTimeout(() => { frase.textContent = FRASES[estado.meta][e]; frase.classList.remove("cambiando"); }, quieto ? 0 : 280);
    }

    const f = Math.min(fondos.length - 1, Math.floor(p * fondos.length));
    if (f !== fondo) { fondos[fondo]?.classList.remove("es-visible"); fondos[f]?.classList.add("es-visible"); fondo = f; }

    const pesos = ANILLOS[estado.meta];
    anillos.forEach((a, i) => {
      const v = Math.min(1, p / 0.92) * pesos[i];
      a.style.setProperty("--lleno", v.toFixed(3));
      const b = a.querySelector("b");
      if (b) b.textContent = `${Math.round(v * 100)}%`;
    });

    // El corazón: tranquilo al llegar, se acelera entrenando y en la semana 12 late fuerte y sereno
    const ajuste = { fuerza: 0, energia: 6, peso: 3, flexibilidad: -8 }[estado.meta];
    let ppm = 64, esfuerzo = 0.25;
    if (!antes && !despues) {
      const curva = Math.sin(Math.PI * Math.min(1, p / 0.86));
      ppm = 64 + 64 * curva + ajuste * curva;
      esfuerzo = 0.25 + 0.75 * curva;
    } else if (despues) { ppm = 68; esfuerzo = 0.45; }
    estado.ppm = Math.round(ppm);
    escena.sonido?.ritmo(estado.ppm, esfuerzo);
  };
  window.addEventListener("scroll", medir, { passive: true });
  window.addEventListener("resize", medir);
  medir();
}

// El ♥ de arriba y la silueta laten al ritmo, con o sin sonido
function iniciarLatidoVisual(estado, escena) {
  const cifra = document.querySelector(".pulso__ppm b");
  let mostrado = 0;
  const latir = () => {
    if (mostrado !== estado.ppm) {
      mostrado = estado.ppm;
      if (cifra) cifra.textContent = String(mostrado);
      document.documentElement.style.setProperty("--latido", `${(60 / mostrado).toFixed(3)}s`);
      escena.silueta?.latido(mostrado);
    }
    if (!escena.sonido?.activo) escena.silueta?.golpe(); // con sonido, el golpe lo marca el audio
    window.setTimeout(latir, 60000 / estado.ppm);
  };
  latir();
}

// ---------- Tu plan ----------
function iniciarPlan(estado) {
  document.querySelectorAll(".dia").forEach((b) => b.addEventListener("click", () => {
    const d = Number(b.getAttribute("data-dia"));
    if (estado.dias.has(d)) estado.dias.delete(d); else estado.dias.add(d);
    b.setAttribute("aria-pressed", String(estado.dias.has(d)));
    pintarPlan(estado);
  }));
  const horas = document.querySelectorAll(".hora");
  horas.forEach((b) => b.addEventListener("click", () => {
    estado.franja = b.getAttribute("data-hora") || "manana";
    horas.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
    pintarPlan(estado);
  }));
}

// Para un día: tu clase a tu hora; si no, tu clase a otra hora; si no, funcional o yoga (le suman a todas las metas)
function claseDelDia(meta, dia, franja) {
  const tuya = META_CLASE[meta];
  const intentos = [[tuya, true], [tuya, false], ["funcional", true], ["yoga", true], ["funcional", false], ["yoga", false]];
  for (const [c, mismaHora] of intentos) {
    const h = CLASES[c].horas.find((x) => x.dias.includes(dia) && (!mismaHora || x.franja === franja));
    if (h) return { clase: c, ...CLASES[c], hora: h.texto, alterna: c !== tuya || !mismaHora, otraHora: c === tuya && !mismaHora };
  }
  return null;
}

// Los días en orden de semana, empezando el lunes
const ordenSemana = (dias) => [...dias].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));

function armarPlan(estado) {
  const dias = ordenSemana(estado.dias);
  const filas = dias.map((d) => ({ dia: d, ...claseDelDia(estado.meta, d, estado.franja) }));
  const veces = dias.length;
  const precio = veces === 0 ? 0 : veces <= 2 ? 250 : veces === 3 ? 350 : 450;
  return { dias, filas, veces, precio };
}

function pintarPlan(estado) {
  const plan = armarPlan(estado);
  const lista = document.querySelector(".ficha__semana");
  const nombre = document.querySelector(".ficha__nombre");
  const precio = document.querySelector(".ficha__precio b");
  const veces = document.querySelector(".ficha__veces");
  const boton = document.querySelector(".ficha__empezar");
  if (nombre) nombre.textContent = META_NOMBRE[estado.meta];
  if (lista) {
    if (!plan.veces) {
      // Sin días elegidos: nunca una ficha vacía, se sugiere por dónde empezar
      const li = document.createElement("li");
      li.className = "vacio";
      li.textContent = "Elige al menos un día. Con dos por semana ya lo notas; con tres, lo notan los demás.";
      lista.replaceChildren(li);
    } else {
      lista.replaceChildren(...plan.filas.map((f) => {
        const li = document.createElement("li");
        if (f.alterna) li.className = "alterna";
        const b = document.createElement("b");
        b.textContent = CORTO[f.dia];
        const texto = document.createElement("span");
        if (f.clase) {
          texto.textContent = `${f.nombre} · ${f.hora} · Coach ${f.coach}`;
          if (f.alterna) {
            const nota = document.createElement("small");
            nota.textContent = f.otraHora
              ? `A esa hora no hay; te queda a las ${f.hora}.`
              : `Ese día no hay ${CLASES[META_CLASE[estado.meta]].nombre.toLowerCase()} a tu hora; esta clase también te suma.`;
            texto.append(nota);
          }
        } else {
          texto.textContent = "Ese día descansas: también es parte del plan.";
        }
        li.append(b, texto);
        return li;
      }));
    }
  }
  if (precio) precio.textContent = plan.precio ? `Q${plan.precio}` : "Q0";
  if (veces) veces.textContent = plan.veces ? `${plan.veces} ${plan.veces === 1 ? "vez" : "veces"} por semana` : "elige tus días";
  if (boton instanceof HTMLButtonElement) {
    boton.disabled = !plan.veces;
    boton.textContent = plan.veces ? `Empezar el ${DIAS[proximoDia(plan.dias)].toLowerCase()}` : "Elige tus días";
  }
}

// El primero de tus días que viene después de hoy
function proximoDia(dias) {
  const hoy = new Date().getDay();
  for (let i = 1; i <= 7; i++) { const d = (hoy + i) % 7; if (dias.includes(d)) return d; }
  return dias[0] ?? 1;
}
function fechaDe(dia) {
  const f = new Date();
  do { f.setDate(f.getDate() + 1); } while (f.getDay() !== dia);
  return f.toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" });
}

// ---------- Inscripción ----------
const AVISOS = {
  nombre: () => "Escribe tu nombre para que el coach sepa a quién recibir.",
  whatsapp: (c) => (c.validity.patternMismatch ? "Revisa tu número: son 8 dígitos (ej. 5555 1234)." : "Escribe tu WhatsApp: por ahí te confirmamos."),
};

function iniciarInscripcion(estado) {
  const dialogo = document.getElementById("inscripcion");
  const form = document.getElementById("form-inscripcion");
  const listo = dialogo?.querySelector(".listo");
  if (!(dialogo instanceof HTMLDialogElement) || !(form instanceof HTMLFormElement) || !listo) return;
  const campos = [...form.querySelectorAll("input[required]")];
  const enviar = form.querySelector(".inscripcion__enviar");
  const textoEnviar = form.querySelector(".inscripcion__texto");

  // Avisos al salir del campo; se quitan en vivo apenas se corrige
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

  document.querySelector(".ficha__empezar")?.addEventListener("click", () => {
    const plan = armarPlan(estado);
    if (!plan.veces) return;
    const resumen = form.querySelector(".inscripcion__resumen");
    if (resumen) resumen.textContent = `Plan ${META_NOMBRE[estado.meta]} · ${plan.dias.map((d) => CORTO[d]).join(", ")} · ${FRANJA[estado.franja]} · Q${plan.precio} al mes después de tu semana gratis.`;
    form.hidden = false;
    listo.hidden = true;
    dialogo.showModal();
    campos[0]?.focus();
  });
  dialogo.querySelectorAll("[data-cerrar]").forEach((b) => b.addEventListener("click", () => dialogo.close()));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const malos = campos.filter((c) => !revisar(c));
    if (malos.length) { malos[0].focus(); return; }
    enviar?.setAttribute("disabled", "");
    enviar?.classList.add("enviando");
    if (textoEnviar) textoEnviar.textContent = "Apartando tu lugar…";
    window.setTimeout(() => {
      enviar?.removeAttribute("disabled");
      enviar?.classList.remove("enviando");
      if (textoEnviar) textoEnviar.textContent = "Apartar mi lugar";
      confirmar(estado, form, listo);
    }, quieto ? 300 : 1300);
  });
}

// La confirmación repite tu plan con tus datos
function confirmar(estado, form, listo) {
  const datos = new FormData(form);
  const nombre = String(datos.get("nombre") ?? "").trim();
  const plan = armarPlan(estado);
  const primero = proximoDia(plan.dias);
  const fila = plan.filas.find((f) => f.dia === primero);
  const titulo = listo.querySelector(".listo__titulo");
  if (titulo) titulo.textContent = `¡${nombre ? nombre.split(" ")[0] + ", n" : "N"}os vemos el ${DIAS[primero].toLowerCase()}!`;
  const filas = [
    ["Tu primera clase", `${fechaDe(primero)}${fila?.hora ? ", " + fila.hora : ""}`],
    ["Clase", fila?.nombre ? `${fila.nombre} con ${fila.coach}` : META_NOMBRE[estado.meta]],
    ["Tu plan", `${plan.dias.map((d) => CORTO[d]).join(", ")} · Q${plan.precio} al mes`],
    ["Te escribimos a", String(datos.get("whatsapp") ?? "")],
  ];
  listo.querySelector(".listo__resumen")?.replaceChildren(...filas.flatMap(([k, v]) => {
    const dt = document.createElement("dt");
    dt.textContent = k;
    const dd = document.createElement("dd");
    dd.textContent = v;
    return [dt, dd];
  }));
  form.hidden = true;
  listo.hidden = false;
  listo.querySelector("button")?.focus();
}

// ---------- «Primera semana gratis» siempre a la mano: se esconde en la portada y en el plan ----------
function iniciarGratis() {
  const boton = document.querySelector(".gratis");
  const portada = document.getElementById("inicio");
  const plan = document.getElementById("plan");
  if (!boton || !portada || !plan || !("IntersectionObserver" in window)) return;
  const enVista = new Map();
  const io = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => enVista.set(e.target, e.isIntersecting));
    boton.classList.toggle("visible", !enVista.get(portada) && !enVista.get(plan));
  }, { threshold: 0.12 });
  io.observe(portada);
  io.observe(plan);
}

// ---------- Fotos: una silueta suave mientras cargan ----------
function iniciarEsqueletos() {
  for (const img of document.querySelectorAll(".foto, .semanas__fondo")) {
    if (!(img instanceof HTMLImageElement)) continue;
    const listo = () => img.classList.add("cargada");
    if (img.complete && img.naturalWidth) listo();
    else img.addEventListener("load", listo, { once: true });
  }
}
