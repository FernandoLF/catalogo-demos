# Catálogo de demos · KaFeIA

Landing pages, sitios web y tiendas en línea de **negocios ficticios** para mostrarle a los clientes lo que podemos construir.
Cada demo tiene su propio diseño (nunca una plantilla) y todas firman «Diseñado y programado por KaFeIA».

## Las demos

| Demo | Negocio | Nivel | Lo que la hace distinta |
|---|---|---|---|
| [Acuario Azulmar](sitio/acuario/) | Acuario | Landing page | Pecera en 3D: peces que nadan y sueltan burbujas |
| [Clínica Sonrisa Viva](sitio/clinica/) | Clínica dental | Landing page | Recorres la clínica sala por sala y ves cómo se repara un diente en 3D |
| [Rumbo Quetzal](sitio/agencia/) | Agencia de viajes | Landing page | Globo terráqueo en 3D: el avión vuela de Guatemala a cada destino |
| [Camino Chapín](sitio/turismo/) | Turismo en Guatemala | Sitio web | Del mapa al camino: recorres Guatemala en 3D, parada por parada |
| [Casa Bruma](sitio/spa/) | Spa y retiro | Sitio web | Respiras con la página, tocas el lago y eliges tu aroma |
| [Brío](sitio/gimnasio/) | Gimnasio | **3 niveles** | «Tu yo del futuro», recorrido 3D del gimnasio, asistente y versión en inglés |
| [Altiplano](sitio/altiplano/) | Agencia de viajes | **3 niveles** | La foto dentro de las letras: entras a Guatemala por la «T» |
| [Cerro Alto](sitio/cafe/) | Tienda de café | **3 niveles** | Mapa del cafetal, quiz «tu café ideal» y bolsa que armas y giras en 3D |

### El mismo negocio en 3 niveles
En la portada del catálogo (`#niveles`) el cliente elige un negocio (Brío, Altiplano o Cerro Alto) y compara:

| Nivel | Precio | Qué incluye |
|---|---|---|
| Landing | Q2,500 | 1 página, 1 acción (inscribirse, cotizar, pedir) |
| Sitio web | Q4,500 | Hasta 5 páginas |
| Tienda en línea | Q8,000 | 5 páginas con catálogo, canasta y pedido |
| ★ Premium | Q7,500+ | La experiencia: 3D, scroll que recorre un lugar, partículas, sonido |

Cada nivel deja ver un poco del siguiente, para que den ganas de subir.

### Pendientes
- **Cerro Alto:** conectar Supabase (pedidos, inventario, suscripciones). Hoy la canasta se guarda en el navegador.
- **Precio del Premium de tienda:** en el comparador dice «a la medida».
- **Cloudflare Pages:** crear la cuenta para publicar `catalogo-demos.pages.dev`.

## Cómo está hecho

```
  TALLER (Python)                         LO QUE SE PUBLICA
  ┌──────────────────────────┐            ┌──────────────────────────┐
  │ generadores/  arma las   │  genera →  │ sitio/  HTML + CSS + JS  │
  │   páginas de cada nivel  │            │ • sin servidor           │
  │ scripts/      versiones, │  revisa →  │ • sin frameworks         │
  │   seguridad y SEO        │            │ • desde un CDN           │
  └──────────────────────────┘            └──────────────────────────┘
```

- **Los sitios no corren Python:** son archivos listos, rápidos y casi sin nada que atacar.
- **Generadores (`generadores/`):** escriben una sola vez lo que se repite (menú, canasta, pie) y arman todas las páginas
  de una demo. Sirven también como punto de partida para un cliente real.
- **Versiones (`scripts/versionar.py`):** cada CSS y JS lleva `?v=<huella>`, también en los `import` entre módulos,
  para que ningún navegador muestre un diseño viejo guardado.

## Ramas y despliegue automático

```
feature/*  --PR-->  develop  --PR-->  qa  --PR-->  main
                      │                │             │
                      ▼                ▼             ▼
        develop.catalogo-demos   qa.catalogo-demos   catalogo-demos.pages.dev
               .pages.dev          .pages.dev          (producción)
```

- **Cloudflare Pages** publica cada rama sola al hacer merge; no hay servidor que mantener.
- **CI** (`.github/workflows/ci.yml`) en cada PR:
  - Flujo de ramas: `main` solo recibe de `qa`, y `qa` solo de `develop`.
  - Seguridad y SEO de cada página (`scripts/revisar_sitio.py`) y versiones al día (`versionar.py --revisar`).
  - HTML válido, enlaces rotos y secretos subidos por error.
- Las tres ramas están protegidas: solo se entra por PR con el CI en verde.

## Seguridad

- `sitio/_headers`: CSP estricta (solo código propio, sin scripts en línea), HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy` y `Permissions-Policy`.
- Sin librerías por CDN: Three.js va copiado en `sitio/vendor/`.
- Sin formularios que envíen datos a terceros, sin `innerHTML`, sin `eval`, sin `alert`.

## Probar en tu computadora

```bash
python scripts/servir.py          # http://127.0.0.1:5530/  (con las mismas cabeceras de seguridad)
python generadores/cafe.py        # vuelve a armar las páginas de una demo (altiplano, gimnasio, cafe)
python scripts/versionar.py       # pone las versiones ?v= (siempre después de generar o editar)
python scripts/revisar_sitio.py   # lo mismo que revisa el CI
npx html-validate "sitio/**/*.html"
```

## Estructura

```
sitio/            lo que se publica
  _headers        cabeceras de seguridad (Cloudflare Pages)
  index.html      portada del catálogo y comparador de niveles (#niveles)
  comun/          estilos e imágenes de la portada
  vendor/         librerías copiadas (Three.js)
  acuario/ …      una carpeta por demo: index.html, css/, js/, img/
  gimnasio/ altiplano/ cafe/   demos en 3 niveles: index.html (Premium), sitio/ y landing/
generadores/      arman las páginas de las demos en 3 niveles
docs/ideas/       la idea aprobada de cada demo
docs/prompts/     prompts para generar las imágenes de cada demo con IA
originales/       imágenes originales generadas (no se suben; se publican optimizadas en .webp)
scripts/          versiones, revisión del sitio y servidor local
```
