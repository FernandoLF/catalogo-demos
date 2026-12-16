// Asistente de Brío: entiende lo que escribes y responde con lo que sabe del gimnasio y de tu plan.
// En la demo las respuestas salen de los datos de la página; en un sitio real, de una IA entrenada con la info del negocio.
// Las preguntas rápidas son el «chatbot de preguntas frecuentes» (regalo de la casa).

const MAPA = "https://www.google.com/maps/dir/?api=1&destination=Zona+10+Ciudad+de+Guatemala";

const TEXTOS = {
  es: {
    boton: "Pregúntale a Brío",
    titulo: "Asistente de Brío",
    nota: "Demo: responde con lo que sabe de Brío. En tu sitio, con IA.",
    cerrar: "Cerrar el asistente",
    escribe: "Escribe tu pregunta…",
    enviar: "Enviar",
    hola: "¡Hola! 👋 Soy el asistente de Brío. Pregúntame lo que quieras o toca una pregunta.",
    rapidas: ["💰 ¿Cuánto cuesta?", "🕐 Horarios", "📍 ¿Dónde están?", "🙋 Nunca he entrenado", "🎁 Semana gratis"],
    plan: "Armar mi plan",
    llegar: "📍 Cómo llegar",
    recorrido: "Verla en el recorrido 3D",
  },
  en: {
    boton: "Ask Brío",
    titulo: "Brío assistant",
    nota: "Demo: answers with what it knows about Brío. On your site, with AI.",
    cerrar: "Close the assistant",
    escribe: "Type your question…",
    enviar: "Send",
    hola: "Hi! 👋 I'm Brío's assistant. Ask me anything or tap a question.",
    rapidas: ["💰 How much is it?", "🕐 Opening hours", "📍 Where are you?", "🙋 I've never trained", "🎁 Free week"],
    plan: "Build my plan",
    llegar: "📍 Get directions",
    recorrido: "See it in the 3D tour",
  },
};

const sinTildes = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

// Qué quiso preguntar: la primera intención que coincide
const INTENCIONES = [
  ["gratis", /gratis|prueba|free|trial/],
  ["precio", /precio|cuesta|cuanto|cobran|mensualidad|tarifa|pago|price|cost|how much|fee|pay/],
  ["clase:fuerza", /fuerza|pesas|barra|strength|weight|lift/],
  ["clase:funcional", /funcional|functional|circuito|circuit|crossfit|hiit/],
  ["clase:boxeo", /box/],
  ["clase:yoga", /yoga|movilidad|estira|mobility|stretch/],
  ["coach", /coach|entrenador|instructor|trainer|profe/],
  ["ubicacion", /donde|ubica|direccion|llegar|mapa|zona|where|address|locat|direction|map/],
  ["parqueo", /parque|estaciona|parking|park/],
  ["llevar", /llevar|ropa|toalla|ducha|locker|bring|wear|shower|towel/],
  ["principiante", /principiante|nunca|primera vez|empez|miedo|nuev|beginner|never|first time|new to|start/],
  ["recomendar", /recomienda|conviene|cual clase|que clase|mejor para|recommend|which class|best for|suggest/],
  ["horario", /horario|hora|abren|cierran|abierto|schedule|hours|open|close|time/],
  ["inscribir", /inscrib|apartar|reserv|unirme|sign up|join|book|register|enrol/],
  ["gracias", /gracias|thank/],
  ["saludo", /hola|buenas|hello|\bhi\b|hey/],
];

// Respuestas: d trae el idioma, tu meta, tu plan y los datos de las clases
function responder(intencion, d) {
  const es = d.idioma() === "es";
  const p = d.plan();
  const tuya = d.claseDeMeta();
  const c = (k) => d.clase(k);
  const ir = (texto, href) => ({ texto, href });
  const T = TEXTOS[d.idioma()];
  if (intencion.startsWith("clase:")) {
    const k = intencion.slice(6);
    const x = c(k);
    const extra = k === tuya
      ? (es ? ` Es la que más le suma a tu meta: ${d.metaNombre().toLowerCase()}.` : ` It's the one that helps your goal the most: ${d.metaNombre().toLowerCase()}.`)
      : "";
    return { texto: es ? `${x.nombre}: ${x.horario}, con coach ${x.coach}.${extra}` : `${x.nombre}: ${x.horario}, with coach ${x.coach}.${extra}`, accion: ir(T.recorrido, "#recorre"), zona: k };
  }
  const x = c(tuya);
  switch (intencion) {
    case "gratis":
      return { texto: es ? "La primera semana es gratis y sin compromiso: si no te gusta, no pagas nada. Solo apartas tu lugar con tu nombre y tu WhatsApp." : "Your first week is free, no strings attached: if you don't like it, you pay nothing. Just save your spot with your name and WhatsApp.", accion: ir(T.plan, "#plan") };
    case "precio": {
      const base = es ? "Depende de cuántos días vengas: 1 o 2 días, Q250; 3 días, Q350; 4 o más, Q450 al mes." : "It depends on how many days you come: 1 or 2 days, Q250; 3 days, Q350; 4 or more, Q450 a month.";
      const tuyo = p.veces ? (es ? ` Con tu plan de ahora (${p.veces} ${p.veces === 1 ? "día" : "días"}) te sale en Q${p.precio}.` : ` With your current plan (${p.veces} ${p.veces === 1 ? "day" : "days"}) it's Q${p.precio}.`) : "";
      return { texto: base + tuyo + (es ? " Y la primera semana es gratis." : " And the first week is free."), accion: ir(T.plan, "#plan") };
    }
    case "coach":
      return { texto: es ? "Andrea da fuerza y funcional, Marvin da boxeo y Lucía, yoga y movilidad. Los tres te corrigen la técnica desde el primer día." : "Andrea teaches strength and functional, Marvin teaches boxing and Lucía, yoga and mobility. All three fix your technique from day one." };
    case "ubicacion":
      return { texto: es ? "Estamos en la zona 10 de la Ciudad de Guatemala, con parqueo para socios." : "We're in Zona 10, Guatemala City, with parking for members.", accion: ir(T.llegar, MAPA) };
    case "parqueo":
      return { texto: es ? "Sí: hay parqueo gratis para socios mientras entrenas." : "Yes: members park for free while they train.", accion: ir(T.llegar, MAPA) };
    case "llevar":
      return { texto: es ? "Ropa cómoda, tenis, una toalla y tu botella de agua. Tenemos lockers y duchas." : "Comfortable clothes, sneakers, a towel and your water bottle. We have lockers and showers." };
    case "principiante":
      return { texto: es ? `¡Es el mejor momento para empezar! La primera semana tu coach te enseña la técnica sin prisa y ajusta los pesos a ti. Para tu meta (${d.metaNombre().toLowerCase()}) te recomiendo ${x.nombre}: ${x.horario}.` : `It's the best time to start! In your first week your coach teaches you the technique with no rush and adjusts the weights to you. For your goal (${d.metaNombre().toLowerCase()}) I recommend ${x.nombre}: ${x.horario}.`, accion: ir(T.plan, "#plan") };
    case "recomendar":
      return { texto: es ? `Para ${d.metaNombre().toLowerCase()}: ${x.nombre} (${x.horario}), con coach ${x.coach}. Súmale yoga una vez por semana para recuperarte.` : `For ${d.metaNombre().toLowerCase()}: ${x.nombre} (${x.horario}), with coach ${x.coach}. Add yoga once a week to recover.`, accion: ir(T.plan, "#plan") };
    case "horario":
      return { texto: es ? "Abrimos de lunes a viernes de 5:30 a 21:00, los sábados de 7:00 a 13:00 y los domingos de 7:00 a 11:00. Entre semana hay clases a las 6:00, 12:00 y 19:00." : "We're open Monday to Friday 5:30–21:00, Saturdays 7:00–13:00 and Sundays 7:00–11:00. On weekdays there are classes at 6:00, 12:00 and 19:00." };
    case "inscribir":
      return { texto: es ? "Arma tu plan aquí abajo: eliges tus días y tu horario, y apartas tu semana gratis en 1 minuto." : "Build your plan right below: pick your days and your time, and save your free week in 1 minute.", accion: ir(T.plan, "#plan") };
    case "gracias":
      return { texto: es ? "¡Con gusto! Aquí estoy si tienes otra pregunta 💪" : "You're welcome! I'm here if you have another question 💪" };
    case "saludo":
      return { texto: es ? "¡Hola! Pregúntame por precios, horarios, clases o cómo llegar." : "Hi! Ask me about prices, hours, classes or how to get here." };
    default:
      return { texto: es ? "Esa todavía no me la sé 🙈 Pregúntame por precios, horarios, clases o cómo llegar, o escríbele a un coach por WhatsApp." : "I don't know that one yet 🙈 Ask me about prices, hours, classes or how to get here, or message a coach on WhatsApp." };
  }
}

const RAPIDA_INTENCION = ["precio", "horario", "ubicacion", "principiante", "gratis"];

const crear = (tag, clase, texto) => {
  const el = document.createElement(tag);
  if (clase) el.className = clase;
  if (texto != null) el.textContent = texto;
  return el;
};

export function crearAsistente(d, { quieto = false, alZona } = {}) {
  const boton = crear("button", "asistente-boton");
  boton.type = "button";
  boton.setAttribute("aria-expanded", "false");
  boton.setAttribute("aria-controls", "asistente");
  const botonTexto = crear("span", "asistente-boton__texto");
  boton.append(crear("span", "asistente-boton__icono", "💬"), botonTexto);

  const panel = crear("section", "asistente");
  panel.id = "asistente";
  panel.hidden = true;
  panel.setAttribute("aria-labelledby", "asistente-titulo");
  const cabeza = crear("header", "asistente__cabeza");
  const avatar = crear("span", "asistente__avatar", "♥");
  avatar.setAttribute("aria-hidden", "true");
  const titulos = crear("div");
  const titulo = crear("h2", "asistente__titulo");
  titulo.id = "asistente-titulo";
  const nota = crear("p", "asistente__nota");
  titulos.append(titulo, nota);
  const cerrar = crear("button", "asistente__cerrar", "×");
  cerrar.type = "button";
  cabeza.append(avatar, titulos, cerrar);

  const log = crear("div", "asistente__log");
  log.setAttribute("role", "log");
  log.setAttribute("aria-live", "polite");
  const rapidas = crear("div", "asistente__rapidas");
  const form = crear("form", "asistente__form");
  const campo = crear("input", "asistente__campo");
  campo.type = "text";
  campo.name = "pregunta";
  campo.autocomplete = "off";
  campo.maxLength = 200;
  const etiqueta = crear("label", "sr-only");
  etiqueta.htmlFor = "asistente-campo";
  campo.id = "asistente-campo";
  const enviar = crear("button", "asistente__enviar", "➤");
  enviar.type = "submit";
  form.append(etiqueta, campo, enviar);
  panel.append(cabeza, log, rapidas, form);
  document.body.append(boton, panel);

  let saludado = false, ocupado = false;

  const mensaje = (quien, texto, accion) => {
    const m = crear("div", `msg msg--${quien}`);
    m.append(crear("p", null, texto));
    if (accion) {
      const a = crear("a", "msg__accion", accion.texto + " →");
      a.href = accion.href;
      if (accion.href.startsWith("http")) { a.target = "_blank"; a.rel = "noopener"; }
      else a.addEventListener("click", () => { if (matchMedia("(max-width: 700px)").matches) cambiar(false); });
      m.append(a);
    }
    log.append(m);
    log.scrollTop = log.scrollHeight;
    return m;
  };

  const preguntar = (texto, intencionFija) => {
    const limpio = texto.trim();
    if (!limpio || ocupado) return;
    ocupado = true;
    mensaje("tu", limpio);
    const norm = sinTildes(limpio);
    const intencion = intencionFija ?? INTENCIONES.find(([, re]) => re.test(norm))?.[0] ?? "otra";
    const escribiendo = crear("div", "msg msg--bot msg--escribiendo");
    escribiendo.append(crear("span"), crear("span"), crear("span"));
    escribiendo.setAttribute("aria-label", d.idioma() === "es" ? "Escribiendo" : "Typing");
    log.append(escribiendo);
    log.scrollTop = log.scrollHeight;
    window.setTimeout(() => {
      escribiendo.remove();
      const r = responder(intencion, d);
      mensaje("bot", r.texto, r.accion);
      if (r.zona) alZona?.(r.zona);
      ocupado = false;
    }, quieto ? 150 : 650 + Math.min(900, limpio.length * 18));
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    preguntar(campo.value);
    campo.value = "";
  });

  function textos() {
    const T = TEXTOS[d.idioma()];
    botonTexto.textContent = T.boton;
    boton.setAttribute("aria-label", T.boton);
    titulo.textContent = T.titulo;
    nota.textContent = T.nota;
    cerrar.setAttribute("aria-label", T.cerrar);
    campo.placeholder = T.escribe;
    etiqueta.textContent = T.escribe;
    enviar.setAttribute("aria-label", T.enviar);
    rapidas.replaceChildren(...T.rapidas.map((txt, i) => {
      const b = crear("button", "asistente__rapida", txt);
      b.type = "button";
      b.addEventListener("click", () => preguntar(txt.replace(/^\S+\s/, ""), RAPIDA_INTENCION[i]));
      return b;
    }));
  }

  function cambiar(si) {
    panel.hidden = !si;
    boton.setAttribute("aria-expanded", String(si));
    document.body.classList.toggle("con-asistente", si);
    if (si) {
      document.dispatchEvent(new CustomEvent("brio:panel", { detail: "asistente" }));
      if (!saludado) { saludado = true; mensaje("bot", TEXTOS[d.idioma()].hola); }
      if (!matchMedia("(max-width: 700px)").matches) campo.focus();
    } else boton.focus();
  }

  boton.addEventListener("click", () => cambiar(panel.hidden));
  cerrar.addEventListener("click", () => cambiar(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden && !document.querySelector("dialog[open]")) cambiar(false); });
  document.addEventListener("brio:panel", (e) => {
    if (e instanceof CustomEvent && e.detail !== "asistente" && !panel.hidden && matchMedia("(max-width: 700px)").matches) cambiar(false);
  });
  textos();
  return { idioma: textos, abrir: () => cambiar(true) };
}
