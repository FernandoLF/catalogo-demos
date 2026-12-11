"""Revisa seguridad y SEO básico de todas las páginas del catálogo.

Uso: python scripts/revisar_sitio.py   (sale con código 1 si encuentra problemas)
"""
from __future__ import annotations

import re
import sys
from html.parser import HTMLParser
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent / "sitio"
CABECERAS_OBLIGATORIAS = [
    "Content-Security-Policy",
    "X-Content-Type-Options",
    "X-Frame-Options",
    "Referrer-Policy",
    "Permissions-Policy",
    "Strict-Transport-Security",
]
PROHIBIDOS_EN_SITIO = {".env", ".pem", ".key", ".p12", ".sqlite", ".db"}


class Pagina(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.problemas: list[str] = []
        self.titulo = False
        self.descripcion = False
        self.viewport = False
        self.lang = False
        self.h1 = 0
        self._en_script_en_linea = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        a = {k: (v or "") for k, v in attrs}
        linea = self.getpos()[0]
        for nombre, valor in a.items():
            if nombre.startswith("on"):
                self.problemas.append(f"línea {linea}: evento en línea '{nombre}' (la CSP lo bloquea; usa addEventListener)")
            if nombre == "style":
                self.problemas.append(f"línea {linea}: atributo style (la CSP lo bloquea; usa una clase)")
            if nombre in {"href", "src", "action"}:
                if valor.lower().startswith("javascript:"):
                    self.problemas.append(f"línea {linea}: enlace javascript:")
                if valor.startswith("http://"):
                    self.problemas.append(f"línea {linea}: recurso sin HTTPS: {valor}")
        if tag == "html" and a.get("lang"):
            self.lang = True
        if tag == "title":
            self.titulo = True
        if tag == "meta" and a.get("name") == "description" and len(a.get("content", "")) >= 50:
            self.descripcion = True
        if tag == "meta" and a.get("name") == "viewport":
            self.viewport = True
        if tag == "h1":
            self.h1 += 1
        if tag == "script":
            tipo = a.get("type", "")
            if "src" not in a and tipo != "application/ld+json":
                self.problemas.append(f"línea {linea}: <script> en línea (la CSP lo bloquea; va en un .js)")
            if a.get("src", "").startswith(("http://", "https://", "//")):
                self.problemas.append(f"línea {linea}: script de un dominio externo: {a['src']}")
        if tag == "a" and a.get("target") == "_blank" and "noopener" not in a.get("rel", ""):
            self.problemas.append(f"línea {linea}: target=_blank sin rel=noopener")


def revisar() -> list[str]:
    errores: list[str] = []
    cab = RAIZ / "_headers"
    if not cab.exists():
        errores.append("falta sitio/_headers con las cabeceras de seguridad")
    else:
        texto = cab.read_text(encoding="utf-8")
        errores += [f"_headers: falta {c}" for c in CABECERAS_OBLIGATORIAS if c not in texto]
        if "'unsafe-inline'" in texto or "'unsafe-eval'" in texto:
            errores.append("_headers: la CSP no debe permitir 'unsafe-inline' ni 'unsafe-eval'")

    for archivo in RAIZ.rglob("*"):
        if archivo.is_file() and (archivo.suffix.lower() in PROHIBIDOS_EN_SITIO or archivo.name.startswith(".env")):
            errores.append(f"{archivo.relative_to(RAIZ)}: este tipo de archivo no se publica")

    for html in sorted(RAIZ.rglob("*.html")):
        rel = html.relative_to(RAIZ)
        p = Pagina()
        p.feed(html.read_text(encoding="utf-8"))
        errores += [f"{rel}: {x}" for x in p.problemas]
        for ok, msg in [
            (p.lang, "falta lang en <html>"),
            (p.titulo, "falta <title>"),
            (p.descripcion, "falta meta description (mínimo 50 caracteres)"),
            (p.viewport, "falta meta viewport"),
            (p.h1 == 1, f"debe tener exactamente un <h1> (tiene {p.h1})"),
        ]:
            if not ok:
                errores.append(f"{rel}: {msg}")

    for js in RAIZ.rglob("*.js"):
        if "vendor" in js.parts:
            continue
        texto = js.read_text(encoding="utf-8")
        for patron, msg in [
            (r"\beval\s*\(", "eval()"),
            (r"new\s+Function\s*\(", "new Function()"),
            (r"\.innerHTML\s*=", "innerHTML (usa textContent o createElement)"),
            (r"\b(window\.)?(alert|confirm)\s*\(", "alert/confirm del navegador (usa un diálogo propio)"),
        ]:
            if re.search(patron, texto):
                errores.append(f"{js.relative_to(RAIZ)}: no usar {msg}")
    return errores


if __name__ == "__main__":
    encontrados = revisar()
    for e in encontrados:
        print("✗", e)
    print(f"{'Sin problemas' if not encontrados else f'{len(encontrados)} problema(s)'} en {RAIZ.name}/")
    sys.exit(1 if encontrados else 0)
