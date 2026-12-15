import * as THREE from 'three';
import {
  TAU, clamp, mulberry32, addMesh, box, cyl, cone, sphere, torus, grp, beam, mergeStatic,
} from './utils.js';
import { terrainHeight } from './environment.js';
import { WORLD, MODULES } from './config.js';
import { lampPost, glowSprite } from './buildings/kit.js';

// ------------------------------------------------------------
//  Water shaders
// ------------------------------------------------------------
function makePondMat() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */`
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float ang = atan(p.y, p.x);
        float w = sin(r * 15.0 - uTime * 1.9 + sin(ang * 5.0 + uTime * 0.55) * 1.2);
        vec2 q = p * 3.3;
        float ca = sin(q.x * 2.1 + uTime * 0.85 + sin(q.y * 1.7 - uTime * 0.7) * 1.3)
                 * sin(q.y * 2.4 - uTime * 0.75 + sin(q.x * 1.3 + uTime * 0.6) * 1.2);
        float caust = smoothstep(0.45, 0.95, ca * 0.5 + 0.5);
        vec3 deep = vec3(0.02, 0.13, 0.27);
        vec3 mid  = vec3(0.05, 0.36, 0.55);
        vec3 hi   = vec3(0.45, 0.92, 1.15);
        vec3 col = mix(deep, mid, smoothstep(1.0, 0.15, r) * 0.65 + 0.2);
        col += hi * caust * 0.38;
        col += hi * smoothstep(0.82, 1.0, w * 0.5 + 0.5) * 0.12;
        float edge = smoothstep(1.0, 0.86, r);
        gl_FragColor = vec4(col, 0.94 * edge + 0.04);
      }
    `,
  });
}

function makeFlowMat(opacity = 0.9, cols = null) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */`
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      void main() {
        float across = abs(vUv.x * 2.0 - 1.0);
        float flow = vUv.y * 6.0 - uTime * 1.5;
        float n = noise(vec2(vUv.x * 5.0, flow));
        float n2 = noise(vec2(vUv.x * 11.0 + 3.0, flow * 2.1 + 4.0));
        float streak = smoothstep(0.5, 0.85, n * 0.65 + n2 * 0.45);
        vec3 deep = vec3(0.04, 0.24, 0.38);
        vec3 light = vec3(0.25, 0.72, 0.86);
        vec3 foam = vec3(0.85, 0.98, 1.1);
        vec3 col = mix(deep, light, streak + (1.0 - across) * 0.25);
        col = mix(col, foam, smoothstep(0.72, 1.0, n2) * 0.55 + smoothstep(0.75, 1.0, across) * 0.35);
        float edgeFade = smoothstep(1.0, 0.82, across);
        gl_FragColor = vec4(col, uOpacity * (0.55 + 0.45 * edgeFade));
      }
    `,
  });
}

function makeFallMat() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */`
      uniform float uTime;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      void main() {
        float yFlow = (1.0 - vUv.y) * 9.0 - uTime * 3.4;
        float n = noise(vec2(vUv.x * 7.0, yFlow));
        float n2 = noise(vec2(vUv.x * 15.0 + 2.0, yFlow * 2.0 + 3.0));
        float streak = smoothstep(0.42, 0.86, n * 0.6 + n2 * 0.5);
        vec3 deep = vec3(0.2, 0.56, 0.78);
        vec3 foam = vec3(1.1, 1.35, 1.5);
        vec3 col = mix(deep, foam, streak);
        float side = smoothstep(1.0, 0.62, abs(vUv.x * 2.0 - 1.0));
        float top = smoothstep(0.0, 0.06, vUv.y);
        float bottomFade = smoothstep(0.0, 0.38, vUv.y);
        gl_FragColor = vec4(col, 0.9 * side * top * bottomFade * (0.55 + 0.45 * streak));
      }
    `,
  });
}

// ============================================================
//  CENTRAL FOUNTAIN (Crystal of Aincrad)
// ============================================================
function buildFountain(g, M, tex, ctx) {
  const f = grp(g, 0, 0, 0);
  addMesh(f, new THREE.CylinderGeometry(2.62, 2.82, 0.28, 8), M.stoneDark, 0, 0.14, 0, { ry: Math.PI / 8 });
  addMesh(f, new THREE.CylinderGeometry(2.3, 2.46, 0.72, 8), M.stoneLight, 0, 0.62, 0, { ry: Math.PI / 8 });
  addMesh(f, new THREE.CylinderGeometry(2.44, 2.44, 0.14, 8), M.stone, 0, 1.0, 0, { ry: Math.PI / 8 });
  addMesh(f, new THREE.CylinderGeometry(2.1, 2.1, 0.1, 8), M.stoneDark, 0, 1.045, 0, { ry: Math.PI / 8 });
  // gold corner studs
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + Math.PI / 8;
    addMesh(f, new THREE.OctahedronGeometry(0.16, 0), M.gold, Math.cos(a) * 2.42, 1.07, Math.sin(a) * 2.42, { cast: false, sy: 0.7 });
  }
  // glowing water disc
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x39b6d6, emissive: 0x1d9ac2, emissiveIntensity: 1.35, roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.92 });
  addMesh(f, new THREE.CircleGeometry(1.86, 40), waterMat, 0, 1.085, 0, { rx: -Math.PI / 2, cast: false }).rotation.z = 0;
  // ripples
  const ripples = [];
  for (let i = 0; i < 2; i++) {
    const rm = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 36), new THREE.MeshBasicMaterial({ color: 0x9ff2ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    rm.rotation.x = -Math.PI / 2; rm.position.y = 1.1; rm.userData.dyn = true; f.add(rm);
    ripples.push(rm);
  }
  // pedestal
  addMesh(f, new THREE.CylinderGeometry(0.72, 1.0, 0.52, 12), M.stoneDark, 0, 1.32, 0);
  addMesh(f, new THREE.CylinderGeometry(0.46, 0.62, 0.95, 12), M.stoneLight, 0, 2.02, 0);
  addMesh(f, new THREE.TorusGeometry(0.5, 0.055, 6, 20), M.gold, 0, 2.5, 0, { rx: Math.PI / 2 });
  addMesh(f, new THREE.CylinderGeometry(0.7, 0.55, 0.2, 12), M.stone, 0, 2.6, 0);
  addMesh(f, new THREE.CylinderGeometry(0.3, 0.38, 0.3, 8), M.gold, 0, 2.84, 0);
  // floating crystal
  const crystal = grp(f, 0, 3.95, 0);
  crystal.userData.dyn = true;
  const coreMat = new THREE.MeshStandardMaterial({ color: 0xbef8ff, emissive: 0x36d8ff, emissiveIntensity: 3.0, roughness: 0.12, metalness: 0.15, flatShading: true });
  addMesh(crystal, new THREE.OctahedronGeometry(0.56, 0), coreMat, 0, 0, 0, { sy: 1.7 });
  addMesh(crystal, new THREE.OctahedronGeometry(0.28, 0), M.crystalGold, 0, 0, 0, { sy: 1.9, cast: false });
  // surrounding rings
  const ringA = torus(crystal, M.runeLine, 1.02, 0.04, 0, 0, 0, { rSeg: 6, tSeg: 40 });
  ringA.rotation.x = 1.15;
  const ringB = torus(crystal, M.gold, 0.82, 0.035, 0, 0, 0, { rSeg: 6, tSeg: 36 });
  ringB.rotation.x = -0.9; ringB.rotation.z = 0.5;
  const shards = [];
  for (let i = 0; i < 4; i++) {
    const m = addMesh(crystal, new THREE.OctahedronGeometry(0.12, 0), M.crystal, 0, 0, 0, { sy: 1.7, cast: false });
    shards.push(m);
  }
  crystal.add(glowSprite(tex, 0x5fe5ff, 5.2, 0, 0, 0, 0.7));
  crystal.add(glowSprite(tex, 0xbfefff, 2.2, 0, 0, 0, 0.55));
  // water jets spouting from the pedestal into the basin
  const jetMat = new THREE.MeshBasicMaterial({ color: 0xa9f1ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.38, 2.55, 0),
      new THREE.Vector3(1.05, 2.72, 0),
      new THREE.Vector3(1.55, 1.12, 0),
    );
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.05, 6, false), jetMat);
    tube.rotation.y = a;
    f.add(tube);
  }
  // ground glow around basin
  f.add(glowSprite(tex, 0x5fd8ff, 6.0, 0, 1.2, 0.4, 0.25));

  ctx.colliders.push({ x: 0, z: 0, r: 2.95 });
  ctx.lights.push({ x: 0, y: 3.9, z: 0.4, color: 0x5cdcff, intensity: 46, distance: 13 });
  ctx.motes.push({ x: 0, y: 2.6, z: 0, count: 22, color: 0x7fe9ff, radius: 3.4, height: 5.2 });
  ctx.animate((t, dt) => {
    crystal.position.y = 3.95 + Math.sin(t * 1.3) * 0.13;
    crystal.rotation.y = t * 0.5;
    ringA.rotation.z = t * 0.6;
    ringB.rotation.z = -t * 0.45;
    ringA.position.y = Math.sin(t * 1.1) * 0.06;
    ringB.position.y = Math.sin(t * 1.1 + 1) * 0.06;
    for (let i = 0; i < shards.length; i++) {
      const a = t * (0.7 + i * 0.12) + i * 1.57;
      shards[i].position.set(Math.cos(a) * 1.25, Math.sin(t * 1.6 + i) * 0.35, Math.sin(a) * 1.25);
      shards[i].rotation.y = t * 1.3 + i;
    }
    ripples.forEach((rm, i) => {
      const k = ((t * 0.45 + i * 0.5) % 1);
      const sc = 0.4 + k * 1.45;
      rm.scale.setScalar(sc);
      rm.material.opacity = (1 - k) * 0.55;
    });
    waterMat.emissiveIntensity = 1.25 + Math.sin(t * 2.1) * 0.2;
  });
}

// ============================================================
//  SOUTH GARDEN: pond, stream, waterfall, sakura
// ============================================================
function makeSakura(parent, M, x, z, s, seed, ctx) {
  const rng = mulberry32(seed);
  const g = grp(parent, x, terrainHeight(x, z), z);
  g.scale.setScalar(s);
  // trunk & branches
  addMesh(g, new THREE.CylinderGeometry(0.2, 0.34, 2.0, 8), M.trunk, 0, 1.0, 0, { rz: 0.05 });
  addMesh(g, new THREE.CylinderGeometry(0.11, 0.16, 1.5, 6), M.trunk, 0.42, 2.35, 0.1, { rz: -0.55 });
  addMesh(g, new THREE.CylinderGeometry(0.1, 0.15, 1.45, 6), M.trunk, -0.4, 2.4, -0.12, { rz: 0.5 });
  addMesh(g, new THREE.CylinderGeometry(0.08, 0.12, 1.2, 6), M.trunk, 0.05, 2.6, 0.38, { rx: 0.5 });
  // roots
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + 0.4;
    addMesh(g, new THREE.ConeGeometry(0.15, 0.55, 5), M.trunk, Math.cos(a) * 0.28, 0.14, Math.sin(a) * 0.28, { rx: Math.sin(a) * 1.1, rz: -Math.cos(a) * 1.1 });
  }
  const pinks = [M.sakura, M.sakuraLight, M.sakuraDeep];
  const blobs = [
    [0, 3.65, 0, 1.55], [1.1, 3.35, 0.2, 1.15], [-1.12, 3.35, -0.15, 1.15],
    [0.45, 3.3, 1.0, 1.05], [-0.42, 3.35, -1.0, 1.05], [0.15, 4.45, 0.15, 1.1],
    [-0.75, 4.15, 0.5, 0.9], [0.78, 4.1, -0.45, 0.88],
  ];
  blobs.forEach(([bx, by, bz, br], i) => {
    addMesh(g, new THREE.IcosahedronGeometry(br, 1), pinks[i % 3], bx + (rng() - 0.5) * 0.15, by, bz + (rng() - 0.5) * 0.15, { sy: 0.82, ry: rng() * 3 });
  });
  // dangling darker petals
  for (let i = 0; i < 6; i++) {
    const a = rng() * TAU;
    addMesh(g, new THREE.IcosahedronGeometry(0.45 + rng() * 0.2, 0), pinks[(i + 1) % 3], Math.cos(a) * 1.5, 3.15 + rng() * 0.5, Math.sin(a) * 1.5, { cast: false, sy: 0.8 });
  }
  if (ctx) ctx.colliders.push({ x, z, r: 0.62 * s });
  return g;
}

function buildGarden(g, M, tex, ctx) {
  const POND_Z = 24.05;
  // pond water
  const pondMat = makePondMat();
  const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 48), pondMat);
  pond.rotation.x = -Math.PI / 2;
  pond.scale.set(4.5, 2.55, 1);
  pond.position.set(0, 0.052, POND_Z);
  g.add(pond);
  // stream ribbon from pond to edge
  const pts = [
    new THREE.Vector2(3.9, 24.6), new THREE.Vector2(5.9, 25.9), new THREE.Vector2(8.1, 26.55),
    new THREE.Vector2(10.3, 26.95), new THREE.Vector2(12.3, 27.3), new THREE.Vector2(14.2, 27.68),
    new THREE.Vector2(15.2, 28.0), new THREE.Vector2(15.9, 28.55),
  ];
  const spline = new THREE.SplineCurve(pts);
  const N = 44;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const p = spline.getPoint(t);
    const tan = spline.getTangent(t).normalize();
    const nx = -tan.y, nz = tan.x;
    const hw = 0.92 - t * 0.08;
    const ax = p.x + nx * hw, az = p.y + nz * hw;
    const bx = p.x - nx * hw, bz = p.y - nz * hw;
    const ya = Math.max(terrainHeight(ax, az), terrainHeight(p.x, p.y)) + 0.07;
    const yb = Math.max(terrainHeight(bx, bz), terrainHeight(p.x, p.y)) + 0.07;
    pos.push(ax, ya, az, bx, yb, bz);
    uv.push(0, t * 6.5, 1, t * 6.5);
  }
  for (let i = 0; i < N; i++) {
    const a0 = i * 2, b0 = i * 2 + 1, a1 = i * 2 + 2, b1 = i * 2 + 3;
    idx.push(a0, a1, b1, a0, b1, b0);
  }
  const streamGeo = new THREE.BufferGeometry();
  streamGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  streamGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  streamGeo.setIndex(idx);
  streamGeo.computeVertexNormals();
  const streamMat = makeFlowMat(0.92);
  const stream = new THREE.Mesh(streamGeo, streamMat);
  stream.renderOrder = 2;
  g.add(stream);
  // stream bank rocks
  const rockMats = [M.rock, M.rockDark, M.stoneCool];
  const rngR = mulberry32(311);
  for (let i = 2; i < N - 2; i += 4) {
    const t = i / N;
    const p = spline.getPoint(t);
    const tan = spline.getTangent(t).normalize();
    for (const s of [-1, 1]) {
      const bx = p.x - tan.y * s * (1.18 + rngR() * 0.25), bz = p.y + tan.x * s * (1.18 + rngR() * 0.25);
      const y = terrainHeight(bx, bz) + 0.12;
      addMesh(g, new THREE.DodecahedronGeometry(0.24 + rngR() * 0.22, 0), rockMats[i % 3], bx, y, bz, { ry: rngR() * 3, rx: rngR() * 0.5, sy: 0.75 });
    }
  }
  // waterfall at the island rim
  const fallMat = makeFallMat();
  const fallGeo = new THREE.PlaneGeometry(2.05, 18, 1, 16);
  const fall = new THREE.Mesh(fallGeo, fallMat);
  fall.position.set(15.25, -8.55, 28.18);
  fall.rotation.y = 0.49;
  fall.renderOrder = 3;
  g.add(fall);
  // secondary thinner sheet
  const fall2 = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 16, 1, 12), fallMat.clone());
  fall2.material.uniforms.uTime = fallMat.uniforms.uTime;
  fall2.position.set(15.55, -9.3, 27.75);
  fall2.rotation.y = 0.35;
  fall2.renderOrder = 3;
  g.add(fall2);
  // mist puffs
  const mist = [];
  for (let i = 0; i < 5; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.puff, color: 0xd8f2ff, transparent: true, opacity: 0.3, depthWrite: false, fog: false }));
    const top = i < 3;
    sp.position.set(15.0 + (i - 1) * 0.8, top ? -1.4 - i * 0.8 : -15.5 - i * 0.6, 28.4 + (i - 1) * 0.4);
    const s = top ? 4.5 + i : 7 + i;
    sp.scale.set(s * 1.4, s * 0.8, 1);
    sp.userData = { y0: sp.position.y, ph: i * 1.3, x0: sp.position.x };
    g.add(sp); mist.push(sp);
  }

  // pond rim rocks
  const rimCount = 26;
  const rng = mulberry32(57);
  for (let i = 0; i < rimCount; i++) {
    const a = (i / rimCount) * TAU + rng() * 0.08;
    const rx = Math.cos(a) * (4.55 + rng() * 0.25), rz = POND_Z + Math.sin(a) * (2.6 + rng() * 0.2);
    const s = 0.28 + rng() * 0.34;
    const m = addMesh(g, new THREE.DodecahedronGeometry(s, 0), rockMats[i % 3], rx, 0.08 + s * 0.25, rz, { ry: rng() * 3, sy: 0.72, rx: rng() * 0.4 });
    if (s > 0.48 && Math.hypot(rx, rz) < 27.3) ctx.colliders.push({ x: rx, z: rz, r: s * 0.85 });
  }
  // lily pads & lotus
  const padMat = new THREE.MeshStandardMaterial({ color: 0x4f9c58, roughness: 0.7 });
  const padDefs = [[-2.6, 23.6, 0.32], [-1.7, 24.7, 0.25], [2.2, 23.4, 0.28], [1.1, 25.0, 0.24], [3.0, 24.7, 0.22], [-3.3, 24.4, 0.22], [0.2, 23.1, 0.2]];
  for (const [px, pz, pr] of padDefs) {
    addMesh(g, new THREE.CylinderGeometry(pr, pr, 0.035, 10, 1, false, 0.3, Math.PI * 1.82), padMat, px, 0.078, pz, { cast: false });
  }
  for (const [px, pz] of [[-1.72, 24.68], [2.22, 23.42], [0.22, 23.12]]) {
    addMesh(g, new THREE.ConeGeometry(0.11, 0.2, 7), M.sakuraLight, px, 0.2, pz, { cast: false });
    addMesh(g, new THREE.SphereGeometry(0.055, 6, 5), M.crystalGold, px, 0.3, pz, { cast: false });
  }
  // reeds
  for (const [cx, cz] of [[-4.1, 22.4], [-3.7, 26.0], [3.9, 25.7], [3.2, 22.1]]) {
    for (let i = 0; i < 5; i++) {
      const rx = cx + (rng() - 0.5) * 0.6, rz = cz + (rng() - 0.5) * 0.5;
      const h = 0.75 + rng() * 0.65;
      addMesh(g, new THREE.CylinderGeometry(0.018, 0.028, h, 5), M.leafDark, rx, 0.05 + h / 2, rz, { rz: (rng() - 0.5) * 0.25, cast: false });
      if (i % 2 === 0) addMesh(g, new THREE.CylinderGeometry(0.045, 0.045, 0.22, 6), M.trunk, rx, 0.1 + h, rz, { rz: (rng() - 0.5) * 0.2, cast: false });
    }
  }

  // pond collision
  ctx.colliders.push({ x: -2.0, z: POND_Z - 0.05, r: 1.8 }, { x: 0, z: POND_Z, r: 2.4 }, { x: 2.0, z: POND_Z - 0.05, r: 1.8 });

  // sakura trees
  const sakuraPos = [[-5.9, 21.5, 1.12, 11], [5.7, 22.2, 1.02, 23], [-4.2, 27.3, 0.88, 37]];
  for (const [sx, sz, ss, sd] of sakuraPos) makeSakura(g, M, sx, sz, ss, sd, ctx);

  // benches at the overlook
  for (const s of [-1, 1]) {
    const b = grp(g, s * 2.65, 0, 20.9, s * -0.75);
    box(b, M.stoneDark, 1.35, 0.14, 0.48, 0, 0.38, 0);
    box(b, M.wood, 1.4, 0.09, 0.52, 0, 0.49, 0);
    box(b, M.wood, 1.4, 0.3, 0.08, 0, 0.72, -0.2, { rx: -0.12 });
    for (const bs of [-1, 1]) {
      box(b, M.woodDark, 0.1, 0.4, 0.42, bs * 0.52, 0.21, 0);
      box(b, M.woodDark, 0.1, 0.36, 0.07, bs * 0.52, 0.66, -0.2, { rx: -0.12 });
    }
  }
  lampPost(g, M, tex, -2.1, 19.15, { h: 2.45 });
  lampPost(g, M, tex, 2.1, 19.15, { h: 2.45 });
  lampPost(g, M, tex, -2.35, 13.8, { h: 2.7 });
  lampPost(g, M, tex, 2.35, 13.8, { h: 2.7 });

  // fireflies near the pond
  ctx.motes.push({ x: 0, y: 0.8, z: POND_Z, count: 16, color: 0x9ff2ff, radius: 4.6, height: 2.6 });

  ctx.animate((t) => {
    pondMat.uniforms.uTime.value = t;
    streamMat.uniforms.uTime.value = t;
    fallMat.uniforms.uTime.value = t;
    for (const sp of mist) {
      sp.position.y = sp.userData.y0 + Math.sin(t * 0.8 + sp.userData.ph) * 0.5;
      sp.position.x = sp.userData.x0 + Math.sin(t * 0.4 + sp.userData.ph) * 0.4;
      sp.material.opacity = 0.24 + Math.sin(t * 1.1 + sp.userData.ph) * 0.08;
    }
  });
}

// ============================================================
//  FOREST (instanced pines / round trees) + FLOWERS + GRASS
// ============================================================
const EXCL = { home: 8.6, archive: 6.0, about: 6.9, links: 6.6, tags: 6.9, articles: 6.4 };
function makeExcluder() {
  const modData = MODULES.map((m) => {
    const a = (m.angle * Math.PI) / 180;
    return { cos: Math.cos(a), sin: Math.sin(a), ex: EXCL[m.id] };
  });
  return function isFree(x, z, margin = 0) {
    const r = Math.hypot(x, z);
    if (r < 7.4 + margin || r > 30.9 - margin) return false;
    // ring road
    if (r > 9.5 - margin && r < 13.7 + margin) return false;
    // spokes & aprons
    for (const m of modData) {
      const along = x * m.cos + z * m.sin;
      const perp = Math.abs(-x * m.sin + z * m.cos);
      if (along > 6.5 && along < 15.8 + margin && perp < 2.05 + margin) return false;
    }
    // garden path & overlook & pond
    if (Math.abs(x) < 1.85 + margin && z > 11.5 && z < 22.3 + margin) return false;
    const pd = Math.hypot(x, z - 19.8);
    if (pd < 2.0 + margin) return false;
    // pond ellipse + stream margin
    const pe = Math.hypot(x / 5.3, (z - 24.05) / 3.2);
    if (pe < 1 + margin * 0.25) return false;
    // stream crudely excluded via corridor line
    if (z > 23.5 && x > 3 && x < 17 && Math.abs(z - (24.4 + x * 0.24)) < 2.1 + margin * 0.5) return false;
    // buildings
    for (let i = 0; i < MODULES.length; i++) {
      const m = MODULES[i];
      const p = m._pos || (m._pos = { x: Math.cos(m.angle * Math.PI / 180) * m.radius, z: Math.sin(m.angle * Math.PI / 180) * m.radius });
      if (Math.hypot(x - p.x, z - p.z) < modData[i].ex + margin) return false;
    }
    // garden zone (keep open for sakura & pond)
    if (Math.hypot(x / 8.2, (z - 24.2) / 5.0) < 1 + margin * 0.18) return false;
    return true;
  };
}

function buildForest(g, M, ctx, isFree) {
  const rng = mulberry32(2026);
  // ---------------- pines ----------------
  const pines = [];
  let guard = 0;
  while (pines.length < 52 && guard++ < 4000) {
    const a = rng() * TAU;
    const r = 14.5 + Math.sqrt(rng()) * 17.2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!isFree(x, z, 0.9)) continue;
    if (pines.some((p) => Math.hypot(p.x - x, p.z - z) < 1.9)) continue;
    const s = 0.78 + rng() * 0.62;
    pines.push({ x, z, s, sy: 0.9 + rng() * 0.3, rot: rng() * TAU, c: new THREE.Color().setHSL(0.37 + rng() * 0.06, 0.34 + rng() * 0.14, 0.24 + rng() * 0.16) });
    if (r < 27.6) ctx.colliders.push({ x, z, r: 0.42 * s });
  }
  // also a few hand-placed pines inside the town ring
  const innerPines = [[-7.9, -7.6, 0.9], [7.9, -7.2, 0.95], [-8.2, 7.5, 0.85], [8.4, -5.0, 0.85]];
  for (const [x, z, s] of innerPines) {
    pines.push({ x, z, s, sy: 1.0, rot: rng() * TAU, c: new THREE.Color().setHSL(0.38 + rng() * 0.04, 0.36, 0.28 + rng() * 0.08) });
    ctx.colliders.push({ x, z, r: 0.42 * s });
  }
  const count = pines.length;
  const mkInst = (geo, mat, getProps, cast = true) => {
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
    pines.forEach((p, i) => {
      const pr = getProps(p);
      e.set(0, p.rot, 0); q.setFromEuler(e);
      pv.set(p.x + (pr.ox || 0), pr.y, p.z + (pr.oz || 0));
      sv.set(pr.sx, pr.sy, pr.sz);
      mtx.compose(pv, q, sv);
      mesh.setMatrixAt(i, mtx);
      const c = pr.color || p.c;
      mesh.setColorAt(i, c);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = cast; mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  };
  const flatMat = (mat) => { const m = mat.clone(); m.color.set(0xffffff); m.flatShading = true; return m; };
  mkInst(new THREE.CylinderGeometry(0.13, 0.21, 1.15, 6), M.trunk, (p) => ({ y: 0.57 * p.s, sx: p.s, sy: p.s, sz: p.s }), true);
  const pineMat = flatMat(M.pine);
  const cLight = (c, k) => c.clone().multiplyScalar(k);
  mkInst(new THREE.ConeGeometry(1.12, 1.75, 7), pineMat, (p) => ({ y: 1.62 * p.s, sx: p.s, sy: p.s * p.sy, sz: p.s, color: cLight(p.c, 0.86) }), true);
  mkInst(new THREE.ConeGeometry(0.88, 1.52, 7), pineMat, (p) => ({ y: 2.46 * p.s, sx: p.s, sy: p.s * p.sy, sz: p.s, color: cLight(p.c, 1.0) }), true);
  mkInst(new THREE.ConeGeometry(0.6, 1.32, 7), pineMat, (p) => ({ y: 3.25 * p.s, sx: p.s, sy: p.s * p.sy, sz: p.s, color: cLight(p.c, 1.18) }), true);

  // ---------------- round / autumn trees ----------------
  const rounds = [];
  guard = 0;
  const roundPalette = [
    [0.27, 0.42, 0.36], [0.25, 0.46, 0.42], [0.21, 0.48, 0.43],
    [0.1, 0.34, 0.46], [0.08, 0.4, 0.52], [0.29, 0.36, 0.36],
  ];
  while (rounds.length < 34 && guard++ < 4000) {
    const a = rng() * TAU;
    const r = 14.8 + Math.sqrt(rng()) * 16.2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!isFree(x, z, 1.0)) continue;
    if (pines.some((p) => Math.hypot(p.x - x, p.z - z) < 2.0)) continue;
    if (rounds.some((p) => Math.hypot(p.x - x, p.z - z) < 2.0)) continue;
    const s = 0.78 + rng() * 0.55;
    const hsl = roundPalette[(rng() * roundPalette.length) | 0];
    rounds.push({ x, z, s, rot: rng() * TAU, c: new THREE.Color().setHSL(hsl[0], hsl[1], hsl[2] + (rng() - 0.5) * 0.05) });
    if (r < 27.6) ctx.colliders.push({ x, z, r: 0.4 * s });
  }
  const rc = rounds.length;
  const mkRound = (geo, mat, getProps, cast = true) => {
    const mesh = new THREE.InstancedMesh(geo, mat, rc);
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
    rounds.forEach((p, i) => {
      const pr = getProps(p);
      e.set(0, p.rot, 0); q.setFromEuler(e);
      pv.set(p.x + (pr.ox || 0), pr.y, p.z + (pr.oz || 0));
      sv.set(pr.sx, pr.sy, pr.sz);
      mtx.compose(pv, q, sv);
      mesh.setMatrixAt(i, mtx);
      mesh.setColorAt(i, pr.color || p.c);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = cast; mesh.receiveShadow = true;
    g.add(mesh);
  };
  mkRound(new THREE.CylinderGeometry(0.13, 0.22, 1.75, 6), M.trunk, (p) => ({ y: 0.88 * p.s, sx: p.s, sy: p.s, sz: p.s }));
  const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });
  mkRound(new THREE.IcosahedronGeometry(1.22, 1), leafMat, (p) => ({ y: 2.55 * p.s, sx: p.s * 1.05, sy: p.s * 0.92, sz: p.s * 1.05, color: p.c }));
  mkRound(new THREE.IcosahedronGeometry(0.82, 1), leafMat, (p) => ({ y: 2.25 * p.s, ox: 0.62 * p.s, oz: 0.3 * p.s, sx: p.s, sy: p.s * 0.9, sz: p.s, color: cLight(p.c, 1.14) }));
  mkRound(new THREE.IcosahedronGeometry(0.7, 1), leafMat, (p) => ({ y: 2.42 * p.s, ox: -0.58 * p.s, oz: -0.28 * p.s, sx: p.s, sy: p.s * 0.9, sz: p.s, color: cLight(p.c, 0.86) }));

  // ---------------- cliff-rim bushes ----------------
  const bushes = [];
  guard = 0;
  while (bushes.length < 44 && guard++ < 1000) {
    const a = rng() * TAU;
    const r = 29.7 + rng() * 1.5;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(z - 28.2) < 2 && Math.abs(x - 15.2) < 2.2) continue; // waterfall
    const y = terrainHeight(x, z);
    bushes.push({ x, z, y, s: 0.45 + rng() * 0.55, c: new THREE.Color().setHSL(0.3 + rng() * 0.08, 0.36, 0.26 + rng() * 0.14) });
  }
  const bushMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
  const bushMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.6, 0), bushMat, bushes.length);
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
  bushes.forEach((b, i) => {
    pv.set(b.x, b.y + 0.25 * b.s, b.z);
    sv.set(b.s * 1.25, b.s * 0.8, b.s * 1.25);
    q.setFromEuler(new THREE.Euler(0, i * 1.7, 0));
    mtx.compose(pv, q, sv);
    bushMesh.setMatrixAt(i, mtx);
    bushMesh.setColorAt(i, b.c);
  });
  bushMesh.castShadow = true; bushMesh.receiveShadow = true;
  g.add(bushMesh);

  // ---------------- grass tufts + wild flowers ----------------
  const tufts = [];
  guard = 0;
  while (tufts.length < 520 && guard++ < 9000) {
    const a = rng() * TAU;
    const r = 7.0 + Math.sqrt(rng()) * 23.6;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!isFree(x, z, -0.4) && !(r > 7.0 && r < 9.8)) continue;
    if (r > 7.0 && r < 9.8 && (r < 7.4 || r > 9.4)) continue;
    tufts.push({ x, z, s: 0.75 + rng() * 0.9, rot: rng() * TAU, c: new THREE.Color().setHSL(0.26 + rng() * 0.08, 0.4 + rng() * 0.14, 0.33 + rng() * 0.12) });
  }
  const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
  const tuftMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.085, 0.44, 4), grassMat, tufts.length);
  tufts.forEach((t, i) => {
    pv.set(t.x, 0.17 * t.s, t.z);
    sv.set(t.s, t.s, t.s);
    q.setFromEuler(new THREE.Euler((rng() - 0.5) * 0.25, t.rot, (rng() - 0.5) * 0.25));
    mtx.compose(pv, q, sv);
    tuftMesh.setMatrixAt(i, mtx);
    tuftMesh.setColorAt(i, t.c);
  });
  tuftMesh.instanceMatrix.needsUpdate = true; tuftMesh.instanceColor.needsUpdate = true;
  tuftMesh.castShadow = false; tuftMesh.receiveShadow = true;
  g.add(tuftMesh);

  const flowerCols = [[0.95, 0.95, 0.92], [0.95, 0.55, 0.68], [0.98, 0.82, 0.3], [0.72, 0.62, 0.95], [0.98, 0.62, 0.38], [0.55, 0.85, 0.95]];
  const flowers = [];
  guard = 0;
  while (flowers.length < 230 && guard++ < 5000) {
    // cluster around randomly chosen tufts for natural patches
    const base = tufts[(rng() * tufts.length) | 0];
    const x = base.x + (rng() - 0.5) * 1.1, z = base.z + (rng() - 0.5) * 1.1;
    if (Math.hypot(x, z) < 7.2 || Math.hypot(x, z) > 30) continue;
    const c = flowerCols[(rng() * flowerCols.length) | 0];
    flowers.push({ x, z, s: 0.75 + rng() * 0.8, c: new THREE.Color().setHSL(c[0], c[1], c[2]) });
  }
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68, emissive: 0x221a12, emissiveIntensity: 0.3 });
  const flowerMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 6, 5), flowerMat, flowers.length);
  flowers.forEach((f, i) => {
    pv.set(f.x, 0.24 * f.s, f.z);
    sv.set(f.s, f.s * 0.8, f.s);
    q.identity();
    mtx.compose(pv, q, sv);
    flowerMesh.setMatrixAt(i, mtx);
    flowerMesh.setColorAt(i, f.c);
  });
  flowerMesh.instanceMatrix.needsUpdate = true; flowerMesh.instanceColor.needsUpdate = true;
  flowerMesh.castShadow = false; flowerMesh.receiveShadow = false;
  g.add(flowerMesh);

  // ---------------- scattered rocks near rim / town ----------------
  const rockSpots = [
    [-10.5, 17.2, 0.85], [11.6, 15.8, 0.7], [-14.2, 3.2, 0.65], [14.0, -2.2, 0.6],
    [-12.5, -16.6, 0.8], [13.2, -17.5, 0.9], [19.5, 11.8, 0.8], [-20.5, -3.5, 0.75],
    [2.5, -22.5, 0.9], [-3.2, -24.2, 0.7],
  ];
  const extraRocks = [];
  for (let i = 0; i < 16; i++) {
    const a = rng() * TAU, r = 28.2 + rng() * 2.2;
    extraRocks.push([Math.cos(a) * r, Math.sin(a) * r, 0.5 + rng() * 0.75]);
  }
  [...rockSpots, ...extraRocks].forEach(([x, z, s], i) => {
    if (Math.abs(z - 28.2) < 2 && Math.abs(x - 15.2) < 2.5) return;
    const y = terrainHeight(x, z) + s * 0.25;
    addMesh(g, new THREE.DodecahedronGeometry(s, 0), [M.rock, M.rockDark, M.stoneCool][i % 3], x, y, z, { ry: rng() * 3, rx: (rng() - 0.5) * 0.4, sy: 0.72 });
    if (Math.hypot(x, z) < 27.2 && s > 0.55) ctx.colliders.push({ x, z, r: s * 0.85 });
  });
}

// ============================================================
//  RING ROAD LANTERNS
// ============================================================
function buildRingLamps(g, M, tex) {
  const sorted = MODULES.map((m) => m.angle).sort((a, b) => a - b);
  const mids = [];
  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i], b = sorted[(i + 1) % sorted.length];
    let gap = (b - a + 360) % 360;
    mids.push(a + gap / 2);
  }
  for (const deg of mids) {
    if (Math.abs(((deg % 360) + 360) % 360 - 92) < 12) continue; // leave the garden path open
    const a = (deg * Math.PI) / 180;
    lampPost(g, M, tex, Math.cos(a) * 13.75, Math.sin(a) * 13.75, { h: 2.65 });
  }
}

// ============================================================
//  SAKURA PETALS
// ============================================================
function buildPetals(g, ctx, tex) {
  const COUNT = 76;
  const base = new Float32Array(COUNT * 3);
  const seeds = new Float32Array(COUNT * 3);
  const rng = mulberry32(812);
  const emitters = [[-5.9, 21.5, 4.6], [5.7, 22.2, 4.2], [-4.2, 27.3, 3.6]];
  for (let i = 0; i < COUNT; i++) {
    const e = emitters[i % emitters.length];
    base[i * 3] = e[0] + (rng() - 0.5) * 7.2;
    base[i * 3 + 1] = 0.4 + rng() * 2.6;
    base[i * 3 + 2] = e[1] + (rng() - 0.5) * 6.2;
    seeds[i * 3] = rng() * TAU;
    seeds[i * 3 + 1] = 0.35 + rng() * 0.55;
    seeds[i * 3 + 2] = 0.5 + rng() * 1.1;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uMap: { value: tex.glow } },
    vertexShader: /* glsl */`
      attribute vec3 aSeed;
      uniform float uTime;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        float t = uTime * aSeed.y + aSeed.x;
        p.x += sin(t * 0.9 + aSeed.x) * 2.0 + sin(t * 0.33) * 1.2;
        p.z += cos(t * 0.7 + aSeed.z) * 1.6;
        float fall = mod(uTime * (0.35 + aSeed.y * 0.3) + aSeed.x, 4.2);
        p.y = 3.9 - fall + sin(t * 1.4) * 0.25;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (95.0 * aSeed.z) / max(1.0, -mv.z);
        vAlpha = smoothstep(0.0, 0.5, fall) * (1.0 - smoothstep(3.4, 4.2, fall));
      }
    `,
    fragmentShader: /* glsl */`
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c * vec2(1.0, 1.45));
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.3, d) * vAlpha;
        gl_FragColor = vec4(1.0, 0.72, 0.82, a * 0.9);
      }
    `,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  g.add(pts);
  ctx.animate((t) => { mat.uniforms.uTime.value = t; });
}

// ============================================================
//  MAIN SCENERY ENTRY
// ============================================================
export function buildScenery(scene, M, tex, ctx) {
  const g = new THREE.Group();
  scene.add(g);
  // ctx must provide colliders[], lights[], motes[], animate()
  buildFountain(g, M, tex, ctx);
  buildGarden(g, M, tex, ctx);
  const isFree = makeExcluder();
  buildForest(g, M, ctx, isFree);
  buildRingLamps(g, M, tex);
  buildPetals(g, ctx, tex);
  mergeStatic(g);
  return g;
}
