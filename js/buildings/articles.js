import * as THREE from 'three';
import {
  TAU, addMesh, box, cyl, cone, sphere, torus, plane, grp, beam, addWindow, coneRoof,
} from '../utils.js';
import { glowSprite, banner, woodDoor, steps, lampPost, pottedBush } from './kit.js';

// 文章 ——「卷轴图书馆」：穹顶圆厅、古典柱廊与悬浮的发光巨书
export function buildArticles(M, tex, mod, ctx) {
  const g = new THREE.Group();
  const fx = { smoke: [], sparks: [], motes: [], lights: [] };
  const cx = -0.1, cz = -0.55;
  const DEG = Math.PI / 180;

  // ============================================================
  //  OCTAGONAL DAIS
  // ============================================================
  addMesh(g, new THREE.CylinderGeometry(4.18, 4.3, 0.25, 8), M.stoneDark, cx, 0.125, -0.25, { ry: Math.PI / 8 });
  addMesh(g, new THREE.CylinderGeometry(3.84, 4.0, 0.25, 8), M.stone, cx, 0.375, -0.25, { ry: Math.PI / 8 });
  addMesh(g, new THREE.TorusGeometry(3.35, 0.045, 6, 48), M.gold, cx, 0.51, -0.25, { rx: Math.PI / 2 });

  // ============================================================
  //  ROTUNDA DRUM
  // ============================================================
  addMesh(g, new THREE.CylinderGeometry(2.5, 2.68, 4.6, 32), M.stoneLight, cx, 2.8, cz);
  addMesh(g, new THREE.CylinderGeometry(2.9, 2.96, 0.34, 32), M.stone, cx, 0.67, cz);
  addMesh(g, new THREE.TorusGeometry(2.9, 0.05, 6, 48), M.gold, cx, 0.87, cz, { rx: Math.PI / 2 });
  addMesh(g, new THREE.CylinderGeometry(2.88, 2.8, 0.28, 32), M.stone, cx, 5.14, cz);
  addMesh(g, new THREE.TorusGeometry(2.86, 0.06, 6, 48), M.gold, cx, 5.31, cz, { rx: Math.PI / 2 });
  // low relief band
  addMesh(g, new THREE.CylinderGeometry(2.66, 2.68, 0.16, 32), M.stoneDark, cx, 4.55, cz);

  // windows & pilasters around the drum
  const winAngles = [38, -38, 82, -82, 124, -124, 163, -163];
  for (const deg of winAngles) {
    const a = deg * DEG;
    const r = 2.6;
    addWindow(g, M, {
      x: cx + Math.sin(a) * r, y: 2.92, z: cz + Math.cos(a) * r,
      w: 0.6, h: 1.82, ry: a, arch: true, glow: 'warm', frameMat: M.gold, barMat: M.woodDark,
    });
  }
  const pilAngles = [18, -18, 60, -60, 103, -103, 143, -143, 180];
  for (const deg of pilAngles) {
    const a = deg * DEG;
    const r = 2.62;
    const px = cx + Math.sin(a) * r, pz = cz + Math.cos(a) * r;
    box(g, M.stone, 0.3, 3.9, 0.26, px, 2.76, pz, { ry: a });
    box(g, M.stoneDark, 0.4, 0.16, 0.34, px, 0.86, pz, { ry: a });
    box(g, M.gold, 0.38, 0.12, 0.32, px, 4.62, pz, { ry: a, cast: false });
  }

  // ============================================================
  //  DOME
  // ============================================================
  addMesh(g, new THREE.CylinderGeometry(2.98, 2.9, 0.22, 32), M.stoneDark, cx, 5.28, cz);
  const domeGeo = new THREE.SphereGeometry(2.86, 32, 16, 0, TAU, 0, Math.PI / 2);
  addMesh(g, domeGeo, M.roofCopper, cx, 5.32, cz, { sy: 1.12 });
  addMesh(g, new THREE.TorusGeometry(2.86, 0.085, 8, 48), M.gold, cx, 5.38, cz, { rx: Math.PI / 2 });
  // copper ribs
  for (let i = 0; i < 8; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(2.87, 0.055, 6, 22, Math.PI / 2), M.brass);
    rib.position.set(cx, 5.34, cz);
    rib.scale.y = 1.12;
    rib.rotation.y = i * Math.PI / 4;
    rib.castShadow = true;
    g.add(rib);
  }
  // dome dentils
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    box(g, M.stoneDark, 0.2, 0.16, 0.22, cx + Math.sin(a) * 2.94, 5.28, cz + Math.cos(a) * 2.94, { ry: a, cast: false });
  }
  // cupola
  addMesh(g, new THREE.CylinderGeometry(0.48, 0.58, 0.3, 12), M.stoneDark, cx, 8.6, cz);
  addMesh(g, new THREE.CylinderGeometry(0.36, 0.4, 0.62, 10), M.dark, cx, 9.0, cz);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    addMesh(g, new THREE.CylinderGeometry(0.055, 0.065, 0.6, 8), M.gold, cx + Math.sin(a) * 0.43, 9.0, cz + Math.cos(a) * 0.43);
  }
  addMesh(g, new THREE.TorusGeometry(0.46, 0.045, 6, 18), M.gold, cx, 9.31, cz, { rx: Math.PI / 2 });
  coneRoof(g, M, { r: 0.68, h: 0.95, seg: 10, x: cx, y: 9.34, z: cz, mat: M.roofCopper, trimMat: M.gold, tiers: false, finial: false });
  cyl(g, M.gold, 0.025, 0.04, 0.72, 8, cx, 10.3, cz);
  addMesh(g, new THREE.SphereGeometry(0.085, 8, 6), M.gold, cx, 10.04, cz);
  const beacon = addMesh(g, new THREE.OctahedronGeometry(0.17, 0), M.crystal, cx, 10.72, cz, { sy: 1.5 });
  beacon.userData.dyn = true;
  g.add(glowSprite(tex, 0x7fe9ff, 2.0, cx, 10.72, cz, 0.65));

  // ============================================================
  //  PORTICO
  // ============================================================
  const pz = 3.04;
  const colXs = [-1.45, -0.55, 0.35, 1.25];
  for (const px of colXs) {
    box(g, M.stoneLight, 0.38, 0.14, 0.38, px, 0.57, pz);
    addMesh(g, new THREE.TorusGeometry(0.2, 0.05, 6, 16), M.gold, px, 0.66, pz, { rx: Math.PI / 2 });
    addMesh(g, new THREE.CylinderGeometry(0.145, 0.175, 2.08, 12), M.stoneLight, px, 1.72, pz);
    // fluting hint: thin vertical rods
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI + 0.4;
      box(g, M.stone, 0.025, 1.95, 0.025, px + Math.cos(a) * 0.165, 1.72, pz + Math.sin(a) * 0.165, { cast: false });
    }
    addMesh(g, new THREE.TorusGeometry(0.165, 0.045, 6, 16), M.gold, px, 2.75, pz, { rx: Math.PI / 2 });
    box(g, M.stoneLight, 0.42, 0.15, 0.42, px, 2.87, pz);
    box(g, M.gold, 0.46, 0.05, 0.46, px, 2.96, pz, { cast: false });
  }
  // entablature
  box(g, M.stone, 3.56, 0.14, 1.32, cx, 2.99, 2.86);
  box(g, M.stoneLight, 3.5, 0.24, 1.2, cx, 3.16, 2.9);
  box(g, M.gold, 3.56, 0.055, 1.24, cx, 3.29, 2.9, { cast: false });
  // frieze glyphs
  for (let i = 0; i < 7; i++) {
    box(g, M.stoneDark, 0.18, 0.14, 0.06, cx - 1.32 + i * 0.44, 3.16, 3.51, { cast: false });
    box(g, M.gold, 0.08, 0.08, 0.07, cx - 1.32 + i * 0.44, 3.16, 3.53, { cast: false });
  }
  // pediment
  const tri = new THREE.Shape();
  tri.moveTo(-1.82, 0); tri.lineTo(1.82, 0); tri.lineTo(0, 0.98); tri.closePath();
  const pedGeo = new THREE.ExtrudeGeometry(tri, { depth: 0.5, bevelEnabled: false });
  addMesh(g, pedGeo, M.stoneLight, cx, 3.32, 2.95);
  // pediment gold raking cornice
  beam(g, M.gold, [cx - 1.86, 3.32, 3.47], [cx, 4.33, 3.47], 0.055, 6);
  beam(g, M.gold, [cx + 1.86, 3.32, 3.47], [cx, 4.33, 3.47], 0.055, 6);
  box(g, M.gold, 3.72, 0.07, 0.1, cx, 3.32, 3.47, { cast: false });
  // medallion with glowing gem
  addMesh(g, new THREE.CylinderGeometry(0.31, 0.31, 0.1, 20), M.stone, cx, 3.74, 3.47, { rx: Math.PI / 2 });
  addMesh(g, new THREE.TorusGeometry(0.31, 0.055, 6, 22), M.gold, cx, 3.74, 3.52);
  addMesh(g, new THREE.OctahedronGeometry(0.17, 0), M.crystal, cx, 3.74, 3.56, { cast: false, sy: 1.2, sz: 0.5 });
  g.add(glowSprite(tex, 0x7fe9ff, 1.3, cx, 3.74, 3.66, 0.5));
  // laurel dots
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    addMesh(g, new THREE.SphereGeometry(0.055, 6, 5), M.gold, cx + s * (0.58 + i * 0.24), 3.72 - i * 0.05, 3.49, { cast: false });
  }
  // low roof deck behind pediment
  box(g, M.stoneCool, 3.3, 0.1, 0.9, cx, 3.36, 2.5);

  // grand doors
  woodDoor(g, M, { x: cx, y: 0.5, z: 2.03, w: 1.38, h: 2.3, arch: true, double: true, frameMat: M.stoneDark, trimMat: M.gold, glow: M.crystal });
  g.add(glowSprite(tex, 0x7fe9ff, 1.5, cx, 3.32, 2.5, 0.55));
  // wall lanterns beside doors
  for (const s of [-1, 1]) {
    const lx = cx + s * 1.32;
    box(g, M.darkIron, 0.06, 0.06, 0.34, lx, 2.42, 2.26);
    addMesh(g, new THREE.CylinderGeometry(0.015, 0.015, 0.2, 6), M.darkIron, lx, 2.3, 2.4, { cast: false });
    box(g, M.window, 0.15, 0.22, 0.15, lx, 2.08, 2.4, { cast: false });
    cone(g, M.darkIron, 0.14, 0.11, 4, lx, 2.24, 2.4, { ry: Math.PI / 4 });
    box(g, M.darkIron, 0.17, 0.025, 0.17, lx, 1.96, 2.4, { cast: false });
    g.add(glowSprite(tex, 0xffbd63, 1.2, lx, 2.08, 2.46, 0.55));
  }
  // front steps
  steps(g, M, { x: cx, z: 3.24, yTop: 0.5, w: 3.15, count: 3, rise: 0.165, run: 0.3, mat: M.stoneLight });

  // ============================================================
  //  ATTACHED BOOK-SPINE TOWER
  // ============================================================
  const tx = -2.55, tz = -1.15;
  addMesh(g, new THREE.CylinderGeometry(1.22, 1.36, 0.4, 16), M.stoneDark, tx, 0.2, tz);
  addMesh(g, new THREE.CylinderGeometry(1.02, 1.2, 6.3, 16), M.stoneCool, tx, 3.55, tz);
  addMesh(g, new THREE.CylinderGeometry(1.13, 1.16, 0.17, 16), M.stoneDark, tx, 2.05, tz);
  addMesh(g, new THREE.CylinderGeometry(1.08, 1.1, 0.15, 16), M.gold, tx, 4.95, tz, { cast: false });
  addMesh(g, new THREE.CylinderGeometry(1.3, 1.08, 0.3, 16), M.stoneDark, tx, 6.8, tz);
  coneRoof(g, M, { r: 1.38, h: 2.5, seg: 14, x: tx, y: 6.95, z: tz, mat: M.roofCopper, trimMat: M.gold, tiers: true, finial: true });
  for (const a of [-Math.PI / 2, Math.PI, -Math.PI * 0.72]) {
    for (const [yy, hh] of [[2.85, 1.15], [5.15, 1.35]]) {
      const rr = 1.12;
      addWindow(g, M, {
        x: tx + Math.sin(a) * rr, y: yy, z: tz + Math.cos(a) * rr,
        w: 0.44, h: hh, ry: a, arch: true, glow: 'soft', frameMat: M.stoneLight, barMat: M.woodDark,
      });
    }
  }

  // ============================================================
  //  FLOATING SPELLBOOK
  // ============================================================
  const book = grp(g, cx, 5.15, 3.28);
  book.userData.dyn = true;
  book.rotation.set(-0.26, 0.18, 0);
  const pageMat = new THREE.MeshStandardMaterial({ color: 0xf6e6c8, emissive: 0xffb455, emissiveIntensity: 0.72, roughness: 0.66 });
  const coverMat = new THREE.MeshStandardMaterial({ color: 0x1f5b66, roughness: 0.55, metalness: 0.2 });
  const scriptMat = new THREE.MeshBasicMaterial({ color: 0x9cf4ff, fog: false });
  const pages = [];
  for (const s of [-1, 1]) {
    const pivot = grp(book, 0, 0, 0);
    pivot.rotation.z = s * 0.26;
    const pg = grp(pivot, 0, 0, 0);
    // page block
    box(pg, pageMat, 0.9, 1.14, 0.075, s * 0.46, 0, 0.02, { cast: true });
    // cover
    box(pg, coverMat, 0.98, 1.24, 0.06, s * 0.5, 0, -0.055, { cast: true });
    box(pg, M.gold, 0.98, 0.07, 0.075, s * 0.5, -0.6, -0.055, { cast: false });
    box(pg, M.gold, 0.98, 0.07, 0.075, s * 0.5, 0.6, -0.055, { cast: false });
    box(pg, M.gold, 0.07, 1.24, 0.075, s * 0.96, 0, -0.055, { cast: false });
    // glowing script lines
    for (let i = 0; i < 6; i++) {
      const lw = 0.5 - (i % 3 === 2 ? 0.16 : 0) + (i === 4 ? -0.12 : 0);
      box(pg, scriptMat, lw, 0.028, 0.012, s * (0.47 - (0.5 - lw) * 0.5), 0.36 - i * 0.14, 0.062, { cast: false });
    }
    addMesh(pg, new THREE.OctahedronGeometry(0.07, 0), M.crystal, s * 0.3, -0.2, 0.075, { cast: false });
    pages.push(pivot);
  }
  addMesh(book, new THREE.CylinderGeometry(0.065, 0.065, 1.2, 8), coverMat, 0, 0, -0.055, { rz: Math.PI / 2 });
  // ribbon bookmark
  box(book, M.clothBlue, 0.08, 0.62, 0.025, 0.1, -0.82, 0.0, { cast: false, rz: 0.08 });
  box(book, M.gold, 0.1, 0.07, 0.03, 0.14, -1.14, 0.0, { cast: false, rz: 0.08 });
  book.add(glowSprite(tex, 0xffd27a, 2.7, 0, -0.1, -0.3, 0.34));
  book.add(glowSprite(tex, 0x7fe9ff, 1.7, 0, 0.0, 0.2, 0.2));
  // orbiting sparks around the book
  const bookOrbit = [];
  for (let i = 0; i < 5; i++) {
    const bm = addMesh(g, new THREE.OctahedronGeometry(0.06, 0), i % 2 ? M.crystalGold : M.crystal, cx, 5.2, 3.3, { cast: false });
    bm.userData.dyn = true;
    bookOrbit.push({ m: bm, ph: i * 1.7, r: 1.25 + (i % 3) * 0.2, sp: 0.5 + (i % 2) * 0.25 });
  }

  // ============================================================
  //  FORECOURT
  // ============================================================
  // stone lecterns with open books
  for (const s of [-1, 1]) {
    const lec = grp(g, s * 2.08, 0, 3.98, s * -0.25);
    box(lec, M.stoneDark, 0.56, 0.14, 0.56, 0, 0.07, 0);
    box(lec, M.stone, 0.42, 0.82, 0.42, 0, 0.55, 0);
    box(lec, M.stoneLight, 0.68, 0.1, 0.54, 0, 1.02, 0, { rx: -0.5 });
    box(lec, M.clothBlue, 0.6, 0.06, 0.5, 0, 1.06, 0.01, { rx: -0.5 });
    for (const ps of [-1, 1]) {
      box(lec, M.plaster, 0.26, 0.045, 0.42, ps * 0.145, 1.11, 0.012, { rx: -0.5, rz: ps * 0.14, cast: false });
    }
    addMesh(lec, new THREE.OctahedronGeometry(0.06, 0), M.crystal, 0, 1.22, 0.14, { cast: false });
    lec.add(glowSprite(tex, 0x8fefff, 1.2, 0, 1.2, 0.2, 0.45));
  }
  // scrolls pile
  for (let i = 0; i < 4; i++) {
    const sc = addMesh(g, new THREE.CylinderGeometry(0.09, 0.09, 0.62, 10), M.plaster, 1.95 + (i % 2) * 0.2, 0.1 + Math.floor(i / 2) * 0.17, 4.45 + (i % 2) * 0.04, { rz: Math.PI / 2, ry: 0.3 + i * 0.25 });
    addMesh(g, new THREE.CylinderGeometry(0.03, 0.03, 0.66, 6), M.woodDark, 1.95 + (i % 2) * 0.2, 0.1 + Math.floor(i / 2) * 0.17, 4.45 + (i % 2) * 0.04, { rz: Math.PI / 2, ry: 0.3 + i * 0.25, cast: false });
  }
  lampPost(g, M, tex, -3.15, 3.3, { cool: true, h: 2.6 });
  lampPost(g, M, tex, 3.2, 3.35, { cool: true, h: 2.6 });
  pottedBush(g, M, -1.85, 4.5, { s: 0.85 });
  pottedBush(g, M, 1.8, 4.75, { s: 0.8 });
  // standing banner pole
  const bp = grp(g, -2.72, 0, 4.42, 0.12);
  box(bp, M.stoneDark, 0.46, 0.28, 0.46, 0, 0.14, 0);
  box(bp, M.stone, 0.34, 0.18, 0.34, 0, 0.36, 0);
  cyl(bp, M.woodDark, 0.05, 0.07, 3.3, 8, 0, 2.08, 0);
  addMesh(bp, new THREE.SphereGeometry(0.085, 8, 6), M.gold, 0, 3.78, 0);
  box(bp, M.woodDark, 0.95, 0.07, 0.07, 0.36, 3.56, 0.02);
  banner(bp, M, tex, mod, { x: 0.06, y: 3.56, z: 0.05, w: 0.72, h: 1.42, rod: false });

  // ============================================================
  //  ANIMATION & FX
  // ============================================================
  ctx.animate((t) => {
    book.position.y = 5.18 + Math.sin(t * 1.35) * 0.13;
    book.rotation.y = 0.18 + Math.sin(t * 0.55) * 0.16;
    book.rotation.z = Math.sin(t * 0.8) * 0.06;
    pages[0].rotation.z = -0.26 - Math.sin(t * 1.9) * 0.045;
    pages[1].rotation.z = 0.26 + Math.sin(t * 1.9 + 0.6) * 0.045;
    beacon.rotation.y = t * 0.8;
    for (const o of bookOrbit) {
      const a = t * o.sp + o.ph;
      o.m.position.set(cx + Math.cos(a) * o.r, 5.2 + Math.sin(a * 1.4 + o.ph) * 0.55, 3.35 + Math.sin(a) * 0.5);
      o.m.rotation.y = a * 2;
    }
  });

  fx.lights.push(
    { x: cx, y: 2.6, z: 3.2, color: 0xffb45a, intensity: 44, distance: 12 },
    { x: cx, y: 5.1, z: 4.0, color: 0x6fd8ff, intensity: 24, distance: 8 },
    { x: cx, y: 10.0, z: cz, color: 0x5fd8ff, intensity: 18, distance: 9 },
  );
  fx.motes.push({ x: cx, y: 4.2, z: 2.6, count: 18, color: 0xb9a4ff, radius: 3.8, height: 5.5 });
  fx.motes.push({ x: cx, y: 5.2, z: 3.3, count: 12, color: 0xffd27a, radius: 1.8, height: 2.5 });
  fx.motes.push({ x: cx, y: 9.6, z: cz, count: 8, color: 0x7fe9ff, radius: 2.2, height: 3 });

  return {
    group: g,
    marker: { x: cx, y: 11.45, z: -0.35 },
    colliders: [
      { x: 0, z: 0.2, r: 3.65 },
      { x: -2.55, z: -1.15, r: 1.36 },
      { x: -2.72, z: 4.42, r: 0.38 },
    ],
    fx,
  };
}
