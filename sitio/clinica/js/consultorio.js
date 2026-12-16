// Clínica Sonrisa Viva · el consultorio en 3D
// Una muela con caries que se repara mientras avanzas: 1) diagnóstico, 2) chispas de reparación, 3) escudo de protección.
// La muela está hecha con código (así la caries se puede borrar poco a poco); los doctorcitos son recortes de imágenes
// que entran por turnos: la asistente con el espejo, el doctor con el taladro y la doctora con el cepillo.

import * as THREE from "../../vendor/three.module.min.js?v=08fd7545d1";

const CARIES = new THREE.Vector3(-0.32, 0.45, 0.72); // al frente, del lado de los doctorcitos // dónde está la caries, en coordenadas de la muela

export async function iniciarConsultorio(canvas, { sinMovimiento = false } = {}) {
  const esTel = matchMedia("(max-width: 760px), (pointer: coarse)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !esTel, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, esTel ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camara.position.set(0, 0.6, 7.5);
  camara.lookAt(0, 0, 0);
  escena.environment = crearEntorno(renderer);

  escena.add(new THREE.HemisphereLight(0xffffff, 0x0b4d50, 1.1));
  const clave = new THREE.DirectionalLight(0xffffff, 2.4);
  clave.position.set(3, 5, 6);
  const contra = new THREE.DirectionalLight(0x5ef2df, 2);
  contra.position.set(-4, 2, -4);
  const luzTaladro = new THREE.PointLight(0x9ffcf0, 0, 3);
  escena.add(clave, contra, luzTaladro);

  // ---------- La muela ----------
  const uniforms = { uCaries: { value: 1 }, uBrillo: { value: 0 }, uCentro: { value: CARIES } };
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xfbf8f1,
    roughness: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    sheen: 0.4,
    sheenColor: new THREE.Color(0xe9fffb),
    envMapIntensity: 1.1,
  });
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = "varying vec3 vLocal;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvLocal = position;");
    sh.fragmentShader =
      `uniform float uCaries;
      uniform float uBrillo;
      uniform vec3 uCentro;
      varying vec3 vLocal;
      float ruido(vec3 p) { return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float ruidoSuave(vec3 p) {
        vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        float a = mix(mix(ruido(i), ruido(i + vec3(1,0,0)), f.x), mix(ruido(i + vec3(0,1,0)), ruido(i + vec3(1,1,0)), f.x), f.y);
        float b = mix(mix(ruido(i + vec3(0,0,1)), ruido(i + vec3(1,0,1)), f.x), mix(ruido(i + vec3(0,1,1)), ruido(i + vec3(1,1,1)), f.x), f.y);
        return mix(a, b, f.z);
      }
      ` +
      sh.fragmentShader
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          // Caries: mancha café con el centro negro, de borde irregular; se encoge mientras se repara
          float d = distance(vLocal, uCentro) + (ruidoSuave(vLocal * 9.0) - 0.5) * 0.12;
          float radio = 0.42 * uCaries;
          float mancha = 1.0 - smoothstep(radio * 0.55, radio, d);
          float centro = 1.0 - smoothstep(radio * 0.15, radio * 0.5, d);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.27, 0.12), mancha * 0.85);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.03, 0.02), centro);`
        )
        .replace(
          "#include <lights_physical_fragment>",
          `#include <lights_physical_fragment>
          // La caries es mate: sin el barniz brillante del esmalte (si no, el reflejo la aclara)
          material.clearcoat *= 1.0 - mancha;
          material.roughness = mix(material.roughness, 0.85, mancha);`
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          // Al final la muela brilla con un borde verde azulado
          float borde = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.5);
          totalEmissiveRadiance += vec3(0.18, 0.9, 0.82) * borde * uBrillo * 1.4;`
        );
  };
  material.customProgramCacheKey = () => "muela";

  const muela = new THREE.Group();
  muela.add(new THREE.Mesh(geometriaCorona(), material));
  for (const lado of [-1, 1]) muela.add(new THREE.Mesh(geometriaRaiz(lado), material));
  const soporte = new THREE.Group(); // mueve y escala la muela según la pantalla
  soporte.add(muela);
  escena.add(soporte);

  // ---------- Chispas de la reparación ----------
  const texPunto = texturaPunto();
  const nChispas = esTel ? 70 : 140;
  const posChispas = new Float32Array(nChispas * 3);
  const velChispas = new Float32Array(nChispas * 3);
  const vidaChispas = new Float32Array(nChispas);
  const geoChispas = new THREE.BufferGeometry();
  geoChispas.setAttribute("position", new THREE.BufferAttribute(posChispas, 3));
  const matChispas = new THREE.PointsMaterial({
    map: texPunto,
    color: 0xb8fff4,
    size: 0.09,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const chispas = new THREE.Points(geoChispas, matChispas);
  muela.add(chispas);
  const nacer = (k) => {
    posChispas.set([CARIES.x, CARIES.y + 0.05, CARIES.z + 0.05], k * 3);
    const a = Math.random() * Math.PI * 2;
    const v = 0.6 + Math.random() * 1.4;
    velChispas.set([Math.cos(a) * v * 0.6, 0.6 + Math.random() * 1.2, Math.sin(a) * v * 0.4 + 0.5], k * 3);
    vidaChispas[k] = Math.random() * 0.6;
  };
  for (let k = 0; k < nChispas; k++) nacer(k);

  // ---------- Escudo de protección ----------
  const uEscudo = { uOpacidad: { value: 0 }, uTiempo: { value: 0 } };
  const escudo = new THREE.Mesh(
    new THREE.SphereGeometry(1.75, 64, 48),
    new THREE.ShaderMaterial({
      uniforms: uEscudo,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec3 vNormal; varying vec3 vVista; varying vec3 vPos;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal); vVista = normalize(-mv.xyz); vPos = position;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform float uOpacidad; uniform float uTiempo;
        varying vec3 vNormal; varying vec3 vVista; varying vec3 vPos;
        void main() {
          float borde = pow(1.0 - abs(dot(vNormal, vVista)), 2.2);
          float ondas = 0.5 + 0.5 * sin(vPos.y * 14.0 - uTiempo * 3.0);
          float a = (borde * 0.85 + ondas * 0.06) * uOpacidad;
          gl_FragColor = vec4(vec3(0.35, 1.0, 0.92) * a, a);
        }`,
    })
  );
  escudo.position.y = 0.1;
  soporte.add(escudo);

  // ---------- Los doctorcitos, uno por paso ----------
  // Cada uno entra solo en su paso (no se cruzan) y se para de modo que su herramienta toque la muela:
  // pie: dónde pisa (coordenadas de la muela); alto: estatura; ini/fin: en qué parte de la historia está en escena.
  const equipo = [
    { img: "img/asistente-espejo.webp", accion: "espejo", ini: -1, fin: 0.28, alto: 1.5, pie: new THREE.Vector3(-1.05, -0.95, 0.9) },
    { img: "img/doctor-taladro.webp", accion: "taladro", ini: 0.37, fin: 0.65, alto: 1.5, pie: new THREE.Vector3(-0.4, -0.74, 0.95) },
    { img: "img/doctora-cepillo.webp", accion: "cepillo", ini: 0.75, fin: 2, alto: 1.55, pie: new THREE.Vector3(-1.02, -0.78, 0.95) },
  ];
  const cargador = new THREE.TextureLoader();
  for (const d of equipo) {
    d.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, toneMapped: false, depthWrite: false }));
    d.sprite.center.set(0.5, 0); // se para sobre sus pies
    d.sprite.visible = false;
    d.sprite.renderOrder = 2; // delante de la muela: están parados frente a ella
    soporte.add(d.sprite);
    cargador.load(d.img, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      d.sprite.material.map = tex;
      d.sprite.material.needsUpdate = true;
      d.proporcion = tex.image.width / tex.image.height;
      if (sinMovimiento) cuadro();
    });
  }

  // ---------- Tamaño y posición según la pantalla ----------
  function ajustar() {
    const ancho = canvas.clientWidth || innerWidth;
    const alto = canvas.clientHeight || innerHeight;
    renderer.setSize(ancho, alto, false);
    camara.aspect = ancho / alto;
    camara.updateProjectionMatrix();
    const vertical = camara.aspect < 0.9;
    // En pantalla ancha la muela va a la derecha (la tarjeta está a la izquierda); en teléfono, arriba
    soporte.position.set(vertical ? 0 : Math.min(2.2, camara.aspect * 1.05), vertical ? 0.95 : 0, 0);
    soporte.scale.setScalar(vertical ? 0.42 : 1);
  }
  addEventListener("resize", ajustar);
  ajustar();

  // ---------- Animación ----------
  let historia = 0;
  let visible = false;
  let t = 0;
  const reloj = new THREE.Clock();
  const puntero = new THREE.Vector2();
  addEventListener("pointermove", (e) => puntero.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true });

  function cuadro() {
    const dt = Math.min(reloj.getDelta(), 0.05);
    t += dt;
    // 1) Diagnóstico (0 – 0.34): caries completa. 2) Reparación (0.34 – 0.72): chispas y la mancha se encoge. 3) Protección.
    const reparar = suave((historia - 0.34) / 0.34);
    const proteger = suave((historia - 0.72) / 0.22);
    const enReparacion = Math.max(0, 1 - Math.abs(historia - 0.53) / 0.2);
    uniforms.uCaries.value = 1 - reparar;
    uniforms.uBrillo.value = proteger;
    uEscudo.uOpacidad.value = proteger;
    uEscudo.uTiempo.value = t;
    escudo.scale.setScalar(0.85 + proteger * 0.15 + Math.sin(t * 2) * 0.01 * proteger);
    luzTaladro.intensity = enReparacion * (2.5 + Math.sin(t * 40) * 1.2);
    luzTaladro.position.copy(CARIES).applyMatrix4(muela.matrixWorld);

    // Chispas que saltan de la caries mientras se repara
    matChispas.opacity = enReparacion;
    if (enReparacion > 0.01) {
      for (let k = 0; k < nChispas; k++) {
        vidaChispas[k] += dt;
        if (vidaChispas[k] > 0.7) nacer(k);
        velChispas[k * 3 + 1] -= dt * 3.5; // caen un poco
        posChispas[k * 3] += velChispas[k * 3] * dt * 0.5;
        posChispas[k * 3 + 1] += velChispas[k * 3 + 1] * dt * 0.5;
        posChispas[k * 3 + 2] += velChispas[k * 3 + 2] * dt * 0.5;
      }
      geoChispas.attributes.position.needsUpdate = true;
    }

    // La muela se mece mostrando su cara de arriba (donde está la caries) y sigue un poco al mouse
    // Los doctorcitos: entran desde la izquierda, hacen lo suyo y salen antes de que entre el siguiente
    for (const d of equipo) {
      const dentro = Math.min(suave((historia - d.ini) / 0.05), 1 - suave((historia - d.fin) / 0.05));
      d.sprite.visible = dentro > 0.01 && d.proporcion > 0;
      if (!d.sprite.visible) continue;
      let dx = 0;
      let dy = 0;
      let giro = 0;
      if (d.accion === "espejo") {
        giro = -0.06 + Math.sin(t * 1.4) * 0.06; // inclina el espejo como quien revisa
        dy = Math.sin(t * 1.4) * 0.03;
      } else if (d.accion === "taladro") {
        dx = Math.sin(t * 47) * 0.012; // vibra con el taladro
        dy = Math.sin(t * 53) * 0.01;
      } else {
        dx = Math.sin(t * 7) * 0.09; // cepilla de un lado a otro
        giro = Math.sin(t * 7) * 0.05;
      }
      d.sprite.position.set(d.pie.x + dx - (1 - dentro) * 0.8, d.pie.y + dy, d.pie.z);
      d.sprite.scale.set(d.alto * d.proporcion, d.alto, 1);
      d.sprite.material.opacity = dentro;
      d.sprite.material.rotation = giro;
    }

    muela.rotation.y = Math.sin(t * 0.5) * 0.18 + puntero.x * 0.15 + proteger * Math.sin(t * 0.8) * 0.3;
    muela.rotation.x = 0.32 + puntero.y * 0.12;
    muela.position.y = Math.sin(t * 1.1) * 0.06;
    renderer.render(escena, camara);
  }

  if (sinMovimiento) {
    return {
      fijar(h) {
        historia = h;
        cuadro();
      },
    };
  }
  const correr = () => renderer.setAnimationLoop(visible && !document.hidden ? cuadro : null);
  document.addEventListener("visibilitychange", () => {
    reloj.getDelta();
    correr();
  });
  return {
    // historia: 0 a 1 del tratamiento; desplazamiento: qué tan lejos está la sala de la pantalla (-1 a 1)
    fijar(h, desplazamiento = 0) {
      historia = h;
      const ahora = Math.abs(desplazamiento) < 1;
      if (ahora !== visible) {
        visible = ahora;
        reloj.getDelta();
        correr();
      }
    },
  };
}

function suave(x) {
  const t = Math.min(Math.max(x, 0), 1);
  return t * t * (3 - 2 * t);
}

// Corona de la muela: una esfera aplastada con cuatro cúspides arriba, un surco en medio y el cuello angosto abajo
function geometriaCorona() {
  const g = new THREE.SphereGeometry(1, 96, 64);
  const p = g.attributes.position;
  const cuspides = [[0.42, 0.36], [-0.42, 0.36], [0.42, -0.36], [-0.42, -0.36]];
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i);
    let y = p.getY(i);
    let z = p.getZ(i);
    if (y > 0) {
      const arriba = suave((y - 0.3) / 0.55);
      let bulto = 0;
      for (const [cx, cz] of cuspides) bulto += 0.22 * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / 0.06);
      const surco = 0.1 * Math.exp(-(x * x) / 0.012) + 0.07 * Math.exp(-(z * z) / 0.012);
      y = y * 0.72 + (bulto - surco) * arriba;
    } else {
      const abajo = suave(-y);
      x *= 1 - 0.28 * abajo;
      z *= 1 - 0.28 * abajo;
      y *= 0.78;
    }
    p.setXYZ(i, x * 1.05, y, z * 0.92);
  }
  g.computeVertexNormals();
  return g;
}

// Raíz: un cono largo que se abre hacia afuera y termina en punta redondeada
function geometriaRaiz(lado) {
  const largo = 1.9;
  const g = new THREE.CylinderGeometry(0.36, 0.07, largo, 32, 24);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const k = (largo / 2 - y) / largo; // 0 arriba, 1 en la punta
    p.setX(i, p.getX(i) + lado * (0.42 + 0.32 * k * k));
    p.setY(i, y - largo / 2 - 0.35);
    p.setZ(i, p.getZ(i) * 0.9);
  }
  g.computeVertexNormals();
  return g;
}

function texturaPunto() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.3, "rgba(255,255,255,0.6)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// Entorno blanco y verde azulado para los reflejos del esmalte
function crearEntorno(renderer) {
  const s = new THREE.Scene();
  const geo = new THREE.SphereGeometry(10, 32, 16);
  const pos = geo.attributes.position;
  const colores = [];
  const arriba = new THREE.Color(0xffffff);
  const medio = new THREE.Color(0x7fe3d6);
  const abajo = new THREE.Color(0x06383c);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 10;
    if (y > 0) c.copy(medio).lerp(arriba, Math.pow(y, 0.7));
    else c.copy(medio).lerp(abajo, Math.pow(-y, 0.8));
    colores.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colores, 3));
  s.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.04).texture;
  pm.dispose();
  return tex;
}
