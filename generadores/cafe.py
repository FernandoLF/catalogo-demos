"""Genera las páginas de Cerro Alto (tienda de café): landing, tienda en línea (5 páginas) y Premium.

Uso (desde la raíz del repo):  python generadores/cafe.py  y luego  python scripts/versionar.py
Ojo: reescribe las páginas; si editas un HTML a mano, pasa el cambio también aquí.
"""
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent / "sitio" / "cafe"
URL = "https://catalogo-demos.pages.dev/cafe/"
FUENTES = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,700;12..96,800&amp;family=Instrument+Serif:ital@0;1&amp;display=swap"

LOGO = ('<svg viewBox="0 0 40 40" aria-hidden="true"><path fill="#2e5b45" d="M1 35 14 12l7 9 5-6 13 20z" />'
        '<path fill="#6f9178" d="M14 12l7 9-4 3-3-5-4 4z" /><ellipse fill="#b53d2a" cx="29" cy="9" rx="4.6" ry="6.2" transform="rotate(32 29 9)" />'
        '<path d="M27.4 4.6c2.4 2 2.9 5.6 1 8.4" fill="none" stroke="#f6efe4" stroke-width="1.3" stroke-linecap="round" /></svg>')

CANASTA_ICONO = ('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1.3 11.2a2 2 0 0 1-2 1.8H8.3a2 2 0 0 1-2-1.8z" />'
                 '<path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></svg>')

CERROS = '''<svg class="cerros" viewBox="0 0 1440 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <circle class="sol" cx="1080" cy="170" r="64" />
        <path class="cerro cerro--1" d="M0 300C200 220 320 180 480 232S760 150 940 212 1250 168 1440 240V520H0Z" />
        <path class="cerro cerro--2" d="M0 360C160 300 300 280 430 322S700 248 870 300 1180 258 1440 322V520H0Z" />
        <path class="cerro cerro--3" d="M0 412C180 362 330 350 510 392S820 330 1010 382 1300 352 1440 392V520H0Z" />
        <path class="surcos" d="M560 400C640 380 720 368 820 370M600 418C680 398 770 388 880 392M650 436C730 420 820 410 930 414" />
        <path class="cerro cerro--4" d="M0 452C220 412 380 420 560 442S900 400 1100 442 1360 420 1440 440V520H0Z" />
        <path class="surcos" d="M120 470C220 446 320 440 420 448M160 490C260 468 360 462 470 470" />
        <path class="cerro cerro--5" d="M0 492C240 462 480 472 720 486S1200 462 1440 482V520H0Z" />
      </svg>'''


def cabeza(titulo, descripcion, ruta, nivel_css, scripts, raiz, tema="#f6efe4", extra_css=""):
    url = URL + ruta
    css = f'  <link rel="stylesheet" href="{raiz}css/cerro.css" />\n'
    if extra_css:
        css += f'  <link rel="stylesheet" href="{raiz}css/{extra_css}" />\n'
    js = "".join(f'  <script type="module" src="{raiz}js/{s}"></script>\n' for s in scripts)
    return f'''<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{titulo}</title>
  <meta name="description" content="{descripcion}" />
  <meta name="theme-color" content="{tema}" />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="es_GT" />
  <meta property="og:title" content="{titulo}" />
  <meta property="og:description" content="{descripcion}" />
  <meta property="og:url" content="{url}" />
  <meta name="twitter:card" content="summary" />
  <link rel="canonical" href="{url}" />
  <link rel="icon" href="{raiz}img/favicon.svg" type="image/svg+xml" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="{FUENTES}" rel="stylesheet" />
{css}{js}</head>
<body class="{nivel_css}">
'''


def boton_canasta():
    return f'<button class="canasta-boton" type="button" data-abrir-canasta aria-label="Abrir tu canasta">{CANASTA_ICONO}<span class="canasta-boton__cuenta" aria-hidden="true">0</span></button>'


def encabezado(inicio, enlaces, actual=""):
    actual_attr = ' aria-current="page"'
    items = "".join(
        f'<a href="{href}"{actual_attr if texto == actual else ""}>{texto}</a>' for texto, href in enlaces
    )
    return f'''  <header class="cabecera">
    <div class="envoltura">
      <a class="logo" href="{inicio}">{LOGO} Cerro Alto</a>
      <button class="menu-boton" type="button" aria-controls="menu" aria-expanded="false" aria-label="Abrir menú">☰</button>
      <nav class="menu" id="menu" aria-label="Principal">{items}</nav>
      {boton_canasta()}
    </div>
  </header>
'''


CANASTA = '''  <dialog class="canasta" id="canasta" aria-labelledby="canasta-titulo">
    <div data-paso="lista">
      <div class="canasta__cabeza"><h2 id="canasta-titulo">Tu canasta</h2><button class="cerrar" type="button" data-cerrar aria-label="Cerrar la canasta">✕</button></div>
      <div class="canasta__envio"><p class="canasta__falta">Envío gratis desde Q250</p><span class="canasta__barra"><span></span></span></div>
      <div class="canasta__cuerpo">
        <ul class="canasta__items"></ul>
        <div class="canasta__vacia">
          <p aria-hidden="true">☕</p>
          <h3>Tu canasta está vacía</h3>
          <p>¿No sabes cuál elegir? Estos dos son los que más se piden:</p>
          <div class="canasta__sugeridos"></div>
        </div>
      </div>
      <div class="canasta__pie" hidden>
        <dl class="cuentas"><dt>Subtotal</dt><dd data-subtotal>Q0</dd><dt>Envío</dt><dd data-envio>Gratis</dd><dt class="cuentas__total">Total</dt><dd class="cuentas__total" data-total>Q0</dd></dl>
        <button class="boton" type="button" data-ir-pagar>Ir a pagar</button>
      </div>
    </div>
    <div data-paso="datos" hidden>
      <div class="canasta__cabeza"><h2>Tus datos</h2><button class="cerrar" type="button" data-cerrar aria-label="Cerrar la canasta">✕</button></div>
      <form class="pago" novalidate>
        <button class="volver" type="button" data-volver>← Volver a tu canasta</button>
        <p class="pago__resumen"></p>
        <div class="campo">
          <label for="p-nombre">Tu nombre</label>
          <input id="p-nombre" name="nombre" type="text" required autocomplete="name" aria-describedby="p-e-nombre" />
          <p class="campo__aviso" id="p-e-nombre" aria-live="polite"></p>
        </div>
        <div class="campo">
          <label for="p-whatsapp">Tu WhatsApp</label>
          <input id="p-whatsapp" name="whatsapp" type="tel" required inputmode="tel" autocomplete="tel" pattern="[0-9 +\\-]{8,15}" aria-describedby="p-e-whatsapp" />
          <p class="campo__aviso" id="p-e-whatsapp" aria-live="polite"></p>
        </div>
        <div class="campo">
          <label for="p-direccion">Dirección de entrega</label>
          <input id="p-direccion" name="direccion" type="text" required autocomplete="address-line1" aria-describedby="p-e-direccion" />
          <p class="campo__aviso" id="p-e-direccion" aria-live="polite"></p>
        </div>
        <div class="campo">
          <label for="p-departamento">Departamento</label>
          <select id="p-departamento" name="departamento" autocomplete="address-level1"><option>Guatemala</option><option>Sacatepéquez</option><option>Quetzaltenango</option><option>Escuintla</option><option>Otro departamento</option></select>
        </div>
        <fieldset class="opciones">
          <legend class="campo"><span>¿Cómo pagas?</span></legend>
          <label class="opcion"><input type="radio" name="pago" value="Efectivo al recibir" checked /> Efectivo al recibir</label>
          <label class="opcion"><input type="radio" name="pago" value="Tarjeta al recibir (POS)" /> Tarjeta al recibir <small>con POS</small></label>
          <label class="opcion"><input type="radio" name="pago" value="Transferencia" /> Transferencia <small>te mandamos la cuenta</small></label>
        </fieldset>
        <button class="boton" type="submit">Confirmar mi pedido</button>
        <p class="pago__nota">Es una demostración: no se cobra nada ni se envía ningún pedido.</p>
      </form>
    </div>
  </dialog>
  <dialog class="gracias" id="gracias" aria-labelledby="gracias-titulo">
    <p class="gracias__icono" aria-hidden="true">📦</p>
    <h2 id="gracias-titulo">¡Listo! Tu café va en camino</h2>
    <dl></dl>
    <p>Esto es una demostración: en la tienda real te llega la confirmación por WhatsApp y por correo.</p>
    <button class="boton" type="button" data-cerrar>Listo</button>
  </dialog>
'''


def pie(version, raiz_catalogo):
    return f'''  <footer class="pie">
    <div class="envoltura">
      <p><b>Cerro Alto</b> es una tienda imaginaria: una demostración de KaFeIA, versión {version}. Precios de ejemplo.</p>
      <p>Diseñado y programado por <a href="https://fernandolf.github.io/kafeia/" target="_blank" rel="noopener">KaFeIA</a> · <a href="{raiz_catalogo}index.html#niveles">Comparar los 3 niveles</a></p>
    </div>
  </footer>
'''


def escribir(ruta, html):
    destino = RAIZ / ruta
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(html, encoding="utf-8", newline="\n")
    print("ok", ruta)


# ====================================================================== LANDING
landing = cabeza(
    "Cerro Alto | Café de Huehuetenango · Landing · Demo KaFeIA",
    "Cerro Alto, landing de la demostración de KaFeIA: café de Huehuetenango a 1,900 m, tostado esta semana. Pide tu bolsa en 1 minuto.",
    "landing/", "landing", ["comun.js", "landing.js"], "../",
) + f'''  <header class="cabecera">
    <div class="envoltura">
      <a class="logo" href="index.html">{LOGO} Cerro Alto</a>
      <a class="boton cabecera__accion" href="#pedir">Pedir mi bolsa</a>
    </div>
  </header>
  <main>
    <section class="heroe" aria-labelledby="titulo" data-tapa-flotante>
      {CERROS}
      <div class="envoltura heroe__rejilla">
        <div class="heroe__texto">
          <p class="sobre">Café de altura · Huehuetenango</p>
          <h1 id="titulo">El café que crece <em>arriba de las nubes</em></h1>
          <p class="intro">Sembrado a 1,900 metros, cosechado a mano y tostado esta semana. Sabe a frutos rojos, jazmín y panela.</p>
          <div class="botones"><a class="boton" href="#pedir">Pedir mi bolsa · Q75</a><a class="boton boton--claro" href="#finca">Conocer la finca</a></div>
        </div>
        <div class="heroe__bolsa" data-bolsa="huehuetenango"></div>
      </div>
    </section>

    <section class="seccion">
      <div class="envoltura">
        <p class="sobre aparece">En tu taza</p>
        <h2 class="aparece">Tres sabores que vas a <em>reconocer</em></h2>
        <ul class="pasos cata">
          <li class="aparece"><p class="pasos__icono" aria-hidden="true">🍒</p><h3>Frutos rojos</h3><p>Al primer sorbo: cereza madura y un toque de fresa, sin nada de azúcar.</p></li>
          <li class="aparece"><p class="pasos__icono" aria-hidden="true">🌼</p><h3>Jazmín</h3><p>Huele a flor cuando lo sirves. Es la altura: el grano madura despacio.</p></li>
          <li class="aparece"><p class="pasos__icono" aria-hidden="true">🍯</p><h3>Panela</h3><p>Termina dulce y limpio, como la panela de la feria. Ideal negro.</p></li>
        </ul>
      </div>
    </section>

    <section class="seccion seccion--hoja" id="finca">
      <div class="envoltura finca">
        <div class="aparece">
          <p class="sobre">La finca</p>
          <h2>Doña Ester lo cosecha <em>grano por grano</em></h2>
          <p class="intro">Finca La Cumbre está en las laderas de los Cuchumatanes. Solo se corta la cereza roja, la que ya está lista, y se seca al sol en patios de ladrillo.</p>
        </div>
        <ul class="cifras aparece">
          <li><b>1,900 m</b><span>de altura</span></li>
          <li><b>100 %</b><span>cosechado a mano</span></li>
          <li><b>48 h</b><span>del tostador a tu puerta</span></li>
        </ul>
      </div>
    </section>

    <section class="seccion seccion--papel">
      <div class="envoltura testimonio aparece">
        <q>Lo pedí para probar y ya voy por la cuarta bolsa. Mi casa huele a café toda la mañana.</q>
        <p>Andrea M., Ciudad de Guatemala</p>
      </div>
    </section>

    <section class="seccion" id="pedir" data-tapa-flotante>
      <div class="envoltura pedir">
        <div class="pedir__lado aparece">
          <p class="sobre">Pide tu bolsa</p>
          <h2>Elige y te lo <em>llevamos</em></h2>
          <p>Nos llega tu pedido por WhatsApp y en 48 horas tienes tu café en casa.</p>
          <ul class="lista-check"><li>Tostado la misma semana</li><li>Envío gratis desde Q250</li><li>Pagas al recibir</li></ul>
          <div class="pedir__bolsa" data-bolsa="huehuetenango" data-sigue-tamano></div>
        </div>
        <form class="formulario" data-pedido novalidate>
          <fieldset class="opciones">
            <legend class="campo"><span>Tamaño</span></legend>
            <label class="opcion"><input type="radio" name="tamano" value="340" checked /> 340 g <small>Q75</small></label>
            <label class="opcion"><input type="radio" name="tamano" value="lb" /> 1 libra <small>Q135</small></label>
          </fieldset>
          <div class="campos-2">
            <div class="campo">
              <label for="l-molienda">Molienda</label>
              <select id="l-molienda" name="molienda"><option value="grano">En grano</option><option value="prensa">Prensa francesa</option><option value="goteo">Cafetera de goteo</option><option value="espresso">Espresso</option></select>
            </div>
            <div class="campo">
              <label for="l-cantidad">Bolsas</label>
              <select id="l-cantidad" name="cantidad"><option>1</option><option>2</option><option>3</option><option>4</option></select>
            </div>
          </div>
          <div class="campo">
            <label for="l-nombre">Tu nombre</label>
            <input id="l-nombre" name="nombre" type="text" required autocomplete="name" aria-describedby="l-e-nombre" />
            <p class="campo__aviso" id="l-e-nombre" aria-live="polite"></p>
          </div>
          <div class="campo">
            <label for="l-whatsapp">Tu WhatsApp</label>
            <input id="l-whatsapp" name="whatsapp" type="tel" required inputmode="tel" autocomplete="tel" pattern="[0-9 +\\-]{{8,15}}" aria-describedby="l-e-whatsapp" />
            <p class="campo__aviso" id="l-e-whatsapp" aria-live="polite"></p>
          </div>
          <button class="boton" type="submit" data-total>Pedir por WhatsApp · Q75</button>
          <p class="formulario__nota">Sin pagar nada ahora: pagas cuando te llega.</p>
        </form>
      </div>
      <div class="envoltura">
        <div class="vistazo aparece"><p>¿Quieres probar los <b>otros 5 cafés</b> de Guatemala? En el <b>sitio web</b> hay tienda completa con canasta.</p><a class="boton boton--claro" href="../sitio/tienda.html">Ver la tienda</a></div>
      </div>
    </section>
  </main>
{pie("landing", "../../")}  <a class="boton flotante" href="#pedir">Pedir mi bolsa · Q75</a>
  <dialog class="gracias" id="gracias" aria-labelledby="gracias-titulo">
    <p class="gracias__icono" aria-hidden="true">💬</p>
    <h2 id="gracias-titulo">¡Listo! Así nos llega tu pedido</h2>
    <dl></dl>
    <p>Esto es una demostración: en la página real se abre WhatsApp con este mensaje listo para enviar.</p>
    <button class="boton" type="button" data-cerrar>Listo</button>
  </dialog>
</body>
</html>
'''
escribir("landing/index.html", landing)

# ====================================================================== SITIO WEB
MENU_SITIO = [("Inicio", "index.html"), ("Tienda", "tienda.html"), ("Suscripción", "suscripcion.html"), ("Nosotros", "nosotros.html")]
VISTAZO_PREMIUM = '<div class="vistazo aparece"><p>★ En la versión <b>Premium</b> tocas el mapa de Guatemala para elegir tu café, haces el quiz «tu café ideal» y eliges el tueste en una bolsa 3D.</p><a class="boton boton--claro" href="../index.html">Ver el Premium</a></div>'


def pagina_sitio(archivo, titulo, descripcion, actual, cuerpo, scripts=("comun.js", "canasta.js", "sitio.js")):
    html = cabeza(f"{titulo} · Sitio web · Demo KaFeIA", descripcion, f"sitio/{archivo}".replace("index.html", ""), "sitio", list(scripts), "../")
    html += encabezado("index.html", MENU_SITIO, actual)
    html += f"  <main>\n{cuerpo}  </main>\n"
    html += pie("sitio web", "../../") + CANASTA + "</body>\n</html>\n"
    escribir(f"sitio/{archivo}", html)


pagina_sitio("index.html", "Cerro Alto | Café de altura de Guatemala",
    "Cerro Alto, sitio web de la demostración de KaFeIA: 6 cafés de altura de Guatemala tostados cada semana, con canasta, suscripción y envío en 48 horas.",
    "Inicio", f'''    <section class="heroe" aria-labelledby="titulo" data-tapa-flotante>
      {CERROS}
      <div class="envoltura heroe__rejilla">
        <div class="heroe__texto">
          <p class="sobre">Café de altura de Guatemala</p>
          <h1 id="titulo">Seis regiones, <em>tostado esta semana</em></h1>
          <p class="intro">De Huehuetenango a Nuevo Oriente: le compramos directo a cada finca y tostamos cada lunes. Te llega en 48 horas.</p>
          <div class="botones"><a class="boton" href="tienda.html">Ver la tienda</a><a class="boton boton--claro" href="suscripcion.html">Suscríbete y ahorra 10 %</a></div>
        </div>
        <div class="heroe__abanico" data-bolsas="atitlan,antigua,huehuetenango"></div>
      </div>
    </section>

    <section class="seccion">
      <div class="envoltura">
        <p class="sobre aparece">Los favoritos</p>
        <h2 class="aparece">Los que más se <em>piden</em></h2>
        <ul class="cafes" data-cafes="antigua,huehuetenango,oriente"></ul>
        <p class="centro mas"><a class="boton boton--claro" href="tienda.html">Ver los 6 cafés</a></p>
      </div>
    </section>

    <section class="seccion seccion--hoja">
      <div class="envoltura">
        <p class="sobre aparece">Así llega a tu taza</p>
        <h2 class="aparece">Del cafetal a tu puerta en <em>una semana</em></h2>
        <ul class="pasos">
          <li class="aparece"><p class="pasos__icono" aria-hidden="true">🌱</p><h3>Le compramos a la finca</h3><p>Directo al productor, sin intermediarios. Les pagamos 30 % más que el precio de la bolsa.</p></li>
          <li class="aparece"><p class="pasos__icono" aria-hidden="true">🔥</p><h3>Tostamos el lunes</h3><p>En lotes chicos, cada semana. Nada de café que lleva meses en una bodega.</p></li>
          <li class="aparece"><p class="pasos__icono" aria-hidden="true">🛵</p><h3>En tu puerta en 48 h</h3><p>Envío gratis desde Q250. Pagas al recibir, con tarjeta o en efectivo.</p></li>
        </ul>
      </div>
    </section>

    <section class="seccion seccion--papel">
      <div class="envoltura testimonio aparece">
        <q>Me suscribí al de Antigua y nunca más me quedé sin café el lunes en la mañana.</q>
        <p>Luis F., suscrito desde marzo</p>
      </div>
      <div class="envoltura">{VISTAZO_PREMIUM}</div>
    </section>
''')

pagina_sitio("tienda.html", "Tienda | Cerro Alto",
    "La tienda de Cerro Alto: 6 cafés de altura de Guatemala. Filtra por tueste y sabor, elige tu molienda y recíbelo en 48 horas.",
    "Tienda", '''    <section class="seccion seccion--arriba" aria-labelledby="titulo">
      <div class="envoltura">
        <p class="sobre">Tienda</p>
        <h1 id="titulo">Los 6 cafés de <em>Cerro Alto</em></h1>
        <p class="intro">Todos de altura, todos tostados esta semana. Filtra por cómo te gusta y agrégalo a tu canasta.</p>
        <div class="filtros">
          <div class="filtros__grupo" data-filtro="tueste" role="group" aria-label="Tueste">
            <span class="filtros__titulo">Tueste</span>
            <button class="chip" type="button" data-valor="" aria-pressed="true">Todos</button>
            <button class="chip" type="button" data-valor="claro" aria-pressed="false">Claro</button>
            <button class="chip" type="button" data-valor="medio" aria-pressed="false">Medio</button>
            <button class="chip" type="button" data-valor="oscuro" aria-pressed="false">Oscuro</button>
          </div>
          <div class="filtros__grupo" data-filtro="sabor" role="group" aria-label="Sabor">
            <span class="filtros__titulo">Sabor</span>
            <button class="chip" type="button" data-valor="" aria-pressed="true">Todos</button>
            <button class="chip" type="button" data-valor="frutal" aria-pressed="false">🍒 Frutal</button>
            <button class="chip" type="button" data-valor="chocolate" aria-pressed="false">🍫 Chocolate</button>
            <button class="chip" type="button" data-valor="cuerpo" aria-pressed="false">☕ Con cuerpo</button>
          </div>
        </div>
        <p class="filtros__cuenta" aria-live="polite"></p>
        <ul class="cafes" data-cafes="todos"></ul>
        <div class="sin-cafes" hidden>
          <p aria-hidden="true">🙈</p>
          <h2>Ningún café es así… todavía</h2>
          <p>Prueba con otra combinación:</p>
          <div class="chips sin-cafes__opciones"></div>
        </div>
      </div>
    </section>
''')

pagina_sitio("producto.html", "Café de altura | Cerro Alto",
    "Un café de altura de Cerro Alto: su finca, sus notas de sabor y cómo lo quieres. Elige tamaño y molienda y agrégalo a tu canasta.",
    "Tienda", '''    <section class="seccion seccion--arriba producto" aria-labelledby="titulo">
      <div class="envoltura producto__rejilla">
        <div class="producto__foto" data-producto-bolsa></div>
        <div class="producto__datos">
          <p class="producto__miga"><a href="tienda.html">← Todos los cafés</a></p>
          <p class="sobre" data-producto-finca>Café de altura</p>
          <h1 id="titulo" data-producto-region>Cerro Alto</h1>
          <ul class="notas" data-producto-notas></ul>
          <p class="intro" data-producto-historia></p>
          <dl class="perfil" data-producto-perfil></dl>
          <div class="eleccion">
            <p class="eleccion__titulo">Tamaño</p>
            <div class="chips" data-elige="tamano">
              <button class="chip" type="button" data-valor="340" aria-pressed="true">340 g · Q75</button>
              <button class="chip" type="button" data-valor="lb" aria-pressed="false">1 libra · Q135</button>
            </div>
          </div>
          <div class="eleccion">
            <p class="eleccion__titulo">Molienda</p>
            <div class="chips" data-elige="molienda">
              <button class="chip" type="button" data-valor="grano" aria-pressed="true">En grano</button>
              <button class="chip" type="button" data-valor="prensa" aria-pressed="false">Prensa francesa</button>
              <button class="chip" type="button" data-valor="goteo" aria-pressed="false">Goteo</button>
              <button class="chip" type="button" data-valor="espresso" aria-pressed="false">Espresso</button>
            </div>
          </div>
          <label class="suscribir"><input type="checkbox" data-suscribir /> <span><b>Recíbelo cada mes</b> y ahorra 10 % · pausas cuando quieras</span></label>
          <div class="producto__comprar">
            <p class="producto__precio" data-producto-precio>Q75</p>
            <button class="boton" type="button" data-producto-agregar>Agregar a mi canasta</button>
          </div>
          <p class="producto__vistazo">★ En la versión Premium también eliges el <b>tueste</b> y ves la bolsa en 3D. <a href="../index.html#cafes">Probarlo</a></p>
        </div>
      </div>
    </section>
    <section class="seccion seccion--papel">
      <div class="envoltura">
        <h2>También te puede <em>gustar</em></h2>
        <ul class="cafes" data-cafes="otros"></ul>
      </div>
    </section>
''')

pagina_sitio("suscripcion.html", "Suscripción | Cerro Alto",
    "Suscríbete a Cerro Alto: tu café de altura cada mes con 10 % menos, envío gratis y pausas cuando quieras.",
    "Suscripción", '''    <section class="seccion seccion--arriba" aria-labelledby="titulo">
      <div class="envoltura">
        <p class="sobre">Suscripción</p>
        <h1 id="titulo">Nunca te quedes <em>sin café</em></h1>
        <p class="intro">Eliges tu café, te llega cada mes recién tostado y pagas 10 % menos. Pausas o cambias de café cuando quieras.</p>
        <ul class="planes">
          <li class="plan aparece"><h2>Una bolsa</h2><p class="plan__precio">Q68 <small>al mes</small></p><p>340 g · unas 25 tazas. Para una persona que toma una taza al día.</p><a class="boton boton--claro" href="tienda.html">Elegir mi café</a></li>
          <li class="plan plan--estrella aparece"><span class="plan__sello">El más pedido</span><h2>Dos bolsas</h2><p class="plan__precio">Q135 <small>al mes</small></p><p>Dos cafés distintos para ir probando las regiones. Envío gratis.</p><a class="boton" href="tienda.html">Elegir mis cafés</a></li>
          <li class="plan aparece"><h2>Una libra</h2><p class="plan__precio">Q122 <small>al mes</small></p><p>454 g · unas 34 tazas. Para la casa o la oficina.</p><a class="boton boton--claro" href="tienda.html">Elegir mi café</a></li>
        </ul>
      </div>
    </section>
    <section class="seccion seccion--hoja">
      <div class="envoltura">
        <h2 class="aparece">Cómo <em>funciona</em></h2>
        <ul class="pasos">
          <li class="aparece"><p class="pasos__icono" aria-hidden="true">☕</p><h3>Elige tu café</h3><p>En la tienda, marca «Recíbelo cada mes» en el café que quieras.</p></li>
          <li class="aparece"><p class="pasos__icono" aria-hidden="true">📅</p><h3>Te llega cada mes</h3><p>El primer lunes del mes lo tostamos y sale a tu casa.</p></li>
          <li class="aparece"><p class="pasos__icono" aria-hidden="true">⏸️</p><h3>Pausa cuando quieras</h3><p>Por WhatsApp: «pausa diciembre» y listo. Sin multas ni letras chiquitas.</p></li>
        </ul>
      </div>
    </section>
    <section class="seccion">
      <div class="envoltura preguntas">
        <h2>Preguntas <em>frecuentes</em></h2>
        <details class="aparece"><summary>¿Puedo cambiar de café cada mes?</summary><p>Sí. Escríbenos antes del día 25 y el siguiente mes te llega otro.</p></details>
        <details class="aparece"><summary>¿Cuándo me cobran?</summary><p>Al recibir cada envío, en efectivo, con tarjeta (POS) o por transferencia.</p></details>
        <details class="aparece"><summary>¿Hay un mínimo de meses?</summary><p>No. Puedes cancelar cuando quieras, aunque sea después del primer mes.</p></details>
        <details class="aparece"><summary>¿Llegan a mi departamento?</summary><p>Sí, a todo el país. En la capital en 48 horas; en los departamentos, de 3 a 4 días.</p></details>
      </div>
    </section>
''')

pagina_sitio("nosotros.html", "Nosotros | Cerro Alto",
    "Quiénes somos en Cerro Alto: le compramos directo a 6 fincas de altura de Guatemala y tostamos cada lunes en lotes pequeños.",
    "Nosotros", f'''    <section class="seccion seccion--arriba" aria-labelledby="titulo">
      <div class="envoltura nosotros">
        <div>
          <p class="sobre">Nosotros</p>
          <h1 id="titulo">Seis fincas, <em>una familia</em></h1>
          <p class="intro">Empezamos en 2016 tostando para los vecinos en un comal. Hoy le compramos a seis fincas de altura y seguimos tostando cada lunes, en lotes pequeños.</p>
          <ul class="cifras cifras--oscuras"><li><b>6</b><span>fincas</span></li><li><b>+30 %</b><span>de pago al productor</span></li><li><b>cada lunes</b><span>tostamos</span></li></ul>
        </div>
        <figure class="mapita aparece" aria-label="Mapa de Guatemala con las 6 regiones de nuestras fincas">
          <svg viewBox="0 0 427 451" role="img" aria-labelledby="mapita-titulo"><title id="mapita-titulo">Las 6 regiones: Huehuetenango, San Marcos, Atitlán, Antigua, Cobán y Nuevo Oriente</title>
            <path class="mapita__pais" d="M28 359 L34 327 L43 305 L30 286 L77 205 L200 205 L201 171 L185 165 L175 142 L139 120 L104 87 L149 87 L149 30 L325 30 L325 109 L323 212 L347 223 L364 230 L378 241 L386 232 L399 219 L407 232 L415 240 L392 257 L370 277 L325 305 L318 325 L306 370 L288 390 L269 407 L234 439 L185 421 L142 417 L94 402 L58 383 L28 359Z" />
            <g class="mapita__puntos"><circle cx="102" cy="280" r="9" /><circle cx="70" cy="316" r="9" /><circle cx="130" cy="342" r="9" /><circle cx="173" cy="356" r="9" /><circle cx="208" cy="265" r="9" /><circle cx="267" cy="347" r="9" /></g>
          </svg>
          <figcaption>Nuestras 6 regiones. En la versión Premium este mapa se toca y te enseña cada café.</figcaption>
        </figure>
      </div>
    </section>
    <section class="seccion seccion--papel">
      <div class="envoltura">
        <h2 class="aparece">Lo que nos <em>importa</em></h2>
        <ul class="pasos">
          <li class="aparece"><p class="pasos__icono" aria-hidden="true">🤝</p><h3>Comercio directo</h3><p>Conocemos a cada productor por su nombre y vamos a la finca en cada cosecha.</p></li>
          <li class="aparece"><p class="pasos__icono" aria-hidden="true">🌳</p><h3>Café de sombra</h3><p>Solo compramos café sembrado bajo árboles: cuida el agua, los pájaros y el suelo.</p></li>
          <li class="aparece"><p class="pasos__icono" aria-hidden="true">♻️</p><h3>Bolsa que se recicla</h3><p>Papel kraft con válvula; devuélvela en tu siguiente pedido y te damos Q5 de descuento.</p></li>
        </ul>
      </div>
      <div class="envoltura">{VISTAZO_PREMIUM}</div>
    </section>
''')

# ====================================================================== PREMIUM
MENU_PREMIUM = [("El mapa", "#mapa"), ("Tu café ideal", "#quiz"), ("Los cafés", "#cafes"), ("Nosotros", "sitio/nosotros.html")]
PAIS = "M28 359 L34 327 L43 305 L30 286 L77 205 L200 205 L201 171 L185 165 L175 142 L139 120 L104 87 L149 87 L149 30 L325 30 L325 109 L323 212 L347 223 L364 230 L378 241 L386 232 L399 219 L407 232 L415 240 L392 257 L370 277 L325 305 L318 325 L306 370 L288 390 L269 407 L234 439 L185 421 L142 417 L94 402 L58 383 L28 359Z"
VOLCANES = "".join(f'<path class="volcan" d="M{x-6} {y+5} {x} {y-6} {x+6} {y+5}z" />' for x, y in [(60, 308), (94, 336), (129, 356), (158, 366), (172, 368), (186, 376)])

premium = cabeza(
    "Cerro Alto | Café de altura de Guatemala · Premium · Demo KaFeIA",
    "Cerro Alto Premium, demostración de KaFeIA: toca el mapa de Guatemala para elegir tu café, descubre tu café ideal y arma tu bolsa en 3D.",
    "", "premium", ["comun.js", "canasta.js", "premium.js"], "", tema="#1d3a2c", extra_css="premium.css",
) + encabezado("index.html", MENU_PREMIUM) + f'''  <main>
    <section class="portada" aria-labelledby="titulo">
      <div class="portada__cielo" aria-hidden="true"></div>
      <canvas class="portada__cerezas" aria-hidden="true"></canvas>
      <svg class="portada__cerros" viewBox="0 0 1440 720" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <circle class="sol" cx="1060" cy="250" r="78" data-capa="0.05" />
        <path class="cerro cerro--1" data-capa="0.12" d="M0 420C200 330 320 280 480 340S760 240 940 316 1250 262 1440 344V720H0Z" />
        <ellipse class="niebla niebla--1" cx="420" cy="420" rx="520" ry="46" data-capa="0.16" />
        <path class="cerro cerro--2" data-capa="0.22" d="M0 490C160 420 300 392 430 440S700 356 870 418 1180 370 1440 440V720H0Z" />
        <ellipse class="niebla niebla--2" cx="1040" cy="486" rx="560" ry="52" data-capa="0.28" />
        <path class="cerro cerro--3" data-capa="0.34" d="M0 560C180 500 330 486 510 532S820 462 1010 520 1300 486 1440 532V720H0Z" />
        <path class="surcos" data-capa="0.34" d="M560 540C640 518 720 506 820 508M600 560C680 538 770 528 880 532M650 580C730 562 820 552 930 556" />
        <ellipse class="niebla niebla--3" cx="300" cy="580" rx="480" ry="40" data-capa="0.42" />
        <path class="cerro cerro--4" data-capa="0.5" d="M0 612C220 566 380 574 560 600S900 552 1100 600 1360 574 1440 596V720H0Z" />
        <path class="surcos" data-capa="0.5" d="M120 632C220 606 320 600 420 608M160 654C260 630 360 624 470 632" />
        <path class="cerro cerro--5" data-capa="0.7" d="M0 668C240 634 480 646 720 662S1200 634 1440 656V720H0Z" />
      </svg>
      <div class="envoltura portada__rejilla">
        <div class="portada__texto" data-capa-texto>
          <p class="sobre">Café de altura · Guatemala</p>
          <h1 id="titulo">Café que nace <em>arriba de las nubes</em></h1>
          <p class="intro">Seis regiones, seis sabores. Toca el mapa, descubre cuál es el tuyo y arma tu bolsa como te gusta.</p>
          <div class="botones"><a class="boton" href="#quiz">Encuentra tu café</a><a class="boton boton--claro" href="#mapa">Ver el mapa</a></div>
        </div>
        <div class="portada__bolsa" data-bolsa="antigua" data-inclina></div>
      </div>
      <a class="portada__bajar" href="#mapa" aria-label="Bajar al mapa del cafetal"><span aria-hidden="true"></span></a>
    </section>

    <section class="seccion mapa" id="mapa" aria-labelledby="mapa-titulo">
      <div class="envoltura">
        <p class="sobre aparece">El mapa del cafetal</p>
        <h2 id="mapa-titulo" class="aparece">Toca una región y <em>prueba su café</em></h2>
        <div class="mapa__rejilla">
          <div class="mapa__lienzo aparece">
            <svg class="mapa__svg" viewBox="0 0 427 451" aria-hidden="true">
              <path class="mapa__pais" d="{PAIS}" />
              <text class="mapa__peten" x="236" y="110">Petén</text>
              <ellipse class="mapa__lago" cx="129" cy="343" rx="9" ry="5" />
              {VOLCANES}
              <circle class="mapa__capital" cx="194" cy="349" r="3.5" /><text class="mapa__ciudad" x="203" y="352">Tostador</text>
              <path class="mapa__ruta" d="" />
            </svg>
            <div class="mapa__pines" role="group" aria-label="Regiones del café"></div>
          </div>
          <article class="ficha aparece" aria-live="polite">
            <div class="ficha__bolsa"></div>
            <div class="ficha__texto">
              <p class="sobre ficha__finca"></p>
              <h3 class="ficha__region">Antigua</h3>
              <ul class="notas ficha__notas"></ul>
              <p class="ficha__historia"></p>
              <div class="botones"><button class="boton" type="button" data-ficha-agregar>Agregar · Q75</button><button class="boton boton--claro" type="button" data-ficha-taller>Arma tu bolsa</button></div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <section class="seccion quiz" id="quiz" aria-labelledby="quiz-titulo">
      <div class="envoltura quiz__rejilla">
        <div class="quiz__lado">
          <p class="sobre">Tu café ideal</p>
          <h2 id="quiz-titulo">Cuatro preguntas y te decimos <em>cuál es el tuyo</em></h2>
          <div class="quiz__caja">
            <p class="quiz__paso" aria-live="polite"></p>
            <span class="quiz__barra" aria-hidden="true"><span></span></span>
            <h3 class="quiz__pregunta">¿Cómo te tomas el café?</h3>
            <div class="quiz__opciones"></div>
            <div class="resultado" hidden>
              <div class="resultado__bolsa"></div>
              <div>
                <p class="resultado__coincide"></p>
                <h3 class="resultado__region">Tu café</h3>
                <p class="resultado__por-que"></p>
                <div class="botones"><button class="boton" type="button" data-resultado-agregar>Agregar · Q75</button><button class="boton boton--claro" type="button" data-resultado-taller>Arma tu bolsa</button></div>
                <button class="volver" type="button" data-quiz-otra>↺ Volver a empezar</button>
              </div>
            </div>
          </div>
        </div>
        <figure class="rueda" aria-label="Rueda de sabores: se arma con tus respuestas">
          <svg class="rueda__svg" viewBox="-40 -30 380 360" aria-hidden="true">
            <g class="rueda__red"></g>
            <polygon class="rueda__cafe" points="" />
            <polygon class="rueda__tu" points="" />
            <g class="rueda__nombres"></g>
          </svg>
          <figcaption><span class="rueda__clave rueda__clave--tu">Tu gusto</span> <span class="rueda__clave rueda__clave--cafe" hidden>Tu café</span></figcaption>
        </figure>
      </div>
    </section>

    <section class="seccion cafes-premium" id="cafes" aria-labelledby="cafes-titulo">
      <div class="envoltura">
        <p class="sobre aparece">Los 6 cafés</p>
        <h2 id="cafes-titulo" class="aparece">Elige uno y <em>ármalo a tu gusto</em></h2>
        <p class="intro aparece">Tueste, molienda y tamaño: la bolsa cambia contigo.</p>
        <ul class="cafes" data-cafes-premium></ul>
      </div>
    </section>

    <section class="seccion seccion--hoja suscribete">
      <div class="envoltura suscribete__caja aparece">
        <div>
          <p class="sobre">Suscripción</p>
          <h2>Tu café cada mes, <em>10 % menos</em></h2>
          <p class="intro">Recién tostado el primer lunes del mes. Pausas o cambias de café por WhatsApp cuando quieras.</p>
        </div>
        <a class="boton" href="sitio/suscripcion.html">Ver los planes</a>
      </div>
    </section>
  </main>
{pie("Premium", "../")}  <dialog class="taller" id="taller" aria-labelledby="taller-titulo">
    <button class="cerrar taller__cerrar" type="button" data-cerrar aria-label="Cerrar">✕</button>
    <div class="taller__escena">
      <div class="taller__giro"></div>
      <p class="taller__pista">Arrastra la bolsa para girarla</p>
    </div>
    <div class="taller__controles">
      <p class="sobre taller__finca"></p>
      <h2 id="taller-titulo" class="taller__region">Arma tu bolsa</h2>
      <div class="eleccion">
        <p class="eleccion__titulo"><label for="taller-tueste">Tueste</label> <output class="taller__tueste-nombre" for="taller-tueste"></output></p>
        <input class="tueste" id="taller-tueste" type="range" min="0" max="4" step="1" value="2" />
        <p class="tueste__marcas" aria-hidden="true"><span>Claro · más frutal</span><span>Oscuro · más cuerpo</span></p>
      </div>
      <div class="eleccion">
        <p class="eleccion__titulo">Molienda</p>
        <div class="chips molienda" data-elige="molienda">
          <button class="chip" type="button" data-valor="grano" aria-pressed="true"><i class="granulo granulo--1" aria-hidden="true"></i>En grano</button>
          <button class="chip" type="button" data-valor="prensa" aria-pressed="false"><i class="granulo granulo--2" aria-hidden="true"></i>Prensa</button>
          <button class="chip" type="button" data-valor="goteo" aria-pressed="false"><i class="granulo granulo--3" aria-hidden="true"></i>Goteo</button>
          <button class="chip" type="button" data-valor="espresso" aria-pressed="false"><i class="granulo granulo--4" aria-hidden="true"></i>Espresso</button>
        </div>
      </div>
      <div class="eleccion">
        <p class="eleccion__titulo">Tamaño</p>
        <div class="chips" data-elige="tamano">
          <button class="chip" type="button" data-valor="340" aria-pressed="true">340 g · Q75</button>
          <button class="chip" type="button" data-valor="lb" aria-pressed="false">1 libra · Q135</button>
        </div>
      </div>
      <label class="suscribir"><input type="checkbox" data-suscribir /> <span><b>Recíbelo cada mes</b> y ahorra 10 %</span></label>
      <div class="taller__comprar">
        <p class="producto__precio taller__precio"></p>
        <button class="boton" type="button" data-taller-agregar>Agregar a mi canasta</button>
      </div>
    </div>
  </dialog>
{CANASTA}</body>
</html>
'''
escribir("index.html", premium)

(RAIZ / "img" / "favicon.svg").write_text(LOGO.replace('aria-hidden="true"', 'xmlns="http://www.w3.org/2000/svg"') + "\n", encoding="utf-8", newline="\n")
print("ok favicon")
