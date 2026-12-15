// Camino Chapín · página de tours: filtra las postales por tipo de viaje

document.addEventListener("DOMContentLoaded", () => {
  const botones = [...document.querySelectorAll("[data-filtro]")];
  const postales = [...document.querySelectorAll(".postal")];
  const conteo = document.querySelector(".conteo");
  const filtrar = (tipo) => {
    let visibles = 0;
    postales.forEach((p) => {
      const ver = tipo === "todos" || (p.getAttribute("data-tipos") ?? "").split(" ").includes(tipo);
      p.hidden = !ver;
      if (ver) visibles++;
    });
    botones.forEach((b) => b.setAttribute("aria-pressed", String(b.getAttribute("data-filtro") === tipo)));
    if (conteo) conteo.textContent = `${visibles} ${visibles === 1 ? "tour" : "tours"}`;
  };
  botones.forEach((b) => b.addEventListener("click", () => filtrar(b.getAttribute("data-filtro") ?? "todos")));
  filtrar("todos");
});
