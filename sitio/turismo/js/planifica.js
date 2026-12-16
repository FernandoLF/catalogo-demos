// Camino Chapín · arma tu viaje: la ruta sugerida se arma sola con los días y los gustos

// Días y precio por persona de cada tour (los mismos de la página de tours)
const PARADAS = [
  { id: "antigua", nombre: "Antigua Guatemala", icono: "⛪", dias: 2, precio: 1450, gustos: ["cultura", "aventura"] },
  { id: "atitlan", nombre: "Lago de Atitlán", icono: "🌋", dias: 3, precio: 2300, gustos: ["naturaleza", "cultura"] },
  { id: "chichicastenango", nombre: "Chichicastenango", icono: "🧺", dias: 1, precio: 650, gustos: ["cultura"] },
  { id: "semuc", nombre: "Semuc Champey", icono: "💧", dias: 3, precio: 2600, gustos: ["aventura", "naturaleza"] },
  { id: "tikal", nombre: "Tikal", icono: "🛕", dias: 2, precio: 3900, gustos: ["cultura", "naturaleza"] },
  { id: "livingston", nombre: "Livingston", icono: "🌴", dias: 3, precio: 2800, gustos: ["playa", "cultura"] },
];
const quetzales = new Intl.NumberFormat("es-GT", { style: "currency", currency: "GTQ", maximumFractionDigits: 0 });

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("form-viaje");
  const ruta = document.querySelector(".sugerida__ruta");
  const total = document.querySelector(".sugerida__total");
  const valor = document.querySelector(".dias__valor");
  if (!(form instanceof HTMLFormElement) || !ruta || !total) return;
  const dias = form.elements.namedItem("dias");
  const tour = form.elements.namedItem("tour");
  if (!(dias instanceof HTMLInputElement) || !(tour instanceof HTMLSelectElement)) return;

  // Si vienes de un tour ("Reservar este tour"), ya queda elegido
  const pedido = new URLSearchParams(location.search).get("tour");
  if (pedido && PARADAS.some((p) => p.id === pedido)) tour.value = pedido;

  function armar() {
    const disponibles = Number(dias.value);
    if (valor) valor.textContent = `${disponibles} días`;
    const gustos = [...form.querySelectorAll("input[name='gustos[]']:checked")].map((c) => (c instanceof HTMLInputElement ? c.value : ""));
    // Primero el tour que pediste; luego las paradas que más coinciden con tus gustos
    const puntaje = (p) => (p.id === tour.value ? 100 : 0) + p.gustos.filter((g) => gustos.includes(g)).length;
    const candidatas = [...PARADAS].sort((a, b) => puntaje(b) - puntaje(a));
    const elegidas = [];
    let usados = 0;
    for (const p of candidatas) {
      if (gustos.length && puntaje(p) === 0 && elegidas.length > 0) continue;
      if (usados + p.dias <= disponibles) {
        elegidas.push(p);
        usados += p.dias;
      }
    }
    // En el orden del camino, para no ir y venir
    elegidas.sort((a, b) => PARADAS.indexOf(a) - PARADAS.indexOf(b));

    ruta.replaceChildren();
    let dia = 1;
    for (const p of elegidas) {
      const li = document.createElement("li");
      const icono = document.createElement("span");
      icono.className = "sugerida__icono";
      icono.setAttribute("aria-hidden", "true");
      icono.textContent = p.icono;
      const texto = document.createElement("span");
      const cuando = document.createElement("small");
      cuando.textContent = p.dias === 1 ? `Día ${dia}` : `Días ${dia} a ${dia + p.dias - 1}`;
      const nombre = document.createElement("b");
      nombre.textContent = p.nombre;
      texto.append(cuando, nombre);
      li.append(icono, texto);
      ruta.append(li);
      dia += p.dias;
    }
    const libres = disponibles - usados;
    if (libres > 0) {
      const li = document.createElement("li");
      li.className = "sugerida__libre";
      li.textContent = `+ ${libres} ${libres === 1 ? "día libre" : "días libres"} para descansar o repetir tu favorito`;
      ruta.append(li);
    }
    if (elegidas.length === 0) {
      const li = document.createElement("li");
      li.className = "sugerida__libre";
      li.textContent = "Con tan pocos días te armamos un tour de un día: Chichicastenango o Antigua.";
      ruta.append(li);
    }
    const suma = elegidas.reduce((s, p) => s + p.precio, 0);
    total.textContent = suma ? `Desde ${quetzales.format(suma)} por persona` : "";
  }
  form.addEventListener("input", armar);
  form.addEventListener("change", armar);
  armar();
});
