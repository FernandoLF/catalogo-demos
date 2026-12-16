// Cerro Alto · los 6 cafés, precios y opciones. Lo comparten la landing, el sitio web y el Premium.
// Precios de ejemplo: bolsa de 340 g a Q75 y de 1 lb a Q135; suscripción mensual con 10 % menos;
// envío gratis desde Q250 (si no, Q25).

export const TAMANOS = [
  { id: "340", nombre: "340 g", detalle: "12 oz · unas 25 tazas", precio: 75, lleno: 0.62 },
  { id: "lb", nombre: "1 libra", detalle: "454 g · unas 34 tazas", precio: 135, lleno: 0.86 },
];

export const MOLIENDAS = [
  { id: "grano", nombre: "En grano", detalle: "Lo mueles tú, dura más fresco", puntos: 1 },
  { id: "prensa", nombre: "Prensa francesa", detalle: "Gruesa", puntos: 2 },
  { id: "goteo", nombre: "Cafetera de goteo", detalle: "Media", puntos: 3 },
  { id: "espresso", nombre: "Espresso", detalle: "Fina", puntos: 4 },
];

// Del más claro al más oscuro; el color es el del grano tostado
export const TUESTES = [
  { nombre: "Claro", color: "#b0743d" },
  { nombre: "Medio claro", color: "#8e5530" },
  { nombre: "Medio", color: "#6b3d22" },
  { nombre: "Medio oscuro", color: "#4c2a18" },
  { nombre: "Oscuro", color: "#301a10" },
];

export const SABORES = [
  { id: "dulzor", nombre: "Dulzor" },
  { id: "acidez", nombre: "Acidez" },
  { id: "cuerpo", nombre: "Cuerpo" },
  { id: "frutal", nombre: "Frutal" },
  { id: "chocolate", nombre: "Chocolate" },
];

export const SUSCRIPCION = 0.1;
export const ENVIO_GRATIS = 250;
export const ENVIO = 25;

/** @typedef {{ id: string, region: string, finca: string, altura: string, tueste: number,
 *   notas: string[], iconos: string[], historia: string, perfil: Record<string, number>,
 *   mapa: [number, number] }} Cafe */

/** @type {Cafe[]} */
export const CAFES = [
  {
    id: "huehuetenango",
    region: "Huehuetenango",
    finca: "Finca La Cumbre",
    altura: "1,900 m",
    tueste: 1,
    notas: ["Frutos rojos", "Jazmín", "Panela"],
    iconos: ["🍒", "🌼", "🍯"],
    historia: "Crece en las laderas de los Cuchumatanes, donde el viento seco de México no deja llegar la helada. Doña Ester lo cosecha grano por grano.",
    perfil: { dulzor: 4, acidez: 5, cuerpo: 3, frutal: 5, chocolate: 2 },
    mapa: [102, 280],
  },
  {
    id: "san-marcos",
    region: "San Marcos",
    finca: "Finca Tajumulco",
    altura: "1,700 m",
    tueste: 2,
    notas: ["Ciruela", "Cacao", "Canela"],
    iconos: ["🫐", "🍫", "🌰"],
    historia: "Al pie del volcán más alto de Centroamérica. Llueve mucho, y eso le da un sabor intenso, como de fruta madura.",
    perfil: { dulzor: 3, acidez: 4, cuerpo: 4, frutal: 4, chocolate: 3 },
    mapa: [70, 316],
  },
  {
    id: "atitlan",
    region: "Atitlán",
    finca: "Finca Tres Volcanes",
    altura: "1,600 m",
    tueste: 2,
    notas: ["Naranja", "Chocolate amargo", "Nuez"],
    iconos: ["🍊", "🍫", "🥜"],
    historia: "Sembrado junto al lago, entre tres volcanes. La brisa de la tarde lo madura despacio y lo vuelve brillante.",
    perfil: { dulzor: 3, acidez: 4, cuerpo: 3, frutal: 3, chocolate: 4 },
    mapa: [130, 342],
  },
  {
    id: "antigua",
    region: "Antigua",
    finca: "Finca El Portal",
    altura: "1,550 m",
    tueste: 3,
    notas: ["Chocolate", "Caramelo", "Humo suave"],
    iconos: ["🍫", "🍮", "🔥"],
    historia: "Tierra volcánica del Agua, el Fuego y el Acatenango. Es el café más clásico de Guatemala: dulce y redondo.",
    perfil: { dulzor: 5, acidez: 2, cuerpo: 4, frutal: 2, chocolate: 5 },
    mapa: [173, 356],
  },
  {
    id: "coban",
    region: "Cobán",
    finca: "Finca Chipi Chipi",
    altura: "1,400 m",
    tueste: 1,
    notas: ["Uva", "Miel", "Hierbabuena"],
    iconos: ["🍇", "🍯", "🌿"],
    historia: "En las nubes de Alta Verapaz llueve casi todo el año. El grano crece lento, a la sombra, y sale suave y floral.",
    perfil: { dulzor: 4, acidez: 3, cuerpo: 2, frutal: 4, chocolate: 2 },
    mapa: [208, 265],
  },
  {
    id: "oriente",
    region: "Nuevo Oriente",
    finca: "Finca Ipala",
    altura: "1,350 m",
    tueste: 4,
    notas: ["Chocolate con leche", "Avellana", "Cuerpo redondo"],
    iconos: ["🍫", "🌰", "☕"],
    historia: "Volcanes viejos y tierra de lava al oriente del país. Es fuerte y con mucho cuerpo: perfecto para espresso o con leche.",
    perfil: { dulzor: 3, acidez: 2, cuerpo: 5, frutal: 1, chocolate: 5 },
    mapa: [267, 347],
  },
];

export const buscarCafe = (id) => CAFES.find((c) => c.id === id) ?? CAFES[0];
export const buscarTamano = (id) => TAMANOS.find((t) => t.id === id) ?? TAMANOS[0];
export const buscarMolienda = (id) => MOLIENDAS.find((m) => m.id === id) ?? MOLIENDAS[0];
export const nombreTueste = (n) => TUESTES[Math.max(0, Math.min(4, Math.round(n)))].nombre;
export const colorTueste = (n) => TUESTES[Math.max(0, Math.min(4, Math.round(n)))].color;

/** Precio de una bolsa con sus opciones (la suscripción descuenta el 10 %). */
export function precioBolsa(tamano, suscrito) {
  const base = buscarTamano(tamano).precio;
  return suscrito ? Math.round(base * (1 - SUSCRIPCION)) : base;
}

export const quetzales = (n) => "Q" + Math.round(n).toLocaleString("en-US");
