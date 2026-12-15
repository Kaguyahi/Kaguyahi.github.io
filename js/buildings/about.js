import * as THREE from 'three';
import {
  TAU, addMesh, box, cyl, cone, sphere, torus, grp, addWindow, gableRoof, coneRoof, mulberry32,
} from '../utils.js';
import { glowSprite, banner, woodDoor, lampPost, pottedBush, barrel } from './kit.js';

// 关于 ——「旅人之家」：都铎式小屋 + 缓缓转动的风车
export function buildAbout(M, tex, mod, ctx) {
  const g = new THREE.Group();
  const fx = { smoke: [], sparks: [], motes: [], lights: [] };
  const hx = -0.9, hz = 0.3;

  // ============================================================
  //  HOUSE
  // ============================================================
  box(g, M.stoneDark, 4.62, 0.36, 3.82, hx, 0.18, hz);
  box(g, M.stone, 4.4, 2.5, 3.6, hx, 1.25, hz);
  // stone texture accents (corner quoins)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      box(g, M.stoneLight, i % 2 ? 0.34 : 0.44, 0.42, i % 2 ? 0.44 : 0.34, hx + sx * 2.14, 0.58 + i * 0.52, hz + sz * 1.74, { cast: false });
    }
  }
  // jetty beam
  box(g, M.woodDark, 4.82, 0.22, 3.96, hx, 2.56, hz + 0.02);
  // upper storey (plaster + timbers)
  box(g, M.plasterWarm, 4.72, 2.15, 3.85, hx, 3.64, hz + 0.05);
  const FZ = hz + 0.05 + 3.85 / 2; // 2.275
  // top/bottom plates
  box(g, M.woodDark, 4.86, 0.19, 0.16, hx, 4.62, FZ + 0.03);
  box(g, M.woodDark, 4.86, 0.19, 0.16, hx, 2.64, FZ + 0.03);
  // studs
  for (const sx of [-3.05, -1.85, 0.3, 1.37]) {
    box(g, M.woodDark, 0.15, 2.02, 0.13, sx, 3.62, FZ + 0.035);
  }
  // diagonal braces
  box(g, M.woodDark, 0.13, 0.78, 0.12, -2.45, 2.99, FZ + 0.035, { rz: 0.82 });
  box(g, M.woodDark, 0.13, 0.78, 0.12, -2.45, 2.99, FZ + 0.035, { rz: -0.82 });
  box(g, M.woodDark, 0.13, 0.72, 0.12, 0.9, 2.99, FZ + 0.035, { rz: 0.82 });
  box(g, M.woodDark, 0.13, 0.72, 0.12, 0.9, 2.99, FZ + 0.035, { rz: -0.82 });
  // upper windows
  addWindow(g, M, { x: -2.45, y: 3.72, z: FZ + 0.012, w: 0.56, h: 0.9, shutters: true, flowerbox: true, glow: 'warm' });
  addWindow(g, M, { x: -0.55, y: 3.7, z: FZ + 0.012, w: 0.98, h: 1.05, shutters: true, flowerbox: true, glow: 'warm' });
  addWindow(g, M, { x: 0.9, y: 3.72, z: FZ + 0.012, w: 0.56, h: 0.9, shutters: true, flowerbox: true, glow: 'warm' });
  // ground windows
  const GF = hz + 1.8; // 2.1
  addWindow(g, M, { x: 0.35, y: 1.6, z: GF + 0.012, w: 0.84, h: 1.05, shutters: true, flowerbox: true, glow: 'warm' });
  addWindow(g, M, { x: -2.5, y: 1.62, z: GF + 0.012, w: 0.48, h: 0.82, shutters: true, flowerbox: true, glow: 'warm' });
  // side windows
  addWindow(g, M, { x: 1.3 + 0.012, y: 1.62, z: 0.45, w: 0.56, h: 0.9, ry: Math.PI / 2, flowerbox: true, glow: 'warm' });
  addWindow(g, M, { x: 1.46 + 0.012, y: 3.72, z: 0.05, w: 0.54, h: 0.86, ry: Math.PI / 2, flowerbox: true, glow: 'warm' });
  addWindow(g, M, { x: 1.46 + 0.012, y: 3.72, z: 1.0, w: 0.54, h: 0.86, ry: Math.PI / 2, shutters: false, glow: 'soft' });
  // door + steps
  woodDoor(g, M, { x: -1.35, y: 0.02, z: 2.11, w: 1.0, h: 2.0, arch: true, double: false, frameMat: M.stoneDark, trimMat: M.woodLight, glow: M.crystalGold });
  box(g, M.stone, 1.55, 0.16, 0.56, -1.35, 0.08, 2.42);
  box(g, M.stoneLight, 1.85, 0.13, 0.46, -1.35, 0.065, 2.86);
  // porch canopy
  for (const px of [-2.14, -0.56]) {
    box(g, M.woodDark, 0.12, 2.28, 0.12, px, 1.14, 2.96);
    box(g, M.wood, 0.1, 0.1, 0.76, px, 2.2, 2.6, { rx: 0.5 });
    box(g, M.stoneDark, 0.24, 0.16, 0.24, px, 0.08, 2.96);
  }
  gableRoof(g, M, { w: 1.95, d: 1.22, h: 0.56, x: -1.35, y: 2.3, z: 2.52, mat: M.roofTeal, gableMat: M.woodDark, trimMat: M.woodDark, ridgeMat: M.gold, overhang: 0.16, battens: 1 });
  // porch lantern
  addMesh(g, new THREE.CylinderGeometry(0.016, 0.016, 0.24, 6), M.darkIron, -1.35, 2.26, 2.95, { cast: false });
  box(g, M.window, 0.15, 0.22, 0.15, -1.35, 2.03, 2.95, { cast: false });
  cone(g, M.darkIron, 0.14, 0.11, 4, -1.35, 2.19, 2.95, { ry: Math.PI / 4 });
  box(g, M.darkIron, 0.17, 0.025, 0.17, -1.35, 1.91, 2.95, { cast: false });
  g.add(glowSprite(tex, 0xffbd63, 1.35, -1.35, 2.03, 3.02, 0.6));
  // welcome mat
  box(g, M.leather || M.woodDark, 0.82, 0.025, 0.4, -1.35, 0.025, 2.42, { cast: false });

  // main roof
  gableRoof(g, M, { w: 4.95, d: 4.15, h: 2.55, x: hx, y: 4.7, z: hz + 0.05, mat: M.roofTeal, gableMat: M.plasterWarm, trimMat: M.woodDark, ridgeMat: M.gold, overhang: 0.34, battens: 3 });
  // gable-end timbers + attic vent
  for (const sx of [-1, 1]) {
    const gx = hx + sx * 2.42;
    box(g, M.woodDark, 0.09, 2.45, 0.14, gx, 5.72, hz + 0.05);
    box(g, M.woodDark, 0.09, 1.8, 0.12, gx, 5.48, hz + 0.05 + 0.72, { rx: 0.55 });
    box(g, M.woodDark, 0.09, 1.8, 0.12, gx, 5.48, hz + 0.05 - 0.72, { rx: -0.55 });
    const vg = grp(g, gx + sx * 0.05, 5.62, hz + 0.05, sx * Math.PI / 2);
    addMesh(vg, new THREE.TorusGeometry(0.3, 0.07, 6, 16), M.woodDark, 0, 0, 0);
    addMesh(vg, new THREE.CircleGeometry(0.26, 16), M.windowSoft, 0, 0, 0.01, { cast: false });
    box(vg, M.woodDark, 0.05, 0.5, 0.04, 0, 0, 0.03, { cast: false });
    box(vg, M.woodDark, 0.05, 0.5, 0.04, 0, 0, 0.03, { rz: Math.PI / 2, cast: false });
  }
  // ridge finial ornaments
  for (const sx of [-1, 1]) {
    addMesh(g, new THREE.SphereGeometry(0.11, 8, 6), M.gold, hx + sx * 2.5, 7.35, hz + 0.05);
    addMesh(g, new THREE.ConeGeometry(0.07, 0.5, 5), M.gold, hx + sx * 2.62, 7.55, hz + 0.05, { rz: -sx * 0.5 });
  }

  // dormer
  box(g, M.plasterWarm, 1.12, 0.96, 1.05, -0.55, 5.66, 2.02);
  addWindow(g, M, { x: -0.55, y: 5.7, z: 2.558, w: 0.52, h: 0.58, glow: 'warm', frameMat: M.stoneLight, sillMat: M.woodDark });
  gableRoof(g, M, { w: 1.42, d: 1.22, h: 0.58, x: -0.55, y: 6.14, z: 2.0, rotY: Math.PI / 2, mat: M.roofTeal, gableMat: M.plasterWarm, trimMat: M.woodDark, ridgeMat: M.gold, overhang: 0.16, battens: 0 });
  addMesh(g, new THREE.SphereGeometry(0.08, 8, 6), M.gold, -0.55, 6.84, 2.74);

  // chimney
  box(g, M.stoneDark, 0.68, 3.0, 0.68, 0.55, 6.95, -0.75);
  box(g, M.stone, 0.88, 0.18, 0.88, 0.55, 8.45, -0.75);
  box(g, M.stoneDark, 0.74, 0.14, 0.74, 0.55, 8.6, -0.75);
  for (const s of [-1, 1]) cyl(g, M.stone, 0.12, 0.15, 0.34, 8, 0.55 + s * 0.18, 8.82, -0.75);
  fx.smoke.push({ x: 0.55, y: 9.0, z: -0.75, scale: 0.85, rate: 0.85, rise: 2.6 });

  // ivy patches
  const ivyMat = [M.leafDark, M.leaf, M.leafLight];
  const ivy = (px, py, pz, n, seed) => {
    const rng = mulberry32(seed);
    for (let i = 0; i < n; i++) {
      addMesh(g, new THREE.IcosahedronGeometry(0.11 + rng() * 0.1, 0), ivyMat[i % 3], px + (rng() - 0.5) * 0.5, py + (rng() - 0.5) * 0.9, pz + (rng() - 0.5) * 0.25, { cast: false, sx: 1, sy: 0.8, sz: 0.55 });
    }
  };
  ivy(-3.08, 1.8, 1.5, 10, 5);
  ivy(-3.06, 3.3, 2.05, 8, 9);
  ivy(1.34, 1.5, 1.6, 7, 13);
  ivy(0.4, 6.1, -1.1, 8, 17);

  // ============================================================
  //  WINDMILL
  // ============================================================
  const wx = 3.75, wz = 0.1;
  addMesh(g, new THREE.CylinderGeometry(1.3, 1.38, 0.36, 16), M.stoneDark, wx, 0.18, wz);
  addMesh(g, new THREE.CylinderGeometry(1.12, 1.24, 2.2, 16), M.stone, wx, 1.42, wz);
  addMesh(g, new THREE.CylinderGeometry(1.22, 1.24, 0.18, 16), M.woodDark, wx, 2.58, wz);
  addMesh(g, new THREE.CylinderGeometry(0.9, 1.08, 3.35, 16), M.plasterWarm, wx, 4.32, wz);
  addMesh(g, new THREE.CylinderGeometry(1.04, 1.08, 0.13, 16), M.woodDark, wx, 4.02, wz);
  // vertical ribs
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3;
    const rr = 1.0;
    box(g, M.woodDark, 0.1, 3.25, 0.1, wx + Math.sin(a) * rr, 4.3, wz + Math.cos(a) * rr, { ry: a });
  }
  // ring cap
  coneRoof(g, M, { r: 1.38, h: 2.05, seg: 16, x: wx, y: 5.96, z: wz, mat: M.roofTeal, trimMat: M.woodDark, tiers: false, finial: false });
  addMesh(g, new THREE.CylinderGeometry(1.36, 1.42, 0.17, 16), M.woodDark, wx, 6.0, wz);
  cyl(g, M.gold, 0.03, 0.05, 0.95, 8, wx, 8.35, wz);
  addMesh(g, new THREE.SphereGeometry(0.12, 8, 6), M.gold, wx, 8.06, wz);
  // windows & door
  woodDoor(g, M, { x: wx, y: 0.02, z: 1.255, w: 0.72, h: 1.55, arch: true, double: false, frameMat: M.stoneDark, trimMat: M.woodLight, glow: M.crystalGold });
  box(g, M.stone, 1.2, 0.14, 0.5, wx, 0.07, 1.54);
  addWindow(g, M, { x: wx, y: 4.52, z: 1.115, w: 0.48, h: 0.78, arch: true, glow: 'warm', frameMat: M.woodDark, barMat: M.woodDark, sillMat: M.woodDark });
  addWindow(g, M, { x: wx + 1.035, y: 4.52, z: wz, w: 0.48, h: 0.78, ry: Math.PI / 2, arch: true, glow: 'warm', frameMat: M.woodDark, barMat: M.woodDark, sillMat: M.woodDark });
  addWindow(g, M, { x: wx, y: 1.45, z: 1.275, w: 0.34, h: 0.5, glow: 'warm', frameMat: M.woodDark, barMat: M.woodDark, dark: true });
  // blades
  addMesh(g, new THREE.CylinderGeometry(0.13, 0.15, 0.6, 10), M.woodDark, wx, 6.45, 1.3, { rx: Math.PI / 2 });
  const hub = grp(g, wx, 6.45, 1.56);
  hub.userData.dyn = true;
  addMesh(hub, new THREE.SphereGeometry(0.21, 12, 10), M.gold, 0, 0, 0.04);
  addMesh(hub, new THREE.CylinderGeometry(0.07, 0.09, 0.2, 8), M.darkIron, 0, 0, 0.16, { rx: Math.PI / 2 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xf0e2c6, roughness: 0.88, side: THREE.DoubleSide });
  for (let k = 0; k < 4; k++) {
    const b = grp(hub, 0, 0, 0, 0, 0, k * Math.PI / 2);
    box(b, M.woodDark, 0.1, 2.02, 0.085, 0, 1.03, 0.0);
    // sail frame
    box(b, M.wood, 0.06, 1.72, 0.055, 0.54, 1.16, 0.035);
    box(b, M.wood, 0.055, 1.6, 0.05, 0.17, 1.1, 0.035);
    for (const yy of [0.36, 1.9, 1.55, 1.2, 0.86]) box(b, M.wood, 0.44, 0.055, 0.05, 0.355, yy, 0.035);
    box(b, bladeMat, 0.4, 1.58, 0.022, 0.36, 1.14, 0.0, { cast: false });
    // sail stripe
    box(b, M.clothRed, 0.4, 0.1, 0.03, 0.36, 1.6, 0.0, { cast: false });
    box(b, M.clothRed, 0.4, 0.1, 0.03, 0.36, 0.68, 0.0, { cast: false });
  }
  ctx.animate((t, dt) => { hub.rotation.z -= dt * 0.48; });

  // ============================================================
  //  GARDEN & FORECOURT
  // ============================================================
  // picket fences with gate gap [-0.95, 0.95]
  const fenceRun = (x0, x1, z) => {
    box(g, M.woodLight, x1 - x0, 0.075, 0.06, (x0 + x1) / 2, 0.34, z + 0.025);
    box(g, M.woodLight, x1 - x0, 0.075, 0.06, (x0 + x1) / 2, 0.64, z + 0.025);
    for (let x = x0 + 0.08; x < x1; x += 0.23) {
      box(g, M.woodLight, 0.095, 0.82, 0.045, x, 0.47, z);
      addMesh(g, new THREE.ConeGeometry(0.075, 0.14, 4), M.woodLight, x, 0.94, z, { ry: Math.PI / 4, cast: false });
    }
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 3) {
      box(g, M.woodDark, 0.15, 1.05, 0.15, x, 0.525, z);
      addMesh(g, new THREE.SphereGeometry(0.095, 8, 6), M.woodDark, x, 1.1, z);
    }
  };
  fenceRun(-3.15, -0.98, 3.78);
  fenceRun(0.98, 2.55, 3.78);
  // gate posts with lanterns
  for (const s of [-1, 1]) {
    box(g, M.stoneDark, 0.34, 1.3, 0.34, s * 0.9, 0.65, 3.78);
    box(g, M.stone, 0.42, 0.14, 0.42, s * 0.9, 1.36, 3.78);
    box(g, M.window, 0.17, 0.22, 0.17, s * 0.9, 1.58, 3.78, { cast: false });
    cone(g, M.darkIron, 0.16, 0.13, 4, s * 0.9, 1.75, 3.78, { ry: Math.PI / 4 });
    box(g, M.darkIron, 0.19, 0.025, 0.19, s * 0.9, 1.46, 3.78, { cast: false });
    g.add(glowSprite(tex, 0xffbd63, 1.2, s * 0.9, 1.58, 3.84, 0.55));
  }
  // stepping stones from gate to porch
  for (let i = 0; i < 5; i++) {
    const px = -0.75 - i * 0.15, pz = 3.55 - i * 0.17;
    addMesh(g, new THREE.CylinderGeometry(0.27, 0.3, 0.07, 7), M.stoneLight, px, 0.035, pz, { ry: i * 0.7 });
  }
  // flower beds
  const addFlowers = (cx, cz, w, d, n, seed) => {
    const rng = mulberry32(seed);
    const soil = box(g, M.woodDark, w, 0.16, d, cx, 0.08, cz);
    soil.castShadow = false;
    for (let i = 0; i < Math.round(w * 5); i++) {
      addMesh(g, new THREE.IcosahedronGeometry(0.1 + rng() * 0.06, 0), [M.leaf, M.leafLight, M.leafDark][i % 3], cx - w / 2 + 0.1 + rng() * (w - 0.2), 0.2, cz - d / 2 + 0.08 + rng() * (d - 0.16), { cast: false });
    }
    const cols = [0xff7f9f, 0xffd166, 0xffffff, 0xc4a1ff, 0xff9e5e, 0xff6b8b];
    const stds = M.flowerMats || [];
    for (let i = 0; i < n; i++) {
      const ci = (rng() * cols.length) | 0;
      let mat;
      if (stds.length) {
        if (!paintedMats[ci]) paintedMats[ci] = new THREE.MeshStandardMaterial({ color: cols[ci], roughness: 0.65 });
        mat = paintedMats[ci];
      } else mat = new THREE.MeshStandardMaterial({ color: cols[ci], roughness: 0.65 });
      addMesh(g, new THREE.SphereGeometry(0.065 + rng() * 0.035, 6, 5), mat, cx - w / 2 + 0.1 + rng() * (w - 0.2), 0.3 + rng() * 0.1, cz - d / 2 + 0.08 + rng() * (d - 0.16), { cast: false });
    }
  };
  const paintedMats = [];
  addFlowers(-2.5, 2.72, 1.15, 0.46, 12, 21);
  addFlowers(0.3, 2.68, 1.35, 0.46, 14, 31);
  addFlowers(1.75, 3.3, 1.2, 0.42, 12, 41);
  addFlowers(-2.15, 3.35, 1.35, 0.42, 12, 51);
  // mailbox
  const mb = grp(g, 1.22, 0, 2.98, -0.18);
  box(mb, M.woodDark, 0.1, 1.0, 0.1, 0, 0.5, 0);
  box(mb, M.clothRed, 0.36, 0.24, 0.56, 0, 1.12, 0);
  addMesh(mb, new THREE.CylinderGeometry(0.18, 0.18, 0.56, 12, 1, false, 0, Math.PI), M.clothRed, 0, 1.24, 0, { rx: Math.PI / 2, cast: true });
  box(mb, M.gold, 0.04, 0.28, 0.05, 0.2, 1.38, 0.1);
  box(mb, M.gold, 0.05, 0.16, 0.14, 0.2, 1.5, 0.05);
  // firewood stack by house gap
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 4 - r; i++) {
      addMesh(g, new THREE.CylinderGeometry(0.1, 0.1, 0.78, 8), r % 2 ? M.trunkLight : M.trunk, 1.5 + i * 0.21 + r * 0.105, 0.11 + r * 0.18, 1.72, { rx: Math.PI / 2, ry: 0.15 });
    }
  }
  pottedBush(g, M, -2.12, 2.3, { s: 0.85 });
  pottedBush(g, M, 2.65, 2.25, { s: 0.95 });
  barrel(g, M, 0.86, 2.55, { s: 0.85 });
  // bench inside garden right
  const bench = grp(g, 1.85, 0, 3.35, 0.12);
  box(bench, M.wood, 0.95, 0.07, 0.32, 0, 0.42, 0);
  box(bench, M.wood, 0.95, 0.32, 0.06, 0, 0.67, -0.16, { rx: -0.15 });
  for (const s of [-1, 1]) {
    box(bench, M.woodDark, 0.08, 0.42, 0.3, s * 0.38, 0.21, 0.01);
    box(bench, M.woodDark, 0.08, 0.44, 0.07, s * 0.38, 0.68, -0.17, { rx: -0.15 });
  }

  // ---------- fx ----------
  fx.lights.push(
    { x: -1.35, y: 2.1, z: 3.1, color: 0xffb45a, intensity: 28, distance: 9 },
    { x: 0.2, y: 3.4, z: 3.0, color: 0xffb45a, intensity: 16, distance: 7 },
    { x: 3.55, y: 2.6, z: 2.0, color: 0xffb45a, intensity: 18, distance: 7 },
  );
  fx.motes.push({ x: -0.3, y: 2.2, z: 3.0, count: 10, color: 0xffd9a0, radius: 3.2, height: 3.5 });
  fx.motes.push({ x: 3.75, y: 6.4, z: 1.6, count: 6, color: 0xffe0b0, radius: 1.6, height: 3 });

  return {
    group: g,
    marker: { x: 0.9, y: 10.1, z: 0.3 },
    colliders: [
      { x: -0.9, z: 0.3, r: 3.05 },
      { x: 3.75, z: 0.1, r: 1.55 },
    ],
    fx,
  };
}
