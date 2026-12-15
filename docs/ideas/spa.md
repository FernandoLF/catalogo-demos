# Casa Bruma · Spa y retiro en Atitlán (idea aprobada)

> Aprobada por Fernando el 2026-12-15. Meta: que con solo abrir la página la persona **se relaje y sienta que está allí**,
> como si pudiera oler el bosque o los frutos. Inmersivo, lento, suave. Nada de plantilla.

**Colores:** lavanda, lila, rosa pálido y crema (de la referencia que le gustó por el color, **no** por el diseño).
**Ritmo:** todas las animaciones lentas y amortiguadas (`1 - exp(-dt*k)`), nunca saltos. Respeta `prefers-reduced-motion`.

## 1. Entrada: «Respira»
- Sin menú ni textos: bruma lila y una **esfera de luz que respira** (inhala 4 s, exhala 6 s) con «Inhala… / Exhala…».
- Dos botones: **Entrar con sonido** · **En silencio** (el navegador solo deja sonar audio después de un toque).
- Con sonido: solo naturaleza, sin instrumentos ni ruido de fondo (aves, grillos, ranas, lluvia y gotas de agua), en 3D binaural (HRTF): con audífonos cada sonido tiene su lugar (delante el lago, aves alrededor y detrás, pájaros que pasan volando). Al usuario no le gustó la música ni el ruido continuo: suena a soplar un micrófono.
- Tras 3 respiraciones (o al tocar), la bruma se abre y aparece el lago.

```
┌──────────────────────────────┐
│     ~ bruma ~   ( ◯ )        │ ← esfera que respira
│        Inhala…               │
│  [Entrar con sonido] [Silencio]
└──────────────────────────────┘
```

## 2. El lago que se toca
- Lago de Atitlán en 3D al atardecer lavanda: volcanes en la bruma, linternas flotando, pétalos en el aire.
- El mouse o el dedo hace **ondas suaves** en el agua y suena una gotita.

## 3. «Elige tu aroma» (la sinestesia: ver y oír el olor)
Cada aroma cambia la paleta, las partículas y el sonido de **toda** la página.

| Aroma | Lo que cae / flota | Sonido |
|---|---|---|
| 💜 Lavanda | Pétalos lila cayendo | Pajaritos, silbidos lejanos y gotas |
| 🌲 Bosque | Lluvia tropical y alguna hoja; las gotas hacen ondas en el lago | Lluvia sobre hojas, ranas y pájaros |
| 🍊 Frutos | Gajos de cítrico, frambuesas y azahar cayendo despacio, destellos dorados | Trinos alegres y pajaritos |
| 🌿 Eucalipto | Hojas de eucalipto girando y **vapor que sube** desde abajo | Grillos, rocío que gotea y silbidos |

**Efecto de profundidad (idea de Fernando):** las partículas van en **3 capas**:
- Fondo: pequeñas, **borrosas**, lentas y perdiéndose en un **degradado de bruma**.
- Medio: tamaño y velocidad normales.
- Frente: grandes, nítidas y más rápidas, algunas pasan muy cerca de la cámara.
Al cambiar de aroma, las partículas viejas se desvanecen mientras entran las nuevas (fundido, nunca corte).

## 4. Rituales como piedras apiladas
Cada tratamiento es una piedra zen de la pila; al tocarla se abre con duración, precio y una foto.

## 5. Un día en el retiro
Con el scroll el sol cruza el cielo del amanecer a la noche, con el itinerario:
6:00 yoga en el muelle · 9:00 desayuno · 11:00 masaje · 15:00 temazcal · 18:00 atardecer en lancha · 20:00 fogata.

## 6. Reserva como carta
El formulario es una carta escrita a mano; al enviarla, una linterna sube al cielo (demo: no envía nada).

## Menú nunca visto
Una **piedrita flotando** abajo al centro. Al tocarla, una onda de agua se expande y las secciones aparecen
como **hojas de loto** flotando.

```
┌──────────────────────────────┐
│  ⛰️ volcanes   🏮  🏮          │
│ ≈≈≈≈ lago con ondas ≈≈≈≈≈≈≈  │
│  💜 🌲 🍊 🌿  ← elige aroma    │
│            (●) ← menú piedra  │
└──────────────────────────────┘
```

## Notas técnicas
- Audio con Web Audio API: sonidos sintetizados o grabaciones **CC0** guardadas en el repo (nada de CDN).
- Volumen bajo por defecto, botón para silenciar siempre visible, el audio se pausa si la pestaña se oculta.
- Partículas en un canvas propio por capa (o sprites de Three.js); recortes sobre fondo blanco con la técnica de siempre.
- Imágenes: ver `docs/prompts/spa.md`.
