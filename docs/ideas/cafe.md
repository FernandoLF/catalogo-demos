# Cerro Alto · tienda de café en 3 niveles

Tercer comparador del catálogo (`#niveles`), después de Brío y Altiplano. Café de altura de Guatemala:
6 regiones (Huehuetenango, San Marcos, Atitlán, Antigua, Cobán y Nuevo Oriente).

## La idea que comparten los 3: la bolsa kraft dibujada con CSS
No hay fotos: cada bolsa es HTML + CSS (papel kraft, etiqueta del color de su región y una ventanita con los
granos). El color del grano cambia con el tueste y lo lleno, con el tamaño (`js/bolsa.js`).

| Nivel | Qué tiene |
|---|---|
| Landing | Un café estrella (Huehuetenango), su finca, sus sabores y un pedido que se arma para WhatsApp |
| Tienda en línea | 5 páginas (Inicio, Tienda, Café, Suscripción, Nosotros); filtros por tueste y sabor; canasta que se guarda en el navegador; pedido con confirmación y fecha de entrega |
| ★ Premium | 1) cerros en capas que se abren al bajar, con niebla y cerezas en 3 profundidades; 2) mapa del cafetal: tocas la región, la ruta va de la finca al tostador y su bolsa aparece; 3) «tu café ideal»: 4 preguntas que arman la rueda de sabores; 4) «arma tu bolsa»: tueste, molienda, tamaño y giro con el dedo |

## Precios de ejemplo (aprobados por Fernando)
Bolsa de 340 g a Q75 y de 1 lb a Q135; suscripción mensual con 10 % menos; envío gratis desde Q250 (si no, Q25).

## Pendiente
- Base de datos (Supabase): pedidos, inventario y suscripciones. Por ahora la canasta vive en `localStorage`.
- Si Fernando quiere fotos reales de las bolsas o de la finca, hacer los prompts en `docs/prompts/cafe.md`.
- En el selector del catálogo, el Premium de la tienda dice «a la medida»: falta que Fernando defina su precio.
