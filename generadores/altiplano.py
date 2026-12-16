"""Genera las páginas de Altiplano (agencia de viajes): landing y sitio web (5 páginas). El Premium (altiplano/index.html) se edita a mano.

Uso (desde la raíz del repo):  python generadores/altiplano.py  y luego  python scripts/versionar.py
Ojo: reescribe las páginas; si editas un HTML a mano, pasa el cambio también aquí.
"""
import pathlib

RAIZ = pathlib.Path(__file__).resolve().parent.parent / "sitio" / "altiplano"
URL = "https://catalogo-demos.pages.dev/altiplano/"

DESTINOS = [
    ("antigua", "Antigua Guatemala", "Sacatepéquez", "Calles empedradas, casas de colores y el volcán de Agua cuidando la ciudad.", "1 día", 450,
     "Calles empedradas, ruinas de conventos y el volcán de Agua de fondo. Caminamos la ciudad con guía, probamos pepián y subimos al Cerro de la Cruz.",
     ["Guía local", "Transporte", "Almuerzo"]),
    ("atitlan", "Lago de Atitlán", "Sololá", "Un lago entre tres volcanes y pueblos que se visitan en lancha.", "2 días", 1350,
     "Lancha de pueblo en pueblo, amanecer en el Rostro Maya y una noche frente al lago entre tres volcanes.",
     ["Hotel 1 noche", "Lancha", "Guía local"]),
    ("chichicastenango", "Chichicastenango", "Quiché", "El mercado más colorido del país, jueves y domingo.", "1 día", 550,
     "El mercado más colorido de Centroamérica: textiles, máscaras, flores y el incienso en las gradas de Santo Tomás.",
     ["Transporte", "Guía k'iche'", "Almuerzo"]),
    ("semuc", "Semuc Champey", "Alta Verapaz", "Pozas turquesa sobre un puente de piedra, en plena selva.", "3 días", 1950,
     "Pozas turquesa escalonadas, el mirador sobre la selva y las cuevas de K'an'ba con una vela en la mano.",
     ["Hotel 2 noches", "Transporte 4x4", "Cuevas"]),
    ("tikal", "Tikal", "Petén", "Templos mayas que salen de la selva, entre monos y tucanes.", "2 días", 2400,
     "Templos mayas en medio de la selva: la Gran Plaza al amanecer y el atardecer desde el Templo IV.",
     ["Vuelo y traslados", "Hotel 1 noche", "Entrada al parque"]),
    ("livingston", "Livingston", "Izabal", "El Caribe guatemalteco: solo se llega en lancha.", "2 días", 1650,
     "Lancha por el cañón del Río Dulce, tapado de coco y tambores garífunas en el Caribe guatemalteco.",
     ["Hotel 1 noche", "Lancha Río Dulce", "Cena garífuna"]),
]
q = lambda n: f"Q{n:,}"

FUENTES = '''  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=DM+Sans:wght@400;500;700&display=swap" rel="stylesheet" />'''


def cabeza(titulo, descripcion, url, pre="../"):
    return f'''<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{titulo}</title>
  <meta name="description" content="{descripcion}" />
  <meta name="theme-color" content="#f3ede2" />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="es_GT" />
  <meta property="og:title" content="{titulo}" />
  <meta property="og:description" content="{descripcion}" />
  <meta property="og:url" content="{url}" />
  <meta property="og:image" content="{URL}img/atitlan.webp" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="canonical" href="{url}" />
  <link rel="icon" href="{pre}img/favicon.svg" type="image/svg+xml" />
{FUENTES}
  <link rel="stylesheet" href="{pre}css/altiplano.css" />
  <script type="module" src="{pre}js/comun.js"></script>
</head>
'''


def logo(href):
    return f'<a class="logo" href="{href}"><img src="../img/favicon.svg" width="34" height="34" alt="" /> ALTIPLANO</a>'


def formulario(id_, titulo_boton="Quiero mi cotización"):
    opciones = "".join(f"<option>{d[1]}</option>" for d in DESTINOS) + "<option>Varios destinos</option>"
    return f'''<form class="formulario" data-cotiza novalidate>
          <div class="campo">
            <label for="{id_}-nombre">Tu nombre</label>
            <input id="{id_}-nombre" name="nombre" type="text" required autocomplete="name" aria-describedby="{id_}-e-nombre" />
            <p class="campo__aviso" id="{id_}-e-nombre" aria-live="polite"></p>
          </div>
          <div class="campo">
            <label for="{id_}-whatsapp">Tu WhatsApp</label>
            <input id="{id_}-whatsapp" name="whatsapp" type="tel" required inputmode="tel" autocomplete="tel" pattern="[0-9 +\\-]{{8,15}}" aria-describedby="{id_}-e-whatsapp" />
            <p class="campo__aviso" id="{id_}-e-whatsapp" aria-live="polite"></p>
          </div>
          <div class="campos-2">
            <div class="campo">
              <label for="{id_}-destino">Destino</label>
              <select id="{id_}-destino" name="destino">{opciones}</select>
            </div>
            <div class="campo">
              <label for="{id_}-personas">Personas</label>
              <select id="{id_}-personas" name="personas"><option>1 persona</option><option selected>2 personas</option><option>3 a 5 personas</option><option>6 o más</option></select>
            </div>
          </div>
          <button class="boton boton--jade" type="submit">{titulo_boton}</button>
          <p class="formulario__nota">Te escribimos en menos de 2 horas, con precio cerrado y sin compromiso.</p>
        </form>'''


GRACIAS = '''  <dialog class="gracias" id="gracias" aria-labelledby="gracias-titulo">
    <p class="gracias__icono" aria-hidden="true">🧳</p>
    <h2 id="gracias-titulo">¡Listo! Ya armamos tu viaje</h2>
    <dl></dl>
    <p>Esto es una demostración: en el sitio real, un asesor te escribe por WhatsApp con tu cotización.</p>
    <button class="boton boton--jade" type="button" data-cerrar>Listo</button>
  </dialog>
'''


def pie(nivel, pre="../"):
    return f'''  <footer class="pie">
    <div class="envoltura">
      <p><b>Altiplano</b> es una agencia imaginaria: una demostración de KaFeIA, versión {nivel}. Precios de ejemplo.</p>
      <p>Diseñado y programado por <a href="https://fernandolf.github.io/kafeia/" target="_blank" rel="noopener">KaFeIA</a> · <a href="{pre}../index.html#niveles">Comparar los 3 niveles</a></p>
    </div>
  </footer>
'''


def tarjeta(d, pre="../", con_precio=True):
    clave, nombre, depto, corto, dias, precio, _, _ = d
    precio_txt = f' · <span class="destino__precio">desde {q(precio)}</span>' if con_precio else ""
    return f'''<li class="aparece"><div class="destino"><img class="foto" src="{pre}img/{clave}.webp" width="1280" height="900" alt="" loading="lazy" /><div class="destino__texto"><small>{depto} · {dias}</small><h3>{nombre}</h3><span>{corto}{precio_txt}</span></div></div></li>'''


# ---------- LANDING ----------
def landing():
    destinos = "\n          ".join(tarjeta(d) for d in DESTINOS)
    return cabeza("Altiplano | Viajes por Guatemala · Landing · Demo KaFeIA",
                  "Altiplano, landing de la demostración de KaFeIA: viajes por Guatemala armados por gente de aquí. Elige tu destino y pide tu cotización en 1 minuto.",
                  URL + "landing/") + f'''<body class="landing">
  <header class="cabecera">
    <div class="envoltura">
      {logo("index.html")}
      <a class="boton boton--jade" href="#cotiza">Cotiza tu viaje</a>
    </div>
  </header>
  <main>
    <section class="heroe" aria-labelledby="titulo">
      <div class="envoltura">
        <p class="sobre">Viajes por Guatemala</p>
        <h1 id="titulo"><span class="letras letras--atitlan">Guatemala</span><span class="heroe__lema">Volcanes, lagos y mayas, <em>armados por gente de aquí</em>.</span></h1>
        <p class="heroe__texto">Te armamos el viaje completo: transporte, guía local y hoteles escogidos uno por uno. Tú solo eliges a dónde.</p>
        <div class="botones"><a class="boton boton--jade" href="#cotiza">Cotiza tu viaje</a></div>
        <ul class="cifras"><li><b>15 años</b><span>armando viajes</span></li><li><b>4.9 ★</b><span>en reseñas</span></li><li><b>6</b><span>destinos</span></li></ul>
      </div>
    </section>

    <section class="seccion seccion--papel">
      <div class="envoltura">
        <p class="sobre aparece">Por qué con nosotros</p>
        <h2 class="aparece">Viajas tranquilo, de la puerta del hotel a la vuelta</h2>
        <ul class="rejilla rejilla--3">
          <li class="razon aparece"><p class="razon__icono" aria-hidden="true">🧭</p><h3>Guía de cada lugar</h3><p>Nacieron ahí: te cuentan lo que no sale en las guías, en tu idioma.</p></li>
          <li class="razon aparece"><p class="razon__icono" aria-hidden="true">🚐</p><h3>Transporte privado</h3><p>Te recogemos donde estés. Nada de buses ni horarios que no te sirven.</p></li>
          <li class="razon aparece"><p class="razon__icono" aria-hidden="true">🏡</p><h3>Hoteles escogidos</h3><p>Los visitamos antes: limpios, seguros y con algo especial.</p></li>
        </ul>
      </div>
    </section>

    <section class="seccion">
      <div class="envoltura">
        <p class="sobre aparece">Destinos</p>
        <h2 class="aparece">Seis lugares para enamorarte de Guatemala</h2>
        <ul class="rejilla rejilla--3">
          {destinos}
        </ul>
      </div>
    </section>

    <section class="seccion seccion--tinta">
      <div class="envoltura testimonio aparece">
        <q>Fuimos con mis papás a Atitlán y Antigua. No tuvimos que pensar en nada: solo disfrutar.</q>
        <p>Mariela R., viajó en marzo</p>
      </div>
    </section>

    <section class="seccion seccion--papel" id="cotiza" data-tapa-flotante>
      <div class="envoltura cotiza">
        <div class="cotiza__lado aparece">
          <p class="sobre">Cotiza tu viaje</p>
          <h2>Dinos a dónde y te armamos el resto</h2>
          <p>En menos de 2 horas te mandamos por WhatsApp tu viaje con precio cerrado.</p>
          <ul><li>Sin anticipo para cotizar</li><li>Cambia fechas sin costo hasta 7 días antes</li><li>Atención por WhatsApp todo el viaje</li></ul>
        </div>
        {formulario("l")}
      </div>
    </section>
  </main>
{pie("landing")}  <a class="boton boton--jade flotante" href="#cotiza">Cotiza tu viaje</a>
{GRACIAS}</body>
</html>
'''


# ---------- SITIO WEB ----------
PAGINAS = [("index.html", "Inicio"), ("destinos.html", "Destinos"), ("tours.html", "Tours"), ("nosotros.html", "Nosotros"), ("contacto.html", "Contacto")]


def nav(actual):
    enlaces = "\n        ".join(
        f'<a href="{a}"{" aria-current=\"page\"" if a == actual else ""}>{n}</a>' for a, n in PAGINAS)
    return f'''  <header class="cabecera">
    <div class="envoltura">
      {logo("index.html")}
      <button class="menu-boton" type="button" aria-controls="navegacion" aria-expanded="false" aria-label="Abrir menú">☰</button>
      <nav class="navegacion" id="navegacion" aria-label="Principal">
        {enlaces}
        <a class="boton boton--jade" href="contacto.html#cotiza">Cotiza tu viaje</a>
      </nav>
    </div>
  </header>
'''


def heroe(palabra, foto, lema, texto, botones=True):
    b = '<div class="botones"><a class="boton boton--jade" href="contacto.html#cotiza">Cotiza tu viaje</a> <a class="boton boton--borde" href="destinos.html">Ver destinos</a></div>' if botones else ""
    return f'''    <section class="heroe" aria-labelledby="titulo">
      <div class="envoltura">
        <h1 id="titulo"><span class="letras letras--{foto}">{palabra}</span><span class="heroe__lema">{lema}</span></h1>
        <p class="heroe__texto">{texto}</p>
        {b}
      </div>
    </section>
'''


def pagina_sitio(archivo, titulo, descripcion, cuerpo, flotante=True):
    nombre = dict(PAGINAS)[archivo]
    url = URL + "sitio/" + ("" if archivo == "index.html" else archivo)
    f = '  <a class="boton boton--jade flotante" href="contacto.html#cotiza">Cotiza tu viaje</a>\n' if flotante else ""
    return cabeza(f"{nombre} · Altiplano | Sitio web · Demo KaFeIA", descripcion, url) + f'''<body class="sitio">
{nav(archivo)}  <main>
{cuerpo}  </main>
{pie("sitio web")}{f}{GRACIAS if "data-cotiza" in cuerpo else ""}</body>
</html>
'''


def sitio_inicio():
    destacados = "\n          ".join(tarjeta(d) for d in DESTINOS[:3])
    return heroe("Guatemala", "atitlan", "Volcanes, lagos y mayas, <em>armados por gente de aquí</em>.",
                 "Viajes privados por Guatemala con guía local, transporte y hoteles escogidos uno por uno.") + f'''    <section class="seccion seccion--papel">
      <div class="envoltura">
        <p class="sobre aparece">Los favoritos</p>
        <h2 class="aparece">Por dónde empieza casi todo el mundo</h2>
        <ul class="rejilla rejilla--3">
          {destacados}
        </ul>
        <p class="aparece"><a class="boton boton--borde" href="destinos.html">Ver los 6 destinos</a></p>
      </div>
    </section>
    <section class="seccion">
      <div class="envoltura">
        <p class="sobre aparece">Cómo trabajamos</p>
        <h2 class="aparece">De la idea al viaje, en 3 pasos</h2>
        <ul class="rejilla rejilla--3 pasos">
          <li class="paso aparece"><h3>Nos cuentas</h3><p>Fechas, con quién viajas y qué te emociona. Por WhatsApp o en el formulario.</p></li>
          <li class="paso aparece"><h3>Te lo armamos</h3><p>En 2 horas recibes tu viaje día por día, con precio cerrado.</p></li>
          <li class="paso aparece"><h3>Viajas tranquilo</h3><p>Te acompañamos todo el viaje. Si algo cambia, lo resolvemos nosotros.</p></li>
        </ul>
      </div>
    </section>
    <section class="seccion seccion--tinta">
      <div class="envoltura testimonio aparece">
        <q>Fuimos con mis papás a Atitlán y Antigua. No tuvimos que pensar en nada: solo disfrutar.</q>
        <p>Mariela R., viajó en marzo</p>
      </div>
    </section>
'''


def sitio_destinos():
    bloques = []
    for i, d in enumerate(DESTINOS):
        clave, nombre, depto, corto, dias, precio, largo, incluye = d
        fondo = " seccion--papel" if i % 2 else ""
        palabra = {"antigua": "Antigua", "atitlan": "Atitlán", "chichicastenango": "Chichi", "semuc": "Semuc", "tikal": "Tikal", "livingston": "Livingston"}[clave]
        bloques.append(f'''    <section class="seccion{fondo}" id="{clave}" aria-labelledby="t-{clave}">
      <div class="envoltura">
        <p class="sobre aparece">{depto} · {dias}</p>
        <h2 class="sr-only" id="t-{clave}">{nombre}</h2>
        <p class="letras letras--chica letras--{clave} aparece" aria-hidden="true">{palabra}</p>
        <div class="dos aparece">
          <img class="foto" src="../img/{clave}.webp" width="1280" height="900" alt="Paisaje de {nombre}" loading="lazy" />
          <div><p>{largo}</p><p><b>Desde {q(precio)} por persona.</b></p><p><a class="boton boton--borde" href="tours.html">Ver el tour</a></p></div>
        </div>
      </div>
    </section>
''')
    return heroe("Destinos", "tikal", "Seis lugares, <em>seis Guatemalas</em>.",
                 "Del Caribe a la selva de Petén. Cada destino con lo que hay que ver, comer y escuchar.", botones=False) + "".join(bloques)


def sitio_tours():
    tours = "\n        ".join(
        f'''<li class="tour aparece"><img class="foto" src="../img/{d[0]}.webp" width="1280" height="900" alt="" loading="lazy" /><div><h3>{d[1]}</h3><p>{d[6]}</p><ul class="tour__incluye">{"".join(f"<li>{x}</li>" for x in d[7])}</ul></div><div class="tour__precio"><small>{d[4]} · por persona</small><b>{q(d[5])}</b><a class="boton boton--jade" href="contacto.html#cotiza">Cotizar</a></div></li>'''
        for d in DESTINOS)
    return heroe("Tours", "antigua", "Precio cerrado, <em>sin sorpresas</em>.",
                 "Todos los tours son privados: salen el día que tú quieras, desde tu hotel.", botones=False) + f'''    <section class="seccion seccion--papel">
      <div class="envoltura">
        <ul class="rejilla">
        {tours}
        </ul>
      </div>
    </section>
    <section class="seccion">
      <div class="envoltura preguntas">
        <p class="sobre aparece">Preguntas frecuentes</p>
        <h2 class="aparece">Lo que todos nos preguntan</h2>
        <details class="aparece"><summary>¿Los precios son por persona?</summary><p>Sí, por persona en grupo de 2. Si viajan más, el precio baja; te lo decimos en la cotización.</p></details>
        <details class="aparece"><summary>¿Puedo combinar destinos?</summary><p>Claro: Antigua + Atitlán + Chichicastenango en 4 días es el favorito. Te lo armamos a tu medida.</p></details>
        <details class="aparece"><summary>¿Cómo se paga?</summary><p>50 % para reservar y el resto 7 días antes. Tarjeta, transferencia o depósito.</p></details>
        <details class="aparece"><summary>¿Y si llueve o cambio mis fechas?</summary><p>Cambias fechas sin costo hasta 7 días antes. Si el clima no deja, movemos el plan contigo.</p></details>
      </div>
    </section>
'''


def sitio_nosotros():
    return heroe("Nosotros", "chichicastenango", "Quince años <em>enseñando nuestra casa</em>.",
                 "Somos una agencia pequeña de Xela. Viajamos cada ruta antes de vendértela.", botones=False) + '''    <section class="seccion seccion--papel">
      <div class="envoltura dos">
        <img class="foto aparece" src="../img/semuc.webp" width="1280" height="900" alt="Pozas turquesa de Semuc Champey" loading="lazy" />
        <div class="aparece">
          <p class="sobre">Nuestra historia</p>
          <h2>Empezamos llevando amigos de amigos</h2>
          <p>En 2010 Ana y Luis llevaban a los amigos de sus amigos a conocer el lago. Les gustó tanto que empezaron a recomendarlos.</p>
          <p>Hoy somos 12 personas, pero seguimos igual: grupos pequeños, guías de cada lugar y ningún viaje igual a otro.</p>
        </div>
      </div>
    </section>
    <section class="seccion">
      <div class="envoltura">
        <p class="sobre aparece">Guías</p>
        <h2 class="aparece">Quién te va a acompañar</h2>
        <ul class="rejilla rejilla--3">
          <li class="guia aparece"><p class="guia__cara" aria-hidden="true">R</p><h3>Rosa</h3><p>Atitlán · habla tz'utujil, español e inglés</p></li>
          <li class="guia aparece"><p class="guia__cara" aria-hidden="true">E</p><h3>Esteban</h3><p>Tikal · biólogo, reconoce 200 aves por su canto</p></li>
          <li class="guia aparece"><p class="guia__cara" aria-hidden="true">M</p><h3>Marlon</h3><p>Livingston · garífuna, toca tambor en la cena</p></li>
        </ul>
      </div>
    </section>
'''


def sitio_contacto():
    return heroe("Hablemos", "livingston", "Tu viaje empieza <em>con un mensaje</em>.",
                 "Escríbenos por el formulario o por WhatsApp. Respondemos en menos de 2 horas.", botones=False) + f'''    <section class="seccion seccion--papel" id="cotiza" data-tapa-flotante>
      <div class="envoltura cotiza">
        <div class="cotiza__lado aparece">
          <p class="sobre">Cotiza tu viaje</p>
          <h2>Dinos a dónde y te armamos el resto</h2>
          <p>Oficina en la zona 3 de Quetzaltenango · Lunes a sábado de 8:00 a 18:00.</p>
          <ul><li>Sin anticipo para cotizar</li><li>Cambia fechas sin costo hasta 7 días antes</li><li>Atención por WhatsApp todo el viaje</li></ul>
          <p><a class="boton boton--borde" href="https://www.google.com/maps/dir/?api=1&amp;destination=Zona+3+Quetzaltenango" target="_blank" rel="noopener">📍 Cómo llegar</a></p>
        </div>
        {formulario("c")}
      </div>
    </section>
'''


def main():
    (RAIZ / "landing" / "index.html").write_text(landing(), encoding="utf-8", newline="\n")
    descr = {
        "index.html": ("Altiplano, sitio web de la demostración de KaFeIA: viajes privados por Guatemala con guía local, transporte y hoteles escogidos.", sitio_inicio()),
        "destinos.html": ("Destinos de Altiplano: Antigua, Atitlán, Chichicastenango, Semuc Champey, Tikal y Livingston, con lo que hay que ver en cada uno.", sitio_destinos()),
        "tours.html": ("Tours privados de Altiplano por Guatemala con precio cerrado por persona, qué incluye cada uno y preguntas frecuentes.", sitio_tours()),
        "nosotros.html": ("Quiénes somos en Altiplano: una agencia pequeña de Quetzaltenango con guías de cada lugar y quince años de viajes.", sitio_nosotros()),
        "contacto.html": ("Cotiza tu viaje con Altiplano: escríbenos y en menos de 2 horas te mandamos tu viaje por WhatsApp con precio cerrado.", sitio_contacto()),
    }
    for archivo, (d, cuerpo) in descr.items():
        (RAIZ / "sitio" / archivo).write_text(pagina_sitio(archivo, archivo, d, cuerpo, flotante=archivo != "contacto.html"), encoding="utf-8", newline="\n")


main()
