import * as THREE from 'three';
import {
  TAU, addMesh, box, cyl, cone, sphere, torus, grp, beam, archMesh, addWindow, gableRoof, coneRoof,
} from '../utils.js';
import { glowSprite, banner, woodDoor, lampPost, barrel, crate } from './kit.js';

// 标签（原项目）——「锻造工坊」：炉火、铁砧上的热剑与旋转砂轮
export function buildProjects(M, tex, mod, ctx) {
  const g = new THREE.Group();
  const fx = { smoke: [], sparks: [], motes: [], lights: [] };
  const hotMat = new THREE.MeshStandardMaterial({ color: 0xffc478, emissive: 0xff6a1a, emissiveIntensity: 2.8, roughness: 0.35, metalness: 0.25 });

  // ============================================================
  //  MAIN SMITHY
  // ============================================================
  box(g, M.stoneDark, 4.84, 0.4, 4.04, -0.2, 0.2, -0.3);
  box(g, M.stone, 4.6, 3.3, 3.8, -0.2, 1.65, -0.3);
  // stone quoins & smoke stains
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      box(g, M.stoneDark, i % 2 ? 0.4 : 0.5, 0.55, i % 2 ? 0.5 : 0.4, -0.2 + sx * 2.22, 0.55 + i * 0.62, -0.3 + sz * 1.82, { cast: false });
    }
  }
  // timber frame accents
  for (const px of [-2.42, 2.02]) box(g, M.woodDark, 0.24, 3.3, 0.24, px, 1.65, 1.5);
  box(g, M.woodDark, 4.7, 0.24, 0.24, -0.2, 3.2, 1.5);
  box(g, M.woodDark, 4.7, 0.2, 0.2, -0.2, 1.46, 1.54);
  // roof
  gableRoof(g, M, { w: 5.0, d: 4.35, h: 1.95, x: -0.2, y: 3.32, z: -0.3, mat: M.roofIron, gableMat: M.stoneDark, trimMat: M.woodDark, ridgeMat: M.iron, overhang: 0.4, battens: 3 });
  // gable vents
  for (const sx of [-1, 1]) {
    const gx = -0.2 + sx * 2.5;
    const vg = grp(g, gx + sx * 0.04, 4.1, -0.3, sx * Math.PI / 2);
    box(vg, M.woodDark, 0.08, 0.75, 0.6, 0, 0, 0);
    for (let i = -1; i <= 1; i++) box(vg, M.dark, 0.05, 0.62, 0.09, 0.05, 0, i * 0.16, { cast: false });
    box(vg, M.woodDark, 0.09, 0.12, 0.86, 0, 0.42, 0);
    box(vg, M.woodDark, 0.09, 0.12, 0.86, 0, -0.42, 0);
  }
  // roof braces at front eave
  for (const px of [-2.2, 1.8]) {
    box(g, M.woodDark, 0.14, 1.0, 0.14, px, 3.7, 1.9, { rx: -0.55 });
  }

  // ---------- forge bay (arched, glowing) ----------
  archMesh(g, M.stoneDark, 2.62, 3.0, 0.28, -0.55, 0.06, 1.58);
  // outer stone trim blocks around arch
  box(g, M.stoneDark, 0.34, 1.35, 0.34, -1.92, 0.78, 1.78);
  box(g, M.stoneDark, 0.34, 1.35, 0.34, 0.82, 0.78, 1.78);
  // glowing rim
  archMesh(g, M.ember, 2.24, 2.62, 0.1, -0.55, 0.14, 1.7);
  // dark interior
  archMesh(g, M.dark, 2.0, 2.38, 0.12, -0.55, 0.18, 1.8);
  // hearth inside
  box(g, M.lava, 1.35, 0.5, 0.05, -0.55, 0.95, 1.86, { cast: false });
  box(g, M.ember, 1.5, 0.28, 0.06, -0.55, 0.66, 1.88, { cast: false });
  const coalMat = [M.ember, M.dark, M.lava];
  for (let i = 0; i < 9; i++) {
    addMesh(g, new THREE.DodecahedronGeometry(0.12 + (i % 3) * 0.035, 0), coalMat[i % 3], -1.15 + i * 0.15, 0.6 + (i % 2) * 0.07, 1.98, { cast: false, sy: 0.8 });
  }
  // hanging forge chains + cauldron silhouette
  for (const sx of [-1.15, 0.05]) {
    for (let i = 0; i < 5; i++) addMesh(g, new THREE.TorusGeometry(0.055, 0.018, 5, 8), M.darkIron, -0.55 + (sx + 0.55) * 0.75, 2.35 - i * 0.12, 2.02, { cast: false });
  }
  // smoke hood
  box(g, M.stoneDark, 2.45, 0.5, 1.0, -0.55, 2.95, 1.86, { rx: 0.32 });
  box(g, M.woodDark, 2.6, 0.15, 0.18, -0.55, 3.22, 1.93);
  // fire glow
  g.add(glowSprite(tex, 0xff8a2e, 2.3, -0.55, 1.15, 2.2, 0.55));
  g.add(glowSprite(tex, 0xffd27a, 1.15, -0.55, 0.8, 2.25, 0.5));

  // ---------- right window & workbench ----------
  addWindow(g, M, { x: 1.2, y: 1.98, z: 1.615, w: 0.92, h: 1.02, glow: 'warm', frameMat: M.woodDark, barMat: M.darkIron, shutters: true, sillMat: M.woodDark });
  // workbench
  const bench = grp(g, 1.25, 0, 2.28);
  box(bench, M.wood, 1.95, 0.13, 0.78, 0, 1.02, 0);
  box(bench, M.woodDark, 2.02, 0.07, 0.84, 0, 0.94, 0);
  for (const sx of [-0.82, 0.82]) for (const sz of [-0.28, 0.28]) {
    box(bench, M.woodDark, 0.13, 0.95, 0.13, sx, 0.475, sz);
  }
  box(bench, M.wood, 1.7, 0.07, 0.55, 0, 0.4, 0);
  // items on bench: hammer, ingots, tankard
  box(bench, M.woodLight, 0.05, 0.05, 0.42, -0.55, 1.11, 0.05, { ry: 0.4 });
  box(bench, M.darkIron, 0.22, 0.14, 0.14, -0.7, 1.13, -0.11, { ry: 0.4 });
  for (let i = 0; i < 3; i++) {
    box(bench, i === 1 ? M.gold : M.iron, 0.32, 0.1, 0.16, 0.25 + i * 0.03, 1.14 + i * 0.1, -0.1 + (i % 2) * 0.06, { ry: i * 0.25 - 0.2 });
  }
  addMesh(bench, new THREE.CylinderGeometry(0.075, 0.09, 0.2, 10), M.iron, 0.7, 1.18, 0.12);
  addMesh(bench, new THREE.TorusGeometry(0.07, 0.022, 5, 12, Math.PI), M.iron, 0.7, 1.25, 0.24, { rz: Math.PI / 2 });
  // awning over bench
  box(g, M.roofIron, 2.3, 0.1, 1.2, 1.25, 2.6, 2.2, { rx: 0.3 });
  for (const px of [0.42, 2.08]) {
    box(g, M.woodDark, 0.11, 2.34, 0.11, px, 1.17, 2.66);
    box(g, M.woodDark, 0.12, 0.12, 1.3, px, 2.58, 2.18, { rx: 0.3 });
    box(g, M.stoneDark, 0.22, 0.14, 0.22, px, 0.07, 2.66);
  }
  // hanging lantern on bench
  addMesh(g, new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6), M.darkIron, 1.25, 2.34, 2.42, { cast: false });
  box(g, M.window, 0.16, 0.23, 0.16, 1.25, 2.08, 2.42, { cast: false });
  cone(g, M.darkIron, 0.15, 0.12, 4, 1.25, 2.25, 2.42, { ry: Math.PI / 4 });
  box(g, M.darkIron, 0.18, 0.025, 0.18, 1.25, 1.95, 2.42, { cast: false });
  g.add(glowSprite(tex, 0xffb45a, 1.35, 1.25, 2.08, 2.48, 0.6));

  // ---------- side windows & spinning wheel ----------
  addWindow(g, M, { x: 2.112, y: 2.25, z: -1.0, w: 0.54, h: 0.8, ry: Math.PI / 2, glow: 'warm', frameMat: M.woodDark, barMat: M.darkIron, sillMat: M.woodDark });
  // wooden wheel mounted on right face
  addMesh(g, new THREE.CylinderGeometry(0.12, 0.14, 0.45, 10), M.darkIron, 2.3, 2.05, -0.15, { rz: Math.PI / 2 });
  const wheelOuter = grp(g, 2.42, 2.05, -0.15, Math.PI / 2);
  wheelOuter.userData.dyn = true;
  const wheel = grp(wheelOuter, 0, 0, 0);
  addMesh(wheel, new THREE.TorusGeometry(0.92, 0.12, 8, 28), M.wood, 0, 0, 0);
  addMesh(wheel, new THREE.TorusGeometry(0.7, 0.05, 6, 26), M.iron, 0, 0, 0.02);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    box(wheel, M.woodDark, 0.09, 1.55, 0.08, Math.cos(a) * 0.0, Math.sin(a) * 0.0, 0, { rz: a + Math.PI / 2 });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    box(wheel, M.woodDark, 0.2, 0.22, 0.16, Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0, { rz: a });
  }
  addMesh(wheel, new THREE.CylinderGeometry(0.19, 0.19, 0.24, 12), M.darkIron, 0, 0, 0.02, { rx: Math.PI / 2 });
  addMesh(wheel, new THREE.SphereGeometry(0.09, 8, 6), M.gold, 0, 0, 0.17);
  // support bracket under wheel
  box(g, M.woodDark, 0.14, 0.14, 1.1, 2.28, 1.22, -0.15, { rx: 0.45 });
  ctx.animate((t, dt) => { wheel.rotation.z += dt * 0.45; });

  // ---------- chimney ----------
  const chx = -2.05, chz = -1.45;
  box(g, M.stoneDark, 1.5, 2.5, 1.5, chx, 1.25, chz);
  box(g, M.stone, 1.12, 5.8, 1.12, chx, 5.3, chz);
  for (const yy of [3.9, 5.6, 7.3, 8.1]) box(g, M.stoneDark, 1.26, 0.2, 1.26, chx, yy, chz);
  // soot streaks
  for (let i = 0; i < 4; i++) box(g, M.dark, 0.16, 0.5 + i * 0.1, 0.03, chx - 0.3 + i * 0.2, 7.7, chz + 0.57, { cast: false });
  box(g, M.stoneDark, 1.46, 0.3, 1.46, chx, 8.3, chz);
  for (const s of [-1, 1]) {
    addMesh(g, new THREE.CylinderGeometry(0.18, 0.24, 0.46, 10), M.darkIron, chx + s * 0.27, 8.66, chz);
    addMesh(g, new THREE.TorusGeometry(0.2, 0.04, 5, 12), M.iron, chx + s * 0.27, 8.88, chz, { rx: Math.PI / 2 });
  }
  fx.smoke.push(
    { x: chx - 0.25, y: 8.95, z: chz, scale: 1.15, rate: 1.2, rise: 3.4, dark: true },
    { x: chx + 0.27, y: 8.95, z: chz, scale: 0.9, rate: 0.85, rise: 3.0, dark: true },
    { x: -0.55, y: 3.35, z: 1.95, scale: 0.5, rate: 0.45, rise: 1.6, dark: true },
  );

  // ---------- left lean-to storage ----------
  box(g, M.woodDark, 0.14, 2.2, 2.2, -3.55, 1.1, 0.3);
  for (const pz of [-0.75, 1.3]) {
    box(g, M.woodDark, 0.15, 2.3, 0.15, -3.55, 1.15, pz);
    box(g, M.wood, 0.15, 0.15, 2.2, -3.55, 2.22, 0.3);
  }
  box(g, M.roofIron, 1.4, 0.11, 2.5, -3.05, 2.46, 0.28, { rz: 0.27 });
  box(g, M.woodDark, 1.3, 0.12, 0.15, -3.02, 2.28, 1.42, { rz: 0.27 });
  // firewood stack
  const logMats = [M.trunk, M.trunkLight, M.woodDark];
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 4 - layer; i++) {
      addMesh(g, new THREE.CylinderGeometry(0.105, 0.1, 1.55, 8), logMats[(layer + i) % 3], -3.38 + i * 0.22 + layer * 0.11, 0.11 + layer * 0.185, 0.36, { rx: Math.PI / 2 });
      addMesh(g, new THREE.CylinderGeometry(0.075, 0.075, 0.05, 8), M.woodLight, -3.38 + i * 0.22 + layer * 0.11, 0.11 + layer * 0.185, 1.15, { rx: Math.PI / 2, cast: false });
    }
  }
  barrel(g, M, -2.72, 1.7, { s: 0.82 });
  crate(g, M, -2.85, -0.95, { s: 0.8, ry: 0.2 });

  // ============================================================
  //  FORECOURT
  // ============================================================
  // anvil + glowing sword
  const anvil = grp(g, 1.65, 0, 3.25, 0.25);
  addMesh(anvil, new THREE.CylinderGeometry(0.32, 0.38, 0.52, 10), M.woodDark, 0, 0.26, 0);
  addMesh(anvil, new THREE.CylinderGeometry(0.34, 0.34, 0.07, 10), M.iron, 0, 0.55, 0);
  box(anvil, M.iron, 0.36, 0.16, 0.32, 0, 0.66, 0, {});
  box(anvil, M.darkIron, 0.22, 0.18, 0.2, 0, 0.82, 0, {});
  box(anvil, M.iron, 0.64, 0.18, 0.32, 0, 0.99, 0, {});
  addMesh(anvil, new THREE.ConeGeometry(0.14, 0.4, 8), M.iron, 0.5, 0.99, 0, { rz: -Math.PI / 2 });
  box(anvil, M.darkIron, 0.2, 0.12, 0.28, -0.38, 0.96, 0, {});
  // sword on anvil
  const sword = grp(anvil, 0, 1.1, 0);
  sword.rotation.y = 0.55;
  box(sword, hotMat, 0.1, 0.028, 0.95, 0.02, 0, 0.12, { cast: false });
  addMesh(sword, new THREE.ConeGeometry(0.07, 0.2, 4), hotMat, 0.02, 0, 0.68, { rx: Math.PI / 2, ry: 0, cast: false });
  box(sword, hotMat, 0.02, 0.04, 0.8, 0.07, 0.015, 0.1, { cast: false });
  box(sword, M.woodDark, 0.28, 0.07, 0.07, 0.02, 0.01, -0.36, { cast: false });
  addMesh(sword, new THREE.CylinderGeometry(0.038, 0.042, 0.28, 8), M.leather || M.woodDark, 0.02, 0.01, -0.53, { rx: Math.PI / 2, cast: false });
  addMesh(sword, new THREE.SphereGeometry(0.06, 8, 6), M.gold, 0.02, 0.01, -0.7, { cast: false });
  anvil.add(glowSprite(tex, 0xff7a2a, 2.0, 0, 1.3, 0.1, 0.65));
  // hammer leaning on stump
  box(g, M.wood, 0.06, 0.08, 0.72, 1.98, 0.3, 3.52, { rx: -0.5, ry: 0.3 });
  box(g, M.darkIron, 0.24, 0.15, 0.15, 2.08, 0.62, 3.72, { rx: -0.5, ry: 0.3 });
  fx.sparks.push({ x: 1.65, y: 1.22, z: 3.25, count: 16, color: 0xffc45a, spread: 0.3, rise: 2.0 });

  // quench barrel
  const qb = barrel(g, M, 2.6, 2.86, { s: 0.92 });
  addMesh(qb, new THREE.CylinderGeometry(0.27, 0.27, 0.04, 12), M.water, 0, 0.8, 0, { cast: false });
  g.add(glowSprite(tex, 0xff9a45, 1.0, 2.6, 0.95, 2.95, 0.35));

  // weapon rack
  const rack = grp(g, -1.7, 0, 2.98, 0.08);
  for (const sx of [-0.82, 0.82]) {
    box(rack, M.woodDark, 0.14, 1.78, 0.14, sx, 0.89, 0);
    box(rack, M.woodDark, 0.16, 0.12, 0.62, sx, 0.06, 0);
    addMesh(rack, new THREE.OctahedronGeometry(0.09, 0), M.gold, sx, 1.83, 0);
  }
  box(rack, M.wood, 1.86, 0.14, 0.16, 0, 1.5, 0);
  box(rack, M.wood, 1.86, 0.1, 0.13, 0, 0.72, 0);
  // rack swords
  const mkRackSword = (x, lean, len) => {
    const s = grp(rack, x, 0.2, 0.13, 0, 0, lean);
    box(s, M.iron, 0.09, len, 0.03, 0, len / 2, 0, { cast: false });
    box(s, M.gold, 0.26, 0.06, 0.06, 0, len + 0.03, 0, { cast: false });
    addMesh(s, new THREE.CylinderGeometry(0.032, 0.036, 0.26, 8), M.leather || M.woodDark, 0, len + 0.19, 0, { cast: false });
    addMesh(s, new THREE.SphereGeometry(0.055, 8, 6), M.gold, 0, len + 0.34, 0, { cast: false });
  };
  mkRackSword(-0.5, 0.12, 1.15);
  mkRackSword(-0.22, -0.06, 0.98);
  mkRackSword(0.08, 0.08, 1.22);
  // spear
  addMesh(rack, new THREE.CylinderGeometry(0.032, 0.036, 2.25, 8), M.wood, 0.48, 1.18, 0.14, { rz: -0.08 });
  addMesh(rack, new THREE.ConeGeometry(0.085, 0.34, 6), M.iron, 0.58, 2.4, 0.14, { rz: -0.08 });
  box(rack, M.clothRed, 0.14, 0.22, 0.03, 0.54, 2.15, 0.15, { rz: -0.08, cast: false });
  // round shield hung on rack
  addMesh(rack, new THREE.CylinderGeometry(0.36, 0.36, 0.07, 18), M.wood, -0.05, 1.12, 0.22, { rx: Math.PI / 2, ry: 0.15 });
  addMesh(rack, new THREE.TorusGeometry(0.36, 0.045, 6, 20), M.iron, -0.05, 1.12, 0.25);
  addMesh(rack, new THREE.SphereGeometry(0.13, 10, 8), M.iron, -0.05, 1.12, 0.27, { sz: 0.55 });
  box(rack, M.gold, 0.62, 0.06, 0.05, -0.05, 1.12, 0.275, { cast: false, ry: 0.15 });
  // coal & ore pile
  const oreMats = [M.dark, M.darkIron, M.rockDark, M.ember, M.darkIron, M.rockDark, M.dark];
  for (let i = 0; i < 8; i++) {
    addMesh(g, new THREE.DodecahedronGeometry(0.15 + (i % 3) * 0.04, 0), oreMats[i % oreMats.length], -2.95 + Math.cos(i * 2.1) * 0.32, 0.12 + (i % 3) * 0.09, 2.2 + Math.sin(i * 2.1) * 0.26, { ry: i, rx: i * 0.5 });
  }
  g.add(glowSprite(tex, 0xff7a2a, 0.9, -2.95, 0.35, 2.2, 0.35));
  // crates right of bench
  crate(g, M, 2.42, 2.02, { s: 0.82, ry: 0.22 });
  crate(g, M, 2.46, 2.04, { s: 0.58, ry: 0.5, y: 0.51 });

  // standing banner pole
  const bp = grp(g, -2.9, 0, 3.6, 0.1);
  box(bp, M.stoneDark, 0.48, 0.28, 0.48, 0, 0.14, 0);
  box(bp, M.stone, 0.36, 0.18, 0.36, 0, 0.36, 0);
  cyl(bp, M.woodDark, 0.055, 0.075, 3.25, 8, 0, 2.05, 0);
  addMesh(bp, new THREE.SphereGeometry(0.09, 8, 6), M.gold, 0, 3.72, 0);
  banner(bp, M, tex, mod, { x: 0.05, y: 3.52, z: 0.06, w: 0.72, h: 1.42, rod: false });
  box(bp, M.woodDark, 0.95, 0.07, 0.07, 0.35, 3.52, 0.03);

  // ---------- fx ----------
  fx.sparks.push(
    { x: -0.55, y: 1.15, z: 2.1, count: 22, color: 0xffa040, spread: 0.42, rise: 2.4 },
    { x: -2.05, y: 8.95, z: -1.45, count: 10, color: 0xffb050, spread: 0.3, rise: 2.6 },
  );
  fx.lights.push(
    { x: -0.55, y: 1.7, z: 2.85, color: 0xff8438, intensity: 46, distance: 13 },
    { x: 1.25, y: 2.0, z: 2.65, color: 0xffb45a, intensity: 18, distance: 8 },
    { x: 1.72, y: 1.3, z: 3.4, color: 0xff7a2a, intensity: 17, distance: 7 },
  );
  fx.motes.push({ x: -0.4, y: 2.0, z: 2.4, count: 18, color: 0xffa050, radius: 3.4, height: 4.2 });
  fx.motes.push({ x: 0.6, y: 6.0, z: -0.8, count: 10, color: 0xffb060, radius: 2.4, height: 4 });

  return {
    group: g,
    marker: { x: -0.1, y: 9.75, z: -0.3 },
    colliders: [
      { x: -0.2, z: -0.2, r: 3.4 },
      { x: -3.0, z: 0.3, r: 1.25 },
      { x: 1.65, z: 3.25, r: 0.62 },
      { x: 2.6, z: 2.86, r: 0.52 },
      { x: -1.7, z: 2.98, r: 1.0 },
      { x: -2.9, z: 3.6, r: 0.4 },
    ],
    fx,
  };
}
