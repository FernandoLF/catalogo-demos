# Brío · Gimnasio en Ciudad de Guatemala (idea aprobada: «Tu yo del futuro»)

> Aprobada por Fernando el 2026-12-16. Meta: que con solo ver la página la persona **se vea a sí misma
> en 12 semanas** y sienta el deseo de inscribirse. No se vende el gimnasio: se vende cómo te vas a sentir.

**Colores:** carbón (#14161a), cal (#f4f1ea), **brasa** (#ff5a36) y **lima** (#c6f24e) como acento de la meta.
**Letra:** títulos condensados y fuertes (Anton o Bebas Neue) + texto limpio (Inter o Archivo).
**Ritmo:** enérgico pero suave (`1 - exp(-dt*k)`), nada de saltos. Respeta `prefers-reduced-motion`.
Cumple la **lista de confianza** del `CLAUDE.md` (12 puntos).

## 1. Portada: «¿Qué quieres sentir?»
- Fondo oscuro de gimnasio con luz cálida, polvo de magnesio flotando (partículas).
- Cuatro metas grandes; al elegir una, **toda la página** cambia de color, silueta y textos:

| Meta | Silueta (partículas) | Color | Frase |
|---|---|---|---|
| 💪 Fuerza | levantando una barra | brasa | «Cargar las bolsas del súper sin pensarlo» |
| ⚡ Energía | corriendo | lima | «Llegar al viernes con ganas» |
| 🔥 Bajar de peso | saltando la cuerda / boxeo | coral | «Que tu ropa te quede distinto» |
| 🧘 Flexibilidad | postura de yoga | turquesa | «Agacharte sin que nada duela» |

```
┌───────────────────────────────────┐
│  BRÍO          ¿Qué quieres sentir?│
│  ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐  │
│  │ 💪  │ │ ⚡  │ │ 🔥  │ │ 🧘  │  │
│  │Fuerza│ │Energ.│ │Peso │ │Flex.│ │
│  └─────┘ └─────┘ └─────┘ └─────┘  │
│        · · polvo de magnesio · ·   │
└───────────────────────────────────┘
```

## 2. «12 semanas» (sección fija que avanza con el scroll)
- En el centro, **tu silueta hecha de partículas**: semana 1 es polvo disperso y tenue;
  con cada semana las partículas se juntan, se definen y brillan hasta la semana 12.
- Contador grande de semana + **tres anillos** que se llenan: fuerza, energía, constancia.
- Una frase por etapa, según la meta: «Semana 2: subes las gradas sin parar»,
  «Semana 6: alguien te pregunta qué estás haciendo», «Semana 12: te ves fuerte y lo sabes».
- Detrás, fotos del gimnasio que pasan suaves (clases, coach, máquinas).

```
┌───────────────────────────────────┐
│ SEMANA 6           ◔ fuerza       │
│        · ∴ ·       ◑ energía      │
│       ∴ ███ ∴      ◕ constancia   │
│        ∴█∴                        │
│       ∴   ∴   «Alguien te pregunta│
│                qué estás haciendo»│
└───────────────────────────────────┘
```

## 3. Clases y coaches
- Las clases de tu meta primero (las demás, más discretas). Cada coach con foto, frase y especialidad.

## 4. «Tu plan» (cierra la venta)
- Eliges días (L M M J V S D) y horario (mañana, tarde, noche) → se arma **tu plan**: clases,
  coach sugerido y precio por mes. Si no hay clases ese horario, ofrece el más cercano (punto 10).
- Botón protagonista: **«Empezar el lunes»** → nombre y WhatsApp → confirmación con tu plan (punto 11).
- «Primera semana gratis» siempre a la mano al bajar (punto 9).

## 5. Sonido: latido y respiración (decidido por Fernando el 2026-12-16)
- **Sin música ni instrumentos.** Solo el cuerpo: un **latido** y una **respiración**, en 3D binaural como el spa
  (el latido se siente en el pecho, al centro; la respiración, cerca y al frente).
- Semana 1: latido lento (~62 ppm) y respiración tranquila. Con el scroll, **acelera** hasta ~130 ppm en el entrenamiento
  y la respiración se hace más profunda y rítmica; en la semana 12 baja a un latido fuerte y sereno (te recuperas rápido: estás en forma).
- Cada meta cambia un poco el pulso: fuerza = golpes graves y firmes; energía = más rápido; bajar de peso = respiración de cardio;
  flexibilidad = respiración larga, latido lento.
- Botón «Entrar con sonido» / «En silencio», como en el spa. Nada de ruido continuo (al usuario le suena a soplar un micrófono):
  la respiración se hace con soplos cortos y suaves, filtrados, nunca un siseo de fondo.

## Imágenes
Ver `docs/prompts/gimnasio.md`. Siluetas sobre fondo blanco: yo las convierto en partículas.
