import * as THREE from 'three';
import {
  TAU, addMesh, box, cyl, cone, sphere, torus, plane, grp,
} from '../utils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { glowSprite, banner, brazier } from './kit.js';

// 友链 ——「传送门」：旋涡传送门、符文石柱与浮空水晶
export function buildLinks(M, tex, mod, ctx) {
  const g = new THREE.Group();
  const fx = { smoke: [], sparks: [], motes: [], lights: [] };
  const PY = 4.95, PZ = 0.15;

  // ---------- octagonal dais ----------
  addMesh(g, new THREE.CylinderGeometry(4.72, 4.86, 0.22, 8), M.stoneCool, 0, 0.11, 0.2, { ry: Math.PI / 8 });
  addMesh(g, new THREE.CylinderGeometry(4.14, 4.3, 0.22, 8), M.stone, 0, 0.33, 0.2, { ry: Math.PI / 8 });
  addMesh(g, new THREE.CylinderGeometry(3.56, 3.72, 0.22, 8), M.stoneLight, 0, 0.55, 0.2, { ry: Math.PI / 8 });
  addMesh(g, new THREE.TorusGeometry(3.08, 0.06, 6, 48), M.gold, 0, 0.68, 0.2, { rx: Math.PI / 2 });
  // glowing trims around steps
  for (const [r, yy] of [[4.82, 0.225], [4.22, 0.445]]) {
    const t = torus(g, M.runeLine, r * 0.94, 0.025, 0, yy, 0.2, { rx: Math.PI / 2, rSeg: 5, tSeg: 48 });
    t.material = M.glowCyan;
  }

  // floor rune circle (rotating slowly)
  const runeGroup = grp(g, 0, 0.675, 0.2);
  runeGroup.userData.dyn = true;
  const runeMat = new THREE.MeshBasicMaterial({
    map: tex.rune, color: 0x7fe9ff, transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
  });
  const rune = new THREE.Mesh(new THREE.PlaneGeometry(5.7, 5.7), runeMat);
  rune.rotation.x = -Math.PI / 2;
  rune.renderOrder = 2;
  runeGroup.add(rune);
  ctx.animate((t, dt) => {
    runeGroup.rotation.y += dt * 0.12;
    runeMat.opacity = 0.8 + Math.sin(t * 1.8) * 0.15;
  });

  // ---------- portal shader ----------
  const portalMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float a = atan(p.y, p.x);
        float spiral = a * 3.0 + r * 9.0 - uTime * 2.2 + sin(r * 5.0 - uTime * 1.1) * 1.1;
        float swirl = 0.5 + 0.5 * sin(spiral);
        float swirl2 = 0.5 + 0.5 * sin(a * 7.0 - r * 15.0 + uTime * 3.1);
        float energy = swirl * 0.62 + swirl2 * 0.38;
        vec3 deep = vec3(0.012, 0.07, 0.22);
        vec3 cyan = vec3(0.1, 0.62, 0.95);
        vec3 white = vec3(1.25, 1.95, 2.2);
        vec3 col = mix(deep, cyan, smoothstep(0.1, 0.9, energy + (1.0 - r) * 0.42));
        col = mix(col, white, smoothstep(0.55, 0.0, r) * 0.9 + smoothstep(0.8, 0.98, energy) * 0.35);
        float rays = smoothstep(0.9, 1.0, sin(a * 16.0 + r * 7.0 - uTime * 1.5) * 0.5 + 0.5)
                   * smoothstep(0.2, 0.95, r) * 0.28;
        col += vec3(0.45, 0.9, 1.1) * rays;
        float edge = smoothstep(0.86, 0.99, r);
        col = mix(col, vec3(0.45, 0.92, 1.25) * 1.3, edge * 0.85);
        gl_FragColor = vec4(col, 0.97);
      }
    `,
  });
  const portal = new THREE.Mesh(new THREE.CircleGeometry(1.72, 56), portalMat);
  portal.position.set(0, PY, PZ);
  portal.renderOrder = 5;
  portal.userData.dyn = true;
  g.add(portal);

  // halo glow behind portal
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex.glow, color: 0x4fd8ff, transparent: true, opacity: 0.55,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  }));
  halo.scale.set(6.5, 6.5, 1);
  halo.position.set(0, PY, PZ - 0.25);
  g.add(halo);

  // rotating rune rings inside arch
  const ringA = torus(g, M.runeLine, 1.82, 0.045, 0, PY, PZ + 0.22, { rSeg: 6, tSeg: 48 });
  const ringB = torus(g, M.runeLine, 1.56, 0.035, 0, PY, PZ - 0.1, { rSeg: 6, tSeg: 48 });
  ringB.material = M.glowCyan;
  ringA.userData.dyn = true; ringB.userData.dyn = true;
  // small rune ticks around ring
  const tickGroup = grp(g, 0, PY, PZ + 0.22);
  tickGroup.userData.dyn = true;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const tk = box(tickGroup, M.crystalSoft, 0.08, 0.2, 0.03, Math.sin(a) * 1.98, Math.cos(a) * 1.98, 0, { rz: -a, cast: false });
    tk.material = M.glowCyan;
  }

  // ---------- pillars ----------
  for (const s of [-1, 1]) {
    const px = s * 2.26, pz = PZ;
    box(g, M.stoneDark, 1.26, 0.44, 1.28, px, 0.88, pz);
    box(g, M.stone, 1.06, 0.3, 1.08, px, 1.25, pz);
    box(g, M.gold, 1.12, 0.07, 1.14, px, 1.41, pz, { cast: false });
    addMesh(g, new RoundedBoxGeometry(0.86, 3.5, 0.9, 2, 0.07), M.stoneLight, px, 3.17, pz);
    addMesh(g, new RoundedBoxGeometry(0.94, 0.18, 0.98, 2, 0.04), M.gold, px, 1.56, pz);
    addMesh(g, new RoundedBoxGeometry(0.94, 0.18, 0.98, 2, 0.04), M.gold, px, 4.66, pz);
    // engraved glowing runes on outer & front faces
    box(g, M.crystalSoft, 0.06, 1.0, 0.03, px + s * 0.33, 2.32, pz + 0.44, { cast: false });
    for (let i = 0; i < 4; i++) {
      box(g, M.crystalSoft, 0.26, 0.05, 0.03, px + s * 0.26, 2.62 - i * 0.24, pz + 0.445, { cast: false });
    }
    box(g, M.gold, 0.34, 0.045, 0.05, px, 2.42, pz + 0.47, { cast: false });
    // capital
    addMesh(g, new RoundedBoxGeometry(1.14, 0.36, 1.18, 2, 0.05), M.stoneDark, px, 5.0, pz);
    box(g, M.gold, 1.22, 0.08, 1.26, px, 5.2, pz, { cast: false });
    box(g, M.stone, 0.54, 0.22, 0.54, px, 5.35, pz);
    // crystal beacon
    const crystal = addMesh(g, new THREE.OctahedronGeometry(0.28, 0), M.crystal, px, 5.9, pz, { sy: 1.5 });
    crystal.userData.dyn = true;
    g.add(glowSprite(tex, 0x7fe9ff, 2.2, px, 5.9, pz, 0.65));
    // banner on pillar front
    banner(g, M, tex, mod, { x: px, y: 4.56, z: pz + 0.47, w: 0.56, h: 1.28 });
    ctx.animate((t) => {
      crystal.rotation.y = t * 0.8 + s;
      crystal.position.y = 5.9 + Math.sin(t * 1.6 + s) * 0.08;
    });
  }

  // ---------- arch ----------
  const archCenter = grp(g, 0, PY, PZ);
  // main stone ring
  addMesh(archCenter, new THREE.TorusGeometry(2.26, 0.44, 10, 44, Math.PI), M.stoneLight, 0, 0, 0);
  // segmented voussoirs for a carved look
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI;
    const rr = 2.32;
    const isKey = i === 6;
    const mat = isKey ? M.gold : (i % 2 ? M.stone : M.stoneLight);
    box(archCenter, mat, isKey ? 0.72 : 0.5, isKey ? 0.72 : 0.55, isKey ? 1.16 : 1.0, Math.cos(a) * rr, Math.sin(a) * rr, 0, { rz: a - Math.PI / 2 });
    // glowing studs on outer face
    addMesh(archCenter, new THREE.OctahedronGeometry(isKey ? 0.16 : 0.09, 0), isKey ? M.crystal : M.crystalSoft, Math.cos(a) * rr, Math.sin(a) * rr, 0.54, { cast: false, sz: 0.5 });
  }
  // outer & inner trims
  addMesh(archCenter, new THREE.TorusGeometry(2.75, 0.055, 6, 44, Math.PI), M.gold, 0, 0, 0, {});
  addMesh(archCenter, new THREE.TorusGeometry(1.8, 0.05, 6, 44, Math.PI), M.gold, 0, 0, 0.52, {});
  // keystone emblem
  addMesh(archCenter, new THREE.CylinderGeometry(0.34, 0.34, 0.12, 18), M.stoneDark, 0, 2.92, 0.6, { rx: Math.PI / 2 });
  addMesh(archCenter, new THREE.TorusGeometry(0.34, 0.055, 6, 20), M.gold, 0, 2.92, 0.65);
  addMesh(archCenter, new THREE.OctahedronGeometry(0.2, 0), M.crystal, 0, 2.92, 0.72, { cast: false, sy: 1.2, sz: 0.5 });
  // top crown finial
  box(archCenter, M.stoneDark, 0.68, 0.22, 0.68, 0, 3.28, 0);
  addMesh(archCenter, new THREE.ConeGeometry(0.32, 0.55, 4), M.gold, 0, 3.64, 0, { ry: Math.PI / 4 });
  const crown = addMesh(archCenter, new THREE.OctahedronGeometry(0.2, 0), M.crystal, 0, 4.06, 0, { sy: 1.5 });
  crown.userData.dyn = true;
  archCenter.add(glowSprite(tex, 0x7fe9ff, 1.8, 0, 4.06, 0, 0.6));

  // ---------- orbiting shards ----------
  const shards = [];
  const shardDefs = [
    { r: 2.15, sp: 0.55, ph: 0.2, size: 0.15, mat: M.crystal },
    { r: 2.45, sp: -0.42, ph: 1.4, size: 0.11, mat: M.crystalGold },
    { r: 1.95, sp: 0.74, ph: 2.6, size: 0.12, mat: M.crystal },
    { r: 2.65, sp: -0.3, ph: 3.7, size: 0.1, mat: M.crystal },
    { r: 2.3, sp: 0.5, ph: 4.8, size: 0.13, mat: M.crystalGold },
    { r: 1.9, sp: -0.66, ph: 5.6, size: 0.09, mat: M.crystal },
  ];
  for (const d of shardDefs) {
    const m = addMesh(g, new THREE.OctahedronGeometry(d.size, 0), d.mat, 0, PY, PZ + 0.6, { sy: 1.7, cast: false });
    m.userData.dyn = true;
    shards.push({ m, ...d });
  }

  // ---------- flanking obelisks & braziers ----------
  for (const s of [-1, 1]) {
    const ox = s * 4.45, oz = 2.85;
    const ob = grp(g, ox, 0, oz);
    box(ob, M.stoneDark, 0.9, 0.24, 0.9, 0, 0.12, 0);
    box(ob, M.stone, 0.68, 0.26, 0.68, 0, 0.37, 0);
    addMesh(ob, new THREE.CylinderGeometry(0.18, 0.3, 2.0, 4), M.stoneLight, 0, 1.5, 0, { ry: Math.PI / 4 });
    box(ob, M.gold, 0.5, 0.08, 0.5, 0, 0.54, 0, { cast: false });
    addMesh(ob, new THREE.CylinderGeometry(0.2, 0.24, 0.18, 4), M.stoneDark, 0, 2.58, 0, { ry: Math.PI / 4 });
    const c = addMesh(ob, new THREE.OctahedronGeometry(0.2, 0), M.crystal, 0, 2.98, 0, { sy: 1.6 });
    c.userData.dyn = true;
    box(ob, M.crystalSoft, 0.045, 1.2, 0.03, 0, 1.5, 0.255, { cast: false });
    ob.add(glowSprite(tex, 0x7fe9ff, 1.7, 0, 2.98, 0, 0.6));
    ctx.animate((t) => { c.rotation.y = t * 0.7 + s * 1.2; c.position.y = 2.98 + Math.sin(t * 1.4 + s) * 0.06; });
    brazier(g, M, tex, s * 3.35, 0, 4.0, { cool: true, scale: 0.92 });
    fx.sparks.push({ x: s * 3.35, y: 1.25, z: 4.0, count: 9, color: 0x66e8ff, spread: 0.2, rise: 1.5 });
  }

  // ---------- animation ----------
  ctx.animate((t, dt) => {
    portalMat.uniforms.uTime.value = t;
    ringA.rotation.z = t * 0.35;
    ringB.rotation.z = -t * 0.5;
    tickGroup.rotation.z = -t * 0.2;
    crown.rotation.y = t * 0.9;
    crown.position.y = 4.06 + Math.sin(t * 1.5) * 0.07;
    halo.material.opacity = 0.45 + Math.sin(t * 1.7) * 0.12;
    for (const s of shards) {
      const a = t * s.sp + s.ph;
      s.m.position.set(Math.cos(a) * s.r, PY + Math.sin(a) * s.r * 0.55 + Math.sin(t * 1.2 + s.ph) * 0.15, PZ + 0.55 + Math.cos(a * 1.3 + s.ph) * 0.22);
      s.m.rotation.y = t * 1.1 + s.ph;
      s.m.rotation.x = t * 0.7 + s.ph;
    }
  });

  // ---------- fx ----------
  fx.lights.push(
    { x: 0, y: 4.8, z: 2.8, color: 0x4fd8ff, intensity: 75, distance: 17 },
    { x: 0, y: 1.4, z: 0.5, color: 0x3fc8ff, intensity: 26, distance: 9 },
    { x: -4.45, y: 3.0, z: 2.85, color: 0x4fd8ff, intensity: 14, distance: 6 },
    { x: 4.45, y: 3.0, z: 2.85, color: 0x4fd8ff, intensity: 14, distance: 6 },
  );
  fx.motes.push({ x: 0, y: 2.4, z: 1.2, count: 26, color: 0x7fe9ff, radius: 3.8, height: 6.5 });
  fx.motes.push({ x: 0, y: 1.0, z: 3.0, count: 10, color: 0xffd27a, radius: 4.5, height: 2.2 });

  return {
    group: g,
    marker: { x: 0, y: 9.55, z: 0.15 },
    colliders: [
      { x: 0, z: 0.2, r: 4.25 },
      { x: -4.45, z: 2.85, r: 0.8 },
      { x: 4.45, z: 2.85, r: 0.8 },
      { x: -3.35, z: 4.0, r: 0.52 },
      { x: 3.35, z: 4.0, r: 0.52 },
    ],
    fx,
  };
}
