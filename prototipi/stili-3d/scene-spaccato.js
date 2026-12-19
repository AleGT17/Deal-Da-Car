// Stile F: spaccato esploso, come un rendering di cantiere. L'officina è
// divisa in strati sospesi uno sopra l'altro: platea, piano terra, pareti a
// telaio, finestre con architrave in mattoni, primo piano, scala, capriate
// con l'isolante. «Ricomponi» la richiude: intonaco e tegole tornano al loro
// posto, con un angolo tagliato per guardare dentro. La cantina resta chiusa.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createStage, makeCar, makePerson, canvasTexture, shadows, rng } from './shared.js';

const FLOOR = 0.55;  // pavimento del piano terra
const LOFT = 3.85;   // pavimento del primo piano
const EAVE = 6.5;    // gronda
const RIDGE = 9.4;   // colmo
const SLOPE = (RIDGE - EAVE) / 5;
const PITCH = Math.atan(SLOPE);
const DMAX = 0.3;    // ritardo massimo tra uno strato e l'altro
const yTop = (x) => RIDGE - Math.abs(x) * SLOPE; // filo superiore dei puntoni

export async function mount(container) {
  await document.fonts.load('700 80px Archivo');

  // Telefoni e tablet: ombre e occlusione più leggere.
  const low = matchMedia('(max-width: 760px), (pointer: coarse)').matches;

  // L'antialiasing lo fa il compositore (MSAA sul buffer HDR), non il canvas.
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Neutral tiene i colori dei materiali (legno arancio, cielo azzurro) senza
  // virarli come fa ACES: è la resa da catalogo del riferimento.
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.2;

  const scene = new THREE.Scene();
  // Cielo azzurro che schiarisce verso l'orizzonte, terreno color malva.
  const gradient = (stops) => canvasTexture(4, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    for (const [k, c] of stops) grd.addColorStop(k, c);
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
  const SKY = [[0, '#6f8fb8'], [0.3, '#8ea7c6'], [0.47, '#bcc7d3'], [0.4995, '#cad1d9']];
  const sky = gradient([...SKY, [0.5005, '#a89d9c'], [1, '#8a7e7d']]);
  sky.mapping = THREE.EquirectangularReflectionMapping;
  scene.background = sky;
  scene.fog = new THREE.Fog(0xa89d9c, 70, 240);

  // near e far stretti: la profondità serve precisa all'occlusione ambientale.
  const camera = new THREE.PerspectiveCamera(31, 16 / 9, 1, 260);

  // Luce del cielo: l'ambiente che illumina e si riflette è lo stesso cielo dello
  // sfondo, con il sole come un disco molto luminoso. Il vetro ha un cielo suo,
  // azzurro anche sotto l'orizzonte, così le finestre riflettono il cielo.
  const SUN = new THREE.Vector3(-13, 24, 17);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const skyLight = (tex, sunPower) => {
    const env = new THREE.Scene();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide }));
    const disc = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff1df).multiplyScalar(sunPower) }));
    disc.position.copy(SUN).setLength(45);
    env.add(dome, disc);
    const rt = pmrem.fromScene(env, 0, 0.1, 100);
    for (const m of [dome, disc]) { m.geometry.dispose(); m.material.dispose(); }
    return rt;
  };
  const glassSky = gradient([...SKY, [0.5005, '#c6cfd9'], [0.7, '#aab7c5'], [1, '#95a3b3']]);
  const envRT = skyLight(sky, 24);
  const glassRT = skyLight(glassSky, 40);
  glassSky.dispose();
  pmrem.dispose();
  scene.environment = envRT.texture;
  scene.environmentIntensity = 1.15;
  scene.add(new THREE.HemisphereLight(0xc4d4ea, 0x9a8e8d, 0.3));
  const sun = new THREE.DirectionalLight(0xfff1df, 2.5);
  sun.position.copy(SUN);
  sun.target.position.set(0, 3, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(low ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 4, far: 64 });
  sun.shadow.radius = low ? 2 : 3;
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  const r = rng(41);
  const rt = rng(97); // solo per le texture
  const std = (color, roughness = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });

  // --- Materiali -------------------------------------------------------------
  // Le texture sono misurate in metri: `size` è quanto copre una ripetizione
  // (le coordinate UV dei pezzi sono in metri, vedi `bx`).
  const tiled = (w, h, size, draw) => {
    const t = canvasTexture(w, h, draw);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / size[0], 1 / size[1]);
    return t;
  };
  const rgba = (c, a) => `rgba(${c},${a.toFixed(3)})`;
  // Legno: fasce di colore, venature lunghe e qualche nodo. La stessa immagine fa
  // da rilievo, così le venature catturano la luce radente.
  const wood = (base, light, dark, size = [1.6, 0.4], knots = 1) => tiled(512, 128, size, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = rgba(rt() < 0.5 ? light : dark, 0.05 + rt() * 0.1);
      g.fillRect(0, rt() * h, w, 2 + rt() * 14);
    }
    for (let i = 0; i < 110; i++) {
      g.strokeStyle = rgba(dark, 0.1 + rt() * 0.35);
      g.lineWidth = 0.4 + rt() * 1.3;
      const y = rt() * h;
      g.beginPath(); g.moveTo(-4, y);
      g.bezierCurveTo(w * 0.33, y + (rt() - 0.5) * 7, w * 0.66, y + (rt() - 0.5) * 7, w + 4, y + (rt() - 0.5) * 2);
      g.stroke();
    }
    for (let i = 0; i < knots; i++) {
      const x = 60 + rt() * (w - 120), y = 24 + rt() * (h - 48);
      for (let k = 6; k > 0; k--) {
        g.strokeStyle = rgba(dark, 0.15 + 0.08 * (6 - k));
        g.lineWidth = 1.1;
        g.beginPath(); g.ellipse(x, y, k * 3.2, k * 1.4, 0, 0, Math.PI * 2); g.stroke();
      }
      g.fillStyle = rgba(dark, 0.75);
      g.beginPath(); g.ellipse(x, y, 3, 1.6, 0, 0, Math.PI * 2); g.fill();
    }
  });
  const woodMat = (tex, roughness) => std(0xffffff, roughness, { map: tex, bumpMap: tex, bumpScale: 1.6 });
  const timber = woodMat(wood('#cf874a', '240,170,105', '115,58,22'), 0.6);           // capriate
  const joist = woodMat(wood('#e2c286', '248,222,170', '146,100,50'), 0.66);          // solai e scala
  // Pannelli del solaio: compensato 2,4 × 1,2 m con la fuga tra un foglio e l'altro.
  const deckTex = tiled(512, 256, [2.4, 1.2], (g, w, h) => {
    g.fillStyle = '#d6aa72'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 10; i++) {
      g.fillStyle = rgba(rt() < 0.5 ? '240,200,140' : '150,100,50', 0.05 + rt() * 0.08);
      g.fillRect(0, rt() * h, w, 6 + rt() * 30);
    }
    for (let i = 0; i < 160; i++) {
      g.strokeStyle = rgba('130,85,40', 0.06 + rt() * 0.2);
      g.lineWidth = 0.5 + rt();
      const y = rt() * h;
      g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (rt() - 0.5) * 10, w * 0.7, y + (rt() - 0.5) * 10, w, y); g.stroke();
    }
    g.fillStyle = 'rgba(95,60,28,.6)';
    g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h);
  });
  const deck = std(0xffffff, 0.62, { map: deckTex, bumpMap: deckTex, bumpScale: 1.2 });
  // Grana fine per intonaco, cartongesso e massetto; macchie per il cemento.
  const grit = (base, spread, size, n = 9000) => tiled(256, 256, [size, size], (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const v = rt() < 0.5 ? '0,0,0' : '255,255,255';
      g.fillStyle = rgba(v, rt() * spread);
      g.fillRect(rt() * w, rt() * h, 1 + rt() * 1.6, 1 + rt() * 1.6);
    }
  });
  const concreteTex = tiled(512, 512, [3, 3], (g, w, h) => {
    g.fillStyle = '#aaa7a2'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 50; i++) {
      const x = rt() * w, y = rt() * h, rad = 20 + rt() * 80;
      const c = rt() < 0.5 ? '70,68,64' : '225,222,216';
      const grd = g.createRadialGradient(x, y, 0, x, y, rad);
      grd.addColorStop(0, rgba(c, 0.05 + rt() * 0.08)); grd.addColorStop(1, rgba(c, 0));
      g.fillStyle = grd; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 16000; i++) {
      g.fillStyle = rgba(rt() < 0.5 ? '40,40,40' : '255,255,255', rt() * 0.12);
      g.fillRect(rt() * w, rt() * h, 1 + rt(), 1 + rt());
    }
    for (let i = 0; i < 500; i++) {
      g.fillStyle = rgba('50,48,45', 0.25 + rt() * 0.3);
      g.beginPath(); g.arc(rt() * w, rt() * h, 0.6 + rt() * 1.3, 0, Math.PI * 2); g.fill();
    }
  });
  // Lana minerale: fibre corte incrociate.
  const woolTex = tiled(256, 256, [0.8, 0.8], (g, w, h) => {
    g.fillStyle = '#cbbd62'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) {
      const x = rt() * w, y = rt() * h, a = rt() * Math.PI, l = 3 + rt() * 11;
      g.strokeStyle = rt() < 0.55 ? rgba('252,238,160', 0.15 + rt() * 0.3) : rgba('118,98,28', 0.1 + rt() * 0.25);
      g.lineWidth = 0.6 + rt();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  });
  const plasterTex = grit('#f3f1ec', 0.08, 1.5);
  const boardTex = grit('#f1f0ed', 0.04, 1.2, 5000);
  const screedTex = grit('#b9b6b0', 0.09, 2, 12000);
  const steelStud = std(0xbfc5cc, 0.34, { metalness: 0.7 });                        // acciaio zincato
  const plaster = std(0xffffff, 0.9, { map: plasterTex, bumpMap: plasterTex, bumpScale: 0.9 });
  const board = std(0xffffff, 0.82, { map: boardTex, bumpMap: boardTex, bumpScale: 0.4 });
  const insulation = std(0xffffff, 0.95, { map: woolTex, bumpMap: woolTex, bumpScale: 2.5 });
  const concrete = std(0xffffff, 0.9, { map: concreteTex, bumpMap: concreteTex, bumpScale: 0.8 });
  const screed = std(0xffffff, 0.32, { map: screedTex, bumpMap: screedTex, bumpScale: 0.3 });
  const frameWhite = std(0xf7f7f5, 0.26);
  // Vetro: riflette il cielo del vetro, lascia intravedere l'interno.
  const glass = std(0xb9cad7, 0.04, { metalness: 0.5, transparent: true, opacity: 0.5, depthWrite: false, envMap: glassRT.texture, envMapIntensity: 1.25 });
  const steel = std(0x2b2e33, 0.42, { metalness: 0.5 });
  const pipeMat = std(0x34373c, 0.38, { metalness: 0.4 });
  const liftMat = std(0x2c5d8f, 0.38, { metalness: 0.45 });
  const doorMat = woodMat(wood('#b06d3b', '210,140,85', '95,50,20', [1.2, 0.6], 0), 0.55);
  const terracotta = std(0xc2643d, 0.75);
  const brickTex = tiled(512, 128, [2.0, 0.3], (g, w, h) => {
    g.fillStyle = '#ddd0c2'; g.fillRect(0, 0, w, h);
    for (let row = 0; row < 4; row++) for (let x = row % 2 ? -32 : 0; x < w; x += 64) {
      g.fillStyle = `hsl(${12 + rt() * 8}, ${45 + rt() * 15}%, ${36 + rt() * 12}%)`;
      g.fillRect(x + 2, row * 32 + 2, 60, 28);
      for (let k = 0; k < 40; k++) {
        g.fillStyle = rgba(rt() < 0.5 ? '40,15,5' : '255,200,170', rt() * 0.18);
        g.fillRect(x + 2 + rt() * 58, row * 32 + 2 + rt() * 26, 2, 2);
      }
    }
  });
  const brick = std(0xffffff, 0.85, { map: brickTex, bumpMap: brickTex, bumpScale: -2 });
  const tileTex = canvasTexture(256, 256, (g, w, h) => {
    for (let x = 0; x < w; x += 16) {
      const grd = g.createLinearGradient(x, 0, x + 16, 0);
      grd.addColorStop(0, '#1e2023'); grd.addColorStop(0.5, '#3b3e43'); grd.addColorStop(1, '#1e2023');
      g.fillStyle = grd; g.fillRect(x, 0, 16, h);
    }
    g.fillStyle = 'rgba(0,0,0,0.45)';
    for (let y = 0; y < h; y += 32) g.fillRect(0, y + 29, w, 3);
  });
  tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping;
  // Lamiera grecata scura: un filo di lucido per prendere il riflesso del cielo.
  const tileMat = (t) => std(0xffffff, 0.48, { map: t, bumpMap: t, bumpScale: 1.5, metalness: 0.2 });

  // --- Utilità: pezzi uniti in un'unica mesh --------------------------------------
  // UV in metri, con la venatura lungo il lato più lungo del pezzo e uno
  // scostamento casuale perché due travi uguali non mostrino lo stesso disegno.
  const meterUV = (g, dims) => {
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
    const long = dims.indexOf(Math.max(...dims));
    const ou = rt() * 8, ov = rt() * 8;
    const p = [0, 0, 0], n = [0, 0, 0];
    for (let i = 0; i < pos.count; i++) {
      p[0] = pos.getX(i); p[1] = pos.getY(i); p[2] = pos.getZ(i);
      n[0] = Math.abs(nor.getX(i)); n[1] = Math.abs(nor.getY(i)); n[2] = Math.abs(nor.getZ(i));
      const face = n.indexOf(Math.max(...n));
      const [a, b] = [0, 1, 2].filter((k) => k !== face);
      const ua = a === long || b === long ? long : dims[a] >= dims[b] ? a : b;
      const va = ua === a ? b : a;
      uv.setXY(i, p[ua] + ou, p[va] + ov);
    }
    return g;
  };
  const bx = (w, h, d, x, y, z, rz = 0, ry = 0) => {
    const g = meterUV(new THREE.BoxGeometry(w, h, d).toNonIndexed(), [w, h, d]);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    return g;
  };
  const beam = (x0, y0, x1, y1, z, w = 0.08, h = 0.18) =>
    bx(Math.hypot(x1 - x0, y1 - y0), h, w, (x0 + x1) / 2, (y0 + y1) / 2, z, Math.atan2(y1 - y0, x1 - x0));
  const beamZ = (z0, y0, z1, y1, x, w = 0.08, h = 0.18) => {
    const len = Math.hypot(z1 - z0, y1 - y0);
    const g = meterUV(new THREE.BoxGeometry(len, h, w).toNonIndexed(), [len, h, w]);
    g.rotateZ(Math.atan2(y1 - y0, z1 - z0));
    g.rotateY(-Math.PI / 2);
    g.translate(x, (y0 + y1) / 2, (z0 + z1) / 2);
    return g;
  };
  const solid = (geos, mat) => {
    const geo = mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g)));
    for (const g of geos) g.dispose();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };
  const v2 = (x, y) => new THREE.Vector2(x, y);
  const panelGeo = (points, holes = [], depth = 0.1) => {
    const s = new THREE.Shape(points.map(([u, y]) => v2(u, y)));
    for (const [u0, y0, u1, y1] of holes) s.holes.push(new THREE.Path([v2(u0, y0), v2(u1, y0), v2(u1, y1), v2(u0, y1)]));
    return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  };

  // --- Strati -----------------------------------------------------------------------
  const parts = [];
  const layer = (off, d, { skin = false } = {}) => {
    const g = new THREE.Group();
    scene.add(g);
    parts.push({ obj: g, off: new THREE.Vector3(...off), d, skin });
    return g;
  };
  const out = (dir, dist, up) => dir === 'F' ? [0, up, dist] : dir === 'B' ? [0, up, -dist] : dir === 'L' ? [-dist, up, 0] : [dist, up, 0];
  const base = new THREE.Group();
  scene.add(base);
  const skin = {};
  for (const s of 'FBLR') skin[s] = layer(out(s, 2.6, 0), 0, { skin: true });
  const skinRoof = layer([0, 3.6, 0], 0, { skin: true });
  const trusses = layer([0, 3.1, 0], 0.08);
  const upper = layer([0, 1.9, 0], 0.16);
  const wallsU = {}, winU = {}, wallsG = {}, winG = {};
  for (const s of 'FBLR') wallsU[s] = layer(out(s, 1.4, 1.9), 0.18);
  for (const s of 'FBLR') winU[s] = layer(out(s, 2.6, 1.9), 0.2);
  const stair = layer([0, 1.2, 0], 0.2);
  for (const s of 'FBLR') wallsG[s] = layer(out(s, 1.4, 0.6), 0.24);
  for (const s of 'FBLR') winG[s] = layer(out(s, 2.6, 0.6), 0.27);
  const ground = layer([0, 0.6, 0], DMAX);

  // Etichette: compaiono a officina esplosa.
  const tags = [];
  let narrow = false;
  const tag = (text, group, x, y, z) => {
    const el = document.createElement('div');
    el.textContent = text;
    el.style.cssText = 'font:600 13px/1.25 Archivo,system-ui,sans-serif;color:#1d232b;background:rgba(255,255,255,.94);'
      + 'border-left:3px solid #cf874a;padding:4px 9px;border-radius:3px;white-space:nowrap;box-shadow:0 2px 10px rgba(30,40,60,.18);opacity:0';
    const o = new CSS2DObject(el);
    o.position.set(x, y, z);
    group.add(o);
    tags.push(o);
  };

  // --- Terreno e platea ------------------------------------------------------------
  const land = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), std(0x998d8c, 1));
  land.rotation.x = -Math.PI / 2;
  land.receiveShadow = true;
  base.add(land);
  base.add(solid([bx(11.4, 0.25, 9.4, 0, 0.125, 0)], concrete));
  base.add(solid([bx(10.6, 0.012, 0.06, 0, 0.255, 3.9), bx(10.6, 0.012, 0.06, 0, 0.255, -3.9), bx(0.06, 0.012, 7.8, 5.0, 0.255, 0), bx(0.06, 0.012, 7.8, -5.0, 0.255, 0)], std(0x86837e, 1)));
  const pads = [];
  for (const x of [-4.9, -1.6, 1.6, 4.9]) for (const z of [-3.9, 0, 3.9]) pads.push(bx(0.26, 0.06, 0.26, x, 0.28, z));
  base.add(solid(pads, std(0x8e9196, 0.5, { metalness: 0.5 })));
  tag('Platea di fondazione', base, 4.2, 0.35, 4.7);

  const paint = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 });
  const carParts = (c) => ({
    body: paint(c), glass: std(0x1a2026, 0.1, { metalness: 0.3 }), tire: std(0x18181b, 0.85), rim: std(0xc9ccd0, 0.25, { metalness: 0.9 }),
    trim: std(0x26272a, 0.6), arch: std(0x0d0d0f, 0.9), light: std(0xf2f2ee, 0.1, { metalness: 0.4 }), tail: std(0x9a1018, 0.25),
  });
  const korvan = makeCar(carParts(0x3d6f8f));
  korvan.position.set(-9.2, 0, 2.6);
  korvan.rotation.y = -1.85;
  base.add(korvan);

  // Pluviali: dalla gronda fino a terra, si allungano quando il tetto sale. A
  // officina chiusa il collo d'oca li riporta contro il muro; esplosa scendono dritti.
  const downpipes = [];
  const pipeGeo = new THREE.CylinderGeometry(0.045, 0.045, 1, 10);
  pipeGeo.translate(0, 0.5, 0);
  const neckGeo = new THREE.CylinderGeometry(0.045, 0.045, 1, 10);
  for (const sx of [-1, 1]) for (const z of [-4.3, 4.3]) {
    const pipe = new THREE.Mesh(pipeGeo, pipeMat);
    const neck = new THREE.Mesh(neckGeo, pipeMat);
    pipe.position.z = z;
    pipe.castShadow = neck.castShadow = true;
    base.add(pipe, neck);
    downpipes.push({ pipe, neck, sx, z });
  }

  // --- Piano terra --------------------------------------------------------------------
  const floorCassette = (y0, group, mat, holeFn = () => false, insul = [bx(9.85, 0.14, 7.85, 0, y0 + 0.1, 0)]) => {
    const js = [];
    for (let x = -4.65; x <= 4.7; x += 0.6) {
      if (holeFn(x)) js.push(bx(0.08, 0.24, 3.76, x, y0 + 0.12, -2.1));
      else js.push(bx(0.08, 0.24, 7.84, x, y0 + 0.12, 0));
    }
    js.push(bx(10.0, 0.3, 0.08, 0, y0 + 0.15, 3.96), bx(10.0, 0.3, 0.08, 0, y0 + 0.15, -3.96));
    js.push(bx(0.08, 0.3, 8.0, 4.96, y0 + 0.15, 0), bx(0.08, 0.3, 8.0, -4.96, y0 + 0.15, 0));
    group.add(solid(js, joist));
    group.add(solid(insul, insulation));
    group.add(solid(mat, deck));
  };
  floorCassette(FLOOR - 0.3, ground, [bx(10.0, 0.06, 8.0, 0, FLOOR - 0.03, 0)]);
  ground.add(solid([bx(9.9, 0.012, 7.9, 0, FLOOR + 0.006, 0)], screed));
  const yellow = std(0xe0b62c, 0.6);
  ground.add(solid([bx(0.1, 0.01, 3.4, -4.0, FLOOR + 0.014, 2.0), bx(0.1, 0.01, 3.4, 0.0, FLOOR + 0.014, 2.0)], yellow));

  ground.add(solid([
    bx(0.3, 2.8, 0.3, -3.45, FLOOR + 1.4, 1.5), bx(0.3, 2.8, 0.3, -0.55, FLOOR + 1.4, 1.5),
    bx(0.7, 0.05, 0.7, -3.45, FLOOR + 0.03, 1.5), bx(0.7, 0.05, 0.7, -0.55, FLOOR + 0.03, 1.5),
    bx(1.0, 0.07, 0.12, -2.9, FLOOR + 0.78, 0.7), bx(1.0, 0.07, 0.12, -2.9, FLOOR + 0.78, 2.3),
    bx(1.0, 0.07, 0.12, -1.1, FLOOR + 0.78, 0.7), bx(1.0, 0.07, 0.12, -1.1, FLOOR + 0.78, 2.3),
  ], liftMat));
  const lumo = makeCar(carParts(0xc8342a));
  lumo.rotation.y = Math.PI / 2;
  lumo.position.set(-2.0, FLOOR + 0.85 - 0.22, 1.5);
  ground.add(lumo);
  tag('Piano terra: ponte sollevatore', ground, -2.0, FLOOR + 2.55, 1.5);

  ground.add(solid([bx(2.4, 0.08, 0.7, -3.3, FLOOR + 0.92, -3.4), bx(2.6, 0.08, 0.75, 3.3, FLOOR + 1.1, 2.6)], deck));
  ground.add(solid([bx(2.3, 0.86, 0.6, -3.3, FLOOR + 0.44, -3.45), bx(2.5, 1.04, 0.6, 3.3, FLOOR + 0.53, 2.65)], std(0x8c9096, 0.6)));
  ground.add(solid([bx(0.9, 1.25, 0.55, -1.25, FLOOR + 0.63, -3.55)], std(0xb3261e, 0.45)));
  const tireMat = std(0x18181b, 0.85);
  for (let i = 0; i < 4; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.12, 10, 22), tireMat);
    t.rotation.x = Math.PI / 2;
    t.position.set(0.6, FLOOR + 0.12 + i * 0.24, -3.3);
    ground.add(shadows(t));
  }
  for (const z of [-3.5, -2.85]) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 16), std(0x3f6b3a, 0.5, { metalness: 0.3 }));
    drum.position.set(1.55, FLOOR + 0.45, z);
    ground.add(shadows(drum));
  }
  // La cantina: un blocco di cemento intatto anche a officina esplosa.
  const cantinaTop = LOFT - 0.32;
  ground.add(solid([bx(2.35, cantinaTop - FLOOR, 2.35, 3.63, (FLOOR + cantinaTop) / 2, -2.63)], std(0x7d7974, 0.95)));
  ground.add(solid([bx(0.95, 2.05, 0.07, 3.62, FLOOR + 1.03, -1.42)], std(0x3a2d24, 0.7)));
  ground.add(solid([bx(1.35, 0.06, 0.03, 3.62, FLOOR + 1.1, -1.37, 0.55), bx(1.35, 0.06, 0.03, 3.62, FLOOR + 1.1, -1.37, -0.55)], std(0x55575b, 0.4, { metalness: 0.8 })));
  ground.add(solid([bx(0.16, 0.2, 0.08, 3.62, FLOOR + 1.0, -1.33)], std(0xc9a13a, 0.3, { metalness: 1 })));
  tag('Cantina: chiusa a chiave', ground, 3.62, cantinaTop + 0.15, -2.6);

  const gino = makePerson({
    skin: std(0xd9a07f, 0.7), suit: std(0x34558a, 0.85), cap: std(0x22283a, 0.8), shoes: std(0x2a211b, 0.7), hair: std(0xeeeeee, 0.8),
  }, { detail: 14 });
  gino.position.set(0.7, FLOOR, 3.0);
  gino.rotation.y = 0.6;
  ground.add(gino);

  // --- Pareti a telaio in acciaio leggero ------------------------------------------------
  // Aperture per lato e piano: [inizio, fine, y basso, y alto] lungo la parete.
  const OPEN = {
    G: {
      F: [[-4.4, 0.0, FLOOR, FLOOR + 2.75], [1.6, 4.0, FLOOR + 0.9, FLOOR + 2.5]],
      B: [[-3.0, -1.6, FLOOR + 1.0, FLOOR + 2.3]],
      L: [[-2.0, -0.6, FLOOR + 1.0, FLOOR + 2.3]],
      R: [[0.6, 2.0, FLOOR + 1.0, FLOOR + 2.4]],
    },
    U: {
      F: [[-4.3, -3.2, LOFT + 0.8, LOFT + 2.0], [1.4, 2.8, LOFT + 0.8, LOFT + 2.0]],
      B: [[1.0, 2.6, LOFT + 0.8, LOFT + 2.0]],
      L: [[-2.6, -1.2, LOFT + 0.8, LOFT + 2.0]],
      R: [[-3.0, -1.6, LOFT + 0.8, LOFT + 2.0], [1.0, 2.4, LOFT + 0.8, LOFT + 2.0]],
    },
  };
  const SIDE = { F: ['x', 3.94, 0], B: ['x', -3.94, Math.PI], L: ['z', -4.94, -Math.PI / 2], R: ['z', 4.94, Math.PI / 2] };
  const studWall = (axis, a0, a1, c, yb, yt, openings) => {
    const geos = [];
    const piece = (a, y0, y1) => {
      if (y1 - y0 < 0.05) return;
      const h = y1 - y0, y = (y0 + y1) / 2;
      geos.push(axis === 'z' ? bx(0.1, h, 0.06, c, y, a) : bx(0.06, h, 0.1, a, y, c));
    };
    const run = (b0, b1, y, h = 0.08) => {
      const len = b1 - b0, m = (b0 + b1) / 2;
      geos.push(axis === 'z' ? bx(0.1, h, len, c, y, m) : bx(len, h, 0.1, m, y, c));
    };
    const stops = [];
    for (let a = a0 + 0.04; a < a1 - 0.05; a += 0.6) stops.push(a);
    stops.push(a1 - 0.04);
    for (const a of stops) {
      const hole = openings.find(([o0, o1]) => a > o0 - 0.06 && a < o1 + 0.06);
      if (!hole) { piece(a, yb + 0.08, yt - 0.08); continue; }
      piece(a, yb + 0.08, hole[2] - 0.08);
      piece(a, hole[3] + 0.16, yt - 0.08);
    }
    for (const [o0, o1, y0, y1] of openings) {
      piece(o0 - 0.06, yb + 0.08, yt - 0.08);
      piece(o1 + 0.06, yb + 0.08, yt - 0.08);
      run(o0 - 0.1, o1 + 0.1, y1 + 0.08, 0.14);
      if (y0 > yb + 0.1) run(o0, o1, y0 - 0.04);
    }
    run(a0, a1, yb + 0.04);
    run(a0, a1, yt - 0.04);
    return geos;
  };
  for (const s of 'FBLR') {
    const [axis, c] = SIDE[s];
    const [a0, a1] = axis === 'x' ? [-5, 5] : [-4, 4];
    wallsG[s].add(solid(studWall(axis, a0, a1, c, FLOOR, LOFT - 0.3, OPEN.G[s]), steelStud));
    wallsU[s].add(solid(studWall(axis, a0, a1, c, LOFT, EAVE, OPEN.U[s]), steelStud));
  }
  tag('Pareti a telaio in acciaio', wallsG.F, 4.6, FLOOR + 0.45, 3.94);

  // Finestre bianche con architrave e davanzale in mattoni.
  const makeWindow = (w, h) => {
    const g = new THREE.Group();
    const t = 0.08;
    g.add(solid([
      bx(w, t, 0.12, 0, h / 2 - t / 2, 0), bx(w, t, 0.12, 0, -h / 2 + t / 2, 0),
      bx(t, h, 0.12, -w / 2 + t / 2, 0, 0), bx(t, h, 0.12, w / 2 - t / 2, 0, 0),
      bx(0.06, h - 2 * t, 0.09, 0, 0, 0), bx(w / 2 - t, 0.06, 0.09, -w / 4, h * 0.18, 0),
    ], frameWhite));
    g.add(new THREE.Mesh(new THREE.BoxGeometry(w - 2 * t, h - 2 * t, 0.02), glass));
    g.add(solid([bx(w + 0.32, 0.26, 0.24, 0, h / 2 + 0.14, 0.04), bx(w + 0.26, 0.09, 0.3, 0, -h / 2 - 0.05, 0.07)], brick));
    return g;
  };
  const placeWindows = (s, list, groups) => {
    const [axis, c, ry] = SIDE[s];
    const sign = c > 0 ? 1 : -1;
    for (const [o0, o1, y0, y1] of list) {
      if (s === 'F' && o0 === -4.4) continue; // il portone ha un pezzo a parte
      const win = makeWindow(o1 - o0, y1 - y0);
      const m = (o0 + o1) / 2, wc = c + sign * 0.1;
      if (axis === 'x') win.position.set(m, (y0 + y1) / 2, wc); else win.position.set(wc, (y0 + y1) / 2, m);
      win.rotation.y = ry;
      groups[s].add(win);
    }
  };
  for (const s of 'FBLR') { placeWindows(s, OPEN.G[s], winG); placeWindows(s, OPEN.U[s], winU); }
  tag('Finestre con architrave in mattoni', winU.R, 5.15, LOFT + 2.4, 1.7);

  // Portone in acciaio con serranda arrotolata; insegna sul primo piano.
  winG.F.add(solid([bx(0.12, 2.8, 0.24, -4.46, FLOOR + 1.4, 4.0), bx(0.12, 2.8, 0.24, 0.06, FLOOR + 1.4, 4.0), bx(4.64, 0.14, 0.24, -2.2, FLOOR + 2.82, 4.0)], steel));
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 4.4, 20), std(0x8d9296, 0.4, { metalness: 0.6 }));
  roll.rotation.z = Math.PI / 2;
  roll.position.set(-2.2, FLOOR + 2.6, 3.8);
  winG.F.add(shadows(roll));
  const letters = canvasTexture(1100, 170, (g, w, h) => {
    g.fillStyle = '#24272c'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f6f3ec';
    g.font = '700 92px Archivo';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('OFFICINA BERTOLA', w / 2, h / 2 + 5);
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.58, 0.06), [steel, steel, steel, steel, new THREE.MeshStandardMaterial({ map: letters, roughness: 0.5 }), steel]);
  sign.position.set(-1.05, LOFT + 1.4, 4.17);
  sign.castShadow = true;
  winU.F.add(sign);

  // --- Primo piano: ufficio, archivio e il salottino di Gino -------------------------------
  const stairHole = (x) => x < -3.95;
  floorCassette(LOFT - 0.3, upper, [bx(8.9, 0.06, 8.0, 0.45, LOFT - 0.03, 0), bx(0.9, 0.06, 3.8, -4.55, LOFT - 0.03, -2.1)], stairHole,
    [bx(8.85, 0.14, 7.85, 0.45, LOFT - 0.2, 0), bx(0.9, 0.14, 3.7, -4.45, LOFT - 0.2, -2.08)]);
  // Faretti sotto il solaio.
  const spot = new THREE.MeshBasicMaterial({ color: 0xfffaf0 });
  for (const x of [-2.6, 0.2, 3.0]) for (const z of [-2.2, 1.6]) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 14), spot);
    d.position.set(x, LOFT - 0.31, z);
    upper.add(d);
  }
  for (const [x, z] of [[-2.0, 1.4], [1.8, -2.0]]) {
    const p = new THREE.PointLight(0xfff1de, 7, 8, 2);
    p.position.set(x, LOFT - 0.5, z);
    upper.add(p);
  }
  // Tramezzi: montanti, lastre bianche e porte color legno.
  const partStuds = [];
  for (let x = -3.9; x < 4.9; x += 0.6) if (!(x > -3.0 && x < -1.9) && !(x > 1.9 && x < 3.0)) partStuds.push(bx(0.06, 2.65, 0.1, x, LOFT + 1.33, -0.9));
  partStuds.push(bx(8.8, 0.08, 0.1, 0.5, LOFT + 2.61, -0.9));
  for (let z = -3.9; z < -0.95; z += 0.6) partStuds.push(bx(0.1, 2.65, 0.06, 0.7, LOFT + 1.33, z));
  upper.add(solid(partStuds, steelStud));
  upper.add(solid([
    bx(1.0, 2.6, 0.02, -3.45, LOFT + 1.3, -0.84), bx(3.9, 2.6, 0.02, -0.05, LOFT + 1.3, -0.84), bx(1.84, 2.6, 0.02, 3.92, LOFT + 1.3, -0.84),
    bx(0.02, 2.6, 3.0, 0.76, LOFT + 1.3, -2.45),
  ], board));
  upper.add(solid([bx(0.86, 2.05, 0.05, -2.45, LOFT + 1.03, -0.75, 0, -0.5), bx(0.86, 2.05, 0.05, 2.45, LOFT + 1.03, -0.88)], doorMat));
  // Ufficio.
  upper.add(solid([bx(1.6, 0.05, 0.75, -2.6, LOFT + 0.75, -3.3), bx(0.05, 0.72, 0.7, -3.37, LOFT + 0.37, -3.3), bx(0.05, 0.72, 0.7, -1.83, LOFT + 0.37, -3.3)], std(0x8a6a4c, 0.6)));
  upper.add(solid([
    bx(0.55, 0.36, 0.05, -2.6, LOFT + 1.05, -3.55), bx(0.08, 0.2, 0.08, -2.6, LOFT + 0.86, -3.55),
    bx(0.5, 0.06, 0.5, -2.6, LOFT + 0.46, -2.7), bx(0.5, 0.55, 0.06, -2.6, LOFT + 0.76, -2.47), bx(0.06, 0.43, 0.06, -2.6, LOFT + 0.21, -2.7),
  ], std(0x2a2c30, 0.6)));
  upper.add(solid([bx(0.5, 1.3, 0.6, -0.6, LOFT + 0.65, -3.62)], std(0x9aa0a6, 0.5, { metalness: 0.3 })));
  upper.add(solid([bx(0.6, 0.7, 0.6, -4.3, LOFT + 0.35, -3.5)], std(0x34383c, 0.4, { metalness: 0.6 })));
  // Archivio: scaffali con le scatole.
  const rack = [], boxes = [];
  for (const z of [-3.62, -2.2]) {
    for (const x of [1.2, 3.0]) rack.push(bx(0.05, 1.8, 0.5, x, LOFT + 0.9, z));
    for (const y of [0.35, 0.95, 1.55]) {
      rack.push(bx(1.85, 0.04, 0.5, 2.1, LOFT + y, z));
      for (let x = 1.32; x < 2.85;) {
        const w = 0.25 + r() * 0.2, h = 0.2 + r() * 0.25;
        if (x + w > 2.95) break;
        boxes.push(bx(w, h, 0.38, x + w / 2, LOFT + y + 0.02 + h / 2, z));
        x += w + 0.05;
      }
    }
  }
  upper.add(solid(rack, std(0x5c6066, 0.5, { metalness: 0.4 })));
  upper.add(solid(boxes, std(0xc49a6c, 0.9)));
  // Salottino davanti: divano, tavolino, televisore.
  upper.add(solid([bx(2.2, 0.42, 0.9, 3.6, LOFT + 0.21, 1.2), bx(2.2, 0.5, 0.22, 3.6, LOFT + 0.65, 0.86), bx(0.22, 0.6, 0.9, 2.5, LOFT + 0.3, 1.2), bx(0.22, 0.6, 0.9, 4.7, LOFT + 0.3, 1.2)], std(0x5b6f86, 0.9)));
  upper.add(solid([bx(1.0, 0.06, 0.55, 3.9, LOFT + 0.42, 2.2), bx(1.6, 0.45, 0.4, 3.9, LOFT + 0.23, 3.6)], deck));
  upper.add(solid([bx(1.1, 0.65, 0.06, 3.9, LOFT + 0.83, 3.62)], std(0x1d1f22, 0.3)));
  // Parapetto attorno alla scala.
  const rail = [];
  for (let z = -0.15; z <= 3.0; z += 0.79) rail.push(bx(0.05, 1.0, 0.05, -3.92, LOFT + 0.5, z));
  rail.push(bx(0.06, 0.06, 3.2, -3.92, LOFT + 1.0, 1.42), bx(0.04, 0.04, 3.2, -3.92, LOFT + 0.5, 1.42));
  rail.push(bx(0.9, 0.06, 0.06, -4.4, LOFT + 1.0, 3.02), bx(0.05, 1.0, 0.05, -4.82, LOFT + 0.5, 3.02));
  upper.add(solid(rail, joist));
  tag("Primo piano: l'ufficio di Gino", upper, -0.4, LOFT + 2.9, -2.2);

  // Scala in legno lungo la parete sinistra.
  const steps = [];
  const rise = (LOFT - FLOOR) / 12, run = 3.2 / 12;
  for (let i = 0; i < 11; i++) steps.push(bx(0.8, 0.05, 0.3, -4.42, FLOOR + (i + 1) * rise, 2.85 - (i + 0.5) * run));
  steps.push(beamZ(2.95, FLOOR, -0.35, LOFT, -4.83, 0.05, 0.26), beamZ(2.95, FLOOR, -0.35, LOFT, -4.01, 0.05, 0.26));
  steps.push(beamZ(2.95, FLOOR + 0.95, -0.35, LOFT + 0.95, -3.98, 0.05, 0.05));
  steps.push(bx(0.05, 0.95, 0.05, -3.98, FLOOR + 0.47, 2.95));
  stair.add(solid(steps, joist));

  // --- Capriate, isolante, cornici, tegole di gronda -------------------------------------
  const tGeos = [];
  for (let z = -4.2; z <= 4.25; z += 0.6) {
    tGeos.push(beam(-5.2, EAVE + 0.08, 5.2, EAVE + 0.08, z, 0.06, 0.16));
    for (const s of [-1, 1]) {
      tGeos.push(beam(s * 6.0, yTop(6.0) - 0.1, 0, RIDGE - 0.1, z, 0.06, 0.2));
      tGeos.push(beam(s * 1.75, EAVE + 0.08, 0, RIDGE - 0.15, z, 0.05, 0.11));
      tGeos.push(beam(s * 1.75, EAVE + 0.08, s * 2.6, yTop(2.6) - 0.15, z, 0.05, 0.11));
      tGeos.push(beam(s * 3.6, EAVE + 0.08, s * 3.95, yTop(3.95) - 0.15, z, 0.05, 0.11));
    }
  }
  tGeos.push(bx(0.06, 0.26, 8.9, 0, RIDGE - 0.06, 0));
  for (const s of [-1, 1]) {
    for (let k = 0.6; k < 6.6; k += 0.7) {
      const x = s * k * Math.cos(PITCH), y = RIDGE + 0.02 - k * Math.sin(PITCH);
      tGeos.push(bx(0.07, 0.035, 9.0, x, y, 0, -s * PITCH));
    }
  }
  trusses.add(solid(tGeos, timber));
  trusses.add(solid([bx(10.1, 0.22, 8.1, 0, EAVE + 0.27, 0)], insulation));
  trusses.add(solid([bx(10.4, 0.03, 8.4, 0, EAVE - 0.01, 0)], board));
  const L = 6.1 / Math.cos(PITCH);
  const trim = [];
  for (const s of [-1, 1]) {
    trim.push(bx(0.05, 0.26, 9.1, s * 6.04, yTop(6.04) - 0.08, 0));
    trim.push(bx(1.0, 0.03, 9.1, s * 5.5, yTop(6.0) - 0.2, 0));
    for (const z of [4.52, -4.52]) trim.push(bx(L, 0.24, 0.05, s * 3.05, yTop(3.05) + 0.02, z, -s * PITCH));
  }
  trusses.add(solid(trim, frameWhite));
  const verge = [];
  for (const s of [-1, 1]) for (const z of [4.5, -4.5]) verge.push(bx(L, 0.07, 0.18, s * 3.05, yTop(3.05) + 0.17, z, -s * PITCH));
  verge.push(bx(0.34, 0.16, 9.1, 0, RIDGE + 0.12, 0));
  trusses.add(solid(verge, terracotta));
  for (const s of [-1, 1]) {
    const band = 1.5, cx = s * (6.05 - band * Math.cos(PITCH) / 2);
    const t = tileTex.clone();
    t.needsUpdate = true;
    t.repeat.set(band / 1.0, 9.0 / 1.0);
    const g = new THREE.BoxGeometry(band, 0.06, 9.0);
    g.rotateZ(-s * PITCH);
    g.translate(cx, yTop(cx) + 0.1, 0);
    const m = new THREE.Mesh(g, tileMat(t));
    m.castShadow = m.receiveShadow = true;
    trusses.add(m);
    const gutter = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 9.1, 10), pipeMat);
    gutter.rotation.x = Math.PI / 2;
    gutter.position.set(s * 6.12, yTop(6.04) - 0.2, 0);
    trusses.add(shadows(gutter));
  }
  tag('Capriate in legno e isolante', trusses, 3.1, yTop(3.1) + 0.3, 4.4);

  // --- Pelle esterna: intonaco e tegole, solo a officina ricomposta ---------------------
  const y0 = 0.31, H = EAVE - y0;
  const rel = ([o0, o1, a, b], f) => [f(o0, o1)[0], a - y0, f(o0, o1)[1], b - y0];
  const holesOf = (s, f) => [...OPEN.G[s], ...OPEN.U[s]].filter(([o0]) => !(s === 'F' && o0 === -4.4)).map((o) => rel(o, f));
  const fx = (o0, o1) => [o0 + 5, o1 + 5];
  const front = panelGeo([[0, 0], [0.6, 0], [0.6, FLOOR + 2.75 - y0], [5.0, FLOOR + 2.75 - y0], [5.0, 0], [5.6, 0], [5.6, H], [0, H]],
    holesOf('F', fx).filter(([u0]) => u0 < 5.6));
  front.translate(-5, y0, 4.0);
  skin.F.add(solid([front], plaster));
  const back = panelGeo([[0, 0], [10, 0], [10, H], [0, H]], holesOf('B', fx));
  back.translate(-5, y0, -4.1);
  const gable = panelGeo([[-5.1, 0], [5.1, 0], [0, RIDGE - EAVE - 0.05]]);
  gable.translate(0, EAVE, -4.1);
  skin.B.add(solid([back, gable], plaster));
  const left = panelGeo([[0, 0], [8, 0], [8, H], [0, H]], holesOf('L', (o0, o1) => [4 - o1, 4 - o0]));
  left.rotateY(Math.PI / 2);
  left.translate(-5.1, y0, 4);
  skin.L.add(solid([left], plaster));
  const right = panelGeo([[0, 0], [3.2, 0], [3.2, H], [0, H]], holesOf('R', (o0, o1) => [-0.8 - o1, -0.8 - o0]).filter(([u0]) => u0 >= 0));
  right.rotateY(Math.PI / 2);
  right.translate(5.0, y0, -0.8);
  skin.R.add(solid([right], plaster));
  const roofSlope = (s, z0, z1) => {
    const t = tileTex.clone();
    t.needsUpdate = true;
    t.repeat.set(L, z1 - z0);
    const g = new THREE.BoxGeometry(L, 0.08, z1 - z0);
    g.rotateZ(-s * PITCH);
    g.translate(s * 3.05, yTop(3.05) + 0.19, (z0 + z1) / 2);
    const m = new THREE.Mesh(g, tileMat(t));
    m.castShadow = m.receiveShadow = true;
    skinRoof.add(m);
  };
  roofSlope(-1, -4.5, 4.5);
  roofSlope(1, -4.5, -1.0);

  // --- Esplosione animata ------------------------------------------------------------------
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
  const progress = (d, e) => ease(THREE.MathUtils.clamp((e - d) / (1 - DMAX), 0, 1));
  let E = 1, raf = 0;
  const trussPart = parts.find((p) => p.obj === trusses);
  const pipeA = new THREE.Vector3(), pipeB = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const apply = () => {
    for (const p of parts) {
      const k = progress(p.d, E);
      p.obj.position.copy(p.off).multiplyScalar(k);
      if (p.skin) p.obj.visible = k < 0.45;
    }
    const kt = progress(trussPart.d, E);
    const top = yTop(6.04) - 0.2 + trussPart.off.y * kt;
    const xw = THREE.MathUtils.lerp(5.2, 6.12, kt); // filo del muro → filo della gronda
    for (const { pipe, neck, sx, z } of downpipes) {
      pipe.position.x = sx * xw;
      pipe.scale.y = top - 0.7;
      pipeA.set(sx * xw, top - 0.7, z);
      pipeB.set(sx * 6.12, top - 0.02, z);
      neck.position.addVectors(pipeA, pipeB).multiplyScalar(0.5);
      neck.scale.y = pipeA.distanceTo(pipeB);
      neck.quaternion.setFromUnitVectors(UP, pipeB.sub(pipeA).normalize());
    }
    const show = THREE.MathUtils.clamp((E - 0.7) / 0.3, 0, 1);
    for (const t of tags) {
      t.visible = show > 0 && !narrow;
      t.element.style.opacity = show.toFixed(3);
    }
  };
  // Inquadratura: bassa e frontale a officina esplosa, più alta a officina chiusa.
  const viewA = new THREE.Spherical().setFromVector3(new THREE.Vector3(17, 12, 20.5));
  const viewB = new THREE.Spherical().setFromVector3(new THREE.Vector3(19.5, -2.4, 25.5));
  const lerp = THREE.MathUtils.lerp;
  const reframe = (prev) => {
    const { controls } = stage;
    const off = camera.position.clone().sub(controls.target);
    const sp = new THREE.Spherical().setFromVector3(off);
    sp.radius *= lerp(viewA.radius, viewB.radius, E) / lerp(viewA.radius, viewB.radius, prev);
    sp.phi = THREE.MathUtils.clamp(sp.phi + lerp(viewA.phi, viewB.phi, E) - lerp(viewA.phi, viewB.phi, prev), controls.minPolarAngle, controls.maxPolarAngle);
    controls.target.y = 3.4 + 2.9 * E;
    camera.position.copy(controls.target).add(off.setFromSpherical(sp));
  };
  const explode = (to) => {
    cancelAnimationFrame(raf);
    const from = E;
    if (from === to) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { E = to; apply(); reframe(from); return; }
    const start = performance.now(), dur = 2000 * Math.abs(to - from);
    const step = (now) => {
      const prev = E;
      const k = Math.min(1, (now - start) / dur);
      E = from + (to - from) * k;
      apply();
      reframe(prev);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  const labels = new CSS2DRenderer();
  labels.domElement.style.cssText = 'position:absolute;inset:0;pointer-events:none';
  container.appendChild(labels.domElement);

  // Post-produzione: scena in HDR con MSAA, poi occlusione ambientale (GTAO)
  // che scurisce angoli, incastri e appoggi, poi tone mapping e sRGB.
  const hdr = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: low ? 2 : 4 });
  const composer = new EffectComposer(renderer, hdr);
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 1, 1, undefined,
    { radius: 1.1, distanceExponent: 1, thickness: 0.45, distanceFallOff: 1, scale: 1.6, samples: low ? 8 : 16 },
    { lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: low ? 8 : 16 });
  // Restano fuori dal calcolo dell'occlusione i vetri (trasparenti) e i montanti
  // in acciaio: sono così sottili che a schermo l'occlusione diventa una grana
  // sporca. Il resto (solai, capriate, mobili, platea) la riceve e la proietta.
  const skipAO = [];
  scene.traverse((o) => { if (o.isMesh && (o.material === glass || o.material === steelStud)) skipAO.push(o); });
  const hideForAO = gtao._overrideVisibility.bind(gtao);
  gtao._overrideVisibility = () => {
    hideForAO();
    for (const m of skipAO) if (m.visible) { m.visible = false; gtao._visibilityCache.push(m); }
  };
  // L'occlusione è morbida: non serve calcolarla alla piena densità di uno schermo retina.
  const aoSize = gtao.setSize.bind(gtao);
  gtao.setSize = (w, h) => {
    const k = Math.min(1, 1.5 / renderer.getPixelRatio()) * (low ? 0.75 : 1);
    aoSize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
  };
  composer.addPass(gtao);
  composer.addPass(new OutputPass());

  const overlay = {
    render() { composer.render(); labels.render(scene, camera); },
    setSize(w, h) {
      composer.setSize(w, h);
      labels.setSize(w, h);
      // Su schermi stretti le etichette coprirebbero la scena: le nascondiamo.
      narrow = w < 640;
      apply();
    },
    setPixelRatio(pr) { composer.setPixelRatio(pr); },
    dispose() {
      gtao.dispose();
      composer.dispose();
      hdr.dispose();
      envRT.dispose();
      glassRT.dispose();
      labels.domElement.remove();
    },
  };

  const target = new THREE.Vector3(0, 6.3, 0);
  camera.position.copy(target).add(new THREE.Vector3().setFromSpherical(viewB));
  const stage = createStage(container, {
    renderer, scene, camera, composer: overlay, target, minAspect: 1.2,
    controls: { minDistance: 14, maxDistance: 55, minPolarAngle: 0.5, maxPolarAngle: 1.72, autoRotate: false },
    frame(t) { gino.userData.head.rotation.y = Math.sin(t * 0.5) * 0.4; },
  });
  apply();

  return {
    dispose() { cancelAnimationFrame(raf); stage.dispose(); },
    // Il pulsante della pagina: premuto = officina ricomposta.
    setInterior(on) { explode(on ? 0 : 1); },
  };
}
