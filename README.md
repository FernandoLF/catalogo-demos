# Catálogo de demos · KaFeIA

Landing pages, sitios web y tiendas en línea de **negocios ficticios** para mostrarle a los clientes lo que podemos construir.

| Demo | Tipo | Estado |
|---|---|---|
| [Acuario Azulmar](sitio/acuario/) | Landing page · pecera 3D | ✅ v1 |
| Clínica dental | Landing page | Próximamente |
| Agencia de viajes | Landing page | Próximamente |
| Turismo en Guatemala | Sitio web | Próximamente |
| Spa y retiro | Sitio web | Próximamente |
| Gimnasio y yoga | Sitio web | Próximamente |
| Café guatemalteco | Tienda en línea (Supabase) | Próximamente |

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
  - Seguridad y SEO de cada página (`scripts/revisar_sitio.py`).
  - HTML válido, enlaces rotos y secretos subidos por error.
- Las tres ramas están protegidas: solo se entra por PR con el CI en verde.

## Seguridad

- `sitio/_headers`: CSP estricta (solo código propio, sin scripts en línea), HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy` y `Permissions-Policy`.
- Sin librerías por CDN: Three.js va copiado en `sitio/vendor/`.
- Sin formularios que envíen datos a terceros, sin `innerHTML`, sin `eval`, sin `alert`.

## Probar en tu computadora

```bash
python scripts/servir.py          # http://127.0.0.1:5530/  (con las mismas cabeceras de seguridad)
python scripts/revisar_sitio.py   # lo mismo que revisa el CI
```

## Estructura

```
sitio/            lo que se publica
  _headers        cabeceras de seguridad (Cloudflare Pages)
  index.html      portada del catálogo
  vendor/         librerías copiadas (Three.js)
  acuario/        una carpeta por demo: index.html, css/, js/, img/
docs/prompts/     prompts para generar las imágenes de cada demo con IA
originales/       imágenes originales generadas (no se suben; se publican optimizadas en .webp)
scripts/          revisión del sitio y servidor local
```
