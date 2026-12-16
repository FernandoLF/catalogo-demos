// Modo receta: muestra qué «ingredientes» de KaFeIA lleva este sitio y cuánto cuesta cada uno.
// Nombres y precios iguales al juego «Prepara tu café» de KaFeIA (servicios.html#prepara).
// Brío Premium lleva TODO: los 8 ingredientes, los 4 regalos de la casa y los postres.
// Se abre con el botón «Ver la receta» o llegando con ?receta en la dirección. Va siempre en español:
// es la capa de KaFeIA para quien quiere un sitio, no parte del gimnasio.

const RECETA = {
  base: { nombre: "Sitio web", precio: 4500 },
  ingredientes: [
    { icono: "✨", nombre: "Animación y partículas", precio: 1500, estrella: true, donde: ".semanas__fijo", que: "Tu silueta se forma con el scroll" },
    { icono: "🎧", nombre: "Sonido ambiente 3D", precio: 1000, estrella: true, donde: ".pulso", que: "Latido y respiración alrededor tuyo", lado: "abajo" },
    { icono: "🧊", nombre: "Escena en 3D", precio: 2500, estrella: true, donde: ".recorre__escena", que: "Recorre el gimnasio y gíralo con el dedo" },
    { icono: "🎮", nombre: "Experiencia interactiva", precio: 2000, estrella: true, donde: ".metas", que: "Eliges tu meta y toda la página cambia" },
    { icono: "🤖", nombre: "Asistente con IA", precio: 1500, donde: ".asistente-boton", que: "Responde precios, horarios y te recomienda clase", lado: "arriba" },
    { icono: "📅", nombre: "Reservas o citas", precio: 1200, donde: ".plan__cuerpo", que: "Arma tu plan y aparta tu lugar" },
    { icono: "🌎", nombre: "Segundo idioma", precio: 800, donde: ".idioma", que: "Toda la página en inglés con un toque", lado: "abajo" },
    { icono: "✍️", nombre: "Textos por nosotros", precio: 600, donde: ".portada__lema", que: "Frases que hacen sentir, no que describen" },
  ],
  // Regalos de la casa: con 6 ingredientes o más se llevan los 4
  regalos: [
    { icono: "📍", nombre: "Tu negocio en Google Maps", donde: ".recorre__llegar", que: "Perfil de Google y botón «Cómo llegar»" },
    { icono: "💬", nombre: "Chatbot de preguntas frecuentes", que: "Las preguntas rápidas dentro del asistente" },
    { icono: "📊", nombre: "Estadísticas de tus visitas", que: "Cuánta gente entra y de dónde llega, cada mes" },
    { icono: "🎁", nombre: "1 mes de cambios gratis", que: "Textos, fotos y precios, sin costo" },
  ],
  postres: [
    { icono: "🧁", nombre: "Diseño de logo", precio: 800, donde: ".marca", que: "La marca BRÍO" },
    { icono: "🍫", nombre: "Kit para redes sociales", precio: 600, que: "La imagen que se ve al compartir el link" },
    { icono: "🍪", nombre: "Dominio y hosting por 1 año", precio: 900, que: "brio.com.gt en línea todo el año" },
    { icono: "🍰", nombre: "Mantenimiento mensual", precio: 300, mensual: true, que: "Cambios, copias de seguridad y revisión" },
  ],
  tazaLlena: 16000,
  cafe: "https://fernandolf.github.io/kafeia/servicios.html#prepara",
};

const q = (n) => "Q" + n.toLocaleString("en-US");
const crear = (tag, clase, texto) => {
  const el = document.createElement(tag);
  if (clase) el.className = clase;
  if (texto != null) el.textContent = texto;
  return el;
};

export function crearReceta({ quieto = false } = {}) {
  const boton = crear("button", "receta-boton");
  boton.type = "button";
  boton.setAttribute("aria-expanded", "false");
  boton.setAttribute("aria-controls", "receta");
  boton.append(crear("span", "receta-boton__icono", "🧾"), crear("span", "receta-boton__texto", "Ver la receta"));

  const panel = crear("section", "receta");
  panel.id = "receta";
  panel.hidden = true;
  panel.setAttribute("aria-labelledby", "receta-titulo");
  document.body.append(boton, panel);

  const unico = RECETA.base.precio
    + RECETA.ingredientes.reduce((s, i) => s + i.precio, 0)
    + RECETA.postres.filter((p) => !p.mensual).reduce((s, p) => s + p.precio, 0);
  const mensual = RECETA.postres.filter((p) => p.mensual).reduce((s, p) => s + p.precio, 0);
  const marcas = []; // las partes de la página que se pueden señalar
  let armado = false;
  let monto = null;

  // Una fila de la receta; si la parte está en la página, la fila es un botón que te lleva a ella
  function fila(item, precioTexto) {
    const li = crear("li", "receta__fila");
    const nombre = crear("span", "receta__nombre", item.icono + " " + item.nombre);
    if (item.estrella) nombre.append(crear("span", "receta__estrella", " ★"));
    const n = item.donde ? marcas.push(item) - 1 : -1;
    const cuerpo = crear(n >= 0 ? "button" : "div", "receta__ir");
    if (n >= 0) {
      cuerpo.type = "button";
      cuerpo.addEventListener("click", () => mostrar(n));
    } else cuerpo.classList.add("receta__ir--fijo");
    cuerpo.append(nombre, crear("small", null, item.que));
    li.append(cuerpo, crear("b", null, precioTexto));
    return li;
  }

  function armar() {
    armado = true;
    // Encabezado: título, total y botón para ver el detalle (en el teléfono)
    const cabeza = crear("div", "receta__cabeza");
    const titulo = crear("h2", "receta__titulo", "🧾 La receta de Brío");
    titulo.id = "receta-titulo";
    const cifra = crear("p", "receta__total");
    monto = crear("b", null, q(0));
    cifra.append(crear("small", null, "Este sitio cuesta "), monto, crear("small", null, `+ ${q(mensual)} al mes`));
    const desplegar = crear("button", "receta__desplegar", "Ver la receta completa ▴");
    desplegar.type = "button";
    desplegar.addEventListener("click", () => panel.classList.remove("receta--compacta"));
    cabeza.append(titulo, cifra, desplegar);

    const llena = crear("p", "receta__llena", "☕ ¡Taza llena! Este sitio lleva todos los ingredientes.");

    const lista = crear("ul", "receta__lista");
    const filaBase = crear("li", "receta__fila receta__fila--base");
    filaBase.append(crear("span", null, "☕ Base: " + RECETA.base.nombre), crear("b", null, q(RECETA.base.precio)));
    lista.append(filaBase, ...RECETA.ingredientes.map((i) => fila(i, q(i.precio))));

    const regalos = crear("div", "receta__grupo");
    regalos.append(crear("p", "receta__sub", `🎁 Regalos de la casa: por llevar ${RECETA.ingredientes.length} ingredientes, los 4`));
    const ulR = crear("ul", "receta__lista");
    ulR.append(...RECETA.regalos.map((r) => fila(r, "Gratis")));
    regalos.append(ulR);

    const postres = crear("div", "receta__grupo");
    postres.append(crear("p", "receta__sub", "🍰 Con su postre"));
    const ulP = crear("ul", "receta__lista");
    ulP.append(...RECETA.postres.map((p) => fila(p, p.mensual ? `${q(p.precio)}/mes` : q(p.precio))));
    postres.append(ulP);

    const pie = crear("div", "receta__pie");
    const cafe = crear("a", "receta__cafe", "☕ Prepara el tuyo en KaFeIA →");
    cafe.href = RECETA.cafe;
    cafe.target = "_blank";
    cafe.rel = "noopener";
    pie.append(cafe);

    panel.append(cabeza, ...(unico >= RECETA.tazaLlena ? [llena] : []), lista, regalos, postres,
      crear("p", "receta__nota", "Precio de referencia en quetzales: pago único, más el mantenimiento mensual. Cada sitio se cotiza a su medida."), pie);

    // Una etiqueta sobre cada parte de la página
    marcas.forEach((item) => {
      const donde = document.querySelector(item.donde);
      item.el = donde;
      if (!donde) return;
      if (getComputedStyle(donde).position === "static") donde.classList.add("receta-ancla");
      const et = crear("span", "receta-etiqueta" + (item.lado ? " receta-etiqueta--" + item.lado : ""));
      et.setAttribute("aria-hidden", "true");
      const precio = item.precio != null ? q(item.precio) : "🎁 Regalo";
      et.append(crear("span", null, item.icono + " " + item.nombre + (item.estrella ? " ★" : "")), crear("b", null, precio));
      donde.append(et);
      donde.classList.add("receta-marco");
    });
  }

  function contar() {
    if (!monto) return;
    if (quieto) { monto.textContent = q(unico); return; }
    const t0 = performance.now();
    const paso = (t) => {
      const k = Math.min(1, (t - t0) / 1100);
      monto.textContent = q(Math.round(unico * (1 - Math.pow(1 - k, 3)) / 50) * 50);
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }

  function mostrar(n) {
    const el = marcas[n]?.el;
    if (!el) return;
    // En el teléfono el panel taparía la parte: se encoge a una barra con el total
    if (matchMedia("(max-width: 700px)").matches) panel.classList.add("receta--compacta");
    if (!el.closest(".arriba") && getComputedStyle(el).position !== "fixed") el.scrollIntoView({ behavior: quieto ? "auto" : "smooth", block: "center" });
    el.classList.remove("receta-marco--brilla");
    void el.offsetWidth;
    el.classList.add("receta-marco--brilla");
  }

  function cambiar(si) {
    if (si && !armado) armar();
    panel.hidden = !si;
    panel.classList.remove("receta--compacta");
    document.body.classList.toggle("en-receta", si);
    boton.setAttribute("aria-expanded", String(si));
    boton.querySelector(".receta-boton__texto").textContent = si ? "Ocultar receta" : "Ver la receta";
    if (si) {
      document.dispatchEvent(new CustomEvent("brio:panel", { detail: "receta" }));
      contar();
    } else boton.focus();
  }

  boton.addEventListener("click", () => cambiar(panel.hidden));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden && !document.querySelector("dialog[open]")) cambiar(false); });
  document.addEventListener("brio:panel", (e) => {
    if (e instanceof CustomEvent && e.detail !== "receta" && !panel.hidden && matchMedia("(max-width: 700px)").matches) cambiar(false);
  });
  if (new URLSearchParams(location.search).has("receta")) cambiar(true);
  return { abrir: () => cambiar(true), cerrar: () => cambiar(false) };
}
