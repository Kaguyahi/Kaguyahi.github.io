import * as THREE from 'three';
import {
  TAU, addMesh, box, cyl, cone, sphere, torus, plane, grp, beam, archMesh,
  addWindow, gableRoof, coneRoof, makeBannerTexture,
} from '../utils.js';

export function glowSprite(tex, color, size, x = 0, y = 0, z = 0, opacity = 0.6) {
  const mat = new THREE.SpriteMaterial({
    map: tex.glow, color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(size, size, 1);
  sp.position.set(x, y, z);
  return sp;
}

export function getBannerMat(M, tex, mod) {
  if (!M.bannerCache[mod.id]) {
    const t = makeBannerTexture(mod);
    M.bannerCache[mod.id] = new THREE.MeshStandardMaterial({
      map: t, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide,
      roughness: 0.82, metalness: 0.05, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.22,
    });
  }
  return M.bannerCache[mod.id];
}

// Hanging banner facing +z; (x,y,z) is the rod position at the top.
export function banner(parent, M, tex, mod, { x = 0, y = 0, z = 0, w = 0.8, h = 1.7, ry = 0, rx = 0, rod = true } = {}) {
  const g = grp(parent, x, y, z, ry, rx);
  const mat = getBannerMat(M, tex, mod);
  const geo = new THREE.PlaneGeometry(w, h);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -h / 2 - 0.06, 0.035);
  mesh.castShadow = true;
  g.add(mesh);
  if (rod) {
    addMesh(g, new THREE.CylinderGeometry(0.04, 0.04, w + 0.42, 8), M.woodDark, 0, 0, 0.03, { rz: Math.PI / 2 });
    for (const s of [-1, 1]) addMesh(g, new THREE.SphereGeometry(0.065, 8, 6), M.gold, s * (w / 2 + 0.22), 0, 0.03);
  }
  return g;
}

// Arched wooden door with stone surround; origin at bottom-center of door, faces +z.
export function woodDoor(parent, M, {
  x = 0, y = 0, z = 0, w = 1.2, h = 2.1, ry = 0,
  arch = true, double = true, frameMat = M.stoneDark, trimMat = M.gold,
  doorMat = M.woodDark, glow = null,
} = {}) {
  const g = grp(parent, x, y, z, ry);
  // stone surround
  archMesh(g, frameMat, w + 0.56, h + 0.34, 0.2, 0, -0.02, 0.0);
  archMesh(g, trimMat, w + 0.32, h + 0.2, 0.2, 0, 0.02, 0.03);
  // recess (dark) then door
  archMesh(g, M.dark, w + 0.06, h + 0.08, 0.2, 0, 0.04, 0.05);
  archMesh(g, doorMat, w, h, 0.18, 0, 0.06, 0.075);
  const zF = 0.265;
  // plank seams
  const planks = Math.max(3, Math.round(w / 0.24));
  for (let i = 1; i < planks; i++) {
    const px = -w / 2 + (i / planks) * w;
    box(g, new THREE.MeshStandardMaterial({ color: 0x2a1b12, roughness: 0.9 }), 0.035, h - (arch ? w * 0.42 : 0.1), 0.025, px, (arch ? (w * 0.42) * 0.55 : 0) + 0.08, zF, { cast: false });
  }
  // iron bands + studs
  const bandMat = M.darkIron;
  const bandYs = arch ? [h * 0.28, h * 0.62] : [h * 0.3, h * 0.72];
  for (const by of bandYs) {
    const bw = arch && by > h - w * 0.42 ? w * 0.82 : w * 0.94;
    box(g, bandMat, bw, 0.085, 0.045, 0, by, zF + 0.005, { cast: false });
    const n = Math.max(3, Math.round(bw / 0.28));
    for (let i = 0; i < n; i++) {
      const sx = -bw / 2 + 0.1 + (i / Math.max(1, n - 1)) * (bw - 0.2);
      addMesh(g, new THREE.SphereGeometry(0.032, 6, 5), M.steel || M.iron, sx, by, zF + 0.03, { cast: false });
    }
  }
  // center seam + handles
  if (double) {
    box(g, M.dark, 0.04, h * 0.86, 0.035, 0, h * 0.45, zF + 0.002, { cast: false });
    for (const s of [-1, 1]) {
      addMesh(g, new THREE.TorusGeometry(0.075, 0.022, 6, 14), M.gold, s * 0.16, h * 0.44, zF + 0.05, { cast: false });
      addMesh(g, new THREE.CylinderGeometry(0.035, 0.035, 0.03, 8), trimMat, s * 0.16, h * 0.44 + 0.08, zF + 0.03, { rx: Math.PI / 2, cast: false });
    }
  } else {
    addMesh(g, new THREE.TorusGeometry(0.07, 0.02, 6, 14), M.gold, w * 0.24, h * 0.44, zF + 0.05, { cast: false });
  }
  // keystone gem
  if (arch) {
    addMesh(g, new THREE.OctahedronGeometry(0.11, 0), glow || M.crystal, 0, h + 0.18, 0.25, { cast: false, sx: 0.8, sy: 1.15, sz: 0.5 });
  }
  return g;
}

// Stone steps descending toward +z from yTop at zTop.
export function steps(parent, M, { x = 0, z = 0, yTop = 0.6, w = 3, count = 3, rise = 0.2, run = 0.34, mat = M.stoneLight, sideMat = null } = {}) {
  const g = grp(parent, x, 0, z);
  for (let i = 0; i < count; i++) {
    const sw = w - i * 0.12;
    box(g, mat, sw, rise, run + 0.06, 0, yTop - rise * (i + 0.5), run * (i + 0.5), {});
    if (sideMat) {
      for (const s of [-1, 1]) {
        box(g, sideMat, 0.32, rise * (i + 1.6) * 0.6, run + 0.08, s * (w / 2 + 0.12), yTop - rise * (i + 0.5) + rise * 0.25, run * (i + 0.5), {});
      }
    }
  }
  return g;
}

// Standing or hanging lantern post
export function lampPost(parent, M, tex, x, z, { y = 0, h = 2.5, cool = false, scale = 1 } = {}) {
  const g = grp(parent, x, y, z);
  g.scale.setScalar(scale);
  cyl(g, M.stoneDark, 0.16, 0.22, 0.24, 8, 0, 0.12, 0);
  cyl(g, M.darkIron, 0.04, 0.065, h, 8, 0, 0.24 + h / 2, 0);
  torus(g, M.gold, 0.11, 0.022, 0, 0.24 + h * 0.42, 0, { rx: Math.PI / 2 });
  box(g, M.darkIron, 0.5, 0.045, 0.045, 0.19, 0.24 + h - 0.08, 0);
  // scroll bracket
  torus(g, M.gold, 0.1, 0.022, 0.24, 0.24 + h - 0.2, 0, { arc: Math.PI * 1.2, rz: 0.5 });
  const lx = 0.4, ly = 0.24 + h - 0.38;
  const gm = cool ? M.windowCool : M.window;
  box(g, gm, 0.16, 0.22, 0.16, lx, ly, 0, { cast: false });
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    box(g, M.darkIron, 0.028, 0.25, 0.028, lx + dx * 0.082, ly, dz * 0.082, { cast: false });
  }
  cone(g, M.darkIron, 0.16, 0.13, 4, lx, ly + 0.185, 0, { ry: Math.PI / 4 });
  box(g, M.darkIron, 0.19, 0.03, 0.19, lx, ly - 0.125, 0, { cast: false });
  addMesh(g, new THREE.OctahedronGeometry(0.04, 0), M.gold, lx, ly + 0.27, 0, { cast: false });
  g.add(glowSprite(tex, cool ? 0x7fe9ff : 0xffc46b, 1.35, lx, ly, 0, 0.55));
  return g;
}

// Metal fire bowl with stylized flame glow; (x,y,z) = base on ground.
export function brazier(parent, M, tex, x, y, z, { cool = false, scale = 1 } = {}) {
  const g = grp(parent, x, y, z);
  g.scale.setScalar(scale);
  cyl(g, M.stoneDark, 0.26, 0.34, 0.2, 8, 0, 0.1, 0);
  cyl(g, M.darkIron, 0.07, 0.11, 0.62, 8, 0, 0.5, 0);
  torus(g, M.gold, 0.1, 0.03, 0, 0.82, 0, { rx: Math.PI / 2 });
  addMesh(g, new THREE.CylinderGeometry(0.42, 0.2, 0.3, 10), M.darkIron, 0, 1.02, 0, {});
  torus(g, M.brass, 0.42, 0.045, 0, 1.17, 0, { rx: Math.PI / 2 });
  const col = cool ? M.crystal : M.ember;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    addMesh(g, new THREE.OctahedronGeometry(0.1, 0), col, Math.cos(a) * 0.18, 1.19, Math.sin(a) * 0.18, { cast: false });
  }
  addMesh(g, new THREE.OctahedronGeometry(0.13, 0), col, 0, 1.25, 0, { cast: false, sy: 1.5 });
  g.add(glowSprite(tex, cool ? 0x7fe9ff : 0xffa64a, 1.9, 0, 1.32, 0, 0.7));
  return g;
}

// Stylized gear (XY plane, thickness along z)
export function gearMesh(M, r, teeth, thick, mat = M.brass, holeR = r * 0.26) {
  const shape = new THREE.Shape();
  const rRoot = r * 0.8, rTip = r;
  for (let i = 0; i < teeth; i++) {
    const step = TAU / teeth;
    const a0 = i * step;
    const pts = [
      [rRoot, a0], [rTip, a0 + step * 0.14], [rTip, a0 + step * 0.36], [rRoot, a0 + step * 0.5],
    ];
    for (let k = 0; k < pts.length; k++) {
      const [rr, aa] = pts[k];
      const px = Math.cos(aa) * rr, py = Math.sin(aa) * rr;
      if (i === 0 && k === 0) shape.moveTo(px, py); else shape.lineTo(px, py);
    }
  }
  shape.closePath();
  if (holeR > 0.01) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, holeR, 0, TAU, true);
    shape.holes.push(hole);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 4 });
  geo.translate(0, 0, -thick / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

export function barrel(parent, M, x, z, { y = 0, s = 1, ry = 0 } = {}) {
  const g = grp(parent, x, y, z, ry);
  g.scale.setScalar(s);
  addMesh(g, new THREE.CylinderGeometry(0.3, 0.3, 0.78, 12), M.wood, 0, 0.39, 0, {});
  addMesh(g, new THREE.CylinderGeometry(0.34, 0.34, 0.08, 12), M.woodDark, 0, 0.12, 0, {});
  addMesh(g, new THREE.CylinderGeometry(0.34, 0.34, 0.08, 12), M.woodDark, 0, 0.66, 0, {});
  for (const yy of [0.24, 0.54]) addMesh(g, new THREE.TorusGeometry(0.315, 0.025, 5, 14), M.darkIron, 0, yy, 0, { rx: Math.PI / 2 });
  addMesh(g, new THREE.CylinderGeometry(0.26, 0.26, 0.03, 12), M.woodDark, 0, 0.79, 0, {});
  return g;
}

export function crate(parent, M, x, z, { y = 0, s = 1, ry = 0 } = {}) {
  const g = grp(parent, x, y, z, ry);
  g.scale.setScalar(s);
  box(g, M.wood, 0.62, 0.62, 0.62, 0, 0.31, 0, {});
  for (const yy of [0.06, 0.56]) {
    box(g, M.woodDark, 0.68, 0.09, 0.68, 0, yy, 0, {});
  }
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    box(g, M.woodDark, 0.09, 0.64, 0.09, dx * 0.29, 0.31, dz * 0.29, {});
  }
  box(g, M.woodDark, 0.08, 0.86, 0.05, 0, 0.31, 0.31, { rz: Math.PI / 4, cast: false });
  return g;
}

export function pottedBush(parent, M, x, z, { y = 0, s = 1 } = {}) {
  const g = grp(parent, x, y, z);
  g.scale.setScalar(s);
  addMesh(g, new THREE.CylinderGeometry(0.26, 0.18, 0.34, 10), M.stoneDark, 0, 0.17, 0, {});
  addMesh(g, new THREE.TorusGeometry(0.26, 0.04, 6, 12), M.stone, 0, 0.34, 0, { rx: Math.PI / 2 });
  addMesh(g, new THREE.SphereGeometry(0.34, 10, 8), M.leaf, 0, 0.62, 0, {});
  addMesh(g, new THREE.SphereGeometry(0.24, 10, 8), M.leafLight, 0.16, 0.78, 0.06, {});
  addMesh(g, new THREE.SphereGeometry(0.2, 10, 8), M.leafDark, -0.18, 0.7, -0.08, {});
  const cols = [0xff8aa8, 0xffd166, 0xf7f2ea];
  for (let i = 0; i < 5; i++) {
    const m = (M.flowerMats && M.flowerMats[i % 3]) || new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.7 });
    addMesh(g, new THREE.SphereGeometry(0.055, 6, 5), m, Math.cos(i * 1.3) * 0.25, 0.66 + (i % 2) * 0.16, Math.sin(i * 1.3) * 0.25, { cast: false });
  }
  return g;
}
