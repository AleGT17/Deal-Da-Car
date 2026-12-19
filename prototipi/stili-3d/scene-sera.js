// Stile D: miniatura serale. L'officina come un modellino pulito, in isometrica
// all'imbrunire: intonaco bianco, tetto scuro con cornici chiare, finestre
// accese, lampioncini, un lampione ricurvo e vegetazione mossa dal vento.
import * as THREE from 'three';
import { createStage, makeCar, makePerson, canvasTexture, box, shadows, rng } from './shared.js';
import { grassClumps, scatter, blobTree, flowers, wind } from './vegetation.js';

const LOT = 0.2;    // altezza del marciapiede
const BED = 0.14;   // rialzo delle aiuole

export async function mount(container) {
  await document.fonts.load('700 80px Archivo');

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 200);
  camera.userData.frustum = 8.4;
  camera.position.set(20, 17, 22);

  const r = rng(31);
  const std = (color, roughness = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const plaster = std(0xeceae6, 0.92), trim = std(0xf3f1ec, 0.8), charcoal = std(0x51535b, 0.65);
  const concrete = std(0xb6b2ab, 0.95), edge = std(0xd2cec7, 0.9), lawn = std(0x4f6e3c, 1);
  const metalDark = std(0x2f3033, 0.5, { metalness: 0.4 });

  // --- Luci ----------------------------------------------------------------
  scene.add(new THREE.HemisphereLight(0x8d97c2, 0x2b2625, 1.15));
  const moon = new THREE.DirectionalLight(0xbfcaff, 0.9);
  moon.position.set(-9, 15, 7);
  moon.target.position.set(0, 0, -2);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.radius = 6;
  moon.shadow.blurSamples = 16;
  Object.assign(moon.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 60 });
  moon.shadow.bias = -0.0005;
  moon.shadow.normalBias = 0.03;
  scene.add(moon, moon.target);

  const halo = canvasTexture(128, 128, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.25, 'rgba(255,255,255,0.35)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
  const glowSprite = (color, size, x, y, z, k = 1) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: new THREE.Color(color).multiplyScalar(k), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    s.position.set(x, y, z);
    s.scale.setScalar(size);
    scene.add(s);
    return s;
  };
  const point = (color, intensity, distance, x, y, z) => {
    const p = new THREE.PointLight(color, intensity, distance, 2);
    p.position.set(x, y, z);
    scene.add(p);
    return p;
  };

  // --- Pavimento da studio: solo le ombre, il fondo è quello della pagina --
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.ShadowMaterial({ opacity: 0.4, color: 0x0b0a10 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // --- Lotto: marciapiede con angolo arrotondato, aiuole rialzate ------------
  const slabShape = roundedRect(-8.5, -5.6, 7.6, 11, { bl: 0.4, br: 2.6, tr: 0.4, tl: 0.4 });
  const slab = new THREE.Mesh(extrudeFlat(slabShape, LOT, 0.04), concrete);
  slab.receiveShadow = slab.castShadow = true;
  scene.add(slab);
  // Giunti del marciapiede.
  const joint = std(0x8f8b85, 1);
  for (let x = -7.5; x < 6; x += 1.9) scene.add(box(0.03, 0.01, 1.5, joint, x, LOT + 0.005, 4.75));
  for (let z = -10; z < 3.5; z += 1.9) scene.add(box(1.3, 0.01, 0.03, joint, 6.85, LOT + 0.005, z));

  const beds = [
    [-7.4, -0.6, -4.1, 4.0],   // davanti a sinistra
    [3.35, -1.75, 6.25, 3.8],  // davanti a destra
    [3.35, -9.9, 6.25, -3.15], // lungo il fianco con le finestre
    [-7.4, -9.9, -5.3, -1.2],  // fianco sinistro
  ];
  const bedTop = LOT + BED;
  for (const [x0, z0, x1, z1] of beds) {
    const outer = roundedRect(x0, -z1, x1, -z0, 0.18);
    const inner = roundedRect(x0 + 0.12, -z1 + 0.12, x1 - 0.12, -z0 - 0.12, 0.1);
    outer.holes.push(inner);
    const rim = new THREE.Mesh(extrudeFlat(outer, BED + 0.04, 0.015), edge);
    rim.position.y = LOT;
    scene.add(shadows(rim));
    const grass = new THREE.Mesh(extrudeFlat(inner, BED - 0.01, 0), lawn);
    grass.position.y = LOT;
    grass.receiveShadow = true;
    scene.add(grass);
  }

  // --- Officina (su una base a quota LOT) ------------------------------------
  const shop = new THREE.Group();
  shop.position.y = LOT;
  scene.add(shop);
  const T = 0.25;
  // Facciata a capanna con il portone.
  const front = new THREE.Shape([
    v2(-5, 0), v2(-3.25, 0), v2(-3.25, 3.4), v2(1.25, 3.4), v2(1.25, 0), v2(3, 0), v2(3, 4), v2(-1, 6.5), v2(-5, 4),
  ]);
  const frontWall = new THREE.Mesh(new THREE.ExtrudeGeometry(front, { depth: T, bevelEnabled: false }), plaster);
  frontWall.position.z = -1.25;
  shop.add(shadows(frontWall));
  const back = new THREE.Shape([v2(-5, 0), v2(3, 0), v2(3, 4), v2(-1, 6.5), v2(-5, 4)]);
  const backWall = new THREE.Mesh(new THREE.ExtrudeGeometry(back, { depth: T, bevelEnabled: false }), plaster);
  backWall.position.z = -9;
  shop.add(shadows(backWall));
  shop.add(box(T, 4, 8, plaster, -4.875, 2, -5));
  // Fianco destro: porta laterale (incavo) e due finestre (fori).
  const side = new THREE.Shape([v2(0, 0), v2(0.9, 0), v2(0.9, 2.2), v2(1.9, 2.2), v2(1.9, 0), v2(8, 0), v2(8, 4), v2(0, 4)]);
  for (const s0 of [3.0, 5.6]) side.holes.push(new THREE.Path([v2(s0, 1.3), v2(s0 + 1.5, 1.3), v2(s0 + 1.5, 2.45), v2(s0, 2.45)]));
  const sideGeo = new THREE.ExtrudeGeometry(side, { depth: T, bevelEnabled: false });
  sideGeo.rotateY(Math.PI / 2);
  const sideWall = new THREE.Mesh(sideGeo, plaster);
  sideWall.position.set(2.75, 0, -1);
  shop.add(shadows(sideWall));
  shop.add(box(8.1, 0.3, 0.32, std(0x9b978f, 0.9), -1, 0.15, -1.1)); // zoccolo
  shop.add(box(0.32, 0.3, 8.1, std(0x9b978f, 0.9), 2.9, 0.15, -5));

  // Tetto scuro con cornici bianche spesse, grondaie e pluviali.
  const roof = new THREE.Group();
  const theta = Math.atan(2.5 / 4), L = Math.hypot(4.4, 2.75);
  for (const s of [-1, 1]) {
    const slabR = box(L, 0.2, 8.9, charcoal, -1 + s * 2.2, 5.2, -5);
    slabR.rotation.z = -s * theta;
    roof.add(slabR);
    for (const z of [-0.55, -9.45]) {
      const rake = box(L + 0.1, 0.32, 0.18, trim, -1 + s * 2.2, 5.12, z);
      rake.rotation.z = -s * theta;
      roof.add(rake);
    }
    roof.add(box(0.18, 0.3, 8.9, trim, -1 + s * 4.45, 3.72, -5));
    const gutter = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 8.9, 10), metalDark);
    gutter.rotation.x = Math.PI / 2;
    gutter.position.set(-1 + s * 4.6, 3.62, -5);
    roof.add(shadows(gutter));
  }
  shop.add(roof);
  for (const [x, z] of [[3.18, -1.2], [-5.18, -1.2], [3.18, -8.8]]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 8), metalDark);
    pipe.position.set(x, 1.8, z);
    shop.add(shadows(pipe));
  }

  // Portone: telaio scuro e serranda alzata.
  shop.add(box(0.14, 3.4, 0.34, metalDark, -3.25, 1.7, -1.05));
  shop.add(box(0.14, 3.4, 0.34, metalDark, 1.25, 1.7, -1.05));
  shop.add(box(4.64, 0.14, 0.34, metalDark, -1, 3.4, -1.05));
  const rollDoor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 4.4, 16), std(0x6c6f73, 0.5, { metalness: 0.5 }));
  rollDoor.rotation.z = Math.PI / 2;
  rollDoor.position.set(-1, 3.15, -1.45);
  shop.add(shadows(rollDoor));

  // Insegna retroilluminata sul timpano.
  const signTex = canvasTexture(1200, 220, (g, w, h) => {
    g.fillStyle = '#1f1f22'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff1d6';
    g.font = '700 104px Archivo';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('OFFICINA BERTOLA', w / 2, h / 2 + 6);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 0.74), new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 1.1, roughness: 0.6 }));
  sign.position.set(-1, 4.35, -0.98);
  shop.add(sign);
  shop.add(box(4.1, 0.06, 0.1, metalDark, -1, 3.94, -0.96));
  point(0xfff0d6, 2.5, 4, -1, LOT + 4.3, 0.2);

  // Porta della cantina con lucchetto e applique.
  shop.add(box(0.85, 2.05, 0.08, std(0x3a2d24, 0.7), 2.15, 1.03, -0.97));
  shop.add(box(0.1, 0.15, 0.06, std(0xc9a13a, 0.3, { metalness: 1 }), 1.85, 1.05, -0.9));
  shop.add(box(0.18, 0.24, 0.14, metalDark, 2.15, 2.35, -0.92));
  shop.add(box(0.12, 0.12, 0.02, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc27a).multiplyScalar(2.2), toneMapped: false }), 2.15, 2.28, -0.84));
  point(0xffb266, 1.6, 2.6, 2.15, LOT + 2.2, -0.5);

  // Porta laterale con pensilina e luce.
  shop.add(box(0.06, 2.1, 0.95, std(0x3a2d24, 0.7), 3.02, 1.05, -2.4));
  shop.add(box(0.9, 0.08, 1.6, charcoal, 3.45, 2.45, -2.4));
  shop.add(box(0.5, 0.02, 0.8, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd7a0).multiplyScalar(2), toneMapped: false }), 3.45, 2.4, -2.4));
  point(0xffd09a, 3.2, 3.4, 3.6, LOT + 2.2, -2.4);
  shop.add(box(1.0, 0.12, 1.2, edge, 3.5, 0.06, -2.4));

  // Finestre accese.
  const warmGlass = std(0x3a2a18, 0.3, { emissive: 0xffb86b, emissiveIntensity: 1.25 });
  for (const s0 of [3.0, 5.6]) {
    const zc = -1 - (s0 + 0.75);
    shop.add(box(0.04, 1.15, 1.5, warmGlass, 2.9, 1.875, zc));
    shop.add(box(0.1, 1.25, 0.08, metalDark, 3.03, 1.875, zc - 0.79));
    shop.add(box(0.1, 1.25, 0.08, metalDark, 3.03, 1.875, zc + 0.79));
    shop.add(box(0.1, 0.08, 1.66, metalDark, 3.03, 2.5, zc));
    shop.add(box(0.1, 1.2, 0.06, metalDark, 3.03, 1.875, zc));
    shop.add(box(0.22, 0.07, 1.8, trim, 3.06, 1.26, zc));
    point(0xffbf7a, 3.5, 3.6, 3.75, LOT + 1.5, zc);
  }

  // Interno caldo: pavimento, ponte con la Lumo, banco, luci.
  shop.add(box(7.6, 0.03, 7.6, std(0x6f6b65, 0.5), -1, 0.015, -5));
  shop.add(box(4.2, 0.01, 0.1, std(0xd9b52c, 0.6), -1, 0.035, -2.8));
  shop.add(box(4.2, 0.01, 0.1, std(0xd9b52c, 0.6), -1, 0.035, -5.6));
  const liftMat = std(0x2c5d8f, 0.45, { metalness: 0.4 });
  for (const z of [-5.5, -2.9]) {
    shop.add(box(0.32, 3.1, 0.32, liftMat, -1, 1.55, z));
    shop.add(box(0.7, 0.05, 0.7, liftMat, -1, 0.03, z));
  }
  shop.add(box(0.26, 0.26, 2.9, liftMat, -1, 3.2, -4.2));
  const paint = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.35, metalness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15 });
  const parts = (c, lightsOn) => ({
    body: paint(c), glass: std(0x1a2026, 0.15, { metalness: 0.3 }), tire: std(0x18181b, 0.85), rim: std(0xbfc2c6, 0.3, { metalness: 0.9 }),
    trim: std(0x26272a, 0.6), arch: std(0x0d0d0f, 0.9),
    light: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff1d8).multiplyScalar(lightsOn ? 2 : 0.7), toneMapped: false }),
    tail: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xc8121c).multiplyScalar(lightsOn ? 1.3 : 0.5), toneMapped: false }),
  });
  const lumo = makeCar(parts(0xd8462f, false));
  lumo.position.set(-1, 1.0 - 0.22, -4.2);
  shop.add(lumo);
  for (const z of [-5.3, -3.1]) for (const dx of [-0.9, 0.9]) shop.add(box(0.1, 0.07, 0.8, metalDark, -1 + dx, 1.0, z + (z < -4.2 ? 0.4 : -0.4)));
  shop.add(box(2.6, 0.1, 0.7, std(0x6b4f38, 0.7), -3.2, 0.92, -8.4));
  shop.add(box(0.85, 1.1, 0.55, std(0xa3271d, 0.45), -4.2, 0.55, -7.2));
  for (const [x, z] of [[-1, -2.4], [-1, -6.4]]) {
    point(0xffc58a, 14, 9, x, LOT + 3.4, z);
    roof.add(box(1.3, 0.05, 0.12, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff0d8).multiplyScalar(2), toneMapped: false }), x, 3.75, z));
  }
  const spill = new THREE.SpotLight(0xffc98f, 45, 14, 0.62, 0.85, 2);
  spill.position.set(-1, LOT + 3.0, -5.5);
  spill.target.position.set(-1, 0, 4);
  spill.castShadow = true;
  spill.shadow.mapSize.set(1024, 1024);
  spill.shadow.radius = 4;
  spill.shadow.bias = -0.0006;
  scene.add(spill, spill.target);

  // --- Esterno ---------------------------------------------------------------
  const korvan = makeCar(parts(0x9fb3c2, true));
  korvan.position.set(-2.35, LOT, 2.9);
  korvan.rotation.y = Math.PI / 2 + 0.12;
  scene.add(korvan);

  const gino = makePerson({
    skin: std(0xd9a07f, 0.7), suit: std(0x34558a, 0.85), cap: std(0x22283a, 0.8), shoes: std(0x2a211b, 0.7), hair: std(0xeeeeee, 0.8),
  }, { detail: 12 });
  gino.position.set(0.9, LOT, 0.4);
  gino.rotation.y = -0.5;
  scene.add(gino);

  // Lampioncini lungo il vialetto.
  for (const [x, z] of [[-4.45, 3.5], [-4.45, 0.6], [3.7, 3.4], [3.7, -1.35]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.58, 12), metalDark);
    post.position.set(x, bedTop + 0.29, z);
    scene.add(shadows(post));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff4e2).multiplyScalar(2.2), toneMapped: false }));
    cap.position.set(x, bedTop + 0.5, z);
    scene.add(cap);
    point(0xffecc8, 1.6, 2.6, x, bedTop + 0.55, z);
    glowSprite(0xfff0d8, 0.7, x, bedTop + 0.52, z, 0.55);
  }

  // Lampione ricurvo e cassetta delle lettere.
  const poleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-7.95, LOT, 4.75), new THREE.Vector3(-7.95, LOT + 3.6, 4.75),
    new THREE.Vector3(-7.75, LOT + 4.15, 4.75), new THREE.Vector3(-7.2, LOT + 4.25, 4.75),
  ]);
  const pole = new THREE.Mesh(new THREE.TubeGeometry(poleCurve, 30, 0.07, 10), std(0x9a9ea4, 0.5, { metalness: 0.3 }));
  scene.add(shadows(pole));
  scene.add(box(0.5, 0.08, 0.2, std(0x9a9ea4, 0.5), -7.0, LOT + 4.22, 4.75));
  scene.add(box(0.36, 0.015, 0.12, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xe8f0ff).multiplyScalar(2.5), toneMapped: false }), -7.0, LOT + 4.175, 4.75));
  glowSprite(0xdfe9ff, 1.4, -7.0, LOT + 4.1, 4.75, 0.6);
  const street = new THREE.SpotLight(0xdfe8ff, 32, 10, 0.75, 0.9, 2);
  street.position.set(-7.0, LOT + 4.1, 4.75);
  street.target.position.set(-6.6, 0, 3.8);
  street.castShadow = true;
  street.shadow.mapSize.set(1024, 1024);
  street.shadow.radius = 5;
  scene.add(street, street.target);
  scene.add(box(0.08, 1.0, 0.08, metalDark, -7.95, LOT + 0.5, 1.6));
  scene.add(box(0.34, 0.42, 0.5, std(0x3b3d42, 0.5, { metalness: 0.3 }), -7.95, LOT + 1.15, 1.6));

  // --- Vegetazione ----------------------------------------------------------
  const inBed = (b, x, z) => x > b[0] + 0.25 && x < b[2] - 0.25 && z > b[1] + 0.25 && z < b[3] - 0.25;
  const clumps = [];
  // Ciuffi fitti lungo i bordi delle aiuole e sparsi nel prato.
  beds.forEach((b, i) => {
    clumps.push(...scatter(b[0], b[1], b[2], b[3], Math.round((b[2] - b[0]) * (b[3] - b[1]) * 2.4), bedTop, 40 + i, (x, z) => inBed(b, x, z)));
  });
  scene.add(grassClumps(clumps, {
    blades: 11, height: [0.28, 0.55], width: 0.075, bend: 0.22, spread: 0.16,
    base: 0x1e3a1f, tip: 0x7aa55a, wind: 0.1, seed: 2,
  }));
  scene.add(flowers(scatter(-7.2, -0.4, -4.3, 3.8, 26, bedTop, 51, (x, z) => inBed(beds[0], x, z)), { colors: [0xf3efe6, 0xe9d38a], size: 0.05 }));
  scene.add(flowers(scatter(3.5, -1.6, 6.1, 3.6, 22, bedTop, 52, (x, z) => inBed(beds[1], x, z)), { colors: [0xf3efe6, 0xd9a3c6], size: 0.05 }));

  // Alberi a più chiome e cespugli tondi.
  const t1 = blobTree({ height: 4.4, crowns: 3, seed: 6, leaves: [0x3b5c41, 0x446748, 0x355339] });
  t1.position.set(5.2, bedTop, -8.6);
  scene.add(t1);
  const t2 = blobTree({ height: 3.5, crowns: 3, seed: 13, leaves: [0x3f6145, 0x35553b, 0x47694b] });
  t2.position.set(-6.5, bedTop, -9.3);
  scene.add(t2);
  const t3 = blobTree({ height: 3.0, crowns: 2, seed: 17, leaves: [0x446646, 0x3a5a3f] });
  t3.position.set(-6.4, bedTop, 2.6);
  scene.add(t3);
  for (const [x, z, s] of [[5.5, 3.0, 0.5], [4.9, 3.2, 0.36], [5.6, -3.8, 0.55], [-5.0, 3.4, 0.4], [4.0, -9.3, 0.45]]) {
    const geo = new THREE.IcosahedronGeometry(s, 4);
    const pos = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      v.multiplyScalar(1 + Math.sin(v.x * 9 + v.y * 7) * Math.cos(v.z * 8) * 0.08);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    const bush = new THREE.Mesh(geo, std(0x3a5a3e, 0.8));
    bush.position.set(x, bedTop + s * 0.75, z);
    bush.scale.y = 0.85;
    scene.add(shadows(bush));
  }

  const stage = createStage(container, {
    renderer, scene, camera, minAspect: 1.15,
    target: new THREE.Vector3(-0.6, 1.6, -2.4),
    controls: { minZoom: 0.75, maxZoom: 2.8, minPolarAngle: 0.45, maxPolarAngle: 1.3, autoRotate: true, autoRotateSpeed: 0.3 },
    frame(t) {
      wind.value = t;
      gino.userData.head.rotation.y = Math.sin(t * 0.6) * 0.4;
    },
  });

  return {
    dispose: stage.dispose,
    setInterior(on) { roof.visible = !on; },
  };
}

function v2(x, y) { return new THREE.Vector2(x, y); }

// Rettangolo con angoli arrotondati nel piano (x, y); qui y = -z del mondo.
function roundedRect(x0, y0, x1, y1, radius) {
  const rr = typeof radius === 'number' ? { bl: radius, br: radius, tr: radius, tl: radius } : radius;
  const s = new THREE.Shape();
  s.moveTo(x0 + rr.bl, y0);
  s.lineTo(x1 - rr.br, y0);
  s.quadraticCurveTo(x1, y0, x1, y0 + rr.br);
  s.lineTo(x1, y1 - rr.tr);
  s.quadraticCurveTo(x1, y1, x1 - rr.tr, y1);
  s.lineTo(x0 + rr.tl, y1);
  s.quadraticCurveTo(x0, y1, x0, y1 - rr.tl);
  s.lineTo(x0, y0 + rr.bl);
  s.quadraticCurveTo(x0, y0, x0 + rr.bl, y0);
  return s;
}

// Estrude una forma piatta verso l'alto (asse y del mondo).
function extrudeFlat(shape, height, bevel) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 16,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bevel, 0);
  return geo;
}
