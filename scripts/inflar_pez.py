"""Convierte la foto de un pez de perfil (fondo blanco o PNG transparente, cabeza a la izquierda) en un modelo 3D .glb.

El contorno se "infla": el centro del cuerpo queda grueso y las aletas delgadas. La foto se pega por
los dos lados. Visto de perfil se ve como la foto real, y en la página nada, abre la boca y suelta burbujas.

Uso:  python scripts/inflar_pez.py originales/acuario/pez-cirujano.jpg sitio/acuario/modelos/pez-cirujano.glb
      [--grosor 0.16]  (medio grosor máximo, en proporción al largo)
"""

import argparse
import io
import json
import struct
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

LARGO = 3.2  # largo del pez en la escena (igual que los demás modelos)
COLUMNAS = 90  # resolución de la malla a lo largo del pez


def mascara(im: Image.Image) -> np.ndarray:
    """Pez = lo que no es blanco. Los huecos blancos grandes (entre aletas) quedan abiertos."""
    if "A" in im.getbands():
        # PNG con fondo transparente: el pez es lo que no es transparente
        pez = ndimage.binary_opening(np.asarray(im.getchannel("A")) > 128, iterations=2)
    else:
        a = np.asarray(im.convert("RGB")).astype(np.int16)
        blanco = (a.min(axis=2) > 228) & (np.ptp(a, axis=2) < 30)
        pez = ndimage.binary_opening(~blanco, iterations=2)
    etiquetas, n = ndimage.label(pez)
    if n == 0:
        sys.exit("No se encontró el pez: ¿la foto tiene fondo blanco?")
    tamanos = ndimage.sum(pez, etiquetas, range(1, n + 1))
    pez = etiquetas == (int(np.argmax(tamanos)) + 1)
    # Huecos: los chiquitos (brillos blancos de la foto) se rellenan; los grandes (el espacio entre
    # una aleta y el cuerpo) se dejan abiertos, para que no salga una mancha blanca
    huecos, n = ndimage.label(ndimage.binary_fill_holes(pez) & ~pez)
    if n:
        areas = ndimage.sum(np.ones_like(pez), huecos, range(1, n + 1))
        chicos = [k + 1 for k, a in enumerate(areas) if a < pez.sum() * 0.0015]
        pez |= np.isin(huecos, chicos)
    return pez


def textura(im: Image.Image, pez: np.ndarray) -> bytes:
    """Rellena el fondo con el color del borde más cercano, para que no salga un filo blanco."""
    a = np.asarray(im.convert("RGB"))
    _, (iy, ix) = ndimage.distance_transform_edt(~pez, return_indices=True)
    rellena = Image.fromarray(a[iy, ix])
    rellena.thumbnail((1024, 1024), Image.LANCZOS)
    bio = io.BytesIO()
    rellena.save(bio, "JPEG", quality=85, optimize=True)
    return bio.getvalue()


def malla(pez: np.ndarray, grosor: float):
    alto_img, ancho_img = pez.shape
    ys, xs = np.nonzero(pez)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    escala = LARGO / (x1 - x0)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    paso = (x1 - x0) / COLUMNAS
    dist = ndimage.distance_transform_edt(pez)
    dmax = dist.max()
    # Para cada pixel del pez, el pixel de fondo más cercano: sirve para pegar el borde de la malla al contorno real
    _, (fy, fx) = ndimage.distance_transform_edt(pez, return_indices=True)

    gx = np.arange(x0 - paso, x1 + 2 * paso, paso)
    gy = np.arange(y0 - paso, y1 + 2 * paso, paso)
    nx, ny = len(gx), len(gy)

    def adentro(px, py):
        i, j = int(round(py)), int(round(px))
        return 0 <= i < alto_img and 0 <= j < ancho_img and pez[i, j]

    dentro = np.array([[adentro(px, py) for px in gx] for py in gy])
    # Un cuadro entra si sus 4 esquinas están dentro del pez
    cuadros = dentro[:-1, :-1] & dentro[1:, :-1] & dentro[:-1, 1:] & dentro[1:, 1:]
    usado = np.zeros_like(dentro)
    usado[:-1, :-1] |= cuadros
    usado[1:, :-1] |= cuadros
    usado[:-1, 1:] |= cuadros
    usado[1:, 1:] |= cuadros
    # Borde = vértice usado que toca un cuadro vacío: ahí el grosor es cero y los dos lados se unen
    lleno = np.zeros((ny + 1, nx + 1), bool)
    lleno[1:-1, 1:-1] = cuadros
    borde = usado & ~(lleno[:-1, :-1] & lleno[1:, :-1] & lleno[:-1, 1:] & lleno[1:, 1:])

    pos, uv, idx = [], [], []
    indice = {}
    for lado in (1, -1):
        for j in range(ny):
            for i in range(nx):
                if not usado[j, i]:
                    continue
                px, py = gx[i], gy[j]
                if borde[j, i]:
                    # Sin esto el borde sale en escalones: se mueve el vértice al contorno de la foto
                    k, m = int(round(py)), int(round(px))
                    px, py = px + (fx[k, m] - px) * 0.9, py + (fy[k, m] - py) * 0.9
                d = 0.0 if borde[j, i] else dist[int(round(py)), int(round(px))] / dmax
                z = lado * grosor * LARGO * np.sqrt(max(d, 0.0)) * (1 - 0.15 * d)
                # Cabeza a la izquierda en la foto -> cabeza hacia +X en la escena
                pos.append((-(px - cx) * escala, -(py - cy) * escala, z))
                uv.append((px / ancho_img, py / alto_img))
                indice[(lado, j, i)] = len(pos) - 1
        for j in range(ny - 1):
            for i in range(nx - 1):
                if not cuadros[j, i]:
                    continue
                a, b = indice[(lado, j, i)], indice[(lado, j, i + 1)]
                c, d = indice[(lado, j + 1, i)], indice[(lado, j + 1, i + 1)]
                # Con X invertida y Y hacia abajo en la foto, este orden mira hacia +Z en el lado 1
                tris = [(a, b, c), (b, d, c)] if lado == 1 else [(a, c, b), (b, c, d)]
                idx.extend(tris)

    pos = np.array(pos, np.float32)
    idx = np.array(idx, np.uint32)
    # Verifica la orientación del primer triángulo del lado 1 y corrige si hace falta
    a, b, c = pos[idx[0]]
    if np.cross(b - a, c - a)[2] < 0:
        idx = idx[:, [0, 2, 1]]

    # Normales suaves, soldando los vértices del borde (que comparten posición en los dos lados)
    normales = np.zeros_like(pos)
    caras = np.cross(pos[idx[:, 1]] - pos[idx[:, 0]], pos[idx[:, 2]] - pos[idx[:, 0]])
    clave = {tuple(np.round(p, 5)): k for k, p in enumerate(pos)}
    grupo = np.array([clave[tuple(np.round(p, 5))] for p in pos])
    for k in range(3):
        np.add.at(normales, grupo[idx[:, k]], caras)
    normales = normales[grupo]
    normales /= np.linalg.norm(normales, axis=1, keepdims=True).clip(1e-9)

    # Boca: el punto más adelantado de la cabeza, buscado en la franja media del pez
    medio = np.abs(pos[:, 1]) < 0.35 * np.abs(pos[:, 1]).max()
    punta = pos[medio][np.argmax(pos[medio][:, 0])]
    boca = [float(punta[0] - 0.2), float(punta[1])]
    return pos, normales.astype(np.float32), np.array(uv, np.float32), idx, boca


def escribir_glb(ruta, pos, normales, uv, idx, jpg, boca):
    def pad(b, c=b"\0"):
        return b + c * ((4 - len(b) % 4) % 4)

    partes = [idx.tobytes(), pos.tobytes(), normales.tobytes(), uv.tobytes(), jpg]
    vistas, binario, off = [], b"", 0
    for k, p in enumerate(partes):
        v = {"buffer": 0, "byteOffset": off, "byteLength": len(p)}
        if k < 4:
            v["target"] = 34963 if k == 0 else 34962
        vistas.append(v)
        binario += pad(p)
        off = len(binario)
    gltf = {
        "asset": {"version": "2.0", "generator": "KaFeIA inflar_pez.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "pez", "mesh": 0, "extras": {"boca": boca}}],
        "meshes": [{"primitives": [{"attributes": {"POSITION": 1, "NORMAL": 2, "TEXCOORD_0": 3}, "indices": 0, "material": 0}]}],
        "materials": [{"pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": 0.5}}],
        "textures": [{"source": 0}],
        "images": [{"bufferView": 4, "mimeType": "image/jpeg"}],
        "buffers": [{"byteLength": len(binario)}],
        "bufferViews": vistas,
        "accessors": [
            {"bufferView": 0, "componentType": 5125, "count": int(idx.size), "type": "SCALAR"},
            {"bufferView": 1, "componentType": 5126, "count": len(pos), "type": "VEC3", "min": pos.min(0).tolist(), "max": pos.max(0).tolist()},
            {"bufferView": 2, "componentType": 5126, "count": len(pos), "type": "VEC3"},
            {"bufferView": 3, "componentType": 5126, "count": len(pos), "type": "VEC2"},
        ],
    }
    js = pad(json.dumps(gltf, separators=(",", ":")).encode(), b" ")
    total = 12 + 8 + len(js) + 8 + len(binario)
    with open(ruta, "wb") as f:
        f.write(b"glTF" + struct.pack("<II", 2, total))
        f.write(struct.pack("<I", len(js)) + b"JSON" + js)
        f.write(struct.pack("<I", len(binario)) + b"BIN\0" + binario)
    return total


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("foto")
    ap.add_argument("salida")
    ap.add_argument("--grosor", type=float, default=0.16)
    args = ap.parse_args()
    im = Image.open(args.foto)
    pez = mascara(im)
    pos, normales, uv, idx, boca = malla(pez, args.grosor)
    peso = escribir_glb(args.salida, pos, normales, uv, idx, textura(im, pez), boca)
    print(f"{args.salida}: {peso // 1024} KB, {len(pos)} vértices, {len(idx)} triángulos, boca en {boca}")


if __name__ == "__main__":
    main()
