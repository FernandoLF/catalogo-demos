"""Genera las páginas del sitio web y la landing de Brío (gimnasio). El Premium (gimnasio/index.html) se edita a mano.

Uso (desde la raíz del repo):  python generadores/gimnasio.py  y luego  python scripts/versionar.py
Ojo: reescribe las páginas; si editas un HTML a mano, pasa el cambio también aquí.
"""
import io, sys
R = str(__import__('pathlib').Path(__file__).resolve().parent.parent / 'sitio' / 'gimnasio') + '/'
URL = 'https://catalogo-demos.pages.dev/gimnasio/'

def head(titulo, desc, ruta):
    return f'''<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{titulo}</title>
  <meta name="description" content="{desc}" />
  <meta name="theme-color" content="#14161a" />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="es_GT" />
  <meta property="og:title" content="{titulo}" />
  <meta property="og:description" content="{desc}" />
  <meta property="og:url" content="{URL}{ruta}" />
  <meta property="og:image" content="{URL}img/compartir.jpg" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="canonical" href="{URL}{ruta}" />
  <link rel="icon" href="../img/favicon.svg" type="image/svg+xml" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="../css/niveles.css" />
  <script type="module" src="../js/niveles.js"></script>
</head>
'''

def formulario(titulo='Tu primera semana, gratis', texto='Sin contrato y sin tarjeta. Te escribimos por WhatsApp para darte la bienvenida.', boton='Quiero mi semana gratis', con_plan=False, h='h2'):
    plan = '''
      <div class="campo">
        <label for="f-plan">Plan que te interesa</label>
        <select id="f-plan" name="plan"><option>2 días por semana · Q250</option><option selected>3 días por semana · Q350</option><option>Libre · Q450</option></select>
      </div>''' if con_plan else ''
    return f'''<form class="formulario" data-inscripcion data-demo novalidate>
      <{h}>{titulo}</{h}>
      <p>{texto}</p>
      <div class="campo">
        <label for="f-nombre">Tu nombre</label>
        <input id="f-nombre" name="nombre" type="text" required autocomplete="name" aria-describedby="a-nombre" />
        <p class="campo__aviso" id="a-nombre" aria-live="polite"></p>
      </div>
      <div class="campo">
        <label for="f-whatsapp">Tu WhatsApp</label>
        <input id="f-whatsapp" name="whatsapp" type="tel" required inputmode="tel" autocomplete="tel" pattern="[0-9 +\\-]{{8,15}}" aria-describedby="a-whatsapp" />
        <p class="campo__aviso" id="a-whatsapp" aria-live="polite"></p>
      </div>
      <div class="campo">
        <label for="f-meta">Lo que quieres sentir</label>
        <select id="f-meta" name="meta"><option>Fuerza</option><option>Energía</option><option>Bajar de peso</option><option>Flexibilidad</option></select>
      </div>{plan}
      <button class="boton boton--brasa" type="submit">{boton}</button>
    </form>'''

GRACIAS = '''
  <dialog class="gracias" id="gracias" aria-labelledby="gracias-titulo">
    <p class="gracias__icono" aria-hidden="true">♥</p>
    <h2 id="gracias-titulo">¡Nos vemos el lunes!</h2>
    <dl></dl>
    <p>Esto es una demostración: en el sitio real, el coach te escribe por WhatsApp para darte la bienvenida.</p>
    <button class="boton boton--brasa" type="button" data-cerrar>Listo</button>
  </dialog>'''

def pie(nivel):
    return f'''
  <footer class="pie">
    <p>Brío es un gimnasio imaginario. Esta es la versión <b>{nivel}</b>; mira también la <a href="../index.html">versión Premium</a>.</p>
    <p>Diseñado y programado por <a href="https://fernandolf.github.io/kafeia/" target="_blank" rel="noopener">KaFeIA</a> · <a href="../../index.html#niveles">Comparar los 3 niveles</a></p>
  </footer>'''

CLASES = [
    ('fuerza', 'Fuerza', 'Barra, mancuernas y técnica. Grupos de 8, con tu carga anotada.', 'Lun · Mié · Vie · 6:00 y 19:00', 'Mujer levantando una barra con confianza'),
    ('funcional', 'Funcional', 'Circuitos de 45 minutos que te dejan con energía para todo el día.', 'Lun a Vie · 6:00, 12:00 y 19:00', 'Grupo entrenando con pesas rusas'),
    ('boxeo', 'Boxeo', 'Cardio que no se siente como cardio. Sacas el estrés del día.', 'Mar · Jue · 19:00 y Sáb · 9:00', 'Hombre golpeando un saco de boxeo'),
    ('yoga', 'Yoga y movilidad', 'Respiración, espalda libre y un cuerpo que se mueve sin dolor.', 'Lun · Mié · Vie · 6:00 y Sáb · Dom · 8:00', 'Clase de yoga al amanecer'),
]
COACHES = [
    ('coach-1', 'Andrea', 'Fuerza y funcional', 'Nadie empieza fuerte. Empiezas, y te vuelves fuerte.', '8 años entrenando a personas que nunca habían tocado una barra. Te enseña la técnica antes que el peso.', 'Andrea, coach de fuerza, sonriendo con los brazos cruzados'),
    ('coach-2', 'Marvin', 'Boxeo y cardio', 'Aquí el único rival es tu yo de ayer.', 'Exboxeador amateur. Sus clases son intensas pero cada quien va a su ritmo.', 'Marvin, coach de boxeo, sonriendo'),
    ('coach-3', 'Lucía', 'Yoga y movilidad', 'Respira. Tu cuerpo sabe el camino.', 'Instructora certificada de yoga. Ideal si vienes con la espalda cansada de la oficina.', 'Lucía, instructora de yoga, sonriendo en el estudio'),
]
def clases_html(ruta_img='../img/'):
    return '\n'.join(f'''        <li class="clase-foto aparece"><img class="foto" src="{ruta_img}clases/{c}.webp" width="900" height="675" alt="{alt}" loading="lazy" /><h3>{n}</h3><p>{t}</p><p class="dato">{d}</p></li>''' for c, n, t, d, alt in CLASES)
def coaches_html(con_bio=False):
    return '\n'.join(f'''        <li class="coach-foto aparece"><img class="foto" src="../img/coaches/{f}.webp" width="600" height="800" alt="{alt}" loading="lazy" /><h3>{n}</h3><p class="rol">{r}</p><q>{q}</q>{f'<p>{b}</p>' if con_bio else ''}</li>''' for f, n, r, q, b, alt in COACHES)

def escribir(ruta, texto):
    io.open(R + ruta, 'w', encoding='utf-8', newline='\n').write(texto)

# ---------------- LANDING ----------------
escribir('landing/index.html', head('Brío | Tu primera semana gratis · Landing · Demo KaFeIA',
  'Brío, versión landing de la demostración de KaFeIA: una sola página con un solo objetivo, apartar tu primera semana gratis en el gimnasio.', 'landing/') + f'''<body class="landing">
  <main>
    <section class="heroe" data-tapa-flotante aria-labelledby="titulo">
      <img class="heroe__foto" src="../img/portada.webp" width="1920" height="1080" alt="" />
      <div class="envoltura">
        <div>
          <span class="marca-chica">BRÍO</span>
          <h1 id="titulo">Tu primera semana es <em>gratis</em></h1>
          <p class="heroe__lema">Entrena con coach en grupos de 8, en zona 10. Sin contrato: si no te gusta, no pagas nada.</p>
          <p class="cinta"><span>Grupos pequeños</span><span>Coach que te conoce</span><span>De 6:00 a 19:00</span></p>
        </div>
        <div id="apartar">
    {formulario(h="h2")}
        </div>
      </div>
    </section>

    <section class="seccion" aria-labelledby="razones">
      <div class="envoltura">
        <p class="sobre aparece">Por qué Brío</p>
        <h2 id="razones" class="aparece">Vienes una vez y te quedas</h2>
        <ul class="rejilla rejilla--3">
          <li class="tarjeta aparece"><p class="tarjeta__icono" aria-hidden="true">👥</p><h3>Grupos de 8</h3><p>Nadie se pierde en la multitud: el coach te ve, te corrige y te anima.</p></li>
          <li class="tarjeta aparece"><p class="tarjeta__icono" aria-hidden="true">📈</p><h3>Tu avance anotado</h3><p>Cada semana sabes cuánto más levantas, corres o te estiras.</p></li>
          <li class="tarjeta aparece"><p class="tarjeta__icono" aria-hidden="true">⏰</p><h3>A tu hora</h3><p>Clases a las 6:00, 12:00 y 19:00, y los fines de semana por la mañana.</p></li>
        </ul>
      </div>
    </section>

    <section class="seccion" aria-label="Fotos de las clases">
      <div class="envoltura franja">
        <img class="foto aparece" src="../img/clases/fuerza.webp" width="900" height="675" alt="Clase de fuerza" loading="lazy" />
        <img class="foto aparece" src="../img/clases/funcional.webp" width="900" height="675" alt="Clase funcional" loading="lazy" />
        <img class="foto aparece" src="../img/clases/boxeo.webp" width="900" height="675" alt="Clase de boxeo" loading="lazy" />
        <img class="foto aparece" src="../img/clases/yoga.webp" width="900" height="675" alt="Clase de yoga" loading="lazy" />
      </div>
    </section>

    <section class="seccion" aria-label="Palabras de la coach">
      <div class="envoltura voz aparece">
        <img class="foto" src="../img/coaches/coach-1.webp" width="600" height="800" alt="Andrea, coach de fuerza" loading="lazy" />
        <blockquote>«Nadie empieza fuerte. Empiezas, y te vuelves fuerte.»<cite>Andrea · Coach de fuerza</cite></blockquote>
      </div>
    </section>

    <section class="seccion cierre" data-tapa-flotante aria-labelledby="cierre">
      <div class="envoltura aparece">
        <h2 id="cierre">¿Empezamos el lunes?</h2>
        <p>Una semana completa, todas las clases, sin pagar nada.</p>
        <a class="boton boton--brasa" href="#apartar">Apartar mi semana gratis</a>
      </div>
    </section>
  </main>
  <a class="boton boton--brasa flotante" href="#apartar">Semana gratis</a>
{pie('Landing')}
{GRACIAS}
</body>
</html>
''')

# ---------------- SITIO WEB ----------------
MENU = [('index.html', 'Inicio'), ('clases.html', 'Clases'), ('coaches.html', 'Coaches'), ('precios.html', 'Precios'), ('contacto.html', 'Contacto')]
def cabecera(actual):
    enlaces = '\n'.join(f'''        <a href="{h}"{' aria-current="page"' if h == actual else ''}>{t}</a>''' for h, t in MENU)
    return f'''  <header class="cabecera">
    <div class="envoltura">
      <a class="logo" href="index.html">BRÍO</a>
      <button class="menu-boton" type="button" aria-controls="navegacion" aria-expanded="false" aria-label="Abrir menú">☰</button>
      <nav class="navegacion" id="navegacion" aria-label="Principal">
{enlaces}
        <a class="boton boton--brasa" href="contacto.html">Semana gratis</a>
      </nav>
    </div>
  </header>
'''
def pagina(archivo, titulo, desc, cuerpo):
    escribir('sitio/' + archivo, head(f'{titulo} · Brío | Sitio web · Demo KaFeIA', desc, 'sitio/' + ('' if archivo == 'index.html' else archivo)) + '<body class="sitio">\n' + cabecera(archivo) + '  <main>\n' + cuerpo + '  </main>\n' + pie('Sitio web') + (GRACIAS if 'data-inscripcion' in cuerpo else '') + '\n</body>\n</html>\n')

BANDA = '''    <section class="seccion">
      <div class="envoltura banda-cta aparece">
        <h2>Tu primera semana es gratis</h2>
        <a class="boton boton--brasa" href="contacto.html">Apartar mi lugar</a>
      </div>
    </section>
'''

pagina('index.html', 'Inicio', 'Brío, versión sitio web de la demostración de KaFeIA: gimnasio en zona 10 con clases de fuerza, funcional, boxeo y yoga, coaches, precios y contacto.', f'''    <section class="heroe" aria-labelledby="titulo">
      <img class="heroe__foto" src="../img/portada.webp" width="1920" height="1080" alt="" />
      <div class="envoltura">
        <span class="marca-chica">Gimnasio · Zona 10</span>
        <h1 id="titulo">Entrena con quien <em>te conoce</em></h1>
        <p class="heroe__lema">Grupos de 8, coaches que anotan tu avance y horarios que se acomodan a tu día.</p>
        <p class="cinta"><span>Fuerza</span><span>Funcional</span><span>Boxeo</span><span>Yoga</span></p>
        <p><a class="boton boton--brasa" href="contacto.html">Primera semana gratis</a> <a class="boton boton--borde" href="clases.html">Ver clases</a></p>
      </div>
    </section>
    <section class="seccion">
      <div class="envoltura">
        <p class="sobre aparece">Clases</p>
        <h2 class="aparece">Elige cómo quieres moverte</h2>
        <ul class="rejilla rejilla--4">
{clases_html()}
        </ul>
      </div>
    </section>
    <section class="seccion">
      <div class="envoltura">
        <p class="sobre aparece">Coaches</p>
        <h2 class="aparece">Quién te acompaña</h2>
        <ul class="rejilla rejilla--3">
{coaches_html()}
        </ul>
      </div>
    </section>
{BANDA}''')

filas = [('6:00', 'Fuerza · Yoga', 'Funcional', 'Fuerza · Yoga', 'Funcional', 'Fuerza · Yoga', '', ''),
         ('8:00', '', '', '', '', '', 'Yoga', 'Yoga'),
         ('9:00', '', '', '', '', '', 'Boxeo', ''),
         ('12:00', 'Funcional', 'Funcional', 'Funcional', 'Funcional', 'Funcional', '', ''),
         ('19:00', 'Fuerza · Funcional', 'Boxeo · Funcional', 'Fuerza · Funcional', 'Boxeo · Funcional', 'Fuerza · Funcional', '', '')]
tabla = '\n'.join('            <tr><td><b>' + f[0] + '</b></td>' + ''.join(f'<td>{c}</td>' for c in f[1:]) + '</tr>' for f in filas)
pagina('clases.html', 'Clases', 'Clases de Brío: fuerza, funcional, boxeo y yoga en grupos de 8, con el horario de toda la semana. Demostración de KaFeIA, versión sitio web.', f'''    <section class="pagina-titulo">
      <div class="envoltura">
        <p class="sobre">Clases</p>
        <h1>Cuatro formas de sentirte mejor</h1>
        <p>Todas en grupos de 8 y de 45 a 60 minutos. Puedes combinarlas como quieras.</p>
      </div>
    </section>
    <section class="seccion">
      <div class="envoltura">
        <ul class="rejilla rejilla--4">
{clases_html()}
        </ul>
      </div>
    </section>
    <section class="seccion">
      <div class="envoltura aparece">
        <h2>Horario de la semana</h2>
        <div class="tabla-scroll">
          <table class="horario">
            <thead><tr><th scope="col">Hora</th><th scope="col">Lun</th><th scope="col">Mar</th><th scope="col">Mié</th><th scope="col">Jue</th><th scope="col">Vie</th><th scope="col">Sáb</th><th scope="col">Dom</th></tr></thead>
            <tbody>
{tabla}
            </tbody>
          </table>
        </div>
      </div>
    </section>
{BANDA}''')

pagina('coaches.html', 'Coaches', 'Los coaches de Brío: Andrea en fuerza y funcional, Marvin en boxeo y Lucía en yoga y movilidad. Demostración de KaFeIA, versión sitio web.', f'''    <section class="pagina-titulo">
      <div class="envoltura">
        <p class="sobre">Coaches</p>
        <h1>Te conocen por tu nombre</h1>
        <p>Cada coach lleva tu avance y ajusta la clase a tu ritmo.</p>
      </div>
    </section>
    <section class="seccion">
      <div class="envoltura">
        <ul class="rejilla rejilla--3">
{coaches_html(True)}
        </ul>
      </div>
    </section>
{BANDA}''')

pagina('precios.html', 'Precios', 'Precios de Brío: 2 días por semana Q250, 3 días Q350 o libre Q450 al mes, con la primera semana gratis. Demostración de KaFeIA, versión sitio web.', '''    <section class="pagina-titulo">
      <div class="envoltura">
        <p class="sobre">Precios</p>
        <h1>Sin contrato, sin sorpresas</h1>
        <p>Pagas mes a mes y la primera semana es gratis. Si no te gusta, no pagas nada.</p>
      </div>
    </section>
    <section class="seccion">
      <div class="envoltura">
        <ul class="rejilla rejilla--3">
          <li class="tarjeta plan-precio aparece"><h3>2 días</h3><p class="cifra">Q250 <small>al mes</small></p><ul><li>Cualquier clase</li><li>Tu avance anotado</li></ul><a class="boton boton--borde" href="contacto.html">Empezar</a></li>
          <li class="tarjeta plan-precio destacado aparece"><span class="etiqueta">El más elegido</span><h3>3 días</h3><p class="cifra">Q350 <small>al mes</small></p><ul><li>Cualquier clase</li><li>Plan según tu meta</li><li>Revisión con tu coach cada mes</li></ul><a class="boton boton--brasa" href="contacto.html">Empezar</a></li>
          <li class="tarjeta plan-precio aparece"><h3>Libre</h3><p class="cifra">Q450 <small>al mes</small></p><ul><li>Todas las clases que quieras</li><li>Plan según tu meta</li><li>Revisión cada 2 semanas</li></ul><a class="boton boton--borde" href="contacto.html">Empezar</a></li>
        </ul>
      </div>
    </section>
    <section class="seccion">
      <div class="envoltura preguntas aparece">
        <h2>Preguntas frecuentes</h2>
        <details><summary>¿Necesito experiencia?</summary><p>No. La primera semana el coach te enseña la técnica y ajusta todo a tu nivel.</p></details>
        <details><summary>¿Puedo cambiar de plan?</summary><p>Sí, cuando quieras. El cambio aplica desde el mes siguiente.</p></details>
        <details><summary>¿Hay parqueo?</summary><p>Sí, gratis para socios mientras entrenas.</p></details>
      </div>
    </section>
''')

pagina('contacto.html', 'Contacto', 'Contacto de Brío: aparta tu primera semana gratis, horario de atención y cómo llegar al gimnasio en zona 10. Demostración de KaFeIA, versión sitio web.', f'''    <section class="pagina-titulo">
      <div class="envoltura">
        <p class="sobre">Contacto</p>
        <h1>Aparta tu semana gratis</h1>
        <p>Déjanos tus datos y el coach te escribe por WhatsApp hoy mismo.</p>
      </div>
    </section>
    <section class="seccion">
      <div class="envoltura contacto">
    {formulario(titulo='Tus datos', texto='Sin contrato y sin tarjeta.', boton='Apartar mi lugar', con_plan=True)}
        <div class="aparece">
          <div class="mapa"><p>📍 Zona 10, Ciudad de Guatemala<br /><small>(mapa de ejemplo)</small></p></div>
          <ul class="datos">
            <li><b>Horario</b>Lunes a viernes de 5:30 a 21:00 · Sábado y domingo de 7:30 a 12:00</li>
            <li><b>WhatsApp</b>5555 0000 (de ejemplo)</li>
            <li><b>Parqueo</b>Gratis para socios</li>
          </ul>
        </div>
      </div>
    </section>
''')
print('ok')
