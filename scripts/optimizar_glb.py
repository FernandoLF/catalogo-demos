"""Aligera un modelo .glb de TRELLIS / Hunyuan3D (un solo objeto con textura) para la web.

- Textura PNG -> JPEG de 1024 px (pasa de ~1.4 MB a ~150 KB).
- Une vértices repetidos y agrega normales suaves (estos modelos no las traen y se verían facetados).
- Centra el modelo y lo escala para que su lado más largo mida --largo.
- --girar-y 180 lo voltea, por si la cabeza quedó al revés.

Uso:  python scripts/optimizar_glb.py originales/acuario/buzo.glb sitio/acuario/modelos/buzo.glb [--largo 1] [--girar-y 0]
"""

import argparse
import io
import json
import math
import struct

import numpy as np
from PIL import Image


def leer_glb(ruta):
    datos = open(ruta, "rb").read()
    if datos[:4] != b"glTF":
        raise SystemExit(f"{ruta} no es un archivo .glb")
    largo_json = struct.unpack("<I", datos[12:16])[0]
    gltf = json.loads(datos[20 : 20 + largo_json])
    binario = datos[20 + largo_json + 8 :]
    if len(gltf["meshes"]) != 1 or len(gltf["meshes"][0]["primitives"]) != 1:
        raise SystemExit("Este script solo maneja modelos de un objeto (como los de TRELLIS)")

    def vista(i):
        v = gltf["bufferViews"][i]
        return binario[v.get("byteOffset", 0) : v.get("byteOffset", 0) + v["byteLength"]]

    def acceso(i, tipo, ancho):
        a = gltf["accessors"][i]
        crudo = vista(a["bufferView"])[a.get("byteOffset", 0) :]
        return np.frombuffer(crudo, tipo, count=a["count"] * ancho).reshape(-1, ancho) if ancho > 1 else np.frombuffer(crudo, tipo, count=a["count"])

    prim = gltf["meshes"][0]["primitives"][0]
    tipo_idx = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32}[gltf["accessors"][prim["indices"]]["componentType"]]
    pos = acceso(prim["attributes"]["POSITION"], np.float32, 3).copy()
    uv = acceso(prim["attributes"]["TEXCOORD_0"], np.float32, 2).copy()
    idx = acceso(prim["indices"], tipo_idx, 1).astype(np.uint32).reshape(-1, 3)
    textura = vista(gltf["images"][0]["bufferView"])
    return pos, uv, idx, textura


def normales_suaves(pos, idx):
    caras = np.cross(pos[idx[:, 1]] - pos[idx[:, 0]], pos[idx[:, 2]] - pos[idx[:, 0]])
    _, grupo = np.unique(np.round(pos, 5), axis=0, return_inverse=True)
    grupo = grupo.ravel()
    suma = np.zeros((grupo.max() + 1, 3), np.float64)
    for k in range(3):
        np.add.at(suma, grupo[idx[:, k]], caras)
    n = suma[grupo]
    return (n / np.linalg.norm(n, axis=1, keepdims=True).clip(1e-9)).astype(np.float32)


def escribir_glb(ruta, pos, normales, uv, idx, jpg):
    def pad(b, c=b"\0"):
        return b + c * ((4 - len(b) % 4) % 4)

    corto = len(pos) < 65536  # índices de 16 bits si alcanzan: la mitad de peso
    partes = [idx.astype(np.uint16 if corto else np.uint32).tobytes(), pos.tobytes(), normales.tobytes(), uv.tobytes(), jpg]
    vistas, binario = [], b""
    for k, p in enumerate(partes):
        v = {"buffer": 0, "byteOffset": len(binario), "byteLength": len(p)}
        if k < 4:
            v["target"] = 34963 if k == 0 else 34962
        vistas.append(v)
        binario += pad(p)
    gltf = {
        "asset": {"version": "2.0", "generator": "KaFeIA optimizar_glb.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "modelo", "mesh": 0}],
        "meshes": [{"primitives": [{"attributes": {"POSITION": 1, "NORMAL": 2, "TEXCOORD_0": 3}, "indices": 0, "material": 0}]}],
        "materials": [{"pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": 0.6}}],
        "textures": [{"source": 0}],
        "images": [{"bufferView": 4, "mimeType": "image/jpeg"}],
        "buffers": [{"byteLength": len(binario)}],
        "bufferViews": vistas,
        "accessors": [
            {"bufferView": 0, "componentType": 5123 if corto else 5125, "count": int(idx.size), "type": "SCALAR"},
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
    ap.add_argument("entrada")
    ap.add_argument("salida")
    ap.add_argument("--largo", type=float, default=1.0, help="medida del lado más largo")
    ap.add_argument("--girar-y", type=float, default=0.0, help="grados de giro sobre el eje vertical")
    args = ap.parse_args()

    pos, uv, idx, textura = leer_glb(args.entrada)
    pos -= (pos.min(0) + pos.max(0)) / 2
    pos *= args.largo / np.ptp(pos, axis=0).max()
    if args.girar_y:
        c, s = math.cos(math.radians(args.girar_y)), math.sin(math.radians(args.girar_y))
        x, z = pos[:, 0].copy(), pos[:, 2].copy()
        pos[:, 0], pos[:, 2] = c * x + s * z, -s * x + c * z
    pos = pos.astype(np.float32)
    # Une vértices repetidos (misma posición y misma coordenada de textura): el archivo pesa menos
    clave = np.round(np.hstack([pos, uv * 4]), 5)
    _, primero, nuevo_idx = np.unique(clave, axis=0, return_index=True, return_inverse=True)
    pos, uv, idx = pos[primero], uv[primero], nuevo_idx.ravel()[idx]

    im = Image.open(io.BytesIO(textura)).convert("RGB")
    im.thumbnail((1024, 1024), Image.LANCZOS)
    bio = io.BytesIO()
    im.save(bio, "JPEG", quality=84, optimize=True)

    peso = escribir_glb(args.salida, pos, normales_suaves(pos, idx), uv, idx, bio.getvalue())
    print(f"{args.salida}: {peso // 1024} KB, {len(pos)} vértices, {len(idx)} triángulos")


if __name__ == "__main__":
    main()
