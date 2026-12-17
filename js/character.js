import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { addMesh, clamp, damp, TAU, mergeStatic } from './utils.js';
import {
  loftGeo, shellGeo, clothTailGeo, tubeGeo, TORSO_RINGS,
  torsoPoint, torsoPatchGeo, torsoSpanGeo, torsoRibbonGeo, torsoArcPoints, hairLockGeo,
} from './character-kit.js';
import {
  makeEyeTexture, makeMouthTexture, headGeo, facePatchGeo, browGeo,
} from './character-face.js';

// ============================================================
//  黑衣剑士 —— 精细程序化角色
//  · 7 头身修长比例、雕塑化头型、贴图眼/嘴 + 立体眉、分层发束
//  · 立体剪裁风衣、翻领、立领、胸带、腰带、护肩、护腕、分片下摆、背负双剑
//  · 每个刚性部位内部按材质合批，兼顾细节与 draw call
// ============================================================
export function createHero() {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const skin = std({ color: 0xfce2cf, roughness: 0.62, emissive: 0x2a1611, emissiveIntensity: 0.22 });
  const skinShade = std({ color: 0xedc8b0, roughness: 0.68, emissive: 0x24120e, emissiveIntensity: 0.2 });
  const hair = std({ color: 0x283246, roughness: 0.46, metalness: 0.18, vertexColors: true, side: THREE.DoubleSide });
  const hairSheen = std({ color: 0x54698a, roughness: 0.36, metalness: 0.3, vertexColors: true, side: THREE.DoubleSide });
  const brow = std({ color: 0x131823, roughness: 0.6, metalness: 0.08, side: THREE.DoubleSide });
  const coat = std({ color: 0x1a1f2c, roughness: 0.58, metalness: 0.18 });
  const coatHi = std({ color: 0x2b3449, roughness: 0.46, metalness: 0.3, side: THREE.DoubleSide });
  const coatCloth = std({ color: 0x171b26, roughness: 0.8, metalness: 0.08, side: THREE.DoubleSide });
  const coatDeep = std({ color: 0x0f121a, roughness: 0.64, metalness: 0.18 });
  const shirt = std({ color: 0x0b0e15, roughness: 0.86, metalness: 0.05, side: THREE.DoubleSide });
  const lining = std({ color: 0x155c78, emissive: 0x0d4a66, emissiveIntensity: 0.42, roughness: 0.66, side: THREE.DoubleSide });
  const pants = std({ color: 0x1b202c, roughness: 0.82 });
  const leather = std({ color: 0x2c2522, roughness: 0.7, metalness: 0.06 });
  const leatherHi = std({ color: 0x544337, roughness: 0.62, metalness: 0.08 });
  const leatherDark = std({ color: 0x1c1816, roughness: 0.76 });
  const steel = std({ color: 0xb8c2d3, roughness: 0.26, metalness: 0.9 });
  const darkSteel = std({ color: 0x2e3646, roughness: 0.3, metalness: 0.86 });
  const brass = std({ color: 0xcaa04f, roughness: 0.32, metalness: 0.84 });
  const cyan = std({ color: 0x9df4ff, emissive: 0x3cd8ff, emissiveIntensity: 2.3, roughness: 0.25, metalness: 0.2 });
  const cyanSoft = std({ color: 0x7fe6ff, emissive: 0x2ab7e6, emissiveIntensity: 1.3, roughness: 0.38 });
  const boot = std({ color: 0x141925, roughness: 0.5, metalness: 0.24 });
  const sole = std({ color: 0x0a0c11, roughness: 0.9 });
  const scabA = std({ color: 0x1a1e29, roughness: 0.32, metalness: 0.82 });
  const scabB = std({ color: 0x1f4f66, roughness: 0.34, metalness: 0.7 });
  const eyeMat = new THREE.MeshBasicMaterial({ map: makeEyeTexture(), transparent: true, depthWrite: false, toneMapped: false });
  const mouthMat = new THREE.MeshBasicMaterial({ map: makeMouthTexture(), transparent: true, depthWrite: false, toneMapped: false });

  const add = (p, geo, mat, x = 0, y = 0, z = 0, o = {}) => addMesh(p, geo, mat, x, y, z, { cast: true, receive: true, ...o });
  const rbox = (p, mat, w, h, d, seg, rad, x = 0, y = 0, z = 0, o = {}) =>
    add(p, new RoundedBoxGeometry(w, h, d, seg, Math.min(rad, Math.min(w, h, d) * 0.47)), mat, x, y, z, o);

  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  // ---- ground targeting ring ----
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x8ff4ff, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.565, 48), ringMat);
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.045; root.add(ring);
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.705, 4, 1, Math.PI / 4), ringMat);
  ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.045; root.add(ring2);

  const HIP_Y = 0.995, THIGH_L = 0.445, SHIN_L = 0.435;
  const HIP_X = 0.096;

  // ============================================================
  //  LEGS + BOOTS
  // ============================================================
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * HIP_X, HIP_Y, 0);
    rig.add(hip);
    // thigh
    add(hip, loftGeo([
      [0.035, 0.080, 0.088], [0.0, 0.085, 0.093], [-0.09, 0.086, 0.094],
      [-0.22, 0.077, 0.084], [-0.35, 0.064, 0.07], [-0.445, 0.057, 0.063],
    ], 14), pants);
    // subtle side seam
    add(hip, tubeGeo([[side * 0.085, 0.0, 0.01], [side * 0.082, -0.2, 0.02], [side * 0.06, -0.43, 0.012]], 0.0042, 5, 12), coatDeep, 0, 0, 0, { cast: false });
    if (side === 1) {
      // thigh strap + buckle
      const strap = add(hip, shellGeo(0.09, 0.092, 0.036, 0, TAU, 0.012, 20), leather, 0, -0.245, 0, { cast: false });
      strap.scale.z = 1.05;
      rbox(hip, steel, 0.036, 0.04, 0.022, 2, 0.008, 0.083, -0.245, 0.036, { cast: false, ry: 0.5 });
      rbox(hip, leatherHi, 0.026, 0.028, 0.018, 2, 0.006, 0.089, -0.245, 0.056, { cast: false, ry: 0.5 });
    }
    mergeStatic(hip);

    const knee = new THREE.Group();
    knee.position.set(0, -THIGH_L, 0);
    hip.add(knee);
    add(knee, new THREE.SphereGeometry(0.062, 14, 10), pants, 0, 0.005, 0.006, { sx: 0.95, sy: 1.0, sz: 0.96 });
    // knee guard: curved plate with steel lip and cyan slit
    add(knee, shellGeo(0.068, 0.06, 0.095, Math.PI / 2 - 1.05, 2.1, 0.015, 8), darkSteel, 0, 0.008, 0.008);
    add(knee, shellGeo(0.071, 0.068, 0.022, Math.PI / 2 - 0.9, 1.8, 0.012, 6), steel, 0, 0.062, 0.008, { cast: false });
    rbox(knee, cyanSoft, 0.034, 0.011, 0.016, 2, 0.004, 0, 0.012, 0.074, { cast: false });
    // knee-high boot shaft (belongs to the shin / knee segment)
    add(knee, loftGeo([
      [-0.002, 0.07, 0.076], [-0.03, 0.074, 0.08], [-0.12, 0.073, 0.084],
      [-0.26, 0.057, 0.065], [-0.39, 0.05, 0.057], [-0.43, 0.054, 0.061],
    ], 14), boot);
    // folded leather cuff
    const cuff = add(knee, shellGeo(0.079, 0.076, 0.052, 0, TAU, 0.016, 20), leatherHi, 0, -0.048, 0);
    cuff.scale.z = 1.08;
    const cuffTrim = add(knee, shellGeo(0.083, 0.083, 0.012, 0, TAU, 0.012, 20), steel, 0, -0.023, 0, { cast: false });
    cuffTrim.scale.z = 1.08;
    // curved shin armor
    add(knee, shellGeo(0.083, 0.063, 0.235, Math.PI / 2 - 1.02, 2.04, 0.015, 8), darkSteel, 0, -0.205, 0.006);
    // steel ridge + cyan inlay
    add(knee, tubeGeo([[0, -0.09, 0.084], [0, -0.2, 0.084], [0, -0.32, 0.072]], 0.0075, 5, 12), steel, 0, 0, 0, { cast: false });
    rbox(knee, cyanSoft, 0.032, 0.011, 0.012, 2, 0.004, 0, -0.105, 0.089, { cast: false });
    rbox(knee, cyanSoft, 0.011, 0.06, 0.012, 2, 0.004, 0, -0.2, 0.09, { cast: false });
    // ankle buckles
    rbox(knee, steel, 0.028, 0.036, 0.026, 2, 0.008, side * 0.075, -0.345, 0.01, { cast: false });
    mergeStatic(knee);

    const foot = new THREE.Group();
    foot.position.set(0, -SHIN_L, 0);
    knee.add(foot);
    // --- boot foot ---
    rbox(foot, boot, 0.106, 0.105, 0.145, 3, 0.04, 0, -0.046, 0.015);
    rbox(foot, boot, 0.112, 0.082, 0.19, 3, 0.036, 0, -0.068, 0.105);
    rbox(foot, sole, 0.122, 0.03, 0.31, 2, 0.012, 0, -0.1, 0.065);
    rbox(foot, sole, 0.104, 0.036, 0.085, 2, 0.01, 0, -0.094, -0.052);
    // steel toe cap
    rbox(foot, darkSteel, 0.108, 0.062, 0.078, 3, 0.026, 0, -0.058, 0.18);
    rbox(foot, steel, 0.092, 0.016, 0.02, 2, 0.006, 0, -0.04, 0.209, { cast: false });
    // instep strap + buckle
    rbox(foot, leatherHi, 0.118, 0.026, 0.06, 2, 0.012, 0, -0.018, 0.06);
    rbox(foot, steel, 0.026, 0.032, 0.026, 2, 0.008, side * 0.06, -0.016, 0.06, { cast: false });
    // heel accent
    rbox(foot, cyanSoft, 0.036, 0.01, 0.012, 2, 0.004, 0, -0.03, -0.06, { cast: false });
    mergeStatic(foot);
    return { hip, knee, foot };
  }
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // ============================================================
  //  PELVIS / BELT / POUCH (static on rig)
  // ============================================================
  const waistG = new THREE.Group();
  add(waistG, loftGeo([
    [1.205, 0.128, 0.094], [1.16, 0.137, 0.099], [1.085, 0.153, 0.108],
    [1.0, 0.159, 0.112], [0.94, 0.15, 0.107], [0.9, 0.105, 0.083],
  ], 20), pants);
  // belt band
  const belt = add(waistG, shellGeo(0.155, 0.16, 0.074, 0, TAU, 0.024, 30), leather, 0, 1.166, 0, { cast: false });
  belt.scale.z = 0.725;
  // belt loops
  for (const ang of [-0.62, 0.62, 2.35, -2.35]) {
    const p = torsoPoint(0.02, ang, 0);
    rbox(waistG, coatDeep, 0.034, 0.095, 0.024, 2, 0.008, p.x * 1.07, 1.166, p.z * 1.14 + 0.004, { cast: false, ry: ang });
  }
  // buckle: rotated rounded square + gem
  const bk = new THREE.Group(); bk.position.set(0, 1.166, 0.123); bk.rotation.z = Math.PI / 4; waistG.add(bk);
  rbox(bk, steel, 0.086, 0.086, 0.026, 2, 0.01, 0, 0, 0);
  rbox(bk, coatDeep, 0.058, 0.058, 0.02, 2, 0.006, 0, 0, 0.012, { cast: false });
  add(waistG, new THREE.OctahedronGeometry(0.03, 0), cyan, 0, 1.166, 0.146, { cast: false, sx: 0.82, sy: 1.15, sz: 0.5 });
  // side pouch (left hip)
  const pouch = new THREE.Group(); pouch.position.set(-0.174, 1.07, 0.032); pouch.rotation.y = -0.42; waistG.add(pouch);
  rbox(pouch, leatherHi, 0.09, 0.125, 0.075, 3, 0.026, 0, 0, 0);
  rbox(pouch, leather, 0.096, 0.052, 0.08, 2, 0.022, 0, 0.044, 0.002);
  add(pouch, new THREE.SphereGeometry(0.018, 8, 6), steel, 0, 0.018, 0.044, { cast: false, sz: 0.65 });
  rbox(pouch, leather, 0.032, 0.115, 0.022, 2, 0.008, 0.012, 0.085, 0.004, { cast: false, rz: -0.12 });
  // hanging belt tail + D-ring (right hip)
  rbox(waistG, leatherHi, 0.042, 0.25, 0.018, 2, 0.006, 0.142, 0.99, 0.078, { cast: false, rz: -0.06, rx: 0.08 });
  rbox(waistG, steel, 0.046, 0.028, 0.024, 2, 0.006, 0.15, 0.862, 0.09, { cast: false, rz: -0.06, rx: 0.08 });
  add(waistG, new THREE.TorusGeometry(0.03, 0.0085, 6, 14), steel, 0.178, 1.045, 0.058, { cast: false, ry: 1.05 });
  add(waistG, new THREE.TorusGeometry(0.023, 0.0075, 6, 12), steel, 0.19, 1.008, 0.052, { cast: false, ry: 1.05 });
  mergeStatic(waistG);
  rig.add(waistG);

  // ============================================================
  //  COAT TAILS (each a pivot on the rig, animated)
  // ============================================================
  function makeTail({ x, y, z, wTop, wBot, h, point, bulge, fold, wrap, seam = 0, rz = 0, ry = 0, liningOn = false, trimSide = -1 }) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    pivot.rotation.z = rz; pivot.rotation.y = ry;
    rig.add(pivot);
    add(pivot, clothTailGeo({ wTop, wBot, h, point, bulge, fold, wrap, seam }), coatCloth, 0, 0, 0);
    // hem piping
    const hemPts = [];
    for (let i = 0; i <= 10; i++) {
      const u = (i / 10) * 2 - 1, au = Math.abs(u);
      const xh = u * (wBot / 2);
      const yh = -h - point * Math.pow(1 - au, 1.25) + 0.02;
      const zh = bulge * Math.sin(Math.PI * 0.86) * (0.35 + 0.65 * (1 - au * 0.65))
        + fold * Math.sin(u * Math.PI * 2.2 + 2.4) * (0.3 + 0.7 * au)
        + wrap * (u * u - 0.33) + seam * Math.pow(au, 1.6);
      hemPts.push([xh, yh, zh + trimSide * 0.007]);
    }
    add(pivot, tubeGeo(hemPts, 0.011, 5, 28), steel, 0, 0, 0, { cast: false });
    // side piping
    for (const u of [-1, 1]) {
      const pts = [];
      for (let j = 0; j <= 8; j++) {
        const v = j / 8;
        const halfW = (wTop / 2) + ((wBot / 2) - (wTop / 2)) * Math.pow(v, 0.92);
        const xh = u * halfW, au = 1;
        const yh = -v * h - point * v * v * Math.pow(1 - au, 1.25);
        const zh = bulge * Math.sin(Math.PI * v * 0.86) * (0.35 + 0.65 * (1 - au * 0.65))
          + fold * Math.sin(u * Math.PI * 2.2 + v * 2.4) * v * (0.3 + 0.7 * au)
          + wrap * (u * u - 0.33) * (0.35 + 0.65 * v) + seam * Math.pow(au, 1.6) * v;
        pts.push([xh, yh, zh + trimSide * 0.005]);
      }
      add(pivot, tubeGeo(pts, 0.0055, 4, 18), coatDeep, 0, 0, 0, { cast: false });
    }
    if (liningOn) {
      const inner = clothTailGeo({ wTop: wTop * 0.66, wBot: wBot * 0.66, h: h * 0.8, point: point * 0.6, bulge: bulge * 0.8, fold: fold * 0.7, wrap, segX: 4, segY: 6 });
      add(pivot, inner, lining, 0, -0.05, -trimSide * 0.02, { cast: false });
    }
    mergeStatic(pivot);
    return pivot;
  }
  const tailBackL = makeTail({ x: -0.085, y: 1.15, z: -0.108, wTop: 0.158, wBot: 0.215, h: 0.57, point: 0.08, bulge: 0.055, fold: 0.02, wrap: 0.016, seam: 0.018, rz: -0.04, liningOn: true, trimSide: -1 });
  const tailBackR = makeTail({ x: 0.085, y: 1.15, z: -0.108, wTop: 0.158, wBot: 0.215, h: 0.57, point: 0.08, bulge: 0.055, fold: 0.02, wrap: 0.016, seam: 0.018, rz: 0.04, liningOn: true, trimSide: -1 });
  const tailFrontL = makeTail({ x: -0.13, y: 1.145, z: 0.088, wTop: 0.112, wBot: 0.155, h: 0.4, point: 0.06, bulge: 0.032, fold: 0.012, wrap: -0.022, rz: -0.065, liningOn: true, trimSide: 1 });
  const tailFrontR = makeTail({ x: 0.13, y: 1.145, z: 0.088, wTop: 0.112, wBot: 0.155, h: 0.4, point: 0.06, bulge: 0.032, fold: 0.012, wrap: -0.022, rz: 0.065, liningOn: true, trimSide: 1 });
  const sideL = makeTail({ x: -0.16, y: 1.14, z: -0.02, wTop: 0.082, wBot: 0.125, h: 0.45, point: 0.055, bulge: 0.028, fold: 0.016, wrap: 0, rz: -0.07, ry: -1.45, trimSide: 1 });
  const sideR = makeTail({ x: 0.16, y: 1.14, z: -0.02, wTop: 0.082, wBot: 0.125, h: 0.45, point: 0.055, bulge: 0.028, fold: 0.016, wrap: 0, rz: 0.07, ry: 1.45, trimSide: 1 });

  // ============================================================
  //  TORSO / COAT
  // ============================================================
  const torso = new THREE.Group();
  torso.position.set(0, 1.16, 0);
  // tailored coat body
  add(torso, loftGeo(TORSO_RINGS, 24, { capTop: false }), coat);
  // inner shirt V panel
  add(torso, torsoPatchGeo({ y0: 0.245, y1: 0.525, halfAng: (t) => 0.045 + 0.4 * Math.pow(t, 0.82), rows: 10, cols: 8, off: 0.006 }), shirt, 0, 0, 0, { cast: false });
  // lapels — tailored bands that conform to the chest surface
  for (const side of [-1, 1]) {
    const innerAng = (t) => 0.04 + 0.3 * Math.pow(t, 0.85);
    const widthAng = (t) => 0.042 + 0.33 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.9)), 1.15) + 0.04 * t;
    const range = (t) => {
      const a = innerAng(t), b = a + widthAng(t);
      return side > 0 ? [a, b] : [-b, -a];
    };
    add(torso, torsoSpanGeo({ y0: 0.245, y1: 0.528, angRange: range, rows: 14, cols: 5, off: 0.011 }), coatHi, 0, 0, 0, { cast: false });
    // outer edge piping (steel) + inner edge piping
    const outerPts = [], innerPts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14, y = 0.245 + 0.283 * t;
      outerPts.push(torsoPoint(y, range(t)[1], 0.0145));
      innerPts.push(torsoPoint(y, range(t)[0], 0.0135));
    }
    add(torso, tubeGeo(outerPts, 0.0058, 5, 34), steel, 0, 0, 0, { cast: false });
    add(torso, tubeGeo(innerPts, 0.0042, 4, 30), coatDeep, 0, 0, 0, { cast: false });
    // lapel notch accent near the top
    const tn = 0.78, yn = 0.245 + 0.283 * tn;
    const na = range(tn);
    const pA = torsoPoint(yn, na[0] + (na[1] - na[0]) * 0.35, 0.015);
    const pB = torsoPoint(yn - 0.012, na[1], 0.015);
    add(torso, tubeGeo([pA, pB], 0.0048, 4, 6), steel, 0, 0, 0, { cast: false });
  }
  // sternum brooch closing the lapels
  rbox(torso, steel, 0.066, 0.066, 0.026, 2, 0.01, 0, 0.256, 0.145, { rz: Math.PI / 4 });
  rbox(torso, coatDeep, 0.042, 0.042, 0.022, 2, 0.007, 0, 0.256, 0.158, { rz: Math.PI / 4, cast: false });
  add(torso, new THREE.OctahedronGeometry(0.03, 0), cyan, 0, 0.256, 0.172, { cast: false, sx: 0.82, sy: 1.12, sz: 0.42 });
  // diagonal leather harness across the chest
  add(torso, torsoRibbonGeo([[0.508, -0.5], [0.41, -0.17], [0.3, 0.1], [0.12, 0.45]], 0.05, 0.027, 20), leatherHi);
  // harness fittings
  {
    const p1 = torsoPoint(0.355, 0.0, 0.036);
    rbox(torso, steel, 0.058, 0.058, 0.022, 2, 0.01, p1.x, p1.y, p1.z, { rz: Math.PI / 4, cast: false });
    rbox(torso, coatDeep, 0.034, 0.034, 0.018, 2, 0.006, p1.x, p1.y, p1.z + 0.011, { rz: Math.PI / 4, cast: false });
    for (const [yy, aa] of [[0.455, -0.34], [0.27, 0.16], [0.185, 0.32]]) {
      const sp = torsoPoint(yy, aa, 0.034);
      add(torso, new THREE.SphereGeometry(0.014, 8, 6), steel, sp.x, sp.y, sp.z, { cast: false, sz: 0.65 });
    }
  }
  // tailored seams: waist line + side seams
  add(torso, tubeGeo(torsoArcPoints(0.252, -1.18, 1.18, 0.009, 18), 0.0068, 5, 34), steel, 0, 0, 0, { cast: false });
  for (const side of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const y = 0.52 - (i / 8) * 0.49;
      pts.push(torsoPoint(y, side * 1.32, 0.007));
    }
    add(torso, tubeGeo(pts, 0.0048, 4, 24), coatDeep, 0, 0, 0, { cast: false });
  }
  // back half-belt, seams, harness
  add(torso, torsoRibbonGeo([[0.145, Math.PI - 0.62], [0.166, Math.PI - 0.28], [0.166, Math.PI + 0.28], [0.145, Math.PI + 0.62]], 0.056, 0.013, 16), leather);
  rbox(torso, steel, 0.072, 0.056, 0.024, 2, 0.01, 0, 0.166, -0.128);
  rbox(torso, coatDeep, 0.046, 0.034, 0.018, 2, 0.006, 0, 0.166, -0.141, { cast: false });
  add(torso, tubeGeo(torsoArcPoints(0.43, Math.PI - 0.72, Math.PI + 0.72, 0.009, 16), 0.0065, 5, 30), steel, 0, 0, 0, { cast: false });
  add(torso, tubeGeo(torsoArcPoints(0.31, Math.PI - 1.0, Math.PI + 1.0, 0.008, 18), 0.0048, 4, 30), coatDeep, 0, 0, 0, { cast: false });
  add(torso, torsoRibbonGeo([[0.50, Math.PI + 0.48], [0.35, Math.PI + 0.06], [0.15, Math.PI - 0.44]], 0.046, 0.015, 18), leatherHi);
  add(torso, new THREE.TorusGeometry(0.048, 0.013, 6, 16), steel, 0, 0.335, -0.15, { cast: false, rz: 0.65 });
  // high open collar (outer coat + inner teal lining + steel piping)
  {
    const cTop = 0.1, cBot = 0.123, cH = 0.1, gap = 0.78, cY = 0.544, cZ = -0.004;
    const outer = add(torso, shellGeo(cTop, cBot, cH, Math.PI / 2 + gap, TAU - gap * 2, 0.019, 24), coatHi, 0, cY, cZ);
    outer.scale.z = 0.9;
    const inner = add(torso, shellGeo(cTop - 0.006, cBot - 0.007, cH - 0.008, Math.PI / 2 + gap + 0.025, TAU - gap * 2 - 0.05, 0.012, 24), lining, 0, cY - 0.002, cZ, { cast: false });
    inner.scale.z = 0.88;
    const rim = [];
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI / 2 + gap + ((TAU - gap * 2) * i) / 24;
      rim.push([Math.cos(a) * (cTop + 0.004), cY + cH / 2 + 0.002, cZ + Math.sin(a) * (cTop + 0.004) * 0.9]);
    }
    add(torso, tubeGeo(rim, 0.0055, 5, 40), steel, 0, 0, 0, { cast: false });
    // collar front edge piping
    for (const a of [Math.PI / 2 + gap, Math.PI / 2 - gap]) {
      const pts = [];
      for (let i = 0; i <= 4; i++) {
        const r = cTop + (cBot - cTop) * (i / 4) + 0.004;
        const y = cY + cH / 2 - (cH * i) / 4;
        pts.push([Math.cos(a) * r, y, cZ + Math.sin(a) * r * 0.9]);
      }
      add(torso, tubeGeo(pts, 0.0055, 5, 8), steel, 0, 0, 0, { cast: false });
    }
  }
  // neck (static relative to torso), head group added later
  add(torso, loftGeo([
    [0.755, 0.04, 0.041], [0.68, 0.042, 0.043], [0.58, 0.048, 0.046], [0.51, 0.058, 0.054],
  ], 14), skinShade);
  mergeStatic(torso);
  rig.add(torso);

  // ============================================================
  //  HEAD / FACE / HAIR
  // ============================================================
  const head = new THREE.Group();
  head.position.set(0, 0.755, 0.018);
  torso.add(head);
  const hairBase = std({ color: 0x1c2333, roughness: 0.52, metalness: 0.14, side: THREE.DoubleSide });
  const earInner = std({ color: 0xd9ab92, roughness: 0.74 });

  // sculpted skull / face
  add(head, headGeo(), skin);
  // ears
  for (const s of [-1, 1]) {
    add(head, new THREE.SphereGeometry(0.036, 14, 12), skinShade, s * 0.131, -0.004, -0.01, { sx: 0.34, sy: 0.92, sz: 0.6, ry: s * 0.28 });
    add(head, new THREE.SphereGeometry(0.021, 10, 8), earInner, s * 0.136, -0.003, -0.003, { sx: 0.28, sy: 0.75, sz: 0.45, cast: false });
  }
  // small anime nose tip
  add(head, new THREE.SphereGeometry(0.0095, 10, 8), skin, 0, -0.036, 0.145, { sx: 0.74, sy: 1.0, sz: 0.85, cast: false });

  // eyes (textured curved patches; not merged so they can blink)
  const eyeCfg = { dAz: 0.262, dEl: 0.292, offset: 0.0036, cols: 8, rows: 8 };
  const eyeR = facePatchGeo({ az: 0.415, el: 0.032, ...eyeCfg, side: 1 });
  const eyeRMesh = add(head, eyeR.geo, eyeMat, eyeR.center.x, eyeR.center.y, eyeR.center.z, { cast: false, receive: false, renderOrder: 4 });
  eyeRMesh.userData.noMerge = true;
  const eyeL = facePatchGeo({ az: -0.415, el: 0.032, ...eyeCfg, side: -1 });
  const eyeLMesh = add(head, eyeL.geo, eyeMat, eyeL.center.x, eyeL.center.y, eyeL.center.z, { cast: false, receive: false, renderOrder: 4 });
  eyeLMesh.userData.noMerge = true;
  // mouth
  const mouth = facePatchGeo({ az: 0, el: -0.5, dAz: 0.18, dEl: 0.08, side: 1, offset: 0.0036, cols: 6, rows: 6 });
  const mouthMesh = add(head, mouth.geo, mouthMat, mouth.center.x, mouth.center.y, mouth.center.z, { cast: false, receive: false, renderOrder: 4 });
  mouthMesh.userData.noMerge = true;
  // eyebrows
  for (const s of [-1, 1]) add(head, browGeo(s), brow, 0, 0, 0, { cast: false, receive: false });
  mergeStatic(head);

  // hair volume + locks
  const hairRoot = new THREE.Group();
  head.add(hairRoot);
  {
    add(hairRoot, new THREE.SphereGeometry(1, 40, 24, 0, TAU, 0, Math.PI * 0.58), hairBase, 0, 0.035, -0.03, { rx: -0.72, sx: 0.149, sy: 0.2, sz: 0.16 });
    add(hairRoot, new THREE.SphereGeometry(1, 28, 20), hairBase, 0, 0.01, -0.052, { sx: 0.138, sy: 0.158, sz: 0.118 });
    for (const s of [-1, 1]) {
      add(hairRoot, new THREE.SphereGeometry(1, 20, 16), hairBase, s * 0.1, 0.022, -0.05, { sx: 0.048, sy: 0.11, sz: 0.1 });
    }
    add(hairRoot, new THREE.SphereGeometry(1, 24, 16), hairBase, 0, 0.092, -0.028, { sx: 0.14, sy: 0.095, sz: 0.145 });
  }
  const lock = (pts, opts = {}) => {
    const { mat = hair, ...rest } = opts;
    add(hairRoot, hairLockGeo(pts, { center: [0, 0.03, -0.015], ...rest }), mat);
  };
  // fringe — parted, sweeping across the forehead to both temples
  lock([[0.012, 0.178, 0.04], [0.048, 0.168, 0.104], [0.086, 0.14, 0.146], [0.116, 0.094, 0.16], [0.134, 0.046, 0.152], [0.142, 0.0, 0.13]], { width: 0.06, thickness: 0.027, power: 0.72 });
  lock([[-0.012, 0.18, 0.045], [-0.048, 0.17, 0.108], [-0.086, 0.144, 0.148], [-0.114, 0.102, 0.16], [-0.132, 0.054, 0.152], [-0.142, 0.012, 0.13]], { width: 0.058, thickness: 0.027, power: 0.72 });
  // forehead-framing bang sheets that hang down to the brow line
  lock([[0.03, 0.152, 0.085], [0.046, 0.132, 0.13], [0.06, 0.106, 0.154], [0.072, 0.078, 0.163]], { width: 0.056, thickness: 0.024, power: 0.5, bulge: 0.94 });
  lock([[-0.026, 0.153, 0.086], [-0.042, 0.133, 0.131], [-0.055, 0.107, 0.154], [-0.064, 0.08, 0.162]], { width: 0.054, thickness: 0.024, power: 0.5, bulge: 0.94 });
  lock([[0.004, 0.155, 0.09], [0.01, 0.128, 0.135], [0.016, 0.098, 0.156], [0.02, 0.068, 0.162]], { width: 0.036, thickness: 0.019, power: 0.48, bulge: 0.95 });
  lock([[0.066, 0.15, 0.08], [0.088, 0.13, 0.122], [0.108, 0.102, 0.148], [0.12, 0.072, 0.158]], { width: 0.044, thickness: 0.021, power: 0.52, bulge: 0.92 });
  lock([[-0.062, 0.151, 0.08], [-0.083, 0.131, 0.122], [-0.1, 0.104, 0.148], [-0.11, 0.076, 0.158]], { width: 0.042, thickness: 0.021, power: 0.52, bulge: 0.92 });
  // curtain bangs falling over the forehead toward the brows
  lock([[0.028, 0.176, 0.05], [0.05, 0.158, 0.112], [0.068, 0.132, 0.15], [0.08, 0.104, 0.162], [0.086, 0.08, 0.158]], { width: 0.05, thickness: 0.024, power: 0.7 });
  lock([[-0.02, 0.178, 0.052], [-0.042, 0.16, 0.114], [-0.058, 0.135, 0.15], [-0.068, 0.108, 0.162], [-0.072, 0.084, 0.158]], { width: 0.048, thickness: 0.023, power: 0.7 });
  lock([[0.006, 0.18, 0.052], [0.012, 0.16, 0.115], [0.018, 0.135, 0.15], [0.022, 0.11, 0.162], [0.026, 0.086, 0.16]], { width: 0.034, thickness: 0.019, power: 0.68 });
  lock([[-0.045, 0.174, 0.05], [-0.072, 0.154, 0.11], [-0.092, 0.126, 0.148], [-0.104, 0.096, 0.16], [-0.108, 0.072, 0.156]], { width: 0.042, thickness: 0.021, power: 0.7 });
  lock([[0.064, 0.172, 0.046], [0.096, 0.148, 0.108], [0.116, 0.118, 0.146], [0.128, 0.088, 0.158], [0.132, 0.064, 0.152]], { width: 0.04, thickness: 0.02, power: 0.7 });
  lock([[0.014, 0.174, 0.055], [0.024, 0.154, 0.12], [0.03, 0.112, 0.154], [0.036, 0.072, 0.163], [0.042, 0.048, 0.158]], { width: 0.036, thickness: 0.02 });
  lock([[-0.024, 0.174, 0.058], [-0.046, 0.152, 0.122], [-0.06, 0.116, 0.152], [-0.062, 0.086, 0.16]], { width: 0.034, thickness: 0.018 });
  lock([[0.058, 0.17, 0.045], [0.092, 0.152, 0.108], [0.122, 0.116, 0.146], [0.14, 0.074, 0.152]], { width: 0.046, thickness: 0.022 });
  lock([[-0.06, 0.17, 0.045], [-0.094, 0.152, 0.108], [-0.122, 0.118, 0.146], [-0.138, 0.078, 0.152]], { width: 0.044, thickness: 0.022 });
  lock([[0.022, 0.176, 0.048], [0.056, 0.162, 0.108], [0.09, 0.132, 0.144], [0.116, 0.094, 0.156]], { width: 0.02, thickness: 0.011, mat: hairSheen });
  lock([[-0.03, 0.176, 0.05], [-0.064, 0.162, 0.11], [-0.098, 0.134, 0.146], [-0.12, 0.098, 0.154]], { width: 0.018, thickness: 0.011, mat: hairSheen });
  // temple locks framing the face
  lock([[-0.098, 0.132, 0.045], [-0.134, 0.092, 0.1], [-0.152, 0.032, 0.115], [-0.156, -0.03, 0.106], [-0.142, -0.086, 0.092]], { width: 0.052, thickness: 0.024 });
  lock([[0.098, 0.132, 0.045], [0.134, 0.092, 0.1], [0.152, 0.032, 0.115], [0.156, -0.03, 0.106], [0.142, -0.086, 0.092]], { width: 0.05, thickness: 0.023 });
  for (const s of [-1, 1]) {
    lock([[s * 0.124, 0.09, 0.012], [s * 0.148, 0.04, 0.044], [s * 0.152, -0.014, 0.048], [s * 0.142, -0.064, 0.04]], { width: 0.036, thickness: 0.018 });
  }
  // crown layers sweeping backward
  lock([[-0.07, 0.175, -0.02], [-0.015, 0.202, 0.028], [0.05, 0.2, 0.058], [0.104, 0.176, 0.068], [0.14, 0.142, 0.058]], { width: 0.068, thickness: 0.028 });
  lock([[-0.088, 0.158, -0.062], [-0.028, 0.194, -0.022], [0.042, 0.197, 0.008], [0.1, 0.177, 0.02], [0.136, 0.144, 0.016]], { width: 0.064, thickness: 0.027 });
  lock([[0.048, 0.184, -0.07], [0.092, 0.17, -0.028], [0.126, 0.142, 0.012], [0.144, 0.106, 0.042]], { width: 0.048, thickness: 0.023 });
  lock([[-0.052, 0.184, -0.072], [-0.09, 0.168, -0.03], [-0.122, 0.136, 0.01], [-0.138, 0.102, 0.038]], { width: 0.046, thickness: 0.023 });
  // single subtle crown flick
  lock([[0.002, 0.19, -0.025], [0.01, 0.22, 0.002], [0.03, 0.232, 0.032], [0.052, 0.22, 0.06]], { width: 0.028, thickness: 0.015, power: 0.66 });
  // layered back hair to the nape (pushed outside the base volume for a feathery silhouette)
  lock([[0, 0.158, -0.1], [0.004, 0.095, -0.165], [0.008, 0.025, -0.2], [0.01, -0.045, -0.198], [0.006, -0.11, -0.16]], { width: 0.076, thickness: 0.032 });
  for (const s of [-1, 1]) {
    lock([[s * 0.05, 0.155, -0.095], [s * 0.066, 0.09, -0.16], [s * 0.072, 0.018, -0.198], [s * 0.08, -0.05, -0.192], [s * 0.09, -0.112, -0.152]], { width: 0.07, thickness: 0.03 });
    lock([[s * 0.098, 0.122, -0.068], [s * 0.122, 0.065, -0.128], [s * 0.132, -0.002, -0.172], [s * 0.13, -0.068, -0.172], [s * 0.112, -0.122, -0.136]], { width: 0.062, thickness: 0.028 });
    lock([[s * 0.022, 0.168, -0.075], [s * 0.056, 0.13, -0.142], [s * 0.082, 0.078, -0.192], [s * 0.104, 0.026, -0.204], [s * 0.118, -0.022, -0.186]], { width: 0.056, thickness: 0.026 });
    lock([[s * 0.078, 0.15, -0.055], [s * 0.104, 0.1, -0.108], [s * 0.112, 0.04, -0.155], [s * 0.108, -0.012, -0.17]], { width: 0.05, thickness: 0.023 });
    lock([[s * 0.032, 0.005, -0.166], [s * 0.046, -0.045, -0.18], [s * 0.054, -0.095, -0.166], [s * 0.048, -0.134, -0.134]], { width: 0.04, thickness: 0.02 });
    // side locks behind the ears
    lock([[s * 0.124, 0.105, -0.01], [s * 0.148, 0.06, -0.025], [s * 0.154, 0.005, -0.04], [s * 0.148, -0.05, -0.052], [s * 0.132, -0.09, -0.06]], { width: 0.046, thickness: 0.023 });
    lock([[s * 0.118, 0.08, -0.06], [s * 0.146, 0.035, -0.095], [s * 0.16, -0.02, -0.114], [s * 0.156, -0.072, -0.106]], { width: 0.046, thickness: 0.022 });
  }
  // sheen strands
  lock([[-0.06, 0.186, -0.02], [0.0, 0.208, 0.025], [0.064, 0.201, 0.05], [0.11, 0.178, 0.058]], { width: 0.02, thickness: 0.011, mat: hairSheen });
  lock([[-0.05, 0.155, -0.11], [-0.064, 0.09, -0.172], [-0.07, 0.022, -0.207], [-0.066, -0.04, -0.202]], { width: 0.021, thickness: 0.011, mat: hairSheen });
  lock([[0.046, 0.155, -0.105], [0.06, 0.09, -0.17], [0.066, 0.022, -0.204], [0.07, -0.04, -0.2]], { width: 0.019, thickness: 0.011, mat: hairSheen });
  lock([[-0.098, 0.15, -0.005], [-0.136, 0.112, 0.052], [-0.158, 0.058, 0.086], [-0.166, 0.008, 0.096]], { width: 0.018, thickness: 0.01, mat: hairSheen });
  mergeStatic(hairRoot);

  // ============================================================
  //  ARMS / SLEEVES / BRACERS / GLOVES
  // ============================================================
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.226, 0.442, 0);
    torso.add(shoulder);
    // tailored sleeve
    add(shoulder, loftGeo([
      [0.035, 0.056, 0.061], [0.0, 0.064, 0.07], [-0.08, 0.062, 0.067], [-0.2, 0.054, 0.058], [-0.292, 0.049, 0.053],
    ], 14), coat);
    // sleek layered shoulder cap
    add(shoulder, new THREE.SphereGeometry(0.06, 16, 12), coat, 0, 0.002, 0, { sx: 0.98, sy: 0.96, sz: 1.02 });
    add(shoulder, new THREE.SphereGeometry(0.064, 16, 12), coatHi, side * 0.006, 0.02, 0, { sx: 1.04, sy: 0.62, sz: 1.12 });
    add(shoulder, new THREE.SphereGeometry(0.054, 16, 12), coat, side * 0.012, 0.04, 0, { sx: 1.0, sy: 0.5, sz: 1.02 });
    add(shoulder, tubeGeo([[side * 0.008, 0.068, -0.058], [side * 0.056, 0.058, -0.03], [side * 0.074, 0.042, 0.0], [side * 0.058, 0.058, 0.036], [side * 0.01, 0.068, 0.06]], 0.0055, 5, 24), steel, 0, 0, 0, { cast: false });
    add(shoulder, tubeGeo([[side * 0.056, -0.02, 0.014], [side * 0.05, -0.16, 0.018], [side * 0.044, -0.282, 0.01]], 0.0042, 4, 12), coatDeep, 0, 0, 0, { cast: false });
    if (side === 1) {
      // layered pauldron on the left shoulder
      add(shoulder, shellGeo(0.062, 0.077, 0.064, -1.05, 2.1, 0.014, 8), darkSteel, 0.028, 0.03, 0);
      add(shoulder, shellGeo(0.069, 0.078, 0.05, -0.92, 1.84, 0.013, 8), coatHi, 0.04, -0.012, 0);
      const rim = [];
      for (let i = 0; i <= 10; i++) {
        const a = -1.05 + (2.1 * i) / 10;
        rim.push([0.028 + Math.cos(a) * 0.067, 0.03 + 0.033, Math.sin(a) * 0.067]);
      }
      add(shoulder, tubeGeo(rim, 0.0055, 5, 20), steel, 0, 0, 0, { cast: false });
      rbox(shoulder, cyanSoft, 0.01, 0.034, 0.01, 2, 0.004, 0.103, 0.032, 0.0, { cast: false });
      add(shoulder, new THREE.SphereGeometry(0.012, 8, 6), steel, 0.05, 0.075, 0.0, { cast: false, sz: 0.7 });
    } else {
      // lighter leather guard on the right shoulder
      add(shoulder, shellGeo(0.062, 0.071, 0.05, Math.PI - 0.9, 1.8, 0.012, 8), leatherHi, -0.028, 0.024, 0);
      rbox(shoulder, steel, 0.018, 0.03, 0.03, 2, 0.007, -0.073, 0.03, 0.0, { cast: false });
      rbox(shoulder, cyanSoft, 0.008, 0.022, 0.01, 2, 0.003, -0.083, 0.03, 0.0, { cast: false });
    }
    add(shoulder, new THREE.SphereGeometry(0.012, 8, 6), steel, side * 0.03, 0.04, 0.064, { cast: false, sz: 0.6 });
    mergeStatic(shoulder);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.292, 0);
    shoulder.add(elbow);
    add(elbow, new THREE.SphereGeometry(0.044, 12, 10), coat, 0, 0.002, 0, { sx: 0.96, sy: 1.02, sz: 0.98 });
    add(elbow, new THREE.SphereGeometry(0.035, 10, 8), darkSteel, 0, 0.004, 0.032, { sx: 0.96, sy: 0.86, sz: 0.7 });
    add(elbow, loftGeo([
      [0.014, 0.05, 0.055], [0.0, 0.049, 0.053], [-0.08, 0.048, 0.052], [-0.19, 0.046, 0.05], [-0.25, 0.04, 0.044],
    ], 14), coat);
    // leather bracer
    const br = add(elbow, shellGeo(0.052, 0.045, 0.142, 0, TAU, 0.014, 20), leather, 0, -0.148, 0);
    br.scale.z = 1.05;
    for (const yy of [-0.095, -0.205]) {
      const st = add(elbow, shellGeo(0.056, 0.052, 0.022, 0, TAU, 0.011, 20), leatherHi, 0, yy, 0, { cast: false });
      st.scale.z = 1.05;
      rbox(elbow, steel, 0.022, 0.028, 0.02, 2, 0.007, side * 0.055, yy, 0.024, { cast: false, ry: side * 0.45 });
    }
    const arcS = side > 0 ? -0.82 : Math.PI - 0.82;
    add(elbow, shellGeo(0.056, 0.049, 0.118, arcS, 1.6, 0.012, 8), darkSteel, 0, -0.148, 0);
    rbox(elbow, cyan, 0.011, 0.068, 0.014, 2, 0.004, side * 0.063, -0.148, 0.0, { cast: false });
    rbox(elbow, cyan, 0.011, 0.014, 0.064, 2, 0.004, side * 0.065, -0.13, 0.0, { cast: false });
    // glove cuff
    const cf = add(elbow, shellGeo(0.045, 0.041, 0.028, 0, TAU, 0.016, 18), steel, 0, -0.248, 0);
    cf.scale.z = 1.06;
    // wrist + palm
    add(elbow, loftGeo([[-0.258, 0.032, 0.035], [-0.276, 0.034, 0.037], [-0.326, 0.031, 0.037], [-0.342, 0.027, 0.032]], 12), leather);
    rbox(elbow, leather, 0.04, 0.078, 0.07, 3, 0.016, 0, -0.304, 0.004);
    rbox(elbow, darkSteel, 0.015, 0.046, 0.05, 2, 0.006, side * 0.023, -0.3, 0.004);
    rbox(elbow, cyanSoft, 0.011, 0.011, 0.028, 2, 0.004, side * 0.031, -0.296, 0.004, { cast: false });
    // four articulated fingers, gently curled toward the body
    const fz = [-0.0255, -0.0085, 0.0085, 0.0255];
    for (let i = 0; i < 4; i++) {
      const long = i === 1 || i === 2;
      const lenK = long ? 0.033 : 0.028;
      add(elbow, new THREE.CapsuleGeometry(0.0116, lenK, 3, 6), leather, -side * 0.004, long ? -0.351 : -0.347, fz[i], { rz: -side * 0.22, rx: -0.05 * (i - 1.5) });
      add(elbow, new THREE.CapsuleGeometry(0.0106, lenK - 0.006, 3, 6), leather, -side * 0.019, long ? -0.383 : -0.379, fz[i], { rz: -side * 0.5, rx: -0.05 * (i - 1.5) });
      add(elbow, new THREE.SphereGeometry(0.0125, 6, 5), darkSteel, side * 0.008, long ? -0.351 : -0.347, fz[i], { cast: false, sz: 0.8 });
    }
    // thumb
    add(elbow, new THREE.CapsuleGeometry(0.013, 0.034, 3, 6), leather, -side * 0.006, -0.302, 0.048, { rx: -0.65, rz: -side * 0.35 });
    mergeStatic(elbow);
    return { shoulder, elbow };
  }
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // ============================================================
  //  BACK SWORDS (crossed, sheathed)
  // ============================================================
  function makeSword(scabMat, guardMat, accentMat, gripMat, accentFull = false) {
    const g = new THREE.Group();
    const len = 1.04;
    rbox(g, scabMat, 0.07, len, 0.036, 2, 0.014, 0, -len / 2 - 0.02, 0);
    if (accentFull) rbox(g, accentMat, 0.02, len * 0.94, 0.042, 2, 0.007, 0, -len / 2 - 0.03, 0.002, { cast: false });
    else rbox(g, accentMat, 0.013, len * 0.72, 0.042, 2, 0.005, 0, -len / 2 - 0.08, 0.002, { cast: false });
    for (const yy of [-0.12, -0.52, -0.92]) {
      rbox(g, guardMat, 0.08, 0.032, 0.046, 2, 0.01, 0, yy, 0, { cast: false });
      rbox(g, accentMat, 0.024, 0.026, 0.05, 2, 0.006, 0, yy, 0.002, { cast: false });
    }
    // chape
    rbox(g, guardMat, 0.076, 0.09, 0.044, 2, 0.016, 0, -len - 0.03, 0);
    add(g, new THREE.ConeGeometry(0.032, 0.095, 4), guardMat, 0, -len - 0.115, 0, { rx: Math.PI, cast: false });
    // guard + wings
    rbox(g, guardMat, 0.205, 0.042, 0.055, 2, 0.014, 0, 0.018, 0);
    for (const s of [-1, 1]) add(g, new THREE.OctahedronGeometry(0.034, 0), guardMat, s * 0.108, 0.018, 0, { sx: 1.12, sy: 0.7, sz: 0.6, cast: false });
    add(g, new THREE.OctahedronGeometry(0.026, 0), accentMat, 0, 0.018, 0.036, { cast: false, sz: 0.6 });
    // wrapped grip + pommel
    add(g, new THREE.CylinderGeometry(0.024, 0.029, 0.26, 10), gripMat, 0, 0.165, 0);
    for (let i = 0; i < 6; i++) add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.013, 10), i % 2 ? guardMat : accentMat, 0, 0.058 + i * 0.041, 0, { cast: false });
    add(g, new THREE.SphereGeometry(0.037, 10, 8), guardMat, 0, 0.312, 0);
    add(g, new THREE.OctahedronGeometry(0.03, 0), accentMat, 0, 0.36, 0, { cast: false, sy: 1.15 });
    mergeStatic(g);
    return g;
  }
  const swordA = makeSword(scabA, steel, cyan, coat, false);
  swordA.position.set(0.105, 0.425, -0.176);
  swordA.rotation.set(-0.1, 0, -0.56);
  torso.add(swordA);
  const swordB = makeSword(scabB, brass, cyan, leather, true);
  swordB.position.set(-0.105, 0.41, -0.194);
  swordB.rotation.set(-0.085, 0, 0.56);
  torso.add(swordB);

  // ============================================================
  //  ANIMATION
  // ============================================================
  let phase = 0;
  let blend = 0;
  let turnLean = 0;
  let blinkTimer = 0;

  function update(dt, t, state = {}) {
    const speed = state.speed || 0;
    const moving = !!state.moving;
    const targetBlend = moving ? clamp(speed / 5.8, 0, 1.22) : 0;
    blend = damp(blend, targetBlend, 9, dt);
    if (moving) phase += dt * (2.05 + speed * 1.12);
    const sw = Math.sin(phase);
    const cw = Math.cos(phase);
    const b = clamp(blend, 0, 1.22);
    const idle = Math.max(0, 1 - b);
    const breathe = Math.sin(t * 1.45);
    const idleSway = Math.sin(t * 0.85);
    const idleSway2 = Math.sin(t * 1.2 + 0.6);

    // ---- legs: full hip / knee / ankle articulation with natural gait ----
    legL.hip.rotation.x = -sw * 0.64 * b + 0.018 * idle + breathe * 0.004;
    legR.hip.rotation.x = sw * 0.64 * b - 0.012 * idle + breathe * 0.004;
    legL.hip.rotation.z = 0.022 + idle * (-idleSway * 0.006);
    legR.hip.rotation.z = -0.022 - idle * (idleSway * 0.006);
    legL.knee.rotation.x = 0.055 + Math.max(0, cw) * 1.02 * b + 0.022 * idle;
    legR.knee.rotation.x = 0.055 + Math.max(0, -cw) * 1.02 * b + 0.022 * idle;
    legL.foot.rotation.x = -(legL.hip.rotation.x + legL.knee.rotation.x) * 0.66 + 0.02 * b;
    legR.foot.rotation.x = -(legR.hip.rotation.x + legR.knee.rotation.x) * 0.66 + 0.02 * b;

    // ---- body bob / lean ----
    turnLean = damp(turnLean, clamp(state.turning || 0, -1.2, 1.2), 8, dt);
    rig.position.y = Math.sin(phase * 2) * 0.014 * b + breathe * 0.005 * idle;
    rig.position.x = idle * Math.sin(t * 0.75) * 0.01;
    rig.rotation.x = 0.085 * b + Math.sin(t * 1.6) * 0.004 * idle;
    rig.rotation.z = -turnLean * 0.075 + idle * Math.sin(t * 0.8) * 0.009;

    // ---- torso counter-twist + breathing ----
    torso.rotation.y = -sw * 0.13 * b + idle * Math.sin(t * 0.6) * 0.024;
    torso.rotation.x = -0.035 * b + breathe * 0.006 * idle;
    torso.rotation.z = turnLean * 0.035 + idle * idleSway * 0.005;
    torso.position.y = 1.16 + breathe * 0.003 * idle;

    // ---- arms: opposite swing, soft elbows, relaxed idle ----
    armL.shoulder.rotation.x = sw * 0.52 * b + idleSway2 * 0.02 * idle - 0.025 * idle;
    armR.shoulder.rotation.x = -sw * 0.52 * b - idleSway2 * 0.02 * idle - 0.025 * idle;
    armL.shoulder.rotation.z = 0.078 + 0.028 * b + breathe * 0.007 * idle;
    armR.shoulder.rotation.z = -0.078 - 0.028 * b - breathe * 0.007 * idle;
    armL.shoulder.rotation.y = 0.06 * b + 0.03 * idle;
    armR.shoulder.rotation.y = -0.06 * b - 0.03 * idle;
    armL.elbow.rotation.x = -0.2 - Math.max(0, -sw) * 0.42 * b - Math.sin(t * 1.45) * 0.02 * idle;
    armR.elbow.rotation.x = -0.2 - Math.max(0, sw) * 0.42 * b - Math.sin(t * 1.45) * 0.02 * idle;

    // ---- head & hair secondary motion ----
    head.rotation.y = -torso.rotation.y * 0.55 + Math.sin(t * 0.42) * 0.11 * idle + turnLean * 0.12;
    head.rotation.x = -0.03 * b + Math.sin(t * 1.05) * 0.014 * idle - Math.sin(phase * 2) * 0.012 * b + 0.015 * idle;
    head.rotation.z = Math.sin(t * 0.7) * 0.02 * idle - turnLean * 0.03;
    hairRoot.rotation.x = Math.sin(phase * 2 + 0.7) * 0.011 * b + Math.sin(t * 1.3) * 0.004 - 0.015 * b;
    hairRoot.rotation.z = Math.sin(phase + 0.4) * 0.007 * b + Math.sin(t * 0.8) * 0.004 * idle;

    // ---- coat tails ----
    const wave = Math.sin(t * 2.1) * 0.03;
    tailBackL.rotation.x = 0.05 + 0.3 * b + Math.sin(phase * 2 + 0.3) * 0.075 * b + wave;
    tailBackR.rotation.x = 0.05 + 0.3 * b + Math.sin(phase * 2 + 1.5) * 0.075 * b + Math.sin(t * 2.0 + 1.1) * 0.03;
    tailBackL.rotation.z = -0.045 - 0.06 * b - Math.sin(phase) * 0.025 * b + Math.sin(t * 1.1) * 0.012 * idle;
    tailBackR.rotation.z = 0.045 + 0.06 * b + Math.sin(phase) * 0.025 * b + Math.sin(t * 1.3 + 1) * 0.012 * idle;
    tailFrontL.rotation.x = 0.02 + 0.16 * b + Math.sin(phase * 2 + 0.6) * 0.035 * b + wave * 0.5;
    tailFrontR.rotation.x = 0.02 + 0.16 * b + Math.sin(phase * 2 + 1.9) * 0.035 * b + wave * 0.5;
    tailFrontL.rotation.z = -0.07 - 0.04 * b + Math.sin(t * 1.2) * 0.01 * idle;
    tailFrontR.rotation.z = 0.07 + 0.04 * b - Math.sin(t * 1.2) * 0.01 * idle;
    sideL.rotation.x = 0.02 + 0.18 * b + Math.sin(phase * 2 + 0.9) * 0.045 * b + wave * 0.6;
    sideR.rotation.x = 0.02 + 0.18 * b + Math.sin(phase * 2 + 2.2) * 0.045 * b + wave * 0.6;
    sideL.rotation.z = -0.075 - 0.05 * b;
    sideR.rotation.z = 0.075 + 0.05 * b;

    // ---- swords bounce gently ----
    swordA.rotation.x = -0.1 + Math.sin(phase * 2 + 0.4) * 0.016 * b + Math.sin(t * 1.1) * 0.005;
    swordB.rotation.x = -0.085 + Math.sin(phase * 2 + 1.3) * 0.016 * b + Math.sin(t * 1.1 + 0.8) * 0.005;

    // ---- blink ----
    blinkTimer += dt;
    const cyc = blinkTimer % 4.3;
    const bp = cyc < 0.15 ? Math.sin((cyc / 0.15) * Math.PI) : 0;
    const es = 1 - bp * 0.92;
    eyeLMesh.scale.y = es;
    eyeRMesh.scale.y = es;

    // ---- ground ring ----
    const pulse = 1 + Math.sin(t * 2.6) * 0.05;
    ring.scale.set(pulse, pulse, 1);
    ring2.scale.set(pulse, pulse, 1);
    ringMat.opacity = 0.32 + Math.sin(t * 2.6) * 0.08;
  }

  // trims, gems and piping do not need to be re-rendered into the shadow map (saves ~35 shadow draws)
  const noShadow = new Set([steel, cyan, cyanSoft, coatDeep, leatherHi, brass, lining, eyeMat, mouthMat]);
  root.traverse((o) => {
    if (o.isMesh && (o.userData.noMerge || noShadow.has(o.material))) o.castShadow = false;
  });

  return {
    root,
    rig,
    update,
    get phase() { return phase; },
    parts: { head, torso, legL, legR, armL, armR, tailBackL, tailBackR, tailFrontL, tailFrontR },
  };
}
