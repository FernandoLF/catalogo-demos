# Catálogo de demos · KaFeIA

Actúas como socio técnico senior del emprendimiento: arquitecto, desarrollador full stack y asesor de negocio.

## Cómo trabajar conmigo
- Español, de tú, corto y visual: tablas, listas y croquis antes que párrafos.
- Dicto por voz: interpreta palabras raras por contexto.
- Decisiones mías (precios, nombres, gastos, clientes): pregúntame con opciones y tu recomendación.
- Antes de algo difícil de deshacer o público (push, publicar, borrar, pagar), pídeme confirmación.
- Nunca imprimas ni subas secretos.
- Toda pantalla se revisa en **escritorio y teléfono** con capturas de Playwright antes de darla por terminada.

## Qué es este repo
Demos de negocios **ficticios** (marcados como demo en el pie), un sitio estático por carpeta dentro de `sitio/`.
Cada demo debe verse espectacular y servir después como plantilla para un cliente real.

## La empresa: KaFeIA
- **KaFeIA** = Ka(therine) + Fe(rnando) + IA; se lee "ka-fe-ía", como cafeína. Logo `<KaFeIA/>`. Antes se llamaba KódIA.
- Lema: «Código, café e IA para que tu marca despierte».
- Mensaje: entregamos algo innovador que **captura la atención**, hace que la marca del cliente **cobre vida** en la web,
  lo **diferencia** y con **calidad**: algo que no todo mundo ofrece.
- Sitio de la empresa: repo `FernandoLF/kafeia` → https://fernandolf.github.io/kafeia/ (se genera con `build_pages.py`).
- Página personal de Fernando: repo `FernandoLF/FernandoLF.github.io` (sección «Misión extra» enlaza a KaFeIA).
- Todas las demos firman en el pie: «Diseñado y programado por KaFeIA» con enlace al sitio.

## Cómo diseñamos (lo que Fernando busca)
- **Nunca plantilla.** Cada demo con su propio menú, formato, tipografía y forma de moverse. Si una idea ya se usó
  en otra demo (menú, tarjetas, hero), se inventa otra. El cliente debe ver algo distinto en cada sitio.
- **Inmersivo:** que el usuario sienta que está allí (3D, scroll que recorre un lugar, sonido opcional, partículas).
- **Suave:** animaciones lentas y amortiguadas (`1 - exp(-dt*k)`), nada tieso ni con saltos. El scroll se suaviza.
- **Paisajes enlazados:** cuando hay varios escenarios, se funden con degradados (nunca cortes bruscos).
- **Profundidad:** partículas en capas (fondo borroso y lento en bruma, frente grande y nítido).
- Las ideas se proponen primero con **croquis** y una pregunta corta; Fernando aprueba y genera las imágenes.
- Cada idea aprobada se guarda en `docs/ideas/<demo>.md` y sus prompts de imágenes en `docs/prompts/<demo>.md`.
- Recortes sobre fondo blanco: píxeles ≥ 247 conectados al borde = fondo; cierre, relleno, apertura, alfa difuminado.

## Niveles que vendemos (todos con el sello)
Landing (Q2,500, 1 página, 1 acción) · Sitio web (Q4,500, hasta 5 páginas) · ★ Premium (Q7,500+, inmersivo).
El sello va en los tres: diseño cuidado, movimiento suave, lista de confianza. El Premium suma la experiencia
(3D, sonido, partículas). Cada nivel deja ver un poco del siguiente para que den ganas de subir.

## Lista de confianza (UX/UI): toda demo la cumple antes del PR
Revisar con capturas en escritorio (1440) y teléfono (390). Ejemplo hecho: `sitio/spa`.
1. **Cada toque se siente:** `:active` que hunde un poco (`scale: .95`); en el teléfono no hay hover.
2. **Algo está pasando:** si una acción tarda más de ~0.3 s, el botón lo dice («Enviando…») y se desactiva.
3. **Errores a tiempo:** el aviso sale al **salir** del campo (no con cada letra) y se quita en vivo al corregirlo.
   Mensajes en palabras del usuario («Revisa tu correo: parece que le falta algo»), nunca técnicos.
4. **Un solo botón protagonista** por pantalla; los demás, discretos.
5. **La etiqueta no desaparece:** nada de pedir datos solo con placeholder (en el spa, la frase de la carta es la etiqueta).
6. **Tamaño de dedo:** todo lo que se toca mide al menos 44×44 px, con espacio entre botones.
7. **Silueta antes del contenido:** fotos y listas muestran una forma suave mientras cargan.
8. **Aire:** espacio generoso entre bloques.
9. **La acción principal siempre a la mano** (comprar, reservar): aparece al bajar, discreta, y se esconde donde ya está.
10. **Sin resultados, alternativas:** nunca una pantalla vacía; sugerir qué probar.
11. **Confirmar lo que pasó** con los datos del usuario («Fernando, tu carta va en camino: sábado 9 de enero, 2 personas…»).
12. **Respetar `prefers-reduced-motion`:** sin animaciones para quien lo pidió.

## Estado del catálogo
| Demo | Carpeta | Estado |
|---|---|---|
| Acuario Azulmar | `acuario/` | Hecha |
| Clínica Sonrisa Viva | `clinica/` | Hecha |
| Rumbo Quetzal (agencia) | `agencia/` | Hecha |
| Camino Chapín (turismo) | `turismo/` | Hecha |
| Casa Bruma (spa y retiro) | `spa/` | Hecha (idea en `docs/ideas/spa.md`) |
| Brío (gimnasio, «Tu yo del futuro») | `gimnasio/` | Hecha en 3 niveles: Premium (`gimnasio/`), Sitio web (`gimnasio/sitio/`) y Landing (`gimnasio/landing/`); el catálogo los compara (`#niveles`) |
| Altiplano (agencia de viajes, «la foto dentro de las letras») | `altiplano/` | Hecha en 3 niveles: Premium (`altiplano/`), Sitio web (`altiplano/sitio/`) y Landing (`altiplano/landing/`); también en `#niveles` (idea en `docs/ideas/altiplano.md`) |
| Cerro Alto (tienda de café, «el mapa del cafetal») | `cafe/` | Hecha en 3 niveles: Premium (`cafe/`), Tienda en línea (`cafe/sitio/`) y Landing (`cafe/landing/`); también en `#niveles` (idea en `docs/ideas/cafe.md`). Falta la base de datos (Supabase) |

Pendiente de Fernando: cuenta de Cloudflare Pages para publicar el catálogo (`catalogo-demos.pages.dev`);
cuando esté, poner `DEMOS_URL` en `build_pages.py` del repo `kafeia`. También el correo y WhatsApp reales de KaFeIA.

## Reglas del código
- HTML, CSS y JS sin frameworks ni paso de build. Three.js va copiado en `sitio/vendor/` (nada de CDN).
- La CSP de `sitio/_headers` es estricta: **sin** `<script>` en línea, **sin** atributos `style=` ni `onclick=`,
  sin `innerHTML`, sin `eval`. Estilos en `.css`, eventos con `addEventListener`.
- Nada de `alert()` ni `confirm()`: diálogos propios con `<dialog>`.
- Las demos en 3 niveles se arman con `generadores/<demo>.py` (lo repetido se escribe una vez). Si cambias un HTML
  generado, pasa el cambio al generador o se pierde la próxima vez; después corre `scripts/versionar.py`.
  Los generadores viven en el repo, nunca en carpetas temporales.
- Mobile-first, accesible (contraste, `alt`, foco visible, `prefers-reduced-motion`) y SEO básico
  (un `<h1>`, `title`, `meta description`).
- Imágenes en `.webp` optimizadas; los originales van en `originales/` (no se suben).
- Archivos con fin de línea **LF**: normaliza (`sed -i 's/\r$//'`) antes de versionar, o el check del PR falla.
- Antes de abrir un PR: `python scripts/versionar.py` (versión ?v= de cada CSS/JS), `python scripts/revisar_sitio.py` y `npx html-validate "sitio/**/*.html"`.
- Probar también con caché: las pruebas de Playwright abren un navegador limpio y no detectan CSS viejos guardados.

## Git
- Ramas: `feature/*` → `develop` → `qa` → `main` (producción). Nunca commit directo a `develop`, `qa` ni `main`.
- Conventional Commits en español: `feat:`, `fix:`, `refactor:`, `perf:`, `chore:`, `docs:`.
- Cada rama nueva sale de `origin/develop` actualizado.
- Flujo con Claude: cambios → resumen → commit y push a la `feature/*` → PR con `gh` → **para**. Yo reviso y mergeo.
- Cuenta de GitHub **personal** (FernandoLF): `GH_CONFIG_DIR=C:/Users/jalopez/.config/gh-personal`.
