// Stile C: notte cinematica. Materiali realistici, asfalto bagnato,
// insegna al neon, pioggia, bagliori. Un cliente arriva a fari accesi.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createStage, makeCar, makePerson, canvasTexture, box, shadows, rng } from './shared.js';

export async function mount(container) {
  await Promise.all([
    document.fonts.load('400 160px Yellowtail'),
    document.fonts.load('600 80px "Barlow Condensed"'),
  ]);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = canvasTexture(16, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#05070d');
    grd.addColorStop(0.55, '#0c1322');
    grd.addColorStop(0.8, '#1a2133');
    grd.addColorStop(1, '#0c111c');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
  scene.fog = new THREE.FogExp2(0x0d1320, 0.028);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environmentIntensity = 0.16;

  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.2, 200);
  camera.position.set(10.5, 2.6, 12.5);

  const r = rng(5);
  const std = (color, roughness = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const glow = (color, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });

  // --- Luci ---------------------------------------------------------------
  scene.add(new THREE.HemisphereLight(0x3a4a70, 0x0a0a10, 0.35));
  const moon = new THREE.DirectionalLight(0x8fa6d8, 0.35);
  moon.position.set(-8, 14, -6);
  scene.add(moon);

  // --- Asfalto bagnato, con pozzanghere ----------------------------------
  const asphalt = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#2a2b2f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const v = 30 + Math.floor(r() * 40);
      g.fillStyle = `rgb(${v},${v},${v + 3})`;
      g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
    }
  });
  asphalt.wrapS = asphalt.wrapT = THREE.RepeatWrapping;
  asphalt.repeat.set(27, 27);
  const puddles = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#a8a8a8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const x = r() * w, y = r() * h, rad = 18 + r() * 60;
      const grd = g.createRadialGradient(x, y, 0, x, y, rad);
      grd.addColorStop(0, '#0a0a0a'); grd.addColorStop(0.6, '#141414'); grd.addColorStop(1, 'rgba(168,168,168,0)');
      g.fillStyle = grd;
      g.beginPath(); g.ellipse(x, y, rad * 1.5, rad, r() * 3, 0, Math.PI * 2); g.fill();
    }
  }, { srgb: false });
  puddles.wrapS = puddles.wrapT = THREE.RepeatWrapping;
  puddles.repeat.set(8, 8);
  const groundMat = std(0x9a9aa0, 1, { map: asphalt, roughnessMap: puddles, metalness: 0.05, envMapIntensity: 0.25 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Strada davanti, marciapiede, strisce.
  scene.add(box(60, 0.16, 0.3, std(0x6c6c70, 0.6), 0, 0.08, 6.7));
  scene.add(box(60, 0.15, 3, std(0x3a3b40, 0.5), 0, 0.075, 8.4));
  for (let x = -26; x < 27; x += 3) scene.add(box(1.4, 0.01, 0.14, std(0xd8d8d0, 0.35), x, 0.005, 7.95));

  // --- Officina -------------------------------------------------------------
  const plaster = canvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = '#8f877b'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const v = 120 + Math.floor(r() * 40);
      g.fillStyle = `rgba(${v},${v - 8},${v - 18},0.25)`;
      g.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 5);
    }
    for (let i = 0; i < 60; i++) {
      const x = r() * w, y = r() * h, rad = 10 + r() * 40;
      const grd = g.createRadialGradient(x, y, 0, x, y, rad);
      grd.addColorStop(0, 'rgba(60,54,46,0.22)'); grd.addColorStop(1, 'rgba(60,54,46,0)');
      g.fillStyle = grd; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 12; i++) {
      const x = r() * w;
      const grd = g.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, 'rgba(40,36,30,0.18)'); grd.addColorStop(1, 'rgba(40,36,30,0)');
      g.fillStyle = grd; g.fillRect(x, 0, 4 + r() * 8, h * (0.15 + r() * 0.35));
    }
  });
  plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping;
  const wall = std(0xffffff, 0.92, { map: plaster });
  const wallBase = std(0x4b4640, 0.85);
  const shop = new THREE.Group();
  shop.add(box(12, 5, 0.3, wall, -1, 2.5, -8.85));
  shop.add(box(0.3, 5, 8, wall, -6.85, 2.5, -5));
  shop.add(box(0.3, 5, 8, wall, 4.85, 2.5, -5));
  shop.add(box(2.5, 5, 0.3, wall, -5.75, 2.5, -1.15));
  shop.add(box(3.5, 5, 0.3, wall, 3.25, 2.5, -1.15));
  shop.add(box(6, 1, 0.3, wall, -1.5, 4.5, -1.15));
  shop.add(box(2.56, 0.7, 0.36, wallBase, -5.75, 0.35, -1.15));
  shop.add(box(3.56, 0.7, 0.36, wallBase, 3.25, 0.35, -1.15));
  shop.add(box(0.36, 0.7, 8.05, wallBase, 4.85, 0.35, -5));

  const gable = new THREE.Shape();
  gable.moveTo(-9, 5); gable.lineTo(-1, 5); gable.lineTo(-5, 6.35); gable.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gable, { depth: 0.3, bevelEnabled: false });
  gableGeo.rotateY(-Math.PI / 2);
  for (const x of [-6.7, 5]) {
    const g = new THREE.Mesh(gableGeo, std(0x7d766b, 0.9));
    g.position.x = x;
    shop.add(shadows(g));
  }

  // Tetto di coppi bagnati.
  const roof = new THREE.Group();
  const slope = Math.atan(1.4 / 4.4), L = Math.hypot(4.4, 1.4);
  const tileGeo = new THREE.CylinderGeometry(0.15, 0.15, L, 10, 1, false, -Math.PI / 2, Math.PI);
  tileGeo.rotateX(-Math.PI / 2);
  for (const side of [1, -1]) {
    const plane = box(12.9, 0.16, L, std(0x3b2621, 0.5), -1, 5.78, -5 + 2.2 * side);
    plane.rotation.x = slope * side;
    const tiles = new THREE.InstancedMesh(tileGeo, std(0xffffff, 0.32), 28);
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    for (let i = 0; i < 28; i++) {
      m4.makeTranslation(-6.1 + i * 0.452, 0.08, 0);
      tiles.setMatrixAt(i, m4);
      tiles.setColorAt(i, col.set(i % 3 ? 0x6e3528 : 0x5a2c22));
    }
    tiles.castShadow = tiles.receiveShadow = true;
    plane.add(tiles);
    roof.add(plane);
  }
  shop.add(roof);

  // Portone con cornice metallica e serranda alzata.
  const metal = std(0x3b3f46, 0.45, { metalness: 0.7 });
  shop.add(box(0.18, 4, 0.36, metal, -4.5, 2, -1.05));
  shop.add(box(0.18, 4, 0.36, metal, 1.5, 2, -1.05));
  shop.add(box(6.2, 0.18, 0.36, metal, -1.5, 4, -1.05));
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 6, 16), std(0x5d6560, 0.5, { metalness: 0.6 }));
  roll.rotation.z = Math.PI / 2;
  roll.position.set(-1.5, 3.7, -1.5);
  shop.add(shadows(roll));

  // Insegna al neon: "OFFICINA" azzurro a stampatello, "Bertola" in corsivo rosso.
  const neonTex = canvasTexture(1600, 350, (g, w, h) => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 130px "Barlow Condensed"';
    g.shadowColor = '#38b6ff'; g.shadowBlur = 24;
    g.strokeStyle = '#4cc3ff'; g.lineWidth = 8;
    g.lineJoin = 'round';
    g.strokeText('OFFICINA', w * 0.25, h * 0.52);
    g.shadowBlur = 0;
    g.strokeStyle = '#b8e8ff'; g.lineWidth = 2.5;
    g.strokeText('OFFICINA', w * 0.25, h * 0.52);
    g.font = '400 240px Yellowtail';
    g.shadowColor = '#ff1f35'; g.shadowBlur = 30;
    g.strokeStyle = '#ff2b40'; g.lineWidth = 14;
    g.strokeText('Bertola', w * 0.68, h * 0.46);
    g.shadowBlur = 0;
    g.strokeStyle = '#ff9aa6'; g.lineWidth = 4;
    g.strokeText('Bertola', w * 0.68, h * 0.46);
  });
  const neonMat = new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, toneMapped: false, depthWrite: false });
  neonMat.color.setScalar(1.7);
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.4), neonMat);
  neon.position.set(-1.5, 4.45, -0.9);
  shop.add(neon);
  shop.add(box(6.6, 0.06, 0.12, metal, -1.5, 3.82, -0.92));
  const neonLight = new THREE.PointLight(0xff3346, 6, 7, 2);
  neonLight.position.set(-0.4, 4.4, 0.2);
  shop.add(neonLight);

  // Cantina: porta di legno scuro, lucchetto, una lampadina nuda.
  shop.add(box(1.1, 2.2, 0.12, std(0x3a2618, 0.7), 3.3, 1.1, -0.98));
  shop.add(box(0.14, 0.2, 0.1, std(0xc9a13a, 0.25, { metalness: 1 }), 2.95, 1.15, -0.88));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), glow(0xffc27a, 4));
  bulb.position.set(3.3, 2.55, -0.85);
  shop.add(bulb);
  const bulbLight = new THREE.PointLight(0xffb066, 3, 4, 2);
  bulbLight.position.set(3.3, 2.45, -0.6);
  shop.add(bulbLight);
  shop.add(box(1.1, 0.9, 0.08, std(0x1d2a33, 0.12, { metalness: 0.2, emissive: 0x0c1116 }), 3.3, 3.35, -0.98));
  shop.add(box(1.16, 0.06, 0.12, wallBase, 3.3, 3.35, -0.94));
  shop.add(box(0.06, 0.96, 0.12, wallBase, 3.3, 3.35, -0.94));
  shop.add(box(1.24, 0.08, 0.14, wallBase, 3.3, 3.82, -0.94));
  shop.add(box(1.25, 0.08, 0.2, wallBase, 3.3, 2.86, -0.92));

  // Interno illuminato a neon freddo.
  shop.add(box(11.4, 0.04, 7.4, std(0x55585c, 0.35), -1, 0.02, -5));
  shop.add(box(4.6, 0.01, 0.12, std(0xd9b52c, 0.5), -1.5, 0.045, -1.75));
  shop.add(box(4.6, 0.01, 0.12, std(0xd9b52c, 0.5), -1.5, 0.045, -5.05));
  const liftMat = std(0x2a4f7a, 0.4, { metalness: 0.5 });
  for (const z of [-4.7, -2.1]) {
    shop.add(box(0.36, 3.6, 0.36, liftMat, -1.5, 1.8, z));
    shop.add(box(0.8, 0.06, 0.8, liftMat, -1.5, 0.05, z));
  }
  shop.add(box(0.3, 0.3, 2.95, liftMat, -1.5, 3.75, -3.4));
  const lift = new THREE.Group();
  for (const z of [-4.5, -2.3]) for (const dx of [-0.9, 0.9]) lift.add(box(0.12, 0.08, 0.9, metal, -1.5 + dx, 0, z + (z < -3.4 ? 0.45 : -0.45)));
  const paint = (color) => new THREE.MeshPhysicalMaterial({ color, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 });
  const carParts = (body, lightK) => ({
    body: paint(body),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0b1014, roughness: 0.05, metalness: 0.2, clearcoat: 1 }),
    tire: std(0x111113, 0.85), rim: std(0xc8c8cc, 0.25, { metalness: 1 }), trim: std(0x18191c, 0.5),
    light: glow(0xfff2d8, lightK), tail: glow(0xd0141c, lightK > 1 ? 1.4 : 0.35), arch: std(0x08080a, 0.9),
  });
  const lumo = makeCar(carParts(0xb3121f, 0.6));
  lumo.position.set(-1.5, -0.22, -3.4);
  lift.add(lumo);
  lift.position.y = 1.05;
  shop.add(lift);

  shop.add(box(3, 0.1, 0.8, std(0x4a3a2c, 0.7), -4.4, 0.95, -8.2));
  shop.add(box(0.95, 1.15, 0.6, std(0x8e1a14, 0.4, { metalness: 0.3 }), -6.1, 0.6, -7.4));
  shop.add(box(2.8, 1.3, 0.05, std(0x3a3d42, 0.7), -4.4, 2.05, -8.66));
  const tubeMat = glow(0xe6f2ff, 3);
  for (const x of [-4.2, -1.5, 1.2]) {
    shop.add(box(1.5, 0.06, 0.12, tubeMat, x, 4.85, -4));
    shop.add(box(1.5, 0.06, 0.12, tubeMat, x, 4.85, -6.5));
  }
  for (const [x, z] of [[-3.5, -5.2], [0.8, -5.2]]) {
    const p = new THREE.PointLight(0xdfeaff, 22, 7, 2);
    p.position.set(x, 4.3, z);
    shop.add(p);
  }
  // Luce che esce dal portone verso il piazzale.
  const spill = new THREE.SpotLight(0xd6e4ff, 60, 18, 0.75, 0.7, 2);
  spill.position.set(-1.5, 4.2, -5.5);
  spill.target.position.set(-1.2, 0, 3);
  spill.castShadow = true;
  spill.shadow.mapSize.set(1024, 1024);
  spill.shadow.bias = -0.0005;
  shop.add(spill, spill.target);
  for (let i = 0; i < 4; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.13, 10, 20), std(0x121214, 0.8));
    t.rotation.x = Math.PI / 2;
    t.position.set(3.8, 0.15 + i * 0.26, -7.8);
    shop.add(shadows(t));
  }
  scene.add(shop);

  // --- Esterno --------------------------------------------------------------
  // Il cliente appena arrivato, fari accesi verso l'officina.
  const korvan = makeCar(carParts(0x16424e, 4));
  korvan.position.set(-5.3, 0, 3.1);
  korvan.rotation.y = 0.95;
  scene.add(korvan);
  const beam = new THREE.SpotLight(0xfff0d6, 80, 22, 0.42, 0.55, 2);
  beam.castShadow = true;
  beam.shadow.mapSize.set(1024, 1024);
  beam.shadow.bias = -0.0005;
  korvan.add(beam);
  beam.position.set(1.9, 0.72, 0);
  beam.target.position.set(9, 0.2, 0);
  korvan.add(beam.target);

  const gino = makePerson({
    skin: std(0xc89577, 0.7), suit: std(0x253a5c, 0.85), cap: std(0x1b2130, 0.8),
    shoes: std(0x1e1712, 0.7), hair: std(0xdedede, 0.8),
  }, { detail: 12 });
  gino.position.set(0.6, 0.04, -0.6);
  gino.rotation.y = 0.5;
  scene.add(gino);

  // Lampione al sodio.
  const iron = std(0x1c2024, 0.5, { metalness: 0.6 });
  scene.add(box(0.14, 4.4, 0.14, iron, -7.6, 2.2, 5.6));
  scene.add(box(1.2, 0.1, 0.1, iron, -7.05, 4.35, 5.6));
  const lampHead = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.34, 0.22, 16), iron);
  lampHead.position.set(-6.5, 4.25, 5.6);
  scene.add(lampHead);
  const lampGlass = new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), glow(0xffb35c, 5));
  lampGlass.rotation.x = Math.PI / 2;
  lampGlass.position.set(-6.5, 4.13, 5.6);
  scene.add(lampGlass);
  const street = new THREE.SpotLight(0xffa64d, 140, 20, 0.9, 0.65, 2);
  street.position.set(-6.5, 4.1, 5.6);
  street.target.position.set(-5.5, 0, 3.5);
  street.castShadow = true;
  street.shadow.mapSize.set(1024, 1024);
  street.shadow.bias = -0.0005;
  scene.add(street, street.target);

  // Bidoni e gomme fuori.
  for (const [x, z] of [[-5.5, 0.1], [-4.85, 0.35]]) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 20), std(0x5b1a16, 0.4, { metalness: 0.4 }));
    d.position.set(x, 0.45, z);
    scene.add(shadows(d));
  }

  // Colline col paese acceso in lontananza, cipressi scuri.
  const hillMat = std(0x0b0f18, 1);
  for (const [x, z, sx, sy] of [[-22, -34, 26, 7], [8, -40, 34, 9], [30, -30, 20, 6]]) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), hillMat);
    h.scale.set(sx, sy, 10);
    h.position.set(x, 0, z);
    scene.add(h);
  }
  const villagePts = [];
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI, rad = 0.35 + r() * 0.5;
    villagePts.push(8 + Math.cos(a) * 30 * rad, Math.sin(a) * 8.2 * rad + 0.5, -36 + r() * 3);
  }
  const village = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(villagePts, 3)),
    new THREE.PointsMaterial({ color: new THREE.Color(0xffc27a).multiplyScalar(3), size: 0.35, toneMapped: false, fog: false }),
  );
  scene.add(village);
  for (const [x, z, s] of [[-9.6, -9.4, 1.1], [-8.3, -8.4, 0.9], [9.4, -9.2, 1.15], [10.6, -6.6, 0.85]]) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.75 * s, 5 * s, 14), std(0x0f1a14, 0.9));
    c.position.set(x, 2.5 * s, z);
    scene.add(shadows(c));
  }

  // Riflessi sull'asfalto bagnato: strisce di luce allungate verso chi guarda.
  const streakTex = canvasTexture(64, 256, (g, w, h) => {
    for (let y = 0; y < h; y++) {
      const fall = (y / h) ** 1.6;
      for (let x = 0; x < w; x++) {
        const side = 1 - Math.abs(x / w - 0.5) * 2;
        const ripple = 0.7 + 0.3 * Math.sin(y * 0.45 + x * 0.2);
        const a = Math.max(0, side) ** 1.8 * fall * ripple;
        g.fillStyle = `rgba(255,255,255,${a})`;
        g.fillRect(x, y, 1, 1);
      }
    }
  });
  const streakGeo = new THREE.PlaneGeometry(1, 1);
  streakGeo.translate(0, 0.5, 0);
  streakGeo.rotateX(-Math.PI / 2);
  const streaks = [];
  const addStreak = (x, z, color, k, width, len) => {
    const m = new THREE.Mesh(streakGeo, new THREE.MeshBasicMaterial({
      map: streakTex, color: new THREE.Color(color).multiplyScalar(k), transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    }));
    m.position.set(x, 0.02, z);
    m.scale.set(width, 1, len);
    scene.add(m);
    streaks.push(m);
  };
  addStreak(-0.4, -0.7, 0xff3346, 0.9, 2.6, 6);
  addStreak(-3.1, -0.7, 0x4cc3ff, 0.5, 1.8, 5);
  addStreak(-6.5, 5.6, 0xffa64d, 0.9, 1.4, 7);
  addStreak(-1.5, -1.2, 0xd6e4ff, 0.35, 5, 7);
  const camFlat = new THREE.Vector3();
  const aimStreaks = () => {
    for (const s of streaks) {
      camFlat.set(camera.position.x - s.position.x, 0, camera.position.z - s.position.z);
      s.rotation.y = Math.atan2(-camFlat.x, -camFlat.z);
    }
  };

  // Pioggia.
  const DROPS = 2200;
  const rain = new Float32Array(DROPS * 6);
  const speeds = new Float32Array(DROPS);
  for (let i = 0; i < DROPS; i++) {
    const x = (r() - 0.5) * 30, y = r() * 14, z = (r() - 0.5) * 26 + 1;
    rain.set([x, y, z, x + 0.04, y + 0.3, z + 0.02], i * 6);
    speeds[i] = 11 + r() * 5;
  }
  const rainGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(rain, 3));
  const rainLines = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0x9fb6d6, transparent: true, opacity: 0.24 }));
  rainLines.frustumCulled = false;
  scene.add(rainLines);

  // Post-produzione: bagliore sulle luci forti.
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.75, 0.55, 0.82);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  aimStreaks();
  const stage = createStage(container, {
    renderer, scene, camera, composer,
    target: new THREE.Vector3(-1, 1.9, -1.5),
    controls: { minDistance: 8, maxDistance: 30, minPolarAngle: 0.7, maxPolarAngle: 1.56, autoRotate: false },
    frame(t, dt) {
      for (let i = 0; i < DROPS; i++) {
        const o = i * 6;
        const d = speeds[i] * dt;
        rain[o + 1] -= d; rain[o + 4] -= d;
        if (rain[o + 1] < 0) { rain[o + 1] += 14; rain[o + 4] += 14; }
      }
      rainGeo.attributes.position.needsUpdate = true;
      // Il neon ogni tanto sfarfalla.
      const flick = (t % 7.3) > 7.0 && Math.sin(t * 90) > 0 ? 0.25 : 1;
      neonMat.color.setScalar(1.7 * flick);
      neonLight.intensity = 6 * flick;
    },
  });
  stage.controls.addEventListener('change', aimStreaks);

  return {
    dispose: stage.dispose,
    setInterior(on) { roof.visible = !on; },
  };
}
