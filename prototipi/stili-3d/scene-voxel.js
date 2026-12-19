// Stile B: voxel. Tutto è fatto di cubetti da 33 cm, come un giocattolo
// a mattoncini. Anche la scritta dell'insegna è fatta di blocchi.
import * as THREE from 'three';
import { createStage, rng } from './shared.js';

const V = 1 / 3;
const GEO = new THREE.BoxGeometry(V, V, V);

const C = {
  grass: 0x8fcf5a, dirt: 0xa2683f, dirtDark: 0x7a4a2c, gravel: 0xe3d5b2,
  road: 0x7b808b, curb: 0xe6e0d2, wall: 0xf6d38c, wallBase: 0xd99a56,
  roof: 0xd4593c, roofDark: 0xb9462d, frame: 0x6e4a2f, wood: 0x8a5532,
  teal: 0x23948f, cream: 0xfff3d6, floor: 0xbdb8ae, yellow: 0xf5c227,
  lift: 0x2f7fd0, armGrey: 0x484d57, glass: 0x8fd0ec, dark: 0x2d2f36,
  tire: 0x26262b, lumo: 0xff6b57, korvan: 0x4f95d0, shutter: 0x3f9a62,
  pot: 0xd06b3c, cypress: 0x3f7d45, olive: 0x9cbc64, trunk: 0x7b5638,
  stone: 0xd9d0bd, red: 0xe23b3b, gold: 0xf2c14e, white: 0xffffff,
  skin: 0xf0b48c, suit: 0x3f6fc0, cap: 0x2c3a55, shoes: 0x4a3324,
};

class Vox {
  constructor() { this.map = new Map(); }
  static key(x, y, z) { return `${x},${y},${z}`; }
  set(x, y, z, c) { this.map.set(Vox.key(x, y, z), { x, y, z, c }); }
  del(x, y, z) { this.map.delete(Vox.key(x, y, z)); }
  has(x, y, z) { return this.map.has(Vox.key(x, y, z)); }
  box(x0, y0, z0, x1, y1, z1, c) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
        for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++)
          this.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c);
  }
  clear(x0, y0, z0, x1, y1, z1) {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.del(x, y, z);
  }
  // Un InstancedMesh con i soli cubetti visibili, ognuno con una leggera
  // variazione di tono per dare "grana" alle superfici.
  mesh(material, { jitter = 0.06, seed = 1, solidBelow = -Infinity } = {}) {
    const r = rng(seed);
    const list = [];
    for (const v of this.map.values()) {
      const { x, y, z } = v;
      const below = y - 1 < solidBelow || this.has(x, y - 1, z);
      if (below && this.has(x, y + 1, z) && this.has(x + 1, y, z) && this.has(x - 1, y, z) && this.has(x, y, z + 1) && this.has(x, y, z - 1)) continue;
      list.push(v);
    }
    const mesh = new THREE.InstancedMesh(GEO, material, list.length);
    const m = new THREE.Matrix4(), col = new THREE.Color();
    list.forEach((v, i) => {
      m.makeTranslation((v.x + 0.5) * V, (v.y + 0.5) * V, (v.z + 0.5) * V);
      mesh.setMatrixAt(i, m);
      col.set(v.c).multiplyScalar(1 + (r() - 0.5) * 2 * jitter);
      mesh.setColorAt(i, col);
    });
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

// Caratteri 5 righe, larghezza variabile.
const FONT = {
  O: ['111', '101', '101', '101', '111'],
  F: ['111', '100', '110', '100', '100'],
  I: ['111', '010', '010', '010', '111'],
  C: ['111', '100', '100', '100', '111'],
  N: ['1001', '1101', '1011', '1001', '1001'],
  A: ['010', '101', '111', '101', '101'],
};

// Un'auto a cubetti, 12 x 5 x 5, che punta verso +x.
function voxCar(v, body, { boxy = false } = {}) {
  for (const x of [1, 2, 9, 10]) for (const z of [0, 4]) { v.set(x, 0, z, C.tire); v.set(x, 1, z, C.tire); }
  v.box(0, 0, 1, 11, 0, 3, C.dark);
  for (let x = 0; x <= 11; x++) for (let z = 0; z <= 4; z++) for (const y of [1, 2]) {
    if (y === 1 && [1, 2, 9, 10].includes(x) && (z === 0 || z === 4)) continue;
    v.set(x, y, z, body);
  }
  v.box(11, 1, 0, 11, 1, 4, 0x5a5d66);
  v.box(0, 1, 0, 0, 1, 4, 0x5a5d66);
  v.box(11, 2, 1, 11, 2, 3, 0x3a3c44);
  v.set(11, 2, 0, 0xfff4c2); v.set(11, 2, 4, 0xfff4c2);
  v.set(0, 2, 0, C.red); v.set(0, 2, 4, C.red);
  const back = boxy ? 0 : 1;
  v.box(back + 1, 3, 1, 7, 3, 3, C.dark);
  for (let x = back; x <= 8; x++) for (const z of [0, 4]) {
    const pillar = x === back || x === 5 || x === 8;
    v.set(x, 3, z, pillar ? body : C.glass);
  }
  v.box(8, 3, 1, 8, 3, 3, C.glass);
  v.box(back, 3, 1, back, 3, 3, C.glass);
  v.box(back, 4, 0, 7, 4, 4, body);
  v.set(8, 3, -1, body); v.set(8, 3, 5, body);
}

function voxGino(v) {
  for (const x of [-1, 1]) { v.box(x, 0, 0, x, 0, 1, C.shoes); v.box(x, 1, 0, x, 2, 1, C.suit); }
  v.box(-1, 3, 0, 1, 4, 1, C.suit);
  for (const x of [-2, 2]) { v.box(x, 3, 0, x, 4, 1, C.suit); v.set(x, 2, 1, C.skin); }
  v.box(-1, 5, 0, 1, 6, 1, C.skin);
  v.set(-1, 6, 2, C.dark); v.set(1, 6, 2, C.dark); v.set(0, 6, 2, C.skin);
  v.box(-1, 5, 2, 1, 5, 2, C.white);
  v.box(-1, 7, 0, 1, 7, 1, C.cap);
  v.box(-1, 7, 2, 1, 7, 2, C.cap);
}

export async function mount(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.5, 300);
  camera.position.set(25, 22, 31);

  const material = new THREE.MeshStandardMaterial({ roughness: 0.92 });
  const r = rng(11);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8f9a70, 1.35));
  const sun = new THREE.DirectionalLight(0xfff3dc, 2.6);
  sun.position.set(-12, 24, 16);
  sun.target.position.set(0, 0, -2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 80 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  // --- Terreno -------------------------------------------------------------
  const ground = new Vox();
  for (let x = -36; x <= 35; x++) for (let z = -33; z <= 26; z++) {
    let top = C.grass;
    if (x >= -27 && x <= 26 && z >= -3 && z <= 19) top = r() < 0.04 ? 0xcfc09d : C.gravel;
    if (z === 20) top = C.curb;
    if (z >= 21) top = (z === 23 || z === 24) && ((x + 40) % 6) < 3 ? C.white : C.road;
    if (x >= -20 && x <= 13 && z >= -26 && z <= -5) top = C.floor;
    if (x >= -14 && x <= 0 && (z === -15 || z === -5) && top === C.floor) top = C.yellow;
    ground.set(x, -1, z, top);
    ground.set(x, -2, z, C.dirt);
    ground.set(x, -3, z, C.dirtDark);
  }
  scene.add(ground.mesh(material, { jitter: 0.07, seed: 2, solidBelow: -3 }));

  const deco = new Vox();
  // Fiorellini nel prato e muretto sul retro.
  for (let i = 0; i < 90; i++) {
    const x = -36 + Math.floor(r() * 72), z = -33 + Math.floor(r() * 60);
    const inYard = x >= -28 && x <= 27 && z >= -4 && z <= 20;
    const inShop = x >= -23 && x <= 16 && z >= -29 && z <= -2;
    if (!inYard && !inShop && z < 20) deco.set(x, 0, z, [C.red, 0xffffff, C.gold, 0xff8fb1][i % 4]);
  }
  for (let x = -35; x <= 34; x++) deco.box(x, 0, -32, x, (x % 5 === 0) ? 2 : 1, -32, (x % 3) ? C.stone : 0xc8bea8);
  for (let z = -31; z <= 4; z++) deco.box(-35, 0, z, -35, (z % 4 === 0) ? 2 : 1, z, (z % 3) ? C.stone : 0xc8bea8);

  // --- Officina -----------------------------------------------------------
  const shop = new Vox();
  const wallColor = (x, y) => (y <= 1 ? C.wallBase : C.wall);
  shop.box(-21, 0, -27, 14, 19, -27, wallColor);
  shop.box(-21, 0, -4, 14, 19, -4, wallColor);
  shop.box(-21, 0, -27, -21, 19, -4, wallColor);
  shop.box(14, 0, -27, 14, 19, -4, wallColor);
  shop.clear(-14, 0, -4, 3, 11, -4);              // portone
  shop.box(-15, 0, -3, -15, 12, -3, C.frame);
  shop.box(4, 0, -3, 4, 12, -3, C.frame);
  shop.box(-15, 12, -3, 4, 12, -3, C.frame);
  shop.box(-14, 10, -5, 3, 11, -5, 0x86a596);      // serranda arrotolata

  // Insegna con le lettere a blocchi.
  shop.box(-20, 13, -3, 13, 19, -3, C.teal);
  let cx = -19;
  for (const ch of 'OFFICINA') {
    const rows = FONT[ch];
    rows.forEach((row, i) => {
      [...row].forEach((bit, j) => { if (bit === '1') shop.set(cx + j, 18 - i, -2, C.cream); });
    });
    cx += rows[0].length + 1;
  }

  // Porta della cantina con lucchetto.
  shop.box(8, 0, -4, 10, 6, -4, C.wood);
  shop.box(7, 7, -3, 11, 7, -3, C.frame);
  shop.set(8, 3, -3, C.gold);

  // Finestre con persiane verdi e fiori sui due lati.
  for (const [wx, out] of [[14, 1], [-21, -1]]) {
    shop.box(wx, 7, -15, wx, 10, -12, C.glass);
    shop.box(wx + out, 7, -17, wx + out, 10, -16, C.shutter);
    shop.box(wx + out, 7, -11, wx + out, 10, -10, C.shutter);
    shop.box(wx + out, 6, -15, wx + 2 * out, 6, -12, C.pot);
    for (let z = -15; z <= -12; z++) shop.set(wx + 2 * out, 7, z, z % 2 ? C.red : 0xff8fb1);
  }

  // Banco, pannello attrezzi, cassettiera rossa, gomme, scaffale.
  shop.box(-18, 2, -26, -10, 2, -25, 0xb07a4a);
  for (const x of [-18, -10]) shop.box(x, 0, -26, x, 1, -25, 0x6b4a30);
  shop.box(-18, 4, -26, -11, 7, -26, 0xdcc8a6);
  for (let x = -17; x <= -12; x += 2) shop.box(x, 5, -25, x, 5 + (x % 3 === 0 ? 1 : 0), -25, 0x4a4f57);
  shop.box(-20, 0, -23, -18, 3, -21, (x, y) => (y === 1 || y === 3 ? 0x8f241b : 0xd23b2f));
  for (let y = 0; y < 4; y++) {
    shop.box(9, y, -25, 11, y, -23, C.tire);
    shop.del(10, y, -24);
  }
  shop.box(13, 0, -19, 13, 7, -12, 0x8a6a4a);
  for (const y of [2, 5]) for (let z = -18; z <= -13; z += 2) shop.set(12, y + 1, z, z % 4 ? C.gold : C.shutter);
  shop.box(-6, 0, -14, -5, 11, -14, C.lift);
  shop.box(-6, 0, -6, -5, 11, -6, C.lift);
  shop.box(-6, 12, -14, -5, 12, -6, C.lift);
  shop.box(-8, 17, -16, -3, 17, -14, 0xfffbe8);
  scene.add(shop.mesh(material, { seed: 3 }));

  // Tetto a gradoni (separato, si può togliere per vedere dentro).
  const roofVox = new Vox();
  for (let k = 0; k <= 12; k++) {
    const y = 20 + k;
    for (let x = -22; x <= 15; x++) {
      const c = x % 2 ? C.roof : C.roofDark;
      roofVox.set(x, y, -28 + k, c);
      roofVox.set(x, y, -3 - k, c);
    }
    if (-27 + k <= -4 - k) roofVox.box(-21, y, -27 + k, 14, y, -4 - k, C.wall);
  }
  const roof = roofVox.mesh(material, { seed: 4, jitter: 0.05 });
  scene.add(roof);

  // Ponte sollevatore con la Lumo (si alza all'avvio).
  const liftVox = new Vox();
  for (const x of [-8, -4]) { liftVox.box(x, -1, -13, x + 1, -1, -11, C.armGrey); liftVox.box(x, -1, -9, x + 1, -1, -7, C.armGrey); }
  const lumoVox = new Vox();
  voxCar(lumoVox, C.lumo);
  const liftGroup = new THREE.Group();
  liftGroup.add(liftVox.mesh(material, { seed: 5 }));
  const lumo = lumoVox.mesh(material, { seed: 6, jitter: 0.03 });
  lumo.position.set(-11 * V, 0, -12 * V);
  liftGroup.add(lumo);
  scene.add(liftGroup);
  const liftTop = 3 * V;
  liftGroup.position.y = liftTop;

  const lamp = new THREE.PointLight(0xfff0d0, 40, 0, 2);
  lamp.position.set(-1.6, 5.2, -5);
  scene.add(lamp);

  // --- Esterno ------------------------------------------------------------
  const korvanVox = new Vox();
  voxCar(korvanVox, C.korvan, { boxy: true });
  const korvan = korvanVox.mesh(material, { seed: 7, jitter: 0.03 });
  korvan.position.set(-6 * V, 0, -2.5 * V);
  const korvanGroup = new THREE.Group();
  korvanGroup.add(korvan);
  korvanGroup.position.set(5.0, 0, 2.5);
  korvanGroup.rotation.y = Math.PI - 0.3;
  scene.add(korvanGroup);

  const ginoVox = new Vox();
  voxGino(ginoVox);
  const gino = ginoVox.mesh(material, { seed: 8, jitter: 0.03 });
  gino.position.set(-0.5 * V, 0, -1 * V);
  const ginoGroup = new THREE.Group();
  ginoGroup.add(gino);
  ginoGroup.scale.setScalar(0.72);
  ginoGroup.position.set(1.7, 0, 0.2);
  ginoGroup.rotation.y = 0.55;
  scene.add(ginoGroup);

  // Bidoni, gomme, cassette, limone, lampione, alberi.
  const props = new Vox();
  props.box(-23, 0, -1, -22, 2, 0, (x, y) => (y === 1 ? 0x9a2a22 : 0xd23b2f));
  props.box(-21, 0, 0, -20, 2, 1, (x, y) => (y === 1 ? 0x1f4f80 : 0x2e72b8));
  for (let y = 0; y < 3; y++) { props.box(-27, y, 0, -25, y, 2, C.tire); props.del(-26, y, 1); }
  props.box(19, 0, -2, 20, 1, -1, 0xc89b6d);
  props.box(21, 0, -2, 22, 1, -1, 0xb98a5c);
  props.box(20, 2, -2, 21, 3, -1, 0xc89b6d);
  props.box(-19, 0, -2, -17, 1, 0, C.pot);
  props.box(-18, 2, -1, -18, 3, -1, C.trunk);
  for (let x = -20; x <= -16; x++) for (let y = 4; y <= 7; y++) for (let z = -3; z <= 1; z++) {
    const d = (x + 18) ** 2 + ((y - 5.5) * 1.2) ** 2 + (z + 1) ** 2;
    if (d <= 5.5) props.set(x, y, z, r() < 0.14 ? C.gold : 0x4f9a43);
  }
  props.box(-29, 0, 17, -29, 10, 17, 0x2f4a3a);
  props.box(-29, 11, 17, -26, 11, 17, 0x2f4a3a);
  props.box(-27, 9, 17, -26, 10, 17, 0xfff1c9);
  const cypress = (x0, z0, h) => {
    props.box(x0, 0, z0, x0, 1, z0, C.trunk);
    props.box(x0 - 1, 2, z0 - 1, x0 + 1, h - 3, z0 + 1, C.cypress);
    props.box(x0, h - 2, z0, x0, h, z0, C.cypress);
    props.box(x0 - 1, h - 2, z0, x0 + 1, h - 2, z0, C.cypress);
    props.box(x0, h - 2, z0 - 1, x0, h - 2, z0 + 1, C.cypress);
  };
  cypress(-29, -28, 15); cypress(-25, -26, 12); cypress(29, -28, 16); cypress(31, -20, 11);
  const olive = (x0, z0) => {
    props.box(x0, 0, z0, x0, 4, z0, C.trunk);
    for (let x = -3; x <= 3; x++) for (let y = -2; y <= 2; y++) for (let z = -3; z <= 3; z++) {
      if (x * x + (y * 1.4) ** 2 + z * z <= 9.5) props.set(x0 + x, 7 + y, z0 + z, C.olive);
    }
  };
  olive(27, -10); olive(-29, 10); olive(30, 8);
  scene.add(props.mesh(material, { seed: 9 }));
  scene.add(deco.mesh(material, { seed: 10 }));

  // Nuvole a blocchi.
  const clouds = [];
  for (let i = 0; i < 4; i++) {
    const cv = new Vox();
    const w = 6 + Math.floor(r() * 5);
    cv.box(0, 0, 0, w, 1, 3, C.white);
    cv.box(2, 2, 1, w - 2, 2, 2, C.white);
    const m = cv.mesh(material, { seed: 20 + i, jitter: 0.02 });
    m.position.set(-17 + i * 9, 8 + (i % 2) * 1.2, -15 - i * 1.2);
    m.userData.speed = 0.35 + r() * 0.3;
    clouds.push(m);
    scene.add(m);
  }

  const stage = createStage(container, {
    renderer, scene, camera, minAspect: 1.15,
    target: new THREE.Vector3(-1, 1.6, -2.2),
    controls: { minDistance: 18, maxDistance: 70, minPolarAngle: 0.45, maxPolarAngle: 1.3, autoRotate: true, autoRotateSpeed: 0.35 },
    frame(t, dt) {
      const k = Math.min(1, Math.max(0, (t - 0.6) / 2.6));
      liftGroup.position.y = Math.round(liftTop * k / V * 2) / 2 * V; // sale a scatti di mezzo cubetto
      ginoGroup.rotation.y = 0.55 + Math.sin(t * 0.8) * 0.25;
      for (const c of clouds) {
        c.position.x += c.userData.speed * dt;
        if (c.position.x > 17) c.position.x = -20;
      }
    },
  });

  return {
    dispose() { stage.dispose(); },
    setInterior(on) { roof.visible = !on; },
  };
}
