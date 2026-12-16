// Modo receta: muestra qué «ingredientes» de KaFeIA lleva este sitio y cuánto cuesta cada uno.
// Nombres y precios iguales al juego «Prepara tu café» de KaFeIA (servicios.html#prepara).
// Se abre con el botón «Ver la receta» o llegando con ?receta en la dirección.

const RECETA = {
  base: { nombre: "Sitio web", precio: 4500 },
  ingredientes: [
    { icono: "✨", nombre: "Animación y partículas", precio: 1500, estrella: true, donde: ".semanas__fijo", que: "Tu silueta se forma con el scroll" },
    { icono: "🎧", nombre: "Sonido ambiente 3D", precio: 1000, estrella: true, donde: ".pulso", que: "Latido y respiración alrededor tuyo", lado: "abajo" },
    { icono: "🎮", nombre: "Experiencia interactiva", precio: 2000, estrella: true, donde: ".metas", que: "Eliges tu meta y toda la página cambia" },
    { icono: "📅", nombre: "Reservas o citas", precio: 1200, donde: ".plan__cuerpo", que: "Arma tu plan y aparta tu lugar" },
    { icono: "✍️", nombre: "Textos por nosotros", precio: 600, donde: ".portada__lema", que: "Frases que hacen sentir, no que describen" },
  ],
  // Regalos de la casa según cuántos ingredientes lleva
  regalos: [
    { desde: 3, icono: "📍", nombre: "Tu negocio en Google Maps" },
    { desde: 4, icono: "💬", nombre: "Chatbot de preguntas frecuentes" },
    { desde: 5, icono: "📊", nombre: "Estadísticas de tus visitas" },
    { desde: 6, icono: "🎁", nombre: "1 mes de cambios gratis" },
  ],
  sumar: [
    { icono: "🤖", nombre: "Asistente con IA", precio: 1500 },
    { icono: "🌎", nombre: "Segundo idioma", precio: 800 },
    { icono: "🧊", nombre: "Escena en 3D", precio: 2500 },
  ],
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

  const total = RECETA.base.precio + RECETA.ingredientes.reduce((s, i) => s + i.precio, 0);
  const cuantos = RECETA.ingredientes.length;
  const etiquetas = [];
  let armado = false;

  function armar() {
    armado = true;
    // Encabezado: título, total y botón para ver el detalle
    const cabeza = crear("div", "receta__cabeza");
    const titulo = crear("h2", "receta__titulo", "🧾 La receta de Brío");
    titulo.id = "receta-titulo";
    const cifra = crear("p", "receta__total");
    const monto = crear("b", null, q(0));
    cifra.append(crear("small", null, "Este sitio cuesta "), monto);
    const desplegar = crear("button", "receta__desplegar", "Ver la receta completa ▴");
    desplegar.type = "button";
    desplegar.addEventListener("click", () => panel.classList.remove("receta--compacta"));
    cabeza.append(titulo, cifra, desplegar);

    const lista = crear("ul", "receta__lista");
    const filaBase = crear("li", "receta__fila receta__fila--base");
    filaBase.append(crear("span", null, "☕ Base: " + RECETA.base.nombre), crear("b", null, q(RECETA.base.precio)));
    lista.append(filaBase);
    RECETA.ingredientes.forEach((ing, n) => {
      const li = crear("li", "receta__fila");
      const ir = crear("button", "receta__ir");
      ir.type = "button";
      const nombre = crear("span", "receta__nombre", ing.icono + " " + ing.nombre);
      if (ing.estrella) nombre.append(crear("span", "receta__estrella", " ★"));
      ir.append(nombre, crear("small", null, ing.que));
      ir.addEventListener("click", () => mostrar(n));
      li.append(ir, crear("b", null, q(ing.precio)));
      lista.append(li);
    });

    const ganados = RECETA.regalos.filter((r) => r.desde <= cuantos);
    const proximo = RECETA.regalos.find((r) => r.desde > cuantos);
    const regalos = crear("div", "receta__regalos");
    regalos.append(crear("p", "receta__sub", `🎁 De regalo, por llevar ${cuantos} ingredientes`));
    const ul = crear("ul");
    ganados.forEach((r) => ul.append(crear("li", null, r.icono + " " + r.nombre)));
    regalos.append(ul);
    if (proximo) regalos.append(crear("p", "receta__pista", `Con 1 ingrediente más te llevas también: ${proximo.icono} ${proximo.nombre}`));

    const sumar = crear("div", "receta__sumar");
    sumar.append(crear("p", "receta__sub", "Le podrías sumar"));
    const ul2 = crear("ul");
    RECETA.sumar.forEach((s) => ul2.append(crear("li", null, `${s.icono} ${s.nombre} +${q(s.precio)}`)));
    sumar.append(ul2);

    const pie = crear("div", "receta__pie");
    const cafe = crear("a", "receta__cafe", "☕ Prepara el tuyo en KaFeIA →");
    cafe.href = RECETA.cafe;
    cafe.target = "_blank";
    cafe.rel = "noopener";
    pie.append(cafe);

    panel.append(cabeza, lista, regalos, sumar, crear("p", "receta__nota", "Precio de referencia en quetzales, pago único. Hosting y mantenimiento van aparte."), pie);

    // Una etiqueta sobre cada parte de la página
    RECETA.ingredientes.forEach((ing) => {
      const donde = document.querySelector(ing.donde);
      if (!donde) { etiquetas.push(null); return; }
      if (getComputedStyle(donde).position === "static") donde.classList.add("receta-ancla");
      const et = crear("span", "receta-etiqueta" + (ing.lado ? " receta-etiqueta--" + ing.lado : ""));
      et.setAttribute("aria-hidden", "true");
      et.append(crear("span", null, ing.icono + " " + ing.nombre + (ing.estrella ? " ★" : "")), crear("b", null, q(ing.precio)));
      donde.append(et);
      donde.classList.add("receta-marco");
      etiquetas.push({ donde, et });
    });
    return monto;
  }

  let monto = null;
  function contar() {
    if (!monto) return;
    if (quieto) { monto.textContent = q(total); return; }
    const t0 = performance.now();
    const paso = (t) => {
      const k = Math.min(1, (t - t0) / 900);
      monto.textContent = q(Math.round(total * (1 - Math.pow(1 - k, 3)) / 50) * 50);
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }

  function mostrar(n) {
    const e = etiquetas[n];
    if (!e) return;
    // En el teléfono el panel taparía la parte: se encoge a una barra con el total
    if (matchMedia("(max-width: 700px)").matches) panel.classList.add("receta--compacta");
    if (getComputedStyle(e.donde).position !== "fixed") e.donde.scrollIntoView({ behavior: quieto ? "auto" : "smooth", block: "center" });
    e.donde.classList.remove("receta-marco--brilla");
    void e.donde.offsetWidth;
    e.donde.classList.add("receta-marco--brilla");
  }

  function cambiar(si) {
    if (si && !armado) monto = armar();
    panel.hidden = !si;
    panel.classList.remove("receta--compacta");
    document.body.classList.toggle("en-receta", si);
    boton.setAttribute("aria-expanded", String(si));
    boton.querySelector(".receta-boton__texto").textContent = si ? "Ocultar receta" : "Ver la receta";
    if (si) contar();
    else boton.focus();
  }

  boton.addEventListener("click", () => cambiar(panel.hidden));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden && !document.querySelector("dialog[open]")) cambiar(false); });
  if (new URLSearchParams(location.search).has("receta")) cambiar(true);
  return { abrir: () => cambiar(true), cerrar: () => cambiar(false) };
}
