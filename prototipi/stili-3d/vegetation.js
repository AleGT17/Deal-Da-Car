// Vegetazione procedurale per gli stili D ed E: ciuffi d'erba e graminacee
// mossi dal vento, siepi con foglie, alberi a chiome morbide o a foglie vere.
import * as THREE from 'three';
import { canvasTexture, rng } from './shared.js';

// Un uniform condiviso per il vento: la scena lo aggiorna a ogni frame.
export const wind = { value: 0 };

// Fa ondeggiare le punte dei fili in base alla loro altezza (position.y 0..1)
// e alla posizione nel mondo, così l'onda passa sul prato in modo coerente.
function addWind(material, amp) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = wind;
    shader.vertexShader = 'uniform float uWind;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      `vec4 mvPosition = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      float hh = clamp( position.y, 0.0, 1.0 );
      float gust = sin( uWind * 1.7 + mvPosition.x * 0.55 + mvPosition.z * 0.35 ) * 0.6
                 + sin( uWind * 3.3 + mvPosition.z * 1.3 ) * 0.25;
      mvPosition.x += gust * hh * hh * ${amp.toFixed(3)};
      mvPosition.z += gust * hh * hh * ${(amp * 0.4).toFixed(3)};
      mvPosition = modelViewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`,
    );
  };
  material.customProgramCacheKey = () => 'wind' + amp;
}

// Un filo: striscia rastremata, alta 1, che si piega in avanti verso la punta.
// I colori vanno dalla base (scura) alla punta (chiara).
function bladeGeometry({ width, bend, base, tip, segments = 4 }) {
  const g = new THREE.PlaneGeometry(width, 1, 1, segments);
  g.translate(0, 0.5, 0);
  const pos = g.attributes.position;
  const colors = [];
  const cb = new THREE.Color(base), ct = new THREE.Color(tip), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    pos.setX(i, pos.getX(i) * (1 - y * 0.92));
    pos.setZ(i, y * y * bend);
    c.copy(cb).lerp(ct, y ** 1.3);
    colors.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

// Ciuffi d'erba (o graminacee) raggruppati: `clumps` = [[x, y, z], ...].
export function grassClumps(clumps, {
  blades = 12, height = [0.35, 0.6], width = 0.07, bend = 0.25, spread = 0.18,
  base = 0x23421f, tip = 0x6f9a4a, tint = 0.12, wind: amp = 0.12, seed = 1, lean = 0.45,
} = {}) {
  const r = rng(seed);
  const geo = bladeGeometry({ width, bend, base, tip });
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 });
  addWind(mat, amp);
  const total = clumps.length * blades;
  const mesh = new THREE.InstancedMesh(geo, mat, total);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const col = new THREE.Color();
  let i = 0;
  for (const [cx, cy, cz] of clumps) {
    const shade = 1 + (r() - 0.5) * tint * 2;
    for (let b = 0; b < blades; b++) {
      const a = r() * Math.PI * 2, d = r() * spread;
      p.set(cx + Math.cos(a) * d, cy, cz + Math.sin(a) * d);
      // Ogni filo guarda verso l'esterno del ciuffo e si apre un po'.
      e.set(lean * (0.4 + r() * 0.6), -a + Math.PI / 2, 0, 'YXZ');
      q.setFromEuler(e);
      const h = height[0] + r() * (height[1] - height[0]);
      s.set(0.8 + r() * 0.5, h, 1);
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, col.setScalar(shade * (0.9 + r() * 0.2)));
      i++;
    }
  }
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Punti sparsi a caso dentro un rettangolo (per riempire aiuole e prati).
export function scatter(x0, z0, x1, z1, n, y = 0, seed = 3, keep = () => true) {
  const r = rng(seed), out = [];
  let guard = 0;
  while (out.length < n && guard++ < n * 20) {
    const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0);
    if (keep(x, z)) out.push([x, y, z]);
  }
  return out;
}

// Rumore 3D morbido (somma di seni) per deformare chiome e siepi.
function noise3(x, y, z) {
  return (Math.sin(x * 1.7 + y * 2.3) * Math.cos(z * 1.9 - x * 0.7) +
    Math.sin(y * 3.1 + z * 2.7) * 0.5 + Math.cos(x * 4.3 + z * 3.9 + y) * 0.25) / 1.75;
}

function bumpy(geo, amount, freq = 1) {
  const pos = geo.attributes.position, v = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    n.copy(v).normalize();
    v.addScaledVector(n, noise3(v.x * freq, v.y * freq, v.z * freq) * amount);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

// Albero stilizzato (stile D): tronco curvo con rami, chiome morbide e bitorzolute.
export function blobTree({ height = 4.2, crowns = 3, trunk = 0xb9b2a6, leaves = [0x2f4a35, 0x36553b, 0x29422f], seed = 4 } = {}) {
  const r = rng(seed);
  const tree = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: trunk, roughness: 0.85 });
  const mainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.12, height * 0.35, 0.05),
    new THREE.Vector3(-0.1, height * 0.65, -0.05), new THREE.Vector3(0.05, height, 0),
  ]);
  const radius = (t) => 0.16 * (1 - t * 0.6);
  tree.add(tube(mainCurve, radius, barkMat));
  const tops = [mainCurve.getPoint(1)];
  for (let i = 1; i < crowns; i++) {
    const a = (i / crowns) * Math.PI * 2 + r();
    const startT = 0.45 + r() * 0.25;
    const start = mainCurve.getPoint(startT);
    const end = start.clone().add(new THREE.Vector3(Math.cos(a) * (0.9 + r() * 0.5), height * (0.25 + r() * 0.2), Math.sin(a) * (0.9 + r() * 0.5)));
    const mid = start.clone().lerp(end, 0.5).add(new THREE.Vector3(0, 0.25, 0));
    tree.add(tube(new THREE.CatmullRomCurve3([start, mid, end]), (t) => 0.09 * (1 - t * 0.5), barkMat));
    tops.push(end);
  }
  tops.forEach((p, i) => {
    const rad = (i === 0 ? 1.0 : 0.75) * (0.9 + r() * 0.25);
    const geo = bumpy(new THREE.IcosahedronGeometry(rad, 5), rad * 0.1, 2.2 / rad);
    const mat = new THREE.MeshStandardMaterial({ color: leaves[i % leaves.length], roughness: 0.8 });
    const crown = new THREE.Mesh(geo, mat);
    crown.position.copy(p).add(new THREE.Vector3(0, rad * 0.55, 0));
    crown.scale.y = 0.92;
    tree.add(crown);
  });
  tree.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return tree;
}

function tube(curve, radiusFn, mat) {
  const geo = new THREE.TubeGeometry(curve, 24, 1, 10, false);
  // Rastrema il tubo lungo la curva.
  const pos = geo.attributes.position;
  const seg = 25, ring = 11;
  const c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < seg; i++) {
    const t = i / (seg - 1);
    curve.getPointAt(t, c);
    for (let j = 0; j < ring; j++) {
      const k = i * ring + j;
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(radiusFn(t)).add(c);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

// Texture di un rametto di foglie su fondo trasparente.
let leafTexCache = null;
function leafTexture() {
  if (leafTexCache) return leafTexCache;
  const r = rng(21);
  leafTexCache = canvasTexture(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#4a3a22'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(w / 2, h); g.quadraticCurveTo(w * 0.45, h * 0.5, w * 0.55, h * 0.1); g.stroke();
    for (let i = 0; i < 46; i++) {
      const t = r();
      const x = w * (0.5 + (r() - 0.5) * 0.75), y = h * (0.08 + t * 0.85);
      const len = 22 + r() * 20, wid = 9 + r() * 6;
      g.save();
      g.translate(x, y);
      g.rotate((r() - 0.5) * 2.6);
      const l = 34 + Math.floor(r() * 30);
      g.fillStyle = `hsl(${92 + r() * 30}, ${38 + r() * 25}%, ${l}%)`;
      g.beginPath();
      g.ellipse(0, -len / 2, wid / 2, len / 2, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = `hsla(90, 30%, ${l + 15}%, 0.6)`; g.lineWidth = 1;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -len * 0.9); g.stroke();
      g.restore();
    }
  });
  return leafTexCache;
}

// Albero realistico (stile E): tronco e rami, chioma fatta di tante carte
// di foglie orientate a caso, più scure verso l'interno.
export function leafTree({ height = 6, spread = 2.4, cards = 380, seed = 7, hue = 0x8aa86a } = {}) {
  const r = rng(seed);
  const tree = new THREE.Group();
  const bark = new THREE.MeshStandardMaterial({ color: 0x5b4a3c, roughness: 0.95 });
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.1, height * 0.3, 0), new THREE.Vector3(-0.05, height * 0.55, 0.05),
  ]);
  tree.add(tube(trunkCurve, (t) => 0.22 * (1 - t * 0.45), bark));
  const centers = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + r() * 0.5;
    const start = trunkCurve.getPoint(0.6 + r() * 0.4);
    const end = new THREE.Vector3(Math.cos(a) * spread * (0.5 + r() * 0.4), height * (0.7 + r() * 0.25), Math.sin(a) * spread * (0.5 + r() * 0.4));
    tree.add(tube(new THREE.CatmullRomCurve3([start, start.clone().lerp(end, 0.5).add(new THREE.Vector3(0, 0.3, 0)), end]), (t) => 0.1 * (1 - t * 0.6), bark));
    centers.push(end);
  }
  centers.push(new THREE.Vector3(0, height * 0.95, 0));
  const mat = new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7, color: hue });
  const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.1, 1.1), mat, cards);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const col = new THREE.Color(), crownCenter = new THREE.Vector3(0, height * 0.82, 0);
  for (let i = 0; i < cards; i++) {
    const c = centers[i % centers.length];
    const u = r() * 2 - 1, th = r() * Math.PI * 2, rad = Math.cbrt(r()) * spread * 0.55;
    const sq = Math.sqrt(1 - u * u);
    p.set(c.x + sq * Math.cos(th) * rad, c.y + u * rad * 0.7, c.z + sq * Math.sin(th) * rad);
    e.set(r() * Math.PI, r() * Math.PI * 2, r() * Math.PI);
    q.setFromEuler(e);
    s.setScalar(0.75 + r() * 0.6);
    m.compose(p, q, s);
    leaves.setMatrixAt(i, m);
    const out = Math.min(1, p.distanceTo(crownCenter) / (spread * 1.1));
    leaves.setColorAt(i, col.setScalar(0.45 + out * 0.6 + (r() - 0.5) * 0.12));
  }
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  tree.add(leaves);
  tree.traverse((o) => { if (o.isMesh && o !== leaves) { o.castShadow = true; o.receiveShadow = true; } });
  return tree;
}

// Cespuglio tondo fatto di carte di foglie (stile E).
export function leafBush({ radius = 0.7, cards = 70, seed = 9, hue = 0x6f9455 } = {}) {
  const r = rng(seed);
  const mat = new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75, color: hue });
  const bush = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.7, 0.7), mat, cards);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  for (let i = 0; i < cards; i++) {
    const u = r(), th = r() * Math.PI * 2, rad = Math.cbrt(r()) * radius;
    const sq = Math.sqrt(1 - u * u);
    p.set(sq * Math.cos(th) * rad, radius * 0.6 + u * rad * 0.8, sq * Math.sin(th) * rad);
    e.set(r() * Math.PI, r() * Math.PI * 2, 0);
    q.setFromEuler(e);
    s.setScalar(0.7 + r() * 0.5);
    m.compose(p, q, s);
    bush.setMatrixAt(i, m);
    bush.setColorAt(i, col.setScalar(0.55 + (rad / radius) * 0.5));
  }
  bush.castShadow = bush.receiveShadow = true;
  return bush;
}

// Siepe squadrata con foglie fitte: geometria un po' irregolare,
// texture di foglie e rilievo.
export function hedge(w, h, d, { seed = 12, hue = 0x6f9455, density = 26 } = {}) {
  const r = rng(seed);
  const group = new THREE.Group();
  // Nucleo scuro: si vede solo tra le foglie e dà profondità.
  const core = canvasTexture(256, 256, (g, W, H) => {
    g.fillStyle = '#132512'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = `hsl(${95 + r() * 25}, ${30 + r() * 25}%, ${10 + r() * 16}%)`;
      g.beginPath(); g.ellipse(r() * W, r() * H, 3 + r() * 5, 2 + r() * 2, r() * Math.PI, 0, Math.PI * 2); g.fill();
    }
  });
  core.wrapS = core.wrapT = THREE.RepeatWrapping;
  core.repeat.set(w / 1.2, h / 1.2);
  const geo = new THREE.BoxGeometry(w - 0.16, h - 0.1, d - 0.16, Math.ceil(w * 3), Math.ceil(h * 3), Math.ceil(d * 3));
  const pos = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const k = noise3(v.x * 1.3, v.y * 1.3, v.z * 1.3) * 0.07;
    pos.setXYZ(i, v.x * (1 + k / w), v.y + (v.y > 0 ? k : 0), v.z * (1 + k / d));
  }
  geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: core, roughness: 0.95 }));
  body.position.y = (h - 0.1) / 2;
  body.castShadow = body.receiveShadow = true;
  group.add(body);

  // Foglie: rametti sulle facce, orientati verso l'esterno con un po' di disordine.
  const faces = [
    [w * h, (a, b) => [a * w - w / 2, b * h, d / 2], [0, 0, 1]],
    [w * h, (a, b) => [a * w - w / 2, b * h, -d / 2], [0, 0, -1]],
    [d * h, (a, b) => [w / 2, b * h, a * d - d / 2], [1, 0, 0]],
    [d * h, (a, b) => [-w / 2, b * h, a * d - d / 2], [-1, 0, 0]],
    [w * d, (a, b) => [a * w - w / 2, h, b * d - d / 2], [0, 1, 0]],
  ];
  const total = faces.reduce((t, f) => t + f[0], 0);
  const count = Math.round(total * density);
  const mat = new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75, color: hue });
  const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.55, 0.55), mat, count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), tilt = new THREE.Quaternion(), s = new THREE.Vector3();
  const p = new THREE.Vector3(), n = new THREE.Vector3(), zAxis = new THREE.Vector3(0, 0, 1), e = new THREE.Euler(), col = new THREE.Color();
  for (let i = 0; i < count; i++) {
    let pick = r() * total, f = faces[0];
    for (const face of faces) { if ((pick -= face[0]) <= 0) { f = face; break; } }
    const [x, y, z] = f[1](r(), r());
    n.set(...f[2]);
    const out = (r() - 0.3) * 0.12 + noise3(x * 1.3, y * 1.3, z * 1.3) * 0.06;
    p.set(x, y, z).addScaledVector(n, out);
    q.setFromUnitVectors(zAxis, n);
    tilt.setFromEuler(e.set((r() - 0.5) * 1.6, (r() - 0.5) * 1.6, r() * Math.PI * 2));
    q.multiply(tilt);
    s.setScalar(0.7 + r() * 0.6);
    m.compose(p, q, s);
    leaves.setMatrixAt(i, m);
    const lit = Math.min(1, 0.55 + (y / h) * 0.35 + out * 2 + (r() - 0.5) * 0.25);
    leaves.setColorAt(i, col.setScalar(lit));
  }
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  group.add(leaves);
  return group;
}

// Fiorellini: piccole sfere su steli corti, raggruppati.
export function flowers(points, { colors = [0xffffff, 0xf2d24b], size = 0.06, seed = 5 } = {}) {
  const r = rng(seed);
  const head = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(size, 1), new THREE.MeshStandardMaterial({ roughness: 0.6 }), points.length);
  const m = new THREE.Matrix4(), col = new THREE.Color();
  points.forEach(([x, y, z], i) => {
    m.makeTranslation(x, y + 0.22 + r() * 0.15, z);
    head.setMatrixAt(i, m);
    head.setColorAt(i, col.set(colors[i % colors.length]));
  });
  head.castShadow = true;
  return head;
}
