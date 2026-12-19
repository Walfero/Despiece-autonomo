// Coordenadas del despiece en milímetros. Z es el eje vertical.
import * as T from '../../vendor/three-180.js?v=89';
import { perfil, ejesPlano } from '../diseno.js?v=89';
import { direccionEntrada } from '../montaje.js?v=89';

const tonos = {
  pino18: 0xe7bd87,
  pata70: 0xd9a66a,
  trav45: 0xdfb57b,
  ply18: 0xe1b77f,
  ply3: 0xcda576,
  mel16: 0xf6f4ea,
  mdf16: 0xb48b62,
  osb15: 0xc59659,
  rueda: 0x343338,
};
const ejes = ['x', 'y', 'z'];

// Veta continua en coordenadas locales. La longitud sigue el eje mayor de cada pieza.
const veta = `
varying vec3 tabla;
float ruido(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 v=fract(sin(dot(i,vec2(73.3,91.7))+vec4(0.,73.3,91.7,165.))*4375.13);
  return mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y);
}
float madera(vec3 p){
  float n=ruido(p.xy*vec2(.002,.016));
  float anillo=length(vec2(p.y*.45,p.z+85.))+n*6.+1.2*sin(p.x*.008);
  float fibra=ruido(vec2(p.x*.009,anillo*1.6));
  float linea=smoothstep(.15,.99,sin(anillo*.68+fibra*.6));
  float detalle=1.-smoothstep(1.,5.,fwidth(anillo));
  return .9+.18*n+detalle*(.05-.12*linea+.06*(fibra-.5));
}`;

function acabado(c, i) {
  const mat = new T.MeshStandardMaterial({
    color: tonos[c.mat] ?? 0xd7b27f,
    roughness: c.mat === 'mel16' ? 0.37 : 0.69,
  });
  if (['mel16', 'rueda'].includes(c.mat)) return mat;
  const e = ejes
    .slice()
    .sort((a, b) => c['d' + b] - c['d' + a])
    .join('');
  const patron =
    c.mat === 'osb15'
      ? '.78+.32*ruido(floor(tabla.xy*.26)+floor(tabla.yz*.4))'
      : c.mat === 'mdf16'
        ? '.94+.1*ruido(tabla.xy*2.)'
        : 'madera(tabla)';
  mat.customProgramCacheKey = () => e + patron;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.semilla = { value: i * 37.1 };
    shader.vertexShader =
      'varying vec3 tabla; uniform float semilla;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n tabla = position.' + e + ' + vec3(semilla,semilla*.3,0.);',
      );
    shader.fragmentShader =
      veta +
      '\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n diffuseColor.rgb *= ' + patron + ';',
      );
  };
  return mat;
}

function geometria(c) {
  const { dx, dy, dz, forma } = c;
  if (!forma) return new T.RoundedBoxGeometry(dx, dy, dz, 1, Math.min(1.6, dx / 5, dy / 5, dz / 5));
  const { t, f, r, b } = forma,
    [u, v] = ejesPlano(t),
    w = c['d' + u],
    h = c['d' + v],
    g = c['d' + t];
  const s = new T.Shape();
  perfil(f, r, w, h).forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x - w / 2, y - h / 2));
  s.closePath();
  const bisel = b ? Math.min(g / 5, 3) : 0;
  const geo = new T.ExtrudeGeometry(s, {
    depth: g - 2 * bisel,
    bevelEnabled: !!b,
    bevelOffset: -bisel,
    bevelThickness: bisel,
    bevelSize: bisel,
    bevelSegments: 1,
  });
  geo.translate(0, 0, bisel - g / 2);
  if (t === 'y') geo.rotateX(Math.PI / 2);
  if (t === 'x') {
    geo.rotateX(Math.PI / 2);
    geo.rotateZ(Math.PI / 2);
  }
  return geo;
}

function pieza(c, i, centro) {
  const grupo = new T.Group();
  function agregar(geo, mat, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    grupo.add(m);
    return m;
  }
  const metal = () => new T.MeshStandardMaterial({ color: 0x57595a, metalness: 0.38, roughness: 0.34 });
  const { dx, dy, dz } = c;
  if (c.mat === 'rueda') {
    const radio = Math.min(50, dz * 0.4),
      z = radio - dz / 2;
    agregar(new T.CylinderGeometry(radio, radio, dx * 0.56, 36).rotateZ(Math.PI / 2), acabado(c, i), 0, 0, z);
    agregar(
      new T.CylinderGeometry(radio * 0.53, radio * 0.53, dx * 0.75, 24).rotateZ(Math.PI / 2),
      metal(),
      0,
      0,
      z,
    );
    for (const lado of [-1, 1])
      agregar(new T.BoxGeometry(4, dy * 0.43, dz - radio), metal(), lado * dx * 0.32, 0, radio / 2);
    agregar(new T.BoxGeometry(dx, dy, 5), metal(), 0, 0, dz / 2 - 2.5);
  } else {
    agregar(geometria(c), acabado(c, i));
    if (['F', 'P'].includes(c.id) && !c.forma && dy <= 40 && dx >= 120 && dz >= 80) {
      const vertical = c.id === 'P' && dz >= dx * 0.6,
        largo = Math.min(160, (vertical ? dz : dx) * 0.36);
      const x = vertical ? (c.x + dx / 2 < centro.x ? 1 : -1) * (dx / 2 - 45) : 0,
        z = vertical ? dz * 0.05 : dz * 0.18;
      agregar(
        new T.RoundedBoxGeometry(vertical ? 10 : largo, 12, vertical ? largo : 10, 1, 3),
        metal(),
        x,
        -dy / 2 - 25,
        z,
      );
      for (const d of [-1, 1])
        agregar(
          new T.BoxGeometry(8, 24, 8),
          metal(),
          x + (vertical ? 0 : d * largo * 0.38),
          -dy / 2 - 12,
          z + (vertical ? d * largo * 0.38 : 0),
        );
    }
  }
  grupo.position.set(c.x + dx / 2, c.y + dy / 2, c.z + dz / 2).sub(centro);
  return { grupo, base: grupo.position.clone(), c };
}

export function escena(canvas, cajas, foto = null, editor = null) {
  const renderer = foto || editor?.renderer || new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 1, 100000);
  camera.up.set(0, 0, 1);
  const orbit = foto ? null : new T.OrbitControls(camera, canvas);
  const lo = ejes.map((k) => Math.min(...cajas.map((c) => c[k]))),
    hi = ejes.map((k) => Math.max(...cajas.map((c) => c[k] + c['d' + k])));
  const centro = new T.Vector3(...lo.map((x, i) => (x + hi[i]) / 2));
  const [w, d, h] = hi.map((x, i) => x - lo[i]),
    tam = Math.max(w, d, h);
  const piezas = cajas.map((c, i) => pieza(c, i, centro));
  piezas.forEach((p) => scene.add(p.grupo));
  if (!foto) renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const sol = new T.DirectionalLight(0xfff6e8, 1.85);
  sol.position.set(-0.7, -1, 1.9).multiplyScalar(tam);
  sol.castShadow = true;
  Object.assign(sol.shadow.camera, { left: -tam, right: tam, top: tam, bottom: -tam, near: 1, far: tam * 5 });
  sol.shadow.camera.updateProjectionMatrix();
  sol.shadow.mapSize.set(1024, 1024);
  sol.shadow.normalBias = tam * 0.001;
  sol.shadow.radius = 3;
  const relleno = new T.DirectionalLight(0xdce9ff, 1.05);
  relleno.position.set(1, 0.55, 0.75);
  const suelo = new T.Mesh(new T.PlaneGeometry(tam * 6, tam * 6), new T.ShadowMaterial({ opacity: 0.115 }));
  suelo.position.z = -h / 2 - 0.5;
  suelo.receiveShadow = true;
  scene.add(sol, relleno, suelo, new T.HemisphereLight(0xfffaff, 0xdac6af, 1.7));
  function pintar() {
    renderer.render(scene, camera);
    const piezaActiva = piezas[editor?.indice];
    if (piezaActiva) {
      const punto = piezaActiva.grupo.position.clone().project(camera);
      editor.marcar((1 + punto.x) / 2, (1 - punto.y) / 2);
    }
  }
  function liberar() {
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    sol.shadow.dispose();
  }
  if (foto) {
    // Encuadre a partir de las esquinas proyectadas, también en muebles altos o muy anchos.
    try {
      camera.position
        .set(0.66, -1, 0.54)
        .normalize()
        .multiplyScalar(tam * 3);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      const xs = [],
        ys = [];
      for (const c of cajas)
        for (const x of [c.x, c.x + c.dx])
          for (const y of [c.y, c.y + c.dy])
            for (const z of [c.z, c.z + c.dz]) {
              const p = new T.Vector3(x, y, z).sub(centro).project(camera);
              xs.push(p.x);
              ys.push(p.y);
            }
      const ancho = Math.max(...xs) - Math.min(...xs),
        alto = Math.max(...ys) - Math.min(...ys);
      const lado = Math.max(ancho, alto);
      const w = Math.ceil((canvas.width * ancho) / lado),
        h = Math.ceil((canvas.width * alto) / lado);
      camera.aspect = w / h;
      camera.zoom = 1.8 / alto;
      camera.updateProjectionMatrix();
      camera.projectionMatrix.elements[8] =
        ((Math.max(...xs) + Math.min(...xs)) * 0.5 * camera.zoom) / camera.aspect;
      camera.projectionMatrix.elements[9] = (Math.max(...ys) + Math.min(...ys)) * 0.5 * camera.zoom;
      renderer.setSize(w, h, false);
      // Atenuar la sombra hacia el borde para evitar cortes rectos en las tarjetas.
      suelo.material.opacity = 0.15;
      suelo.material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <tonemapping_fragment>',
          `
            vec2 borde = abs(2.0 * gl_FragCoord.xy / vec2(${w}.0, ${h}.0) - 1.0);
            gl_FragColor.a *= 1.0 - smoothstep(.5,.99,max(borde.x,borde.y));
            #include <tonemapping_fragment>`,
        );
      };
      pintar();
      return canvas.toDataURL('image/webp', 0.9);
    } finally {
      liberar();
    }
  }

  if (editor) {
    const elegida = piezas[editor.indice];
    if (elegida && piezas.length > 1) elegida.grupo.traverse(o => {
      if (o.isMesh) o.material.emissive.setHex(0x763300);
    });
    piezas.forEach((p, i) => { p.grupo.userData.indice = i; });
    orbit.minPolarAngle = 0.32;
    orbit.maxPolarAngle = 1.37;
  }
  orbit.enablePan = false;
  if (!editor) orbit.maxPolarAngle = Math.PI * 0.495;
  if (!editor) orbit.minPolarAngle = 0.045;
  orbit.addEventListener('change', pintar);
  function inicio(restaurar = false) {
    const a = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    const dist = Math.max((0.85 * w + 0.55 * d) / a, 0.9 * h + 0.36 * d + 0.22 * w) * 2.12 + tam * 0.33;
    camera.position.set(0.66, -1, 0.54).normalize().multiplyScalar(dist);
    if (!restaurar && editor?.direccion) camera.position.copy(editor.direccion).multiplyScalar(dist);
    orbit.minDistance = tam * 0.67;
    orbit.maxDistance = dist * 3;
    orbit.update();
    pintar();
  }
  function ajustar() {
    const x = canvas.clientWidth,
      y = canvas.clientHeight;
    if (!x || !y) return;
    renderer.setSize(x, y, false);
    camera.aspect = x / y;
    camera.updateProjectionMatrix();
    inicio();
  }
  const observer = new ResizeObserver(ajustar);
  observer.observe(canvas);
  ajustar();
  let frame = 0;
  function fase(f, animar) {
    cancelAnimationFrame(frame);
    if (f) {
      suelo.visible = true;
      camera.zoom = 1;
      camera.updateProjectionMatrix();
    }
    const puestas = cajas.filter((c) => f?.visibles.includes(c.id) && !f.nuevas.includes(c.id));
    const moviles = [];
    for (const p of piezas) {
      p.grupo.visible = !f || f.visibles.includes(p.c.id);
      p.grupo.position.copy(p.base);
      const nueva = f?.nuevas.includes(p.c.id);
      const mat = p.grupo.children[0].material;
      mat.color.set(f && (nueva || f.foco.includes(p.c.id)) ? 0xffae22 : (tonos[p.c.mat] ?? 0xd7b27f));
      if (nueva && animar) moviles.push([p, direccionEntrada(p.c, puestas) || { eje: 'z', signo: 1 }]);
    }
    const t0 = performance.now();
    function mover(t) {
      const u = Math.min(1, Math.max(0, (t - t0) / 820));
      for (const [p, dir] of moviles)
        p.grupo.position[dir.eje] = p.base[dir.eje] + tam * 0.22 * dir.signo * (1 - u * u * (3 - 2 * u));
      pintar();
      if (u < 1 && moviles.length) frame = requestAnimationFrame(mover);
    }
    mover(t0);
  }
  function separar(k) {
    for (const p of piezas) {
      p.grupo.position.copy(p.base).multiplyScalar(1 + k * 0.72);
    }
    suelo.visible = k === 0;
    camera.zoom = 1 / (1 + k * 0.5);
    camera.updateProjectionMatrix();
    pintar();
  }

  // Proyecta el puntero al plano de la cara tocada. La cámara queda fija durante el arrastre.
  function tocar(ev, vertical) {
    const rect = canvas.getBoundingClientRect(), r = new T.Raycaster();
    function rayo(e) {
      r.setFromCamera({ x: (e.clientX-rect.left)*2/rect.width-1, y: 1-(e.clientY-rect.top)*2/rect.height }, camera);
      return r.ray;
    }
    rayo(ev);
    const hit = r.intersectObjects(piezas.map(p => p.grupo), true)[0];
    if (!hit) return null;
    const i = hit.object.parent.userData.indice, origen = hit.point;
    const normal = vertical ? camera.position.clone().setZ(0).normalize() : camera.up;
    return { i, delta(e) {
      const ray = rayo(e), divisor = ray.direction.dot(normal);
      if (Math.abs(divisor) < 0.025) return null;
      const t = origen.clone().sub(ray.origin).dot(normal) / divisor;
      return t > 0 ? ray.at(t, new T.Vector3()).sub(origen) : null;
    }};
  }
  return {
    tocar,
    bloquear: valor => { orbit.enabled = !valor; },
    renderer,
    direccion: () => camera.position.clone().divideScalar(orbit.maxDistance / 3),
    desplazar(i, delta) {
      const p = piezas[i];
      p.grupo.position.copy(p.base).add(delta);
      pintar();
    },
    inicio: () => inicio(true),
    fase,
    separar,
    zoom(k) {
      camera.position.multiplyScalar(k);
      orbit.update();
    },
    girar(a) {
      camera.position.applyAxisAngle(camera.up, a);
      orbit.update();
    },
    cerrar() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      orbit.dispose();
      liberar();
      if (editor) return;
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

// Una sola GPU para toda la tanda. No se crean visores interactivos en la lista.
export function estudio(lado = 640) {
  const canvas = document.createElement('canvas');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  return {
    foto(cajas) {
      if (renderer.getContext().isContextLost()) throw new Error('WebGL no disponible');
      renderer.setSize(lado, lado, false);
      return escena(canvas, cajas, renderer);
    },
    cerrar() {
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
