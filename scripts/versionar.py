"""Pone una versión (?v=<huella>) en cada CSS y JS propio, para que ningún navegador use una copia vieja.

La huella sale del contenido del archivo: si el archivo cambia, cambia el enlace y el navegador lo descarga de nuevo.
Revisa los <link>/<script> de cada HTML y, dentro de los JS, los import("./archivo.js") y los from "./archivo.js".

Uso:  python scripts/versionar.py            (actualiza las versiones)
      python scripts/versionar.py --revisar  (solo revisa; sale con 1 si alguna está vieja, lo usa el CI)
"""
from __future__ import annotations

import hashlib
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent / "sitio"
# href="css/x.css" / src="js/x.js" (con o sin ?v=) en HTML, e import("./x.js") en JS
EN_HTML = re.compile(r'(?P<attr>(?:href|src))="(?P<ruta>(?!https?:|//)[^"?#]+\.(?:css|js))(?:\?v=[0-9a-f]+)?"')
EN_JS = re.compile(r'import\((?P<q>["\'])(?P<ruta>\.{1,2}/[^"\'?#]+\.js)(?:\?v=[0-9a-f]+)?(?P=q)\)')
# import { x } from "./x.js" (módulos que se importan entre sí)
EN_JS_FROM = re.compile(r'(?P<pre>\bfrom\s+)(?P<q>["\'])(?P<ruta>\.{1,2}/[^"\'?#]+\.js)(?:\?v=[0-9a-f]+)?(?P=q)')


def huella(archivo: Path) -> str:
    return hashlib.sha256(archivo.read_bytes()).hexdigest()[:10]


def versionar_texto(archivo: Path, texto: str, patron: re.Pattern[str], armar) -> str:
    def cambio(m: re.Match[str]) -> str:
        destino = (archivo.parent / m["ruta"]).resolve()
        if not destino.is_file():
            return m[0]  # el enlace roto lo reporta lychee
        return armar(m, huella(destino))

    return patron.sub(cambio, texto)


def main() -> int:
    revisar = "--revisar" in sys.argv
    viejos: list[str] = []
    propios = lambda ext: [a for a in sorted(RAIZ.rglob(ext)) if "vendor" not in a.parts]  # noqa: E731
    dinamico = lambda m, h: f'import({m["q"]}{m["ruta"]}?v={h}{m["q"]})'  # noqa: E731
    estatico = lambda m, h: f'{m["pre"]}{m["q"]}{m["ruta"]}?v={h}{m["q"]}'  # noqa: E731

    def pasar(archivo: Path, cambios) -> bool:
        texto = archivo.read_text(encoding="utf-8")
        nuevo = texto
        for patron, armar in cambios:
            nuevo = versionar_texto(archivo, nuevo, patron, armar)
        if nuevo == texto:
            return False
        nombre = archivo.relative_to(RAIZ.parent).as_posix()
        if nombre not in viejos:
            viejos.append(nombre)
        if not revisar:
            archivo.write_text(nuevo, encoding="utf-8", newline="\n")
        return True

    # Primero los JS: un módulo importa a otro que importa a otro, así que se repite hasta que nada cambie
    for _ in range(10):
        cambio = [pasar(a, [(EN_JS, dinamico), (EN_JS_FROM, estatico)]) for a in propios("*.js")]
        if revisar or not any(cambio):
            break
    # Después los HTML que los cargan
    for archivo in propios("*.html"):
        pasar(archivo, [(EN_HTML, lambda m, h: f'{m["attr"]}="{m["ruta"]}?v={h}"')])

    if revisar and viejos:
        print("Versiones viejas en: " + ", ".join(viejos))
        print("Corre: python scripts/versionar.py")
        return 1
    print("Versiones al día" if not viejos else "Actualizado: " + ", ".join(viejos))
    return 0


if __name__ == "__main__":
    sys.exit(main())
