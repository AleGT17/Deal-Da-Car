// Stile A: diorama low-poly. L'officina come un plastico in miniatura,
// facce piatte, colori caldi da paese di collina, camera isometrica.
import * as THREE from 'three';
import { createStage, makeCar, makePerson, canvasTexture, box, shadows, rng } from './shared.js';

const C = {
  grass: 0xa9c76c, earth: 0x9a6440, earthDark: 0x74472e, gravel: 0xe0d5bc,
  road: 0x8b8e95, curb: 0xece5d6, wall: 0xf3d6a0, wallBase: 0xd9a15f,
  roof: 0xc95a3f, roofDark: 0xb04a33, wood: 0x7a4b2f, frame: 0x6b4f3a,
  floor: 0xc9c2b4, lift: 0x2f6fb0, shutter: 0x4c8a5f, glass: 0x9cc6d8,
  stone: 0xdccdaa, cypress: 0x4a7046, olive: 0x9bb06a, trunk: 0x7b5a3c,
  pot: 0xc4693f, lumo: 0xf07860, korvan: 0x79a6c6, toolRed: 0xc43d32,
  tire: 0x2b2b30, white: 0xffffff,
};

export async function mount(container) {
  await document.fonts.load('600 96px Fredoka');

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 200);
  camera.userData.frustum = 9.4;
  camera.position.set(21, 18, 23);
  camera.zoom = 1;

  const mats = new Map();
  const mat = (color, extra = {}) => {
    const key = color + JSON.stringify(extra);
    if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.88, flatShading: true, ...extra }));
    return mats.get(key);
  };

  // Luce di mezza mattina, calda, ombre morbide.
  scene.add(new THREE.HemisphereLight(0xfff3df, 0xa08a6a, 1.25));
  const sun = new THREE.DirectionalLight(0xffe7c4, 2.7);
  sun.position.set(-10, 22, 14);
  sun.target.position.set(0, 0, -2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 70 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  // Basamento del plastico: prato, strati di terra, piazzale, strada.
  const base = new THREE.Group();
  base.add(box(24, 0.3, 20, mat(C.grass), 0, -0.15, -1));
  base.add(box(24, 0.9, 20, mat(C.earth), 0, -0.75, -1));
  base.add(box(24, 0.6, 20, mat(C.earthDark), 0, -1.5, -1));
  base.add(box(18, 0.06, 7.6, mat(C.gravel), 0, 0.03, 2.8));
  base.add(box(24, 0.06, 2.2, mat(C.road), 0, 0.03, 7.9));
  base.add(box(24, 0.14, 0.25, mat(C.curb), 0, 0.07, 6.7));
  for (let x = -11; x < 12; x += 2.4) base.add(box(1.2, 0.08, 0.14, mat(C.white), x, 0.06, 7.9));
  base.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  scene.add(base);

  // Muretto a secco sul retro e a sinistra.
  const r = rng(7);
  for (let x = -11.6; x < 11.6; x += 0.9) {
    const h = 0.55 + r() * 0.25;
    scene.add(box(0.86, h, 0.5, mat(r() > 0.5 ? C.stone : 0xcfbf9b), x, h / 2, -10.6));
  }
  for (let z = -9.8; z < 2; z += 0.9) {
    const h = 0.55 + r() * 0.25;
    scene.add(box(0.5, h, 0.86, mat(r() > 0.5 ? C.stone : 0xcfbf9b), -11.6, h / 2, z));
  }

  // --- L'officina -------------------------------------------------------
  const shop = new THREE.Group();
  const wall = mat(C.wall), wallBase = mat(C.wallBase);
  shop.add(box(12, 5, 0.3, wall, -1, 2.5, -8.85));
  shop.add(box(0.3, 5, 8, wall, -6.85, 2.5, -5));
  shop.add(box(0.3, 5, 8, wall, 4.85, 2.5, -5));
  shop.add(box(2.5, 5, 0.3, wall, -5.75, 2.5, -1.15));
  shop.add(box(3.5, 5, 0.3, wall, 3.25, 2.5, -1.15));
  shop.add(box(6, 1, 0.3, wall, -1.5, 4.5, -1.15));
  // Zoccolo più scuro.
  shop.add(box(2.56, 0.6, 0.36, wallBase, -5.75, 0.3, -1.15));
  shop.add(box(3.56, 0.6, 0.36, wallBase, 3.25, 0.3, -1.15));
  shop.add(box(0.36, 0.6, 8.05, wallBase, 4.85, 0.3, -5));
  shop.add(box(0.36, 0.6, 8.05, wallBase, -6.85, 0.3, -5));

  // Timpani.
  const gable = new THREE.Shape();
  gable.moveTo(-9, 5); gable.lineTo(-1, 5); gable.lineTo(-5, 6.35); gable.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gable, { depth: 0.3, bevelEnabled: false });
  gableGeo.rotateY(-Math.PI / 2);
  for (const x of [-6.7, 5]) {
    const g = new THREE.Mesh(gableGeo, wall);
    g.position.x = x;
    shop.add(shadows(g));
  }

  // Tetto a due falde con coppi.
  const roof = new THREE.Group();
  const slope = Math.atan(1.4 / 4.4), L = Math.hypot(4.4, 1.4);
  const tileGeo = new THREE.CylinderGeometry(0.15, 0.15, L, 6, 1, false, -Math.PI / 2, Math.PI);
  tileGeo.rotateX(-Math.PI / 2);
  for (const side of [1, -1]) {
    const plane = box(12.9, 0.16, L, mat(C.roof), -1, 5.78, -5 + 2.2 * side);
    plane.rotation.x = slope * side;
    const tiles = new THREE.InstancedMesh(tileGeo, mat(0xffffff), 28);
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    for (let i = 0; i < 28; i++) {
      m4.makeTranslation(-6.1 + i * 0.452, 0.08, 0);
      tiles.setMatrixAt(i, m4);
      tiles.setColorAt(i, col.set(i % 3 === 0 ? C.roofDark : C.roof));
    }
    tiles.castShadow = tiles.receiveShadow = true;
    plane.add(tiles);
    roof.add(plane);
  }
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 13, 6), mat(C.roofDark));
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(-1, 6.48, -5);
  roof.add(shadows(ridge));
  shop.add(roof);

  // Portone: cornice e serranda arrotolata.
  const frame = mat(C.frame);
  shop.add(box(0.18, 4, 0.4, frame, -4.5, 2, -1.05));
  shop.add(box(0.18, 4, 0.4, frame, 1.5, 2, -1.05));
  shop.add(box(6.2, 0.18, 0.4, frame, -1.5, 4, -1.05));
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 6, 10), mat(0x8fa89b));
  roll.rotation.z = Math.PI / 2;
  roll.position.set(-1.5, 3.7, -1.5);
  shop.add(shadows(roll));

  // Insegna.
  const signTex = canvasTexture(1400, 210, (g, w, h) => {
    g.fillStyle = '#2b6f73';
    roundRect(g, 0, 0, w, h, 34); g.fill();
    g.strokeStyle = '#fff3dc'; g.lineWidth = 10;
    roundRect(g, 14, 14, w - 28, h - 28, 24); g.stroke();
    g.fillStyle = '#fff3dc';
    g.font = '600 118px Fredoka';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('OFFICINA BERTOLA', w / 2 - 70, h / 2 + 6);
    g.font = '500 48px Fredoka';
    g.fillText('dal', w - 130, h / 2 - 26);
    g.fillText('1969', w - 130, h / 2 + 28);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 0.96), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.7 }));
  sign.position.set(-1.5, 4.55, -0.97);
  shop.add(sign);

  // La porta della cantina (con lucchetto) e la finestra con le persiane.
  shop.add(box(1.1, 2.2, 0.12, mat(C.wood), 3.3, 1.1, -0.98));
  shop.add(box(1.3, 0.14, 0.2, frame, 3.3, 2.25, -0.95));
  shop.add(box(0.14, 0.2, 0.1, mat(0xe8b931, { metalness: 0.6, roughness: 0.4 }), 2.95, 1.15, -0.88));
  shop.add(box(1.1, 0.9, 0.08, mat(C.glass, { roughness: 0.3 }), 3.3, 3.25, -0.98));
  shop.add(box(0.5, 1.0, 0.08, mat(C.shutter), 2.45, 3.25, -0.9));
  shop.add(box(0.5, 1.0, 0.08, mat(C.shutter), 4.15, 3.25, -0.9));
  shop.add(box(1.3, 0.25, 0.32, mat(C.pot), 3.3, 2.66, -0.82));
  for (let i = 0; i < 5; i++) {
    const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), mat(i % 2 ? 0xe2453a : 0xf27a9a));
    f.position.set(2.82 + i * 0.24, 2.88, -0.8);
    shop.add(shadows(f));
  }

  // Interno: pavimento, ponte sollevatore con la Lumo, banco, cassettiera.
  shop.add(box(11.4, 0.05, 7.4, mat(C.floor), -1, 0.08, -5));
  shop.add(box(4.6, 0.02, 0.12, mat(0xf2c230), -1.5, 0.11, -1.75));
  shop.add(box(4.6, 0.02, 0.12, mat(0xf2c230), -1.5, 0.11, -5.05));

  const liftMat = mat(C.lift);
  for (const z of [-4.7, -2.1]) {
    shop.add(box(0.36, 3.6, 0.36, liftMat, -1.5, 1.85, z));
    shop.add(box(0.8, 0.08, 0.8, liftMat, -1.5, 0.12, z));
  }
  shop.add(box(0.3, 0.3, 2.95, liftMat, -1.5, 3.8, -3.4));
  const lift = new THREE.Group();
  for (const z of [-4.5, -2.3]) for (const dx of [-0.9, 0.9]) {
    const arm = box(0.12, 0.08, 0.9, mat(0x3a3f48), -1.5 + dx, 0, z + (z < -3.4 ? 0.45 : -0.45));
    lift.add(arm);
  }
  const lumo = makeCar({
    body: mat(C.lumo), glass: mat(0x5d7f93, { roughness: 0.35 }), tire: mat(C.tire),
    rim: mat(0xd9d9d9), trim: mat(0x4a4a50), light: mat(0xfff5d1), tail: mat(0xd2382f), arch: mat(0x3a3a40),
  }, { segments: 1 });
  lumo.position.set(-1.5, 0.06 - 0.28, -3.4);
  lift.add(lumo);
  shop.add(lift);
  const liftTop = 1.05;
  lift.position.y = liftTop;

  // Banco da lavoro, pannello attrezzi, cassettiera rossa di Gino.
  shop.add(box(3, 0.12, 0.8, mat(0xa8754a), -4.4, 0.95, -8.2));
  for (const x of [-5.8, -3]) shop.add(box(0.1, 0.9, 0.7, mat(0x6b4a30), x, 0.5, -8.2));
  shop.add(box(2.8, 1.3, 0.06, mat(0xdcc8a6), -4.4, 2.05, -8.66));
  for (let i = 0; i < 7; i++) shop.add(box(0.08, 0.35 + (i % 3) * 0.15, 0.06, mat(0x4a4f57), -5.5 + i * 0.37, 2.1, -8.6));
  shop.add(box(0.95, 1.15, 0.6, mat(C.toolRed), -6.1, 0.65, -7.4));
  for (let i = 0; i < 4; i++) shop.add(box(0.8, 0.03, 0.02, mat(0x7a1f18), -6.1, 0.35 + i * 0.25, -7.09));
  const tireGeo = new THREE.TorusGeometry(0.32, 0.13, 6, 12);
  for (let i = 0; i < 4; i++) {
    const t = new THREE.Mesh(tireGeo, mat(C.tire));
    t.rotation.x = Math.PI / 2;
    t.position.set(3.8, 0.2 + i * 0.26, -7.8);
    shop.add(shadows(t));
  }
  shop.add(box(0.5, 2.6, 2.2, mat(0x8a6a4a), 4.35, 1.4, -5.2));
  for (let i = 0; i < 6; i++) {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.26, 8), mat(i % 2 ? 0xe5b533 : 0x2e7d5b));
    can.position.set(4.25, 1.0 + Math.floor(i / 3) * 0.8, -5.9 + (i % 3) * 0.6);
    shop.add(shadows(can));
  }
  const lamp = new THREE.PointLight(0xffd9a6, 45, 0, 2);
  lamp.position.set(-1.5, 4.4, -5);
  shop.add(lamp);
  shop.add(box(1.6, 0.08, 0.2, new THREE.MeshBasicMaterial({ color: 0xfff6e0 }), -1.5, 4.7, -5));

  scene.add(shop);

  // --- Esterno ------------------------------------------------------------
  const korvan = makeCar({
    body: mat(C.korvan), glass: mat(0x4f6f82, { roughness: 0.35 }), tire: mat(C.tire),
    rim: mat(0xbdbdbd), trim: mat(0x55575e), light: mat(0xfff5d1), tail: mat(0xd2382f), arch: mat(0x3a3a40),
  }, { segments: 1 });
  korvan.position.set(5.0, 0.04, 2.5);
  korvan.rotation.y = Math.PI - 0.3;
  scene.add(korvan);

  const gino = makePerson({
    skin: mat(0xe9b48f), suit: mat(0x3f66a3), cap: mat(0x2f3e55), shoes: mat(0x3a2a22), hair: mat(0xf4f4f4),
  }, { detail: 6 });
  gino.position.set(2.3, 0.06, 0.5);
  gino.rotation.y = 0.55;
  scene.add(gino);

  // Bidoni, gomme, cassette, limone in vaso.
  for (const [x, z, c] of [[-5.5, 0.1, 0xc0392b], [-4.85, 0.35, 0x2e6fa7]]) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 10), mat(c));
    d.position.set(x, 0.51, z);
    scene.add(shadows(d));
  }
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Mesh(tireGeo, mat(C.tire));
    t.rotation.x = Math.PI / 2;
    t.position.set(-7.3, 0.2 + i * 0.26, 0.6);
    scene.add(shadows(t));
  }
  for (const [x, y, z] of [[6.4, 0.3, -0.2], [7.05, 0.3, -0.3], [6.7, 0.84, -0.25]]) scene.add(box(0.6, 0.5, 0.6, mat(0xc89b6d), x, y + 0.06, z));
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.6, 8), mat(C.pot));
  pot.position.set(-4.95, 0.36, -0.35);
  scene.add(shadows(pot));
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), mat(0x5f9a4a));
  crown.position.set(-4.95, 1.45, -0.35);
  scene.add(shadows(crown));
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    const lemon = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 0), mat(0xf4d03f));
    lemon.position.set(-4.95 + Math.cos(a) * 0.52, 1.3 + (i % 3) * 0.2, -0.35 + Math.sin(a) * 0.52);
    scene.add(lemon);
  }
  scene.add(box(0.1, 0.9, 0.1, mat(C.trunk), -4.95, 0.95, -0.35));

  // Lampione.
  const iron = mat(0x2f4a3a);
  scene.add(box(0.14, 3.8, 0.14, iron, -9.6, 1.95, 5.9));
  scene.add(box(0.9, 0.1, 0.1, iron, -9.2, 3.8, 5.9));
  scene.add(box(0.36, 0.42, 0.36, mat(0xfff1c9, { emissive: 0x6b5a2a }), -8.8, 3.55, 5.9));

  // Cipressi e ulivi.
  const cypress = (x, z, s = 1) => {
    const t = new THREE.Group();
    t.add(box(0.2, 0.6, 0.2, mat(C.trunk), 0, 0.3, 0));
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.75 * s, 3.4 * s, 7), mat(C.cypress));
    c1.position.y = 0.5 + 1.7 * s;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.6 * s, 2.2 * s, 7), mat(0x557d4f));
    c2.position.y = 0.5 + 3.3 * s;
    t.add(c1, c2);
    t.position.set(x, 0, z);
    scene.add(shadows(t));
  };
  cypress(-9.8, -9.3, 1.1); cypress(-8.4, -8.6, 0.9); cypress(9.8, -9.2, 1.15); cypress(10.4, -6.8, 0.85);
  const olive = (x, z) => {
    const t = new THREE.Group();
    const trunk = box(0.3, 1.4, 0.3, mat(C.trunk), 0, 0.7, 0);
    trunk.rotation.z = 0.15;
    t.add(trunk);
    for (const [dx, dy, dz, s] of [[0, 1.9, 0, 1], [0.6, 1.6, 0.3, 0.7], [-0.5, 1.7, -0.3, 0.75]]) {
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85 * s, 0), mat(C.olive));
      c.position.set(dx, dy, dz);
      t.add(c);
    }
    t.position.set(x, 0, z);
    scene.add(shadows(t));
  };
  olive(8.8, -3.2); olive(-9.8, 3.3); olive(10.2, 2.6);

  // Nuvolette che passano sopra il plastico.
  const clouds = [];
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Group();
    const n = 3 + (i % 2);
    for (let j = 0; j < n; j++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45 + r() * 0.4, 0), mat(0xffffff, { roughness: 1 }));
      puff.position.set(j * 0.6 - n * 0.3, r() * 0.3, (r() - 0.5) * 0.5);
      puff.castShadow = true;
      c.add(puff);
    }
    c.position.set(-16 + i * 11, 7.5 + (i % 2) * 1.2, -15 - i * 1.5);
    c.userData.speed = 0.35 + r() * 0.3;
    clouds.push(c);
    scene.add(c);
  }

  const stage = createStage(container, {
    renderer, scene, camera, minAspect: 1.15,
    target: new THREE.Vector3(-0.5, 1.4, -1.6),
    controls: { minZoom: 0.75, maxZoom: 2.6, minPolarAngle: 0.45, maxPolarAngle: 1.3, autoRotate: true, autoRotateSpeed: 0.35 },
    frame(t, dt) {
      const k = Math.min(1, Math.max(0, (t - 0.6) / 2.6));
      lift.position.y = 0.33 + (liftTop - 0.33) * (1 - (1 - k) ** 3);
      gino.userData.head.rotation.y = Math.sin(t * 0.7) * 0.35;
      for (const c of clouds) {
        c.position.x += c.userData.speed * dt;
        if (c.position.x > 17) c.position.x = -17;
      }
    },
  });

  return {
    dispose: stage.dispose,
    setInterior(on) { roof.visible = !on; },
  };
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
