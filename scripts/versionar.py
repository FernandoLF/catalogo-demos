"""Pone una versión (?v=<huella>) en cada CSS y JS propio, para que ningún navegador use una copia vieja.

La huella sale del contenido del archivo: si el archivo cambia, cambia el enlace y el navegador lo descarga de nuevo.
Revisa los <link>/<script> de cada HTML y los import("./archivo.js") dentro de los JS.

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


def huella(archivo: Path) -> str:
    return hashlib.sha256(archivo.read_bytes()).hexdigest()[:10]


def versionar(archivo: Path, patron: re.Pattern[str], armar) -> str:
    texto = archivo.read_text(encoding="utf-8")

    def cambio(m: re.Match[str]) -> str:
        destino = (archivo.parent / m["ruta"]).resolve()
        if not destino.is_file():
            return m[0]  # el enlace roto lo reporta lychee
        return armar(m, huella(destino))

    return patron.sub(cambio, texto)


def main() -> int:
    revisar = "--revisar" in sys.argv
    viejos = []
    # Primero los JS (sus import cambian su propia huella), después los HTML que los cargan
    pasos = [
        (sorted(RAIZ.rglob("*.js")), EN_JS, lambda m, h: f'import({m["q"]}{m["ruta"]}?v={h}{m["q"]})'),
        (sorted(RAIZ.rglob("*.html")), EN_HTML, lambda m, h: f'{m["attr"]}="{m["ruta"]}?v={h}"'),
    ]
    for archivos, patron, armar in pasos:
        for archivo in archivos:
            if "vendor" in archivo.parts:
                continue
            nuevo = versionar(archivo, patron, armar)
            if nuevo != archivo.read_text(encoding="utf-8"):
                viejos.append(archivo.relative_to(RAIZ.parent).as_posix())
                if not revisar:
                    archivo.write_text(nuevo, encoding="utf-8", newline="\n")

    if revisar and viejos:
        print("Versiones viejas en: " + ", ".join(viejos))
        print("Corre: python scripts/versionar.py")
        return 1
    print("Versiones al día" if not viejos else "Actualizado: " + ", ".join(viejos))
    return 0


if __name__ == "__main__":
    sys.exit(main())
