"""Servidor local que aplica sitio/_headers igual que Cloudflare Pages, para probar la CSP antes de publicar.

Uso: python scripts/servir.py [puerto]   ->  http://127.0.0.1:5530/
"""
from __future__ import annotations

import fnmatch
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent / "sitio"


def leer_cabeceras() -> list[tuple[str, list[tuple[str, str]]]]:
    reglas: list[tuple[str, list[tuple[str, str]]]] = []
    for linea in (RAIZ / "_headers").read_text(encoding="utf-8").splitlines():
        if not linea.strip() or linea.lstrip().startswith("#"):
            continue
        if not linea[0].isspace():
            reglas.append((linea.strip(), []))
        elif reglas and ":" in linea:
            k, v = linea.strip().split(":", 1)
            reglas[-1][1].append((k.strip(), v.strip()))
    return reglas


class Manejador(SimpleHTTPRequestHandler):
    reglas = leer_cabeceras()
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".webp": "image/webp"}

    def end_headers(self) -> None:
        ruta = self.path.split("?")[0]
        for patron, cabeceras in self.reglas:
            if fnmatch.fnmatch(ruta, patron):
                for k, v in cabeceras:
                    if k == "Strict-Transport-Security":  # HSTS no aplica en http local
                        continue
                    if k == "Content-Security-Policy":  # en local no hay https que exigir
                        v = v.replace("; upgrade-insecure-requests", "")
                    self.send_header(k, v)
        # En local siempre la versión nueva: si no, el navegador muestra CSS o JS viejos después de un cambio
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    puerto = int(sys.argv[1]) if len(sys.argv) > 1 else 5530
    print(f"Sirviendo {RAIZ} en http://127.0.0.1:{puerto}/ con las cabeceras de _headers")
    ThreadingHTTPServer(("127.0.0.1", puerto), partial(Manejador, directory=str(RAIZ))).serve_forever()
