// Pezzi in comune alle tre scene: palco (renderer, camera, controlli, ciclo),
// auto e personaggio costruiti con forme semplici, texture disegnate su canvas.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');

// Mette renderer e camera dentro `container`, gestisce ridimensionamento,
// controlli orbitali e ciclo di animazione. `frame(t, dt)` non viene chiamata
// quando l'utente chiede meno movimento: la scena resta nella posa finale.
export function createStage(container, { renderer, scene, camera, target, controls: opts = {}, frame, composer, minAspect = 1.35 }) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  Object.assign(controls, opts);
  const wantsAutoRotate = !!opts.autoRotate;
  controls.autoRotate = wantsAutoRotate && !motionQuery.matches;
  controls.addEventListener('start', () => { controls.autoRotate = false; });
  controls.update();

  const baseFov = camera.fov;
  const baseFrustum = camera.userData.frustum;
  const resize = () => {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    const aspect = w / h;
    renderer.setSize(w, h, false);
    composer?.setPixelRatio(renderer.getPixelRatio());
    composer?.setSize(w, h);
    // Su schermi stretti (telefono in verticale) allarghiamo l'inquadratura
    // così l'officina resta intera.
    const widen = Math.max(1, minAspect / aspect);
    if (camera.isOrthographicCamera) {
      const f = baseFrustum * widen;
      camera.left = -f * aspect; camera.right = f * aspect;
      camera.top = f; camera.bottom = -f;
    } else {
      camera.aspect = aspect;
      const half = THREE.MathUtils.degToRad(baseFov / 2);
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(half) * widen));
    }
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  let still = motionQuery.matches;
  const onMotion = () => {
    still = motionQuery.matches;
    controls.autoRotate = wantsAutoRotate && !still;
  };
  motionQuery.addEventListener('change', onMotion);

  const start = performance.now();
  let last = start;
  renderer.setAnimationLoop(() => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (!still) frame?.((now - start) / 1000, dt);
    controls.update();
    if (composer) composer.render(); else renderer.render(scene, camera);
  });

  return {
    controls,
    dispose() {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      motionQuery.removeEventListener('change', onMotion);
      controls.dispose();
      disposeScene(scene);
      composer?.dispose?.();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

export function disposeScene(scene) {
  const seen = new Set();
  scene.traverse((o) => {
    if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) {
      if (seen.has(m)) continue;
      seen.add(m);
      for (const v of Object.values(m)) if (v && v.isTexture) v.dispose();
      m.dispose();
    }
  });
  if (scene.background?.isTexture) scene.background.dispose();
  if (scene.environment?.isTexture) scene.environment.dispose();
}

// Texture disegnata a mano su un canvas 2D.
export function canvasTexture(w, h, draw, { srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Generatore pseudo-casuale con seme: la scena viene uguale a ogni caricamento.
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function shadows(obj, cast = true, receive = true) {
  obj.traverse((o) => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } });
  return obj;
}

// Una piccola utilitaria (la Valtena Lumo, inventata) fatta di due estrusioni:
// la scocca e l'abitacolo. Lunga circa 3,7 m, punta verso +x.
// `mat` = { body, glass, tire, rim, trim, light, tail, arch }
export function makeCar(mat, { segments = 3 } = {}) {
  const car = new THREE.Group();

  const lower = new THREE.Shape();
  lower.moveTo(-1.72, 0.28);
  lower.lineTo(1.66, 0.28);
  lower.quadraticCurveTo(1.86, 0.28, 1.87, 0.48);
  lower.lineTo(1.84, 0.7);
  lower.quadraticCurveTo(1.8, 0.86, 1.45, 0.9);
  lower.lineTo(0.72, 0.98);
  lower.lineTo(-1.66, 1.0);
  lower.quadraticCurveTo(-1.84, 0.98, -1.85, 0.8);
  lower.lineTo(-1.84, 0.45);
  lower.quadraticCurveTo(-1.84, 0.28, -1.72, 0.28);
  const W = 1.5;
  const bodyGeo = new THREE.ExtrudeGeometry(lower, {
    depth: W, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06,
    bevelSegments: segments, curveSegments: 10,
  });
  bodyGeo.translate(0, 0, -W / 2);
  car.add(new THREE.Mesh(bodyGeo, mat.body));

  const cab = new THREE.Shape();
  cab.moveTo(0.74, 0.98);
  cab.lineTo(0.04, 1.43);
  cab.quadraticCurveTo(-0.04, 1.48, -0.22, 1.48);
  cab.lineTo(-1.36, 1.47);
  cab.quadraticCurveTo(-1.6, 1.46, -1.68, 1.24);
  cab.lineTo(-1.68, 0.98);
  cab.closePath();
  const CW = 1.3;
  const cabGeo = new THREE.ExtrudeGeometry(cab, {
    depth: CW, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.03,
    bevelSegments: 2, curveSegments: 8,
  });
  cabGeo.translate(0, 0, -CW / 2);
  car.add(new THREE.Mesh(cabGeo, mat.glass));

  // Tetto e montanti nel colore della carrozzeria.
  car.add(boxMesh(1.24, 0.05, CW + 0.1, mat.body, -0.78, 1.51, 0));
  car.add(boxMesh(0.12, 0.5, CW + 0.08, mat.body, -0.6, 1.23, 0));
  car.add(boxMesh(0.2, 0.42, CW + 0.08, mat.body, -1.5, 1.2, 0));

  // Passaruota: mezzi dischi scuri appena più larghi della scocca.
  const archGeo = new THREE.CylinderGeometry(0.4, 0.4, W + 0.2, 24, 1, false, -Math.PI / 2, Math.PI);
  archGeo.rotateX(-Math.PI / 2);
  for (const x of [1.12, -1.12]) {
    const arch = new THREE.Mesh(archGeo, mat.arch ?? mat.tire);
    arch.position.set(x, 0.3, 0);
    car.add(arch);
  }

  const tireGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.24, 24);
  tireGeo.rotateX(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.26, 16);
  rimGeo.rotateX(Math.PI / 2);
  const wheels = [];
  for (const x of [1.12, -1.12]) for (const z of [0.7, -0.7]) {
    const w = new THREE.Group();
    w.add(new THREE.Mesh(tireGeo, mat.tire));
    w.add(new THREE.Mesh(rimGeo, mat.rim));
    w.position.set(x, 0.31, z);
    car.add(w);
    wheels.push(w);
  }

  // Paraurti, fari, fanali, specchietti.
  car.add(boxMesh(0.14, 0.2, W + 0.16, mat.trim, 1.9, 0.4, 0));
  car.add(boxMesh(0.14, 0.2, W + 0.16, mat.trim, -1.9, 0.4, 0));
  const lights = [];
  for (const z of [0.52, -0.52]) {
    const head = boxMesh(0.06, 0.14, 0.32, mat.light, 1.88, 0.72, z);
    const tail = boxMesh(0.06, 0.2, 0.2, mat.tail, -1.9, 0.82, z * 1.15);
    car.add(head, tail);
    lights.push(head);
    car.add(boxMesh(0.12, 0.1, 0.14, mat.body, 0.55, 1.08, z * 1.62));
  }
  car.add(boxMesh(0.04, 0.12, 0.6, mat.trim, 1.89, 0.6, 0)); // griglia

  shadows(car);
  car.userData.wheels = wheels;
  car.userData.headlights = lights;
  return car;
}

function boxMesh(w, h, d, m, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  return mesh;
}

// Gino: un vecchio meccanico in tuta, berretto e baffi bianchi.
// `mat` = { skin, suit, cap, shoes, hair }
export function makePerson(mat, { detail = 8 } = {}) {
  const p = new THREE.Group();
  const legGeo = new THREE.CylinderGeometry(0.085, 0.075, 0.82, detail);
  for (const x of [0.1, -0.1]) {
    const leg = new THREE.Mesh(legGeo, mat.suit);
    leg.position.set(x, 0.47, 0);
    p.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.24), mat.shoes);
    shoe.position.set(x, 0.04, 0.04);
    p.add(shoe);
  }
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.62, detail), mat.suit);
  torso.position.y = 1.18;
  p.add(torso);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.2, detail, Math.max(4, detail / 2)), mat.suit);
  belly.position.set(0, 1.02, 0.04);
  belly.scale.set(1, 0.9, 1.05);
  p.add(belly);
  const armGeo = new THREE.CylinderGeometry(0.06, 0.055, 0.6, detail);
  for (const s of [1, -1]) {
    const arm = new THREE.Mesh(armGeo, mat.suit);
    arm.position.set(0.27 * s, 1.17, 0.02);
    arm.rotation.z = 0.12 * s;
    p.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, detail, 4), mat.skin);
    hand.position.set(0.31 * s, 0.86, 0.03);
    p.add(hand);
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, detail + 2, Math.max(5, detail / 2 + 2)), mat.skin);
  head.position.y = 1.65;
  p.add(head);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), mat.skin);
  nose.position.set(0, 1.64, 0.15);
  p.add(nose);
  const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.05), mat.hair);
  mustache.position.set(0, 1.59, 0.135);
  p.add(mustache);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.16, 0.09, detail + 2), mat.cap);
  cap.position.y = 1.76;
  p.add(cap);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.12), mat.cap);
  visor.position.set(0, 1.73, 0.17);
  p.add(visor);
  shadows(p);
  p.userData.head = head;
  return p;
}
