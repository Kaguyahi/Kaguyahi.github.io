import * as THREE from 'three';
import {
  TAU, addMesh, box, cyl, cone, sphere, torus, grp, beam, addWindow, gableRoof, coneRoof,
} from '../utils.js';
import { glowSprite, banner, woodDoor, steps, lampPost, gearMesh, pottedBush } from './kit.js';

// 归档 ——「时钟塔」：实时走动的钟面与黄铜齿轮
export function buildArchive(M, tex, mod, ctx) {
  const g = new THREE.Group();
  const fx = { smoke: [], sparks: [], motes: [], lights: [] };
  const cx = -0.5, cz = -0.4;

  // ---------- plinth & shaft ----------
  box(g, M.stoneDark, 4.5, 0.72, 4.5, cx, 0.36, cz);
  box(g, M.stone, 4.0, 0.48, 4.0, cx, 0.96, cz);
  box(g, M.stone, 3.3, 3.2, 3.3, cx, 2.8, cz);        // 1.2 .. 4.4
  box(g, M.stoneLight, 3.0, 5.4, 3.0, cx, 7.1, cz);   // 4.4 .. 9.8
  box(g, M.stoneDark, 3.52, 0.24, 3.52, cx, 4.42, cz);
  box(g, M.stoneDark, 3.34, 0.22, 3.34, cx, 9.84, cz);
  // corner strips
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(g, M.stone, 0.36, 5.3, 0.36, cx + sx * 1.42, 7.1, cz + sz * 1.42);
    box(g, M.gold, 0.4, 0.09, 0.4, cx + sx * 1.42, 4.62, cz + sz * 1.42, { cast: false });
    box(g, M.gold, 0.4, 0.09, 0.4, cx + sx * 1.42, 9.5, cz + sz * 1.42, { cast: false });
  }
  // buttresses on lower shaft
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(g, M.stoneDark, 0.5, 1.3, 0.5, cx + sx * 1.55, 1.85, cz + sz * 1.55);
    box(g, M.stone, 0.4, 1.1, 0.4, cx + sx * 1.5, 3.0, cz + sz * 1.5);
    addMesh(g, new THREE.ConeGeometry(0.28, 0.6, 4), M.stoneDark, cx + sx * 1.5, 3.9, cz + sz * 1.5, { ry: Math.PI / 4 });
  }

  // ---------- door & steps ----------
  woodDoor(g, M, { x: cx, y: 1.2, z: 1.27, w: 1.28, h: 2.16, arch: true, double: false, frameMat: M.stoneDark, trimMat: M.gold, glow: M.crystalGold });
  steps(g, M, { x: cx, z: 1.55, yTop: 1.2, w: 2.5, count: 6, rise: 0.2, run: 0.32, mat: M.stoneLight });
  // porch columns
  for (const px of [-2.05, 1.05]) {
    box(g, M.stoneDark, 0.44, 0.2, 0.44, px, 0.1, 2.3);
    addMesh(g, new THREE.CylinderGeometry(0.15, 0.18, 2.95, 12), M.stoneLight, px, 1.68, 2.3);
    addMesh(g, new THREE.TorusGeometry(0.18, 0.045, 6, 14), M.gold, px, 3.08, 2.3, { rx: Math.PI / 2 });
    box(g, M.stone, 0.42, 0.16, 0.42, px, 3.26, 2.3);
  }
  box(g, M.stoneDark, 3.6, 0.22, 2.05, -0.5, 3.44, 1.86);
  gableRoof(g, M, { w: 3.72, d: 2.1, h: 0.72, x: -0.5, y: 3.55, z: 1.86, mat: M.roofBlue, gableMat: M.stoneDark, trimMat: M.woodDark, ridgeMat: M.gold, overhang: 0.22, battens: 2 });
  // hanging lanterns at porch
  for (const s of [-1, 1]) {
    addMesh(g, new THREE.CylinderGeometry(0.018, 0.018, 0.36, 6), M.darkIron, cx + s * 0.92, 3.2, 2.82, { cast: false });
    box(g, M.window, 0.15, 0.22, 0.15, cx + s * 0.92, 2.94, 2.82, { cast: false });
    cone(g, M.darkIron, 0.14, 0.11, 4, cx + s * 0.92, 3.1, 2.82, { ry: Math.PI / 4 });
    box(g, M.darkIron, 0.17, 0.025, 0.17, cx + s * 0.92, 2.82, 2.82, { cast: false });
    g.add(glowSprite(tex, 0xffbd63, 1.15, cx + s * 0.92, 2.94, 2.86, 0.55));
  }

  // ---------- windows ----------
  for (const s of [-1, 1]) {
    addWindow(g, M, { x: cx + s * 1.18, y: 2.88, z: 1.262, w: 0.42, h: 1.12, arch: true, glow: 'warm', frameMat: M.stone });
  }
  for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const rS = 1.51, rL = 1.66;
    // lower small windows
    addWindow(g, M, {
      x: cx + Math.sin(a) * rL, y: 3.25, z: cz + Math.cos(a) * rL,
      w: 0.36, h: 0.88, ry: a, glow: 'warm', frameMat: M.stone, dark: a === Math.PI,
    });
    // tall middle windows
    addWindow(g, M, {
      x: cx + Math.sin(a) * rS, y: 6.15, z: cz + Math.cos(a) * rS,
      w: 0.58, h: 1.9, ry: a, arch: true, glow: 'warm', frameMat: M.stone,
    });
  }
  // banner under front clock
  banner(g, M, tex, mod, { x: cx, y: 9.52, z: 1.125, w: 0.74, h: 1.44 });

  // ---------- exposed gear panel on right face ----------
  const pg = grp(g, cx + 1.505, 6.55, cz + 0.25, Math.PI / 2);
  box(pg, M.dark, 1.5, 1.85, 0.12, 0, 0, 0.02);
  box(pg, M.stoneDark, 1.68, 0.16, 0.2, 0, 0.98, 0.04);
  box(pg, M.stoneDark, 1.68, 0.16, 0.2, 0, -0.98, 0.04);
  box(pg, M.stoneDark, 0.16, 1.85, 0.2, -0.78, 0, 0.04);
  box(pg, M.stoneDark, 0.16, 1.85, 0.2, 0.78, 0, 0.04);
  const g1 = gearMesh(M, 0.56, 14, 0.13, M.brass); g1.position.set(-0.2, 0.08, 0.14); pg.add(g1);
  const g2 = gearMesh(M, 0.34, 9, 0.13, M.iron); g2.position.set(0.42, 0.52, 0.16); pg.add(g2);
  const g3 = gearMesh(M, 0.28, 8, 0.12, M.gold); g3.position.set(0.4, -0.48, 0.14); pg.add(g3);
  for (const [ax, ay, az] of [[-0.2, 0.08, 0.24], [0.42, 0.52, 0.26], [0.4, -0.48, 0.24]]) {
    addMesh(pg, new THREE.CylinderGeometry(0.085, 0.085, 0.14, 8), M.darkIron, ax, ay, az, { rx: Math.PI / 2 });
  }
  g1.userData.dyn = true; g2.userData.dyn = true; g3.userData.dyn = true;
  ctx.animate((t, dt) => {
    g1.rotation.z += dt * 0.55;
    g2.rotation.z -= dt * 0.55 * (14 / 9);
    g3.rotation.z -= dt * 0.55 * (14 / 8);
    // keep teeth meshing phase visually
  });

  // ---------- clock stage ----------
  const clockY = 10.96;
  box(g, M.stone, 3.56, 2.4, 3.56, cx, 11.0, cz);
  box(g, M.stoneDark, 3.72, 0.2, 3.72, cx, 9.95, cz);
  box(g, M.stoneDark, 3.72, 0.24, 3.72, cx, 12.12, cz);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(g, M.stoneDark, 0.34, 2.4, 0.34, cx + sx * 1.63, 11.0, cz + sz * 1.63);
  }
  const clockMat = new THREE.MeshStandardMaterial({
    map: tex.clock, color: 0xc8c0ae, roughness: 0.72, metalness: 0.02,
    emissive: 0x2a1e0e, emissiveMap: tex.clock, emissiveIntensity: 0.22,
  });
  const faceGeo = new THREE.CircleGeometry(1.13, 40);
  const hands = [];
  for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const fg = grp(g, cx + Math.sin(a) * 1.79, clockY, cz + Math.cos(a) * 1.79, a);
    addMesh(fg, new THREE.TorusGeometry(1.38, 0.13, 8, 30), M.stoneDark, 0, 0, 0.04);
    const face = new THREE.Mesh(faceGeo, clockMat);
    face.position.z = 0.05; fg.add(face);
    addMesh(fg, new THREE.TorusGeometry(1.2, 0.075, 8, 34), M.gold, 0, 0, 0.09);
    // corner rosettes
    for (const [dx, dy] of [[0.92, 0.92], [-0.92, 0.92], [0.92, -0.92], [-0.92, -0.92]]) {
      addMesh(fg, new THREE.OctahedronGeometry(0.12, 0), M.gold, dx, dy, 0.06, { sx: 1, sy: 1, sz: 0.5, cast: false });
    }
    const mkHand = (len, wid, zz, mat) => {
      const pv = new THREE.Group(); pv.position.z = zz; fg.add(pv);
      box(pv, mat, wid, len, 0.035, 0, len / 2 - 0.1, 0, { cast: false });
      addMesh(pv, new THREE.ConeGeometry(wid * 0.9, 0.2, 4), mat, 0, len - 0.04, 0, { ry: Math.PI / 4, cast: false });
      return pv;
    };
    const hour = mkHand(0.62, 0.085, 0.12, M.darkIron);
    const minute = mkHand(0.88, 0.06, 0.155, M.darkIron);
    const second = mkHand(0.96, 0.022, 0.19, M.clothRed);
    hour.userData.dyn = true; minute.userData.dyn = true; second.userData.dyn = true;
    addMesh(fg, new THREE.CylinderGeometry(0.075, 0.075, 0.1, 10), M.gold, 0, 0, 0.2, { rx: Math.PI / 2, cast: false });
    hands.push({ hour, minute, second });
  }

  // ---------- belfry ----------
  box(g, M.stoneDark, 3.4, 0.26, 3.4, cx, 12.36, cz);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(g, M.stoneLight, 0.5, 1.78, 0.5, cx + sx * 1.24, 13.36, cz + sz * 1.24);
    box(g, M.gold, 0.56, 0.1, 0.56, cx + sx * 1.24, 12.58, cz + sz * 1.24, { cast: false });
    box(g, M.stoneDark, 0.6, 0.18, 0.6, cx + sx * 1.24, 14.16, cz + sz * 1.24);
  }
  // cross beams
  box(g, M.woodDark, 2.5, 0.16, 0.2, cx, 13.86, cz);
  box(g, M.woodDark, 0.2, 0.16, 2.5, cx, 13.86, cz);
  // bell
  const bellPivot = grp(g, cx, 13.92, cz);
  bellPivot.userData.dyn = true;
  addMesh(bellPivot, new THREE.CylinderGeometry(0.04, 0.04, 0.24, 6), M.darkIron, 0, -0.12, 0);
  const bellMat = new THREE.MeshStandardMaterial({ color: 0xd6a04c, metalness: 0.85, roughness: 0.32, side: THREE.DoubleSide });
  addMesh(bellPivot, new THREE.CylinderGeometry(0.2, 0.46, 0.62, 16, 1, true), bellMat, 0, -0.52, 0);
  addMesh(bellPivot, new THREE.SphereGeometry(0.22, 12, 8), bellMat, 0, -0.22, 0);
  addMesh(bellPivot, new THREE.TorusGeometry(0.45, 0.045, 6, 18), bellMat, 0, -0.82, 0, { rx: Math.PI / 2 });
  addMesh(bellPivot, new THREE.SphereGeometry(0.1, 8, 6), M.darkIron, 0, -0.9, 0);
  ctx.animate((t) => { bellPivot.rotation.z = Math.sin(t * 0.7) * 0.11; bellPivot.rotation.x = Math.sin(t * 0.53 + 1) * 0.05; });

  // entablature + corner pinnacles
  box(g, M.stone, 3.42, 0.28, 3.42, cx, 14.4, cz);
  box(g, M.gold, 3.46, 0.055, 3.46, cx, 14.56, cz, { cast: false });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    addMesh(g, new THREE.CylinderGeometry(0.2, 0.26, 0.52, 6), M.stoneLight, cx + sx * 1.42, 14.84, cz + sz * 1.42);
    addMesh(g, new THREE.ConeGeometry(0.3, 0.95, 4), M.roofBlue, cx + sx * 1.42, 15.57, cz + sz * 1.42, { ry: Math.PI / 4 });
    addMesh(g, new THREE.SphereGeometry(0.07, 6, 5), M.gold, cx + sx * 1.42, 16.08, cz + sz * 1.42, { cast: false });
  }
  // steep pyramid roof
  coneRoof(g, M, { r: 2.34, h: 4.55, seg: 4, rotY: Math.PI / 4, x: cx, y: 14.54, z: cz, mat: M.roofBlue, trimMat: M.gold, tiers: false, finial: false });
  const apex = [cx, 19.05, cz];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    beam(g, M.gold, apex, [cx + sx * 1.62, 14.62, cz + sz * 1.62], 0.05, 5);
  }
  // finial & weathervane
  cyl(g, M.gold, 0.035, 0.06, 1.6, 8, cx, 19.75, cz);
  addMesh(g, new THREE.SphereGeometry(0.15, 10, 8), M.gold, cx, 19.12, cz);
  const vane = grp(g, cx, 20.36, cz);
  vane.userData.dyn = true;
  box(vane, M.gold, 1.0, 0.05, 0.05, 0, 0, 0);
  addMesh(vane, new THREE.ConeGeometry(0.11, 0.28, 6), M.gold, 0.62, 0, 0, { rz: -Math.PI / 2 });
  for (const s of [-1, 1]) box(vane, M.gold, 0.32, 0.2, 0.035, -0.46, s * 0.11, 0, { rz: -s * 0.5 });
  box(vane, M.darkIron, 0.05, 0.5, 0.05, 0, 0, 0);
  addMesh(vane, new THREE.SphereGeometry(0.075, 8, 6), M.gold, 0, 0, 0);
  ctx.animate((t) => {
    vane.rotation.y = 0.5 + Math.sin(t * 0.37) * 0.75 + Math.sin(t * 0.91) * 0.15;
    // live clock
    const d = new Date();
    const sec = d.getSeconds() + d.getMilliseconds() / 1000;
    const min = d.getMinutes() + sec / 60;
    const hr = (d.getHours() % 12) + min / 60;
    for (const h of hands) {
      h.hour.rotation.z = -(hr / 12) * TAU;
      h.minute.rotation.z = -(min / 60) * TAU;
      h.second.rotation.z = -(Math.floor(sec) / 60) * TAU;
    }
  });

  // ---------- annex (archivist's room) ----------
  const ax = 2.08, az = -0.15;
  box(g, M.stoneDark, 2.35, 0.4, 2.6, ax, 0.2, az);
  box(g, M.stone, 2.3, 2.72, 2.5, ax, 1.72, az);
  box(g, M.woodDark, 2.38, 0.16, 2.58, ax, 3.06, az);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(g, M.wood, 0.2, 2.7, 0.2, ax + sx * 1.08, 1.72, az + sz * 1.18);
  }
  gableRoof(g, M, { w: 2.6, d: 2.85, h: 1.35, x: ax, y: 3.14, z: az, mat: M.roofBlue, gableMat: M.plaster, trimMat: M.woodDark, ridgeMat: M.gold, overhang: 0.28, battens: 2 });
  woodDoor(g, M, { x: 1.55, y: 0.02, z: 1.115, w: 0.8, h: 1.78, arch: true, double: false, frameMat: M.stoneDark, trimMat: M.woodLight, glow: M.crystalGold });
  box(g, M.stoneLight, 1.35, 0.16, 0.5, 1.55, 0.08, 1.38);
  addWindow(g, M, { x: 2.62, y: 1.92, z: 1.112, w: 0.5, h: 0.82, arch: true, glow: 'warm', flowerbox: true, frameMat: M.stone });
  addWindow(g, M, { x: 3.235, y: 1.9, z: az, w: 0.5, h: 0.82, ry: Math.PI / 2, arch: true, glow: 'warm', frameMat: M.stone });
  // chimney
  box(g, M.stoneDark, 0.46, 1.65, 0.46, 2.72, 4.1, -0.78);
  box(g, M.stone, 0.6, 0.16, 0.6, 2.72, 4.94, -0.78);
  cyl(g, M.stoneDark, 0.13, 0.16, 0.26, 8, 2.72, 5.12, -0.78);
  fx.smoke.push({ x: 2.72, y: 5.3, z: -0.78, scale: 0.75, rate: 0.7, rise: 2.2 });

  // ---------- forecourt ----------
  // sundial obelisk
  const sd = grp(g, -2.3, 0, 2.35);
  cyl(sd, M.stoneDark, 0.4, 0.48, 0.3, 8, 0, 0.15, 0);
  cyl(sd, M.stoneLight, 0.23, 0.32, 1.0, 8, 0, 0.8, 0);
  cyl(sd, M.stoneDark, 0.4, 0.34, 0.16, 12, 0, 1.38, 0);
  box(sd, M.gold, 0.06, 0.42, 0.3, 0, 1.62, 0, { rz: 0.25 });
  addMesh(sd, new THREE.OctahedronGeometry(0.13, 0), M.crystalGold, 0, 1.88, 0, { cast: false });
  sd.add(glowSprite(tex, 0xffd27a, 1.3, 0, 1.88, 0, 0.5));
  // lamp posts
  lampPost(g, M, tex, -2.05, 3.5);
  lampPost(g, M, tex, 1.55, 3.55);
  // stacked giant books & scrolls by the annex
  const bookCols = [M.clothRed, new THREE.MeshStandardMaterial({ color: 0x2c7773, roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: 0x3d5b96, roughness: 0.8 }), M.clothBlue];
  for (let i = 0; i < 4; i++) {
    const bg = grp(g, 2.55 + (i % 2) * 0.06, 0.12 + i * 0.19, 1.55 + (i % 2) * 0.04, 0.2 + i * 0.3);
    box(bg, bookCols[i], 0.72, 0.17, 0.5, 0, 0, 0);
    box(bg, M.plaster, 0.66, 0.11, 0.46, 0.02, 0, 0.01, { cast: false });
    box(bg, M.gold, 0.14, 0.18, 0.06, 0.19, 0, 0.02, { cast: false });
  }
  for (let i = 0; i < 3; i++) {
    addMesh(g, new THREE.CylinderGeometry(0.08, 0.08, 0.5, 10), M.plaster, 1.85 + i * 0.14, 0.08 + (i === 2 ? 0.16 : 0), 1.75, { rz: Math.PI / 2, ry: 0.25 + i * 0.18 });
    addMesh(g, new THREE.CylinderGeometry(0.028, 0.028, 0.54, 6), M.woodDark, 1.85 + i * 0.14, 0.08 + (i === 2 ? 0.16 : 0), 1.75, { rz: Math.PI / 2, ry: 0.25 + i * 0.18 });
  }
  pottedBush(g, M, -1.1, 0.65, { s: 0.9 });
  pottedBush(g, M, 0.9, 0.65, { s: 0.9 });

  // ---------- fx ----------
  fx.lights.push(
    { x: cx, y: 2.7, z: 2.4, color: 0xffb45a, intensity: 34, distance: 10 },
    { x: 2.5, y: 2.1, z: 2.0, color: 0xffb45a, intensity: 14, distance: 6 },
    { x: cx, y: 9.6, z: 2.4, color: 0xffd27a, intensity: 22, distance: 9 },
  );
  fx.motes.push({ x: cx, y: 11.2, z: 0.5, count: 12, color: 0xffd27a, radius: 3.4, height: 5.5 });
  fx.motes.push({ x: -2.3, y: 1.3, z: 2.35, count: 5, color: 0xffd27a, radius: 0.8, height: 2 });

  return {
    group: g,
    marker: { x: cx, y: 20.9, z: cz },
    colliders: [{ x: 0.1, z: 0, r: 3.45 }],
    fx,
  };
}
