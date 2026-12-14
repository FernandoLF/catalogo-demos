# Imágenes del Acuario Azulmar

Genera cada imagen con tu herramienta de IA y guárdala en `originales/acuario/` con el **nombre exacto** de la tabla.
Yo las recorto, las convierto a `.webp` livianas y las pongo en la página.

> Los prompts van en inglés porque los generadores dan mejores resultados. Si la herramienta deja elegir
> proporción, usa la de la tabla. **Ninguna imagen debe llevar texto, logos ni marcas de agua.**

| # | Archivo | Proporción | Dónde va |
|---|---|---|---|
| 1 | `fondo-superficie.png` | 16:9 (mín. 2560×1440) | Fondo del inicio, detrás de los peces 3D |
| 2 | `mundo-arrecife.png` | 4:5 (mín. 1200×1500) | Tarjeta "Arrecife de coral" |
| 3 | `mundo-abierto.png` | 4:5 | Tarjeta "Mar abierto" |
| 4 | `mundo-medusas.png` | 4:5 | Tarjeta "Sala de medusas" |
| 5 | `mundo-abismo.png` | 4:5 | Tarjeta "El abismo" |
| 6 | `compartir.png` | 1.91:1 (1200×630) | Vista previa al compartir el enlace en WhatsApp o redes |

## 1. fondo-superficie.png
```
Ultra realistic underwater photograph looking up toward the ocean surface, crystal clear turquoise
tropical water, strong volumetric god rays of sunlight coming down from the surface, soft caustic
light patterns, a colorful coral reef only along the very bottom edge of the frame, the center and
left side are open empty water with no fish and no objects (space for text), deep blue gradient
toward the bottom, cinematic, shot on Sony A7R IV underwater housing, 16:9, no text, no watermark
```

## 2. mundo-arrecife.png
```
Ultra realistic photograph inside a modern public aquarium glass tunnel, vibrant coral reef with
orange clownfish and blue tangs swimming, families blurred in the background, sunlight filtering
from above, turquoise water, vertical 4:5, shallow depth of field, no text, no watermark
```

## 3. mundo-abierto.png
```
Ultra realistic underwater photograph of a huge silver sardine bait ball swirling in deep blue open
ocean, a reef shark and a manta ray passing by, light rays from above, dramatic and majestic,
vertical 4:5, no text, no watermark
```

## 4. mundo-medusas.png
```
Ultra realistic photograph of moon jellyfish glowing in a dark aquarium tank, soft pink and violet
backlight, translucent bells and long delicate tentacles, black background, dreamy and calm,
vertical 4:5, no text, no watermark
```

## 5. mundo-abismo.png
```
Ultra realistic deep sea photograph in total darkness, bioluminescent creatures glowing cyan and
violet, an anglerfish with its glowing lure, tiny floating particles, mysterious and beautiful,
vertical 4:5, no text, no watermark
```

## 6. compartir.png
```
Ultra realistic underwater scene of a single orange and white clownfish in profile on the right
third of the frame, bubbles coming out of its mouth, turquoise water with sun rays, coral reef blurred
at the bottom, empty space on the left, 1.91:1, no text, no watermark
```

---

## Opcional: un pez 3D todavía más realista

El pez de la página está hecho 100% con código: así controlamos la boca, las aletas y las burbujas.
Si quieres un acabado más fotográfico, se puede generar un modelo 3D con IA:

1. Entra a **Meshy** (meshy.ai) o **Tripo** (tripo3d.ai); ambos tienen créditos gratis.
2. Elige *Text to 3D* y usa este prompt:
   ```
   Realistic orange and white clownfish, anatomically accurate, closed mouth, fins spread,
   side profile, detailed scales, PBR textures, single object, no base, no stand
   ```
3. Descárgalo en formato **GLB**, que pese **menos de 5 MB**, y guárdalo como `originales/acuario/pez.glb`.
4. Yo le pongo el nado y la boca que se abre con el mismo truco que hoy: deformar la mandíbula en el shader.

### Estado

- Las 6 imágenes ya están en la página (convertidas a `.webp` en `sitio/acuario/img/`).
- El pez payaso 3D se generó con **TRELLIS** (Hugging Face, licencia MIT) y se optimizó a `sitio/acuario/modelos/pez-payaso.glb`
  (375 KB: textura JPEG, normales suaves, cabeza hacia +X). Meshy pide plan de pago para descargar.

### Más especies: con una sola foto basta

No hace falta TRELLIS: una **foto del pez de perfil, con fondo blanco y la cabeza a la izquierda** se convierte en 3D con:

```
python scripts/inflar_pez.py originales/acuario/pez-<especie>.jpg sitio/acuario/modelos/pez-<especie>.glb
```

y se agrega en `MODELOS` dentro de `sitio/acuario/js/pecera.js`. Ya están hechos el **cirujano**, el **betta** y el **iridiscente** (el amarillo se quitó: se veía de caricatura). La foto puede ser JPG con fondo blanco o PNG con fondo transparente.

| Falta | Prompt para la foto |
|---|---|
| ✅ `pez-cirujano`, `pez-betta` y `pez-iridiscente` hechos | Cualquier otro pez: foto de perfil, cabeza a la izquierda, fondo blanco |

### Buzo

`originales/acuario/buzo.glb` (TRELLIS, 1.8 MB) se aligeró con:

```
python scripts/optimizar_glb.py originales/acuario/buzo.glb sitio/acuario/modelos/buzo.glb
```

Queda en 635 KB. En la página baja con el scroll hasta el fondo, patea con las aletas, suelta burbujas por el regulador
y enciende su lámpara en el abismo.
