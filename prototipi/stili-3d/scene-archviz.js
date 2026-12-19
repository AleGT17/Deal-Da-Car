// Stile E: rendering architettonico. Luce del pomeriggio, cielo con nuvole,
// rivestimento a doghe, vetrate che riflettono il cielo, telai in acciaio
// scuro, siepe, fioriere con graminacee, prato e sentiero di pietre.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { createStage, makeCar, makePerson, canvasTexture, box, shadows, rng } from './shared.js';
import { grassClumps, scatter, leafTree, leafBush, hedge, flowers, wind } from './vegetation.js';

export async function mount(container) {
  await document.fonts.load('700 80px Archivo');

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.7;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc9d8e6, 70, 260);
  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 1500);
  camera.position.set(10.5, 1.6, 13);

  const r = rng(77);
  const std = (color, roughness = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });

  // --- Cielo, sole e luce ambiente ricavata dal cielo ----------------------
  const sunDir = new THREE.Vector3(-0.55, 0.47, 0.69).normalize();
  const makeSky = (disc) => {
    const sky = new Sky();
    sky.scale.setScalar(1000);
    const u = sky.material.uniforms;
    u.turbidity.value = 2.0;
    u.rayleigh.value = 0.9;
    u.mieCoefficient.value = 0.005;
    u.mieDirectionalG.value = 0.82;
    u.sunPosition.value.copy(sunDir);
    if (u.cloudCoverage) u.cloudCoverage.value = 0.32;
    if (u.cloudDensity) u.cloudDensity.value = 0.45;
    if (u.showSunDisc) u.showSunDisc.value = disc;
    return sky;
  };
  scene.add(makeSky(true));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(makeSky(false));
  scene.environment = pmrem.fromScene(envScene).texture;
  envScene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  pmrem.dispose();
  scene.environmentIntensity = 0.42;

  const sun = new THREE.DirectionalLight(0xfff0dc, 3.8);
  sun.position.copy(sunDir).multiplyScalar(40);
  sun.target.position.set(-1, 0, -3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 5, far: 90 });
  sun.shadow.radius = 2.5;
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);

  // --- Texture disegnate ----------------------------------------------------
  const siding = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#e8d4bf'; g.fillRect(0, 0, w, h);
    for (let row = 0; row < 16; row++) {
      const y = row * 32;
      const grd = g.createLinearGradient(0, y, 0, y + 32);
      grd.addColorStop(0, 'rgba(120,90,60,0.18)'); grd.addColorStop(0.15, 'rgba(255,255,255,0.08)'); grd.addColorStop(0.9, 'rgba(255,255,255,0.0)'); grd.addColorStop(1, 'rgba(90,60,40,0.35)');
      g.fillStyle = grd; g.fillRect(0, y, w, 32);
    }
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${150 + r() * 80},${120 + r() * 60},${90 + r() * 40},0.08)`; g.fillRect(r() * w, r() * h, 6 + r() * 30, 1); }
  });
  const sidingBump = canvasTexture(512, 512, (g, w, h) => {
    for (let row = 0; row < 16; row++) {
      const grd = g.createLinearGradient(0, row * 32, 0, row * 32 + 32);
      grd.addColorStop(0, '#3a3a3a'); grd.addColorStop(1, '#e0e0e0');
      g.fillStyle = grd; g.fillRect(0, row * 32, w, 32);
    }
  }, { srgb: false });
  for (const t of [siding, sidingBump]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 3, 1 / 3); }
  const wallMat = std(0xffffff, 0.9, { map: siding, bumpMap: sidingBump, bumpScale: 2 });

  const grain = canvasTexture(256, 64, (g, w, h) => {
    g.fillStyle = '#b06c3a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = `rgba(${90 + r() * 60},${45 + r() * 30},${20 + r() * 20},${0.25 + r() * 0.3})`;
      g.lineWidth = 0.5 + r() * 1.5;
      const y = r() * h;
      g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 8, w * 0.7, y + (r() - 0.5) * 8, w, y + (r() - 0.5) * 6); g.stroke();
    }
  });
  const woodMat = std(0xffffff, 0.6, { map: grain });

  const paving = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#c9c6bf'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const v = 190 + Math.floor(r() * 22);
      g.fillStyle = `rgb(${v},${v - 3},${v - 9})`;
      g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122);
    }
    for (let i = 0; i < 6000; i++) { const v = 150 + r() * 80; g.fillStyle = `rgba(${v},${v},${v},0.25)`; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  });
  paving.wrapS = paving.wrapT = THREE.RepeatWrapping;

  const lawnTex = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#4c7431'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      const x = r() * w, y = r() * h;
      g.strokeStyle = `hsl(${85 + r() * 25}, ${40 + r() * 25}%, ${20 + r() * 26}%)`;
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 3 - r() * 5); g.stroke();
    }
  });
  lawnTex.wrapS = lawnTex.wrapT = THREE.RepeatWrapping;
  lawnTex.repeat.set(140, 140);

  // --- Terreno: prato, piazzale in lastre, strada, sentiero -------------------
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), std(0xffffff, 0.95, { map: lawnTex }));
  lawn.rotation.x = -Math.PI / 2;
  lawn.receiveShadow = true;
  scene.add(lawn);
  const yard = (x0, z0, x1, z1) => {
    const t = paving.clone();
    t.needsUpdate = true;
    t.repeat.set((x1 - x0) / 2.4, (z1 - z0) / 2.4);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), std(0xffffff, 0.8, { map: t }));
    m.rotation.x = -Math.PI / 2;
    m.position.set((x0 + x1) / 2, 0.02, (z0 + z1) / 2);
    m.receiveShadow = true;
    scene.add(m);
  };
  yard(-6.8, -1, 4.8, 8.6);
  const curb = std(0xb9b6af, 0.9);
  scene.add(box(11.7, 0.08, 0.14, curb, -1, 0.04, 8.65));
  scene.add(box(0.14, 0.08, 9.7, curb, 4.85, 0.04, 3.8));
  scene.add(box(0.14, 0.08, 9.7, curb, -6.85, 0.04, 3.8));
  const road = new THREE.Mesh(new THREE.PlaneGeometry(420, 6.5), std(0x55575b, 0.75));
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.015, 12.2);
  road.receiveShadow = true;
  scene.add(road);
  for (let x = -60; x < 60; x += 4.5) scene.add(box(2.2, 0.005, 0.14, std(0xe8e6df, 0.6), x, 0.02, 12.2));

  const stoneMat = std(0xffffff, 0.92);
  const pathPts = new THREE.CatmullRomCurve3([new THREE.Vector3(5.4, 0, 1.2), new THREE.Vector3(7.2, 0, 3.6), new THREE.Vector3(8.0, 0, 6.6), new THREE.Vector3(9.4, 0, 9.6)]);
  for (let i = 0; i < 10; i++) {
    const p = pathPts.getPoint(i / 9);
    const shape = new THREE.Shape();
    const n = 7, rad = 0.38 + r() * 0.16;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, rr = rad * (0.75 + r() * 0.35);
      const px = Math.cos(a) * rr * 1.2, py = Math.sin(a) * rr;
      k ? shape.lineTo(px, py) : shape.moveTo(px, py);
    }
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.03, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2);
    const stone = new THREE.Mesh(g, stoneMat.clone());
    stone.material.color.setHSL(0.6, 0.06, 0.45 + r() * 0.12);
    stone.position.set(p.x + (r() - 0.5) * 0.3, 0.025, p.z);
    stone.rotation.y = r() * Math.PI;
    scene.add(shadows(stone));
  }

  // --- Officina rinnovata -------------------------------------------------
  const shop = new THREE.Group();
  scene.add(shop);
  const T = 0.3, steel = std(0x2a2e31, 0.5, { metalness: 0.35 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x5d7080, metalness: 0.85, roughness: 0.04 });
  // Pareti fino alla gronda; i timpani stanno col tetto, così «Vedi dentro» li toglie insieme.
  const roof = new THREE.Group();
  const front = new THREE.Shape([v2(-6, 0), v2(-4.6, 0), v2(-4.6, 3.6), v2(0.2, 3.6), v2(0.2, 0), v2(4, 0), v2(4, 4.2), v2(-6, 4.2)]);
  front.holes.push(new THREE.Path([v2(1.0, 0.15), v2(3.4, 0.15), v2(3.4, 3.2), v2(1.0, 3.2)]));
  const gable = (withGlass) => {
    const g = new THREE.Shape([v2(-6, 4.2), v2(4, 4.2), v2(-1, 7.1)]);
    if (withGlass) g.holes.push(new THREE.Path([v2(-3.9, 4.5), v2(1.9, 4.5), v2(-1, 6.55)]));
    return new THREE.ExtrudeGeometry(g, { depth: T, bevelEnabled: false });
  };
  for (const [geo, z, group] of [
    [new THREE.ExtrudeGeometry(front, { depth: T, bevelEnabled: false }), -1.3, shop],
    [gable(true), -1.3, roof],
    [new THREE.ExtrudeGeometry(new THREE.Shape([v2(-6, 0), v2(4, 0), v2(4, 4.2), v2(-6, 4.2)]), { depth: T, bevelEnabled: false }), -10, shop],
    [gable(false), -10, roof],
  ]) {
    const wall = new THREE.Mesh(geo, wallMat);
    wall.position.z = z;
    group.add(shadows(wall));
  }
  const sideShape = (withWindows) => {
    const s = new THREE.Shape([v2(0, 0), v2(9, 0), v2(9, 4.2), v2(0, 4.2)]);
    if (withWindows) s.holes.push(new THREE.Path([v2(1.6, 2.3), v2(7.4, 2.3), v2(7.4, 3.4), v2(1.6, 3.4)]));
    const g = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false });
    g.rotateY(Math.PI / 2);
    return g;
  };
  const rw = new THREE.Mesh(sideShape(true), wallMat);
  rw.position.set(3.7, 0, -1);
  shop.add(shadows(rw));
  const lw = new THREE.Mesh(sideShape(false), wallMat);
  lw.position.set(-6, 0, -1);
  shop.add(shadows(lw));
  shop.add(box(0.05, 1.1, 5.8, glass, 3.85, 2.85, -5.5));
  for (let i = 0; i <= 6; i++) shop.add(box(0.12, 1.1, 0.06, steel, 4.0, 2.85, -2.6 - i * 0.967));
  shop.add(box(10.2, 0.25, 0.36, std(0x6a6d6a, 0.9), -1, 0.12, -1.1)); // zoccolo

  // Tetto in lamiera aggraffata, scossaline scure, travetti a vista.
  const theta = Math.atan(2.9 / 5), L = 5.6 / Math.cos(theta);
  const roofMat = std(0x32383c, 0.5, { metalness: 0.3 });
  for (const s of [-1, 1]) {
    const slab = box(L, 0.16, 10.4, roofMat, -1 + s * 2.8, 5.55, -5.5);
    slab.rotation.z = -s * theta;
    for (let z = -5; z <= 5; z += 0.48) slab.add(box(L, 0.05, 0.035, roofMat, 0, 0.1, z));
    roof.add(slab);
    for (const z of [-0.3, -10.7]) {
      const rake = box(L + 0.1, 0.36, 0.16, steel, -1 + s * 2.8, 5.45, z);
      rake.rotation.z = -s * theta;
      roof.add(rake);
    }
    roof.add(box(0.16, 0.34, 10.4, steel, -1 + s * 5.62, 3.72, -5.5));
    for (let z = -10.2; z <= -0.8; z += 0.62) {
      const raf = box(0.62, 0.16, 0.09, std(0x5d4635, 0.7), -1 + s * 5.3, 3.86, z);
      raf.rotation.z = -s * theta;
      roof.add(raf);
    }
  }
  shop.add(roof);

  // Portale in acciaio con la scritta, serranda alzata.
  shop.add(box(0.3, 4.2, 0.55, steel, -4.75, 2.1, -0.75));
  shop.add(box(0.3, 4.2, 0.55, steel, 0.35, 2.1, -0.75));
  shop.add(box(5.4, 0.6, 0.55, steel, -2.2, 3.9, -0.75));
  const letters = canvasTexture(1400, 140, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#f4f0e8';
    g.font = '700 96px Archivo';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('OFFICINA  BERTOLA', w / 2, h / 2 + 4);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.46), new THREE.MeshStandardMaterial({ map: letters, transparent: true, roughness: 0.4, metalness: 0.2 }));
  sign.position.set(-2.2, 3.9, -0.47);
  shop.add(sign);
  const rollDoor = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 4.8, 20), std(0x8d9296, 0.4, { metalness: 0.7 }));
  rollDoor.rotation.z = Math.PI / 2;
  rollDoor.position.set(-2.2, 3.3, -1.6);
  shop.add(shadows(rollDoor));

  // Doghe di legno a sinistra del portale.
  for (let y = 0.35; y < 4.1; y += 0.13) {
    const slat = box(1.1, 0.08, 0.05, woodMat, -5.45, y, -0.97);
    shop.add(slat);
  }

  // Vetrata dell'ufficio e vetrata a triangolo nel timpano.
  shop.add(box(2.4, 3.05, 0.04, glass, 2.2, 1.675, -1.15));
  for (const x of [1.0, 1.8, 2.6, 3.4]) shop.add(box(0.07, 3.1, 0.14, steel, x, 1.675, -1.06));
  for (const y of [0.15, 2.3, 3.2]) shop.add(box(2.47, 0.07, 0.14, steel, 2.2, y, -1.06));
  const triShape = new THREE.Shape([v2(-3.9, 4.5), v2(1.9, 4.5), v2(-1, 6.55)]);
  const tri = new THREE.Mesh(new THREE.ShapeGeometry(triShape), glass);
  tri.position.z = -1.15;
  roof.add(tri);
  for (const x of [-2.45, -1, 0.45]) {
    const hgt = 2.05 * (1 - Math.abs(x + 1) / 2.9);
    roof.add(box(0.07, hgt, 0.14, steel, x, 4.5 + hgt / 2, -1.06));
  }
  roof.add(box(5.9, 0.08, 0.14, steel, -1, 4.5, -1.06));
  // Pensilina sull'ufficio.
  shop.add(box(4.1, 0.18, 1.9, steel, 2.6, 3.4, -0.05));
  shop.add(box(0.12, 3.4, 0.12, steel, 4.5, 1.7, 0.75));

  // Fioriere in cemento con graminacee e fiori.
  const planterMat = std(0x5b5f5d, 0.9);
  const soil = std(0x3a2b20, 1);
  const planters = [[0.75, -0.85, 4.05, -0.05], [-6.6, -0.85, -5.0, -0.05]];
  for (const [x0, z0, x1, z1] of planters) {
    shop.add(box(x1 - x0, 0.55, z1 - z0, planterMat, (x0 + x1) / 2, 0.275, (z0 + z1) / 2));
    shop.add(box(x1 - x0 - 0.12, 0.02, z1 - z0 - 0.12, soil, (x0 + x1) / 2, 0.555, (z0 + z1) / 2));
  }
  const tall = [];
  for (const [x0, z0, x1, z1] of planters) for (let x = x0 + 0.3; x < x1 - 0.1; x += 0.48) tall.push([x + (r() - 0.5) * 0.08, 0.56, (z0 + z1) / 2 + (r() - 0.5) * 0.12]);
  tall.push(...[[5.6, 0, 4.6], [6.1, 0, 5.3], [9.0, 0, 5.2], [8.6, 0, 8.3], [10.1, 0, 7.4], [5.3, 0, -0.6], [6.2, 0, -1.1]]);
  scene.add(grassClumps(tall, {
    blades: 30, height: [0.55, 1.05], width: 0.035, bend: 0.5, spread: 0.12, lean: 0.55,
    base: 0x3a5a2a, tip: 0xd9cf98, tint: 0.1, wind: 0.22, seed: 8,
  }));
  scene.add(flowers(scatter(0.85, -0.8, 3.95, -0.1, 30, 0.56, 61), { colors: [0x8f7bc4, 0xf4f1ea, 0x8f7bc4], size: 0.045 }));

  // Interno: pavimento, ponte con la Lumo, luci fredde.
  shop.add(box(9.4, 0.03, 8.4, std(0x9a9893, 0.35), -1, 0.015, -5.5));
  const liftMat = std(0x2b5f9a, 0.4, { metalness: 0.4 });
  for (const z of [-5.0, -2.4]) {
    shop.add(box(0.32, 3.1, 0.32, liftMat, -2.2, 1.55, z));
    shop.add(box(0.7, 0.05, 0.7, liftMat, -2.2, 0.03, z));
  }
  const paint = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.28, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05 });
  const parts = (c) => ({
    body: paint(c), glass: new THREE.MeshPhysicalMaterial({ color: 0x0e1318, roughness: 0.03, metalness: 0.2, clearcoat: 1 }),
    tire: std(0x17171a, 0.85), rim: std(0xd0d2d5, 0.2, { metalness: 1 }), trim: std(0x1f2022, 0.5), arch: std(0x0b0b0c, 0.9),
    light: std(0xf2f2ee, 0.1, { metalness: 0.5 }), tail: std(0x9a1018, 0.2),
  });
  const lumo = makeCar(parts(0xc22a22));
  lumo.position.set(-2.2, 1.0 - 0.22, -3.7);
  shop.add(lumo);
  for (const [x, z] of [[-2.2, -3.0], [-2.2, -6.5]]) {
    const p = new THREE.PointLight(0xeef4ff, 10, 9, 2);
    p.position.set(x, 3.6, z);
    shop.add(p);
    roof.add(box(1.4, 0.04, 0.3, new THREE.MeshBasicMaterial({ color: 0xffffff }), x, 4.0, z));
  }
  const yellow = std(0xe0b62c, 0.6);
  for (const x of [-4.1, -0.3]) shop.add(box(0.1, 0.01, 6.6, yellow, x, 0.035, -5.6));
  shop.add(box(2.8, 0.9, 0.75, std(0x6b4f38, 0.7), -4.2, 0.45, -9.3));
  shop.add(box(0.9, 1.2, 0.6, std(0xb3261e, 0.45), 2.6, 0.6, -9.3));
  shop.add(box(0.9, 0.06, 0.6, steel, 2.6, 1.23, -9.3));
  const tireMat = std(0x18181b, 0.85);
  for (let i = 0; i < 4; i++) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.12, 10, 22), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(-5.2, 0.12 + i * 0.24, -6.6);
    shop.add(shadows(tire));
  }

  // --- Esterno ----------------------------------------------------------------
  const korvan = makeCar(parts(0x2f5a4e));
  korvan.position.set(-3.7, 0.02, 4.9);
  korvan.rotation.y = -1.25;
  scene.add(korvan);
  const gino = makePerson({
    skin: std(0xd9a07f, 0.7), suit: std(0x34558a, 0.85), cap: std(0x22283a, 0.8), shoes: std(0x2a211b, 0.7), hair: std(0xeeeeee, 0.8),
  }, { detail: 14 });
  gino.position.set(-0.6, 0.02, 0.9);
  gino.rotation.y = 0.7;
  scene.add(gino);

  // Siepe alta a sinistra, alberi e cespugli.
  const h1 = hedge(1.1, 2.3, 22, { seed: 3 });
  h1.position.set(-9.2, h1.position.y, -3.5);
  scene.add(h1);
  const h2 = hedge(10, 1.6, 1.0, { seed: 4 });
  h2.position.set(-3.6, h2.position.y, -14.2);
  scene.add(h2);
  const h3 = hedge(46, 2.6, 1.4, { seed: 5, density: 9, hue: 0x5f8649 });
  h3.position.set(20, 0, -44);
  scene.add(h3);
  for (const [x, z, h, sp, seed, hue] of [
    [8.6, -6.8, 7.2, 3.0, 2, 0x8fae6c], [12.5, -14, 8.5, 3.4, 3, 0x7d9d62], [-13, -17, 8.8, 3.6, 4, 0x86a568],
    [2.5, -19.5, 9.5, 3.8, 5, 0x7c9a5e], [-3, -30, 10, 4, 6, 0x7a985e], [16, -26, 10, 4, 7, 0x80a064], [-20, -8, 9, 3.6, 8, 0x86a568],
    [24, -34, 9.5, 3.8, 9, 0x7d9d62], [33, -50, 11, 4.4, 10, 0x86a568], [9, -50, 10.5, 4.2, 11, 0x7a985e],
  ]) {
    const t = leafTree({ height: h, spread: sp, seed, hue, cards: 340 });
    t.position.set(x, 0, z);
    t.rotation.y = seed;
    scene.add(t);
  }
  for (const [x, z, rad, seed] of [[5.3, -2.3, 0.85, 11], [6.4, -1.2, 0.6, 12], [-7.7, 0.9, 0.7, 13], [-7.9, -0.5, 0.55, 14], [4.6, -9.6, 0.9, 15]]) {
    const b = leafBush({ radius: rad, seed, cards: Math.round(rad * 110) });
    b.position.set(x, 0, z);
    scene.add(b);
  }

  // Erba del prato: ciuffi fitti dove l'occhio arriva vicino.
  const nearLawn = (x, z) => !(x > -7 && x < 5 && z > -10.5 && z < 8.8) && z < 8.9;
  const lawnClumps = [
    ...scatter(4.95, -3, 13, 8.8, 520, 0, 91, nearLawn),
    ...scatter(-8.6, -12, -6.9, 8.7, 160, 0, 92, nearLawn),
  ];
  scene.add(grassClumps(lawnClumps, {
    blades: 8, height: [0.1, 0.24], width: 0.03, bend: 0.12, spread: 0.12, lean: 0.35,
    base: 0x2f5222, tip: 0x88ad57, tint: 0.14, wind: 0.05, seed: 9,
  }));
  scene.add(flowers(scatter(5.2, 1, 12, 8.6, 40, 0, 93, nearLawn), { colors: [0xffffff, 0xf2d24b], size: 0.025 }));

  // «Vedi dentro»: tolto il tetto, la camera sale per guardare nell'officina.
  const views = {
    outside: [new THREE.Vector3(10.5, 1.6, 13), new THREE.Vector3(-1, 2.9, -3.5)],
    inside: [new THREE.Vector3(5.2, 17.5, 5.5), new THREE.Vector3(-1, 0.5, -5.2)],
  };
  let flight = 0;
  const flyTo = ([pos, tgt]) => {
    const { controls } = stage;
    const p0 = camera.position.clone(), t0 = controls.target.clone();
    cancelAnimationFrame(flight);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      camera.position.copy(pos); controls.target.copy(tgt); return;
    }
    const start = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - start) / 1100), e = k * k * (3 - 2 * k);
      camera.position.lerpVectors(p0, pos, e);
      controls.target.lerpVectors(t0, tgt, e);
      if (k < 1) flight = requestAnimationFrame(step);
    };
    flight = requestAnimationFrame(step);
  };

  const stage = createStage(container, {
    renderer, scene, camera,
    target: new THREE.Vector3(-1, 2.9, -3.5),
    controls: { minDistance: 8, maxDistance: 28, minPolarAngle: 0.45, maxPolarAngle: 1.66, autoRotate: false },
    frame(t) {
      wind.value = t;
      gino.userData.head.rotation.y = Math.sin(t * 0.5) * 0.4;
    },
  });

  return {
    dispose() { cancelAnimationFrame(flight); stage.dispose(); },
    setInterior(on) {
      if (roof.visible === !on) return;
      roof.visible = !on;
      flyTo(on ? views.inside : views.outside);
    },
  };
}

function v2(x, y) { return new THREE.Vector2(x, y); }
