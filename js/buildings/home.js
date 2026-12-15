import * as THREE from 'three';
import {
  TAU, addMesh, box, cyl, cone, sphere, torus, plane, grp, beam,
  addWindow, gableRoof, coneRoof,
} from '../utils.js';
import { glowSprite, banner, woodDoor, steps, brazier } from './kit.js';

// 首页 ——「黑铁宫」：起始之镇的王城大厅
export function buildHome(M, tex, mod, ctx) {
  const g = new THREE.Group();
  const fx = { smoke: [], sparks: [], motes: [], lights: [] };

  // ---------- stepped plinth ----------
  box(g, M.stoneCool, 12.4, 0.4, 8.8, 0, 0.2, -0.3);
  box(g, M.stone, 11.6, 0.4, 7.8, 0, 0.6, -0.4);
  box(g, M.stoneLight, 10.0, 0.4, 6.8, 0, 1.0, -0.45);
  box(g, M.stoneDark, 10.12, 0.14, 6.92, 0, 1.17, -0.45);
  // inlaid approach rune strip
  box(g, M.crystalSoft, 1.1, 0.03, 0.55, 0, 1.27, 2.35, { cast: false });
  // steps
  steps(g, M, { x: 0, z: 2.92, yTop: 1.2, w: 4.2, count: 6, rise: 0.2, run: 0.34, mat: M.stoneLight });
  // stepped stair walls + gold caps
  for (const s of [-1, 1]) {
    box(g, M.stone, 0.4, 1.25, 0.72, s * 2.38, 0.62, 3.12);
    box(g, M.stone, 0.4, 1.03, 0.72, s * 2.38, 0.51, 3.82);
    box(g, M.stone, 0.4, 0.81, 0.72, s * 2.38, 0.4, 4.52);
    for (const [zz, yy] of [[3.12, 1.3], [3.82, 1.08], [4.52, 0.86]]) {
      addMesh(g, new THREE.SphereGeometry(0.14, 10, 8), M.gold, s * 2.38, yy, zz);
    }
    // newel pillar + brazier
    box(g, M.stoneDark, 0.82, 0.5, 0.82, s * 2.42, 0.25, 5.05);
    box(g, M.stone, 0.66, 1.05, 0.66, s * 2.42, 1.0, 5.05);
    box(g, M.stoneDark, 0.82, 0.16, 0.82, s * 2.42, 1.58, 5.05);
    brazier(g, M, tex, s * 2.42, 1.66, 5.05, { scale: 0.95 });
    fx.sparks.push({ x: s * 2.42, y: 3.0, z: 5.05, count: 10, color: 0xffb35a, spread: 0.22, rise: 1.6 });
  }

  // ---------- central keep ----------
  const KX = 0, KZ = -0.9, KF = 1.3; // front face z
  box(g, M.stoneLight, 5.4, 5.6, 4.4, KX, 4.0, KZ);
  // base course
  box(g, M.stoneDark, 5.9, 0.46, 4.9, KX, 1.43, KZ);
  // corner pilasters
  for (const sx of [-1, 1]) {
    for (const zz of [1.08, -2.88]) {
      box(g, M.stone, 0.52, 5.62, 0.52, sx * 2.55, 4.02, zz);
      box(g, M.stoneDark, 0.64, 0.22, 0.64, sx * 2.55, 6.2, zz);
      box(g, M.gold, 0.58, 0.1, 0.58, sx * 2.55, 5.9, zz, { cast: false });
    }
  }
  // cornices
  box(g, M.stoneDark, 6.0, 0.3, 5.0, KX, 6.72, KZ);
  box(g, M.stoneLight, 6.26, 0.22, 5.26, KX, 6.96, KZ);
  box(g, M.gold, 6.3, 0.055, 5.3, KX, 7.095, KZ, { cast: false });
  // parapet merlons
  const topY = 7.12;
  for (let i = -3; i <= 3; i++) {
    box(g, M.stoneLight, 0.46, 0.42, 0.3, KX + i * 0.82, topY + 0.2, 1.28);
    box(g, M.stone, 0.46, 0.42, 0.3, KX + i * 0.82, topY + 0.2, -3.08);
  }
  for (let i = -2; i <= 2; i++) {
    for (const sx of [-1, 1]) box(g, M.stoneLight, 0.3, 0.42, 0.46, sx * 2.52, topY + 0.2, KZ + 0.1 + i * 0.82);
  }

  // grand gate
  woodDoor(g, M, { x: 0, y: 1.24, z: 1.31, w: 2.05, h: 3.2, arch: true, double: true, frameMat: M.stoneDark, trimMat: M.gold, glow: M.crystal });
  // gate gem glow
  g.add(glowSprite(tex, 0x7fe9ff, 1.7, 0, 4.72, 1.78, 0.75));
  // door lanterns
  for (const s of [-1, 1]) {
    box(g, M.gold, 0.08, 0.08, 0.32, s * 1.42, 3.32, 1.5);
    addMesh(g, new THREE.CylinderGeometry(0.02, 0.02, 0.18, 6), M.darkIron, s * 1.42, 3.22, 1.66, { cast: false });
    box(g, M.window, 0.16, 0.24, 0.16, s * 1.42, 3.02, 1.66, { cast: false });
    cone(g, M.darkIron, 0.15, 0.12, 4, s * 1.42, 3.22, 1.66, { ry: Math.PI / 4 });
    g.add(glowSprite(tex, 0xffbd63, 1.2, s * 1.42, 3.02, 1.7, 0.6));
  }
  // flanking windows
  for (const s of [-1, 1]) {
    addWindow(g, M, { x: s * 1.96, y: 2.98, z: KF + 0.012, w: 0.56, h: 1.68, arch: true, glow: 'warm', frameMat: M.stone });
  }
  // balcony above gate
  box(g, M.stoneLight, 3.5, 0.2, 0.92, 0, 4.6, 1.64);
  box(g, M.stoneDark, 3.6, 0.12, 1.0, 0, 4.46, 1.66);
  for (const s of [-1, 1]) {
    box(g, M.stone, 0.28, 0.5, 0.72, s * 1.45, 4.22, 1.55);
    addMesh(g, new THREE.SphereGeometry(0.13, 8, 6), M.gold, s * 1.45, 4.45, 1.92);
  }
  for (let i = -5; i <= 5; i++) box(g, M.stoneLight, 0.1, 0.52, 0.1, i * 0.31, 4.96, 2.04);
  box(g, M.stoneLight, 3.54, 0.12, 0.16, 0, 5.26, 2.04);
  box(g, M.gold, 3.58, 0.04, 0.2, 0, 5.34, 2.04, { cast: false });
  // upper windows
  for (const s of [-1, 1]) {
    addWindow(g, M, { x: s * 1.06, y: 5.85, z: KF + 0.012, w: 0.6, h: 1.3, arch: true, glow: 'warm', frameMat: M.gold });
  }
  // royal crest medallion
  const crest = grp(g, 0, 5.92, KF + 0.06);
  addMesh(crest, new THREE.CylinderGeometry(0.36, 0.36, 0.1, 20), M.stone, 0, 0, 0, { rx: Math.PI / 2 });
  addMesh(crest, new THREE.TorusGeometry(0.36, 0.055, 8, 22), M.gold, 0, 0, 0.05);
  addMesh(crest, new THREE.OctahedronGeometry(0.2, 0), M.crystal, 0, 0, 0.11, { cast: false, sy: 1.25, sz: 0.4 });
  crest.add(glowSprite(tex, 0x7fe9ff, 1.3, 0, 0, 0.25, 0.55));
  // side windows
  for (const s of [-1, 1]) {
    for (const [zz, yy, hh] of [[-0.3, 3.2, 1.6], [-1.55, 3.2, 1.6], [-0.9, 5.72, 1.2]]) {
      addWindow(g, M, { x: s * 2.712, y: yy, z: zz, w: 0.56, h: hh, ry: s * Math.PI / 2, arch: true, glow: 'warm', frameMat: M.stone });
    }
  }
  // wall buttresses on sides
  for (const s of [-1, 1]) {
    box(g, M.stone, 0.36, 4.9, 0.55, s * 2.92, 3.65, 0.92);
    box(g, M.stone, 0.36, 4.9, 0.55, s * 2.92, 3.65, -2.72);
    box(g, M.stoneDark, 0.42, 0.3, 0.66, s * 2.92, 1.4, 0.92);
  }

  // ---------- central spire tower ----------
  const TZ = -0.9;
  addMesh(g, new THREE.CylinderGeometry(2.02, 2.1, 0.34, 8), M.stoneDark, KX, 7.32, TZ, { ry: Math.PI / 8 });
  addMesh(g, new THREE.CylinderGeometry(1.7, 1.9, 2.9, 8), M.stoneLight, KX, 8.52, TZ, { ry: Math.PI / 8 });
  addMesh(g, new THREE.CylinderGeometry(1.86, 1.86, 0.16, 8), M.gold, KX, 9.9, TZ, { ry: Math.PI / 8 });
  // drum windows (flat faces at cardinal directions)
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const r = 1.7;
    addWindow(g, M, {
      x: KX + Math.sin(a) * r, y: 8.45, z: TZ + Math.cos(a) * r,
      w: 0.62, h: 1.4, ry: a, arch: true, glow: 'warm', frameMat: M.gold,
    });
  }
  // gallery
  addMesh(g, new THREE.CylinderGeometry(2.34, 2.02, 0.3, 8), M.stoneDark, KX, 10.02, TZ, { ry: Math.PI / 8 });
  addMesh(g, new THREE.TorusGeometry(2.08, 0.045, 6, 40), M.gold, KX, 10.42, TZ, { rx: Math.PI / 2 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + Math.PI / 8;
    const r = 2.14;
    box(g, M.stoneLight, 0.4, 0.36, 0.22, KX + Math.sin(a) * r, 10.36, TZ + Math.cos(a) * r, { ry: a });
    if (i % 2 === 0) box(g, M.stone, 0.14, 0.44, 0.14, KX + Math.sin(a) * r, 10.44, TZ + Math.cos(a) * r, { ry: a });
  }
  // spire
  coneRoof(g, M, { r: 2.12, h: 5.2, seg: 8, rotY: Math.PI / 8, x: KX, y: 10.2, z: TZ, mat: M.roofDeep, trimMat: M.gold, tiers: true, finial: true });
  // spire dormers
  for (const a of [0, Math.PI / 2, -Math.PI / 2]) {
    const d = grp(g, KX + Math.sin(a) * 1.62, 10.98, TZ + Math.cos(a) * 1.62, a);
    box(d, M.stoneLight, 0.62, 0.66, 0.56, 0, 0, 0);
    addWindow(d, M, { x: 0, y: 0.02, z: 0.29, w: 0.32, h: 0.44, arch: true, glow: 'warm', frameMat: M.gold, barMat: M.gold });
    gableRoof(d, M, { w: 0.78, d: 0.72, h: 0.42, x: 0, y: 0.34, z: 0, mat: M.roofDeep, gableMat: M.stoneLight, trimMat: M.gold, ridgeMat: M.gold, overhang: 0.1, battens: 0 });
  }
  // pennant on the finial
  const flagPole = grp(g, KX, 15.98, TZ);
  flagPole.userData.dyn = true;
  cyl(flagPole, M.gold, 0.03, 0.04, 1.15, 6, 0, 0.5, 0);
  const flagShape = new THREE.Shape();
  flagShape.moveTo(0, 0.12); flagShape.lineTo(0.95, 0.02); flagShape.lineTo(0.72, -0.1); flagShape.lineTo(0.95, -0.24); flagShape.lineTo(0, -0.22); flagShape.closePath();
  const flag = new THREE.Mesh(new THREE.ShapeGeometry(flagShape), M.clothBlue);
  flag.position.set(0.03, 0.92, 0); flag.castShadow = true;
  flagPole.add(flag);
  ctx.animate((t) => {
    flagPole.rotation.y = 0.35 + Math.sin(t * 1.9) * 0.32;
    flag.rotation.y = Math.sin(t * 3.1) * 0.18;
  });

  // ---------- flanking round towers ----------
  for (const s of [-1, 1]) {
    const tx = s * 4.35, tz = -0.75;
    addMesh(g, new THREE.CylinderGeometry(1.78, 1.9, 0.56, 16), M.stoneDark, tx, 1.08, tz);
    addMesh(g, new THREE.CylinderGeometry(1.42, 1.6, 6.9, 16), M.stone, tx, 4.75, tz);
    addMesh(g, new THREE.CylinderGeometry(1.56, 1.6, 0.22, 16), M.stoneDark, tx, 2.4, tz);
    addMesh(g, new THREE.CylinderGeometry(1.46, 1.49, 0.14, 16), M.gold, tx, 5.55, tz, { cast: false });
    addMesh(g, new THREE.CylinderGeometry(1.74, 1.5, 0.36, 16), M.stoneDark, tx, 8.22, tz);
    // crenellations
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      box(g, M.stone, 0.42, 0.36, 0.25, tx + Math.sin(a) * 1.56, 8.58, tz + Math.cos(a) * 1.56, { ry: a });
    }
    // conical roof
    coneRoof(g, M, { r: 1.68, h: 3.5, seg: 12, x: tx, y: 8.76, z: tz, mat: M.roofBlue, trimMat: M.gold, tiers: true, finial: true });
    // windows
    const angles = [0, s * Math.PI / 2, Math.PI];
    for (const a of angles) {
      for (const yy of [3.5, 5.95]) {
        addWindow(g, M, {
          x: tx + Math.sin(a) * 1.46, y: yy, z: tz + Math.cos(a) * 1.46,
          w: 0.48, h: 1.15, ry: a, arch: true, glow: 'warm', frameMat: M.stone,
        });
      }
    }
    // slits in base
    for (const a of [0, s * Math.PI / 2]) {
      addWindow(g, M, {
        x: tx + Math.sin(a) * 1.57, y: 2.0, z: tz + Math.cos(a) * 1.57,
        w: 0.26, h: 0.62, ry: a, glow: 'warm', frameMat: M.darkIron, dark: true,
      });
    }
    // banners
    banner(g, M, tex, mod, { x: tx, y: 7.98, z: tz + 1.52, w: 0.86, h: 1.82 });
    banner(g, M, tex, mod, { x: tx + s * 1.52, y: 7.98, z: tz, ry: s * Math.PI / 2, w: 0.86, h: 1.82 });
    // small pennant at tower finial
    const tp = grp(g, tx, 13.05, tz);
    const tiny = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.55, 4), M.clothRed);
    tiny.rotation.z = -Math.PI / 2; tiny.position.set(0.3, 0.1, 0); tp.add(tiny);
    // ground-floor torch under banner
    g.add(glowSprite(tex, 0xffbd63, 1.6, tx, 2.3, tz + 1.9, 0.4));
  }

  // ---------- fx ----------
  fx.lights.push(
    { x: 0, y: 3.8, z: 4.4, color: 0xffb45a, intensity: 46, distance: 13 },
    { x: 0, y: 5.2, z: 2.4, color: 0x54d8ff, intensity: 16, distance: 8 },
    { x: -2.42, y: 3.1, z: 5.05, color: 0xff9a45, intensity: 14, distance: 6 },
    { x: 2.42, y: 3.1, z: 5.05, color: 0xff9a45, intensity: 14, distance: 6 },
  );
  fx.motes.push({ x: 0, y: 4.2, z: 2.2, count: 14, color: 0x7fe9ff, radius: 4.8, height: 6.5 });
  fx.motes.push({ x: 0, y: 10.6, z: -0.9, count: 10, color: 0xffd27a, radius: 3.2, height: 5.5 });

  return {
    group: g,
    marker: { x: 0, y: 16.4, z: -0.9 },
    colliders: [
      { x: 0, z: 0.2, r: 4.8 },
      { x: -4.35, z: -0.75, r: 1.78 },
      { x: 4.35, z: -0.75, r: 1.78 },
    ],
    fx,
  };
}
