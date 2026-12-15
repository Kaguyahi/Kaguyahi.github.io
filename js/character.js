import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { addMesh, box, clamp, damp, TAU } from './utils.js';

// ============================================================
//  黑衣剑士 —— 程序化精细建模
//  · 修长身形比例（约 6.5 头身）
//  · 自然分层短发：发帽 + 贴头发束 + 斜分刘海 + 鬓角 + 后颈碎发
//  · 分片风衣下摆、护肩、皮护腕、长靴、背负双剑
// ============================================================

// 沿曲线扫掠的扁平发束（发根略窄、中段蓬松、发梢收尖）
function hairLock(points, { width = 0.06, thickness = 0.03, segs = 16, radial = 8, center = [0, 0.02, 0], mat, power = 0.78, bulge = 0.72 }) {
  const pts = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  const c = new THREE.Vector3(center[0], center[1], center[2]);
  const positions = [], indices = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const p = curve.getPointAt(u);
    const T = curve.getTangentAt(u).normalize();
    const O = p.clone().sub(c);
    O.addScaledVector(T, -O.dot(T));
    if (O.lengthSq() < 1e-6) O.set(0, 0, 1).addScaledVector(T, -T.z);
    if (O.lengthSq() < 1e-6) O.set(0, 1, 0);
    O.normalize();
    const S = new THREE.Vector3().crossVectors(T, O).normalize();
    const wProf = Math.pow(1 - u, power) * (bulge + (1 - bulge) * Math.sin(Math.PI * Math.min(1, u * 1.55 + 0.06)));
    const thProf = Math.pow(1 - u, 0.62) * (0.76 + 0.24 * Math.sin(Math.PI * Math.min(1, u * 1.3 + 0.1)));
    const w = Math.max(0.0007, width * 0.5 * wProf);
    const th = Math.max(0.0005, thickness * 0.5 * thProf);
    for (let k = 0; k < radial; k++) {
      const a = (k / radial) * TAU;
      const cs = Math.cos(a) * w, sn = Math.sin(a) * th;
      positions.push(
        p.x + S.x * cs + O.x * sn,
        p.y + S.y * cs + O.y * sn,
        p.z + S.z * cs + O.z * sn,
      );
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let k = 0; k < radial; k++) {
      const k2 = (k + 1) % radial;
      const a = i * radial + k, b = i * radial + k2;
      const c2 = (i + 1) * radial + k, d = (i + 1) * radial + k2;
      indices.push(a, c2, b, b, c2, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// 带尖角下摆的衣片（上端在 y=0，向下垂至 -h，中央再垂出 point）
function clothPanelGeo(wTop, wBot, h, thick = 0.04, point = 0.06) {
  const s = new THREE.Shape();
  s.moveTo(wTop / 2, 0);
  s.lineTo(wBot / 2, -h + point * 0.35);
  s.lineTo(0, -h - point);
  s.lineTo(-wBot / 2, -h + point * 0.35);
  s.lineTo(-wTop / 2, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 2 });
  g.translate(0, 0, -thick / 2);
  return g;
}

// 衣片下摆的银色滚边
function addPanelTrim(parent, wBot, h, point, mat, z = 0, inset = 0.012) {
  const dx = wBot / 2 - inset;
  const y0 = -h + point * 0.35;
  const y1 = -h - point + 0.015;
  const dy = y0 - y1;
  const len = Math.hypot(dx, dy) * 1.02;
  const ang = Math.atan2(dy, dx);
  for (const s of [-1, 1]) {
    const m = addMesh(parent, new THREE.BoxGeometry(len, 0.02, 0.052), mat, s * dx * 0.5, (y0 + y1) * 0.5, z, { cast: false });
    m.rotation.z = s * ang;
  }
}

export function createHero() {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const skin = std({ color: 0xf3c9a8, roughness: 0.74 });
  const skinShade = std({ color: 0xdfa985, roughness: 0.78 });
  const lips = std({ color: 0xb17c6e, roughness: 0.72 });
  const hair = std({ color: 0x141924, roughness: 0.42, metalness: 0.26, side: THREE.DoubleSide });
  const hairSheen = std({ color: 0x26344c, roughness: 0.34, metalness: 0.4, side: THREE.DoubleSide });
  const hairHi = std({ color: 0x40557a, roughness: 0.28, metalness: 0.46, side: THREE.DoubleSide });
  const coat = std({ color: 0x181c27, roughness: 0.56, metalness: 0.24 });
  const coatHi = std({ color: 0x262e40, roughness: 0.46, metalness: 0.34 });
  const coatCloth = std({ color: 0x171b25, roughness: 0.72, metalness: 0.1, side: THREE.DoubleSide });
  const coatDeep = std({ color: 0x10131c, roughness: 0.62, metalness: 0.18 });
  const shirt = std({ color: 0x0d1017, roughness: 0.82 });
  const lining = std({ color: 0x15536e, emissive: 0x0f5875, emissiveIntensity: 0.4, roughness: 0.66, side: THREE.DoubleSide });
  const pants = std({ color: 0x1b1f2b, roughness: 0.82 });
  const leather = std({ color: 0x2a2421, roughness: 0.68, metalness: 0.08 });
  const leatherHi = std({ color: 0x4d3f34, roughness: 0.64 });
  const steel = std({ color: 0xa6b0c0, roughness: 0.28, metalness: 0.88 });
  const darkSteel = std({ color: 0x2b3240, roughness: 0.28, metalness: 0.86 });
  const cyan = std({ color: 0x9df4ff, emissive: 0x3cd8ff, emissiveIntensity: 2.7, roughness: 0.25 });
  const cyanSoft = std({ color: 0x7fe6ff, emissive: 0x2ab7e6, emissiveIntensity: 1.4, roughness: 0.35 });
  const scabA = std({ color: 0x1a1e29, roughness: 0.32, metalness: 0.82 });
  const scabB = std({ color: 0x1f4e64, roughness: 0.34, metalness: 0.7 });
  const brass = std({ color: 0xcaa04f, roughness: 0.32, metalness: 0.84 });
  const boot = std({ color: 0x131722, roughness: 0.5, metalness: 0.26 });
  const sole = std({ color: 0x0a0c11, roughness: 0.9 });
  const eyeWhite = std({ color: 0xfcf9f4, roughness: 0.32 });
  const irisOuter = std({ color: 0x24384f, roughness: 0.26 });
  const irisInner = std({ color: 0x5f8fbd, roughness: 0.22, emissive: 0x1c3c5a, emissiveIntensity: 0.45 });
  const pupil = std({ color: 0x0a0e16, roughness: 0.3 });
  const glint = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  // ---- ground targeting ring ----
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x8ff4ff, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.565, 48), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.045;
  root.add(ring);
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.705, 4, 1, Math.PI / 4), ringMat);
  ring2.rotation.x = -Math.PI / 2;
  ring2.position.y = 0.045;
  root.add(ring2);

  const cast = { cast: true, receive: true };
  const rbox = (parent, mat, w, h, d, seg, rad, x, y, z, o = {}) =>
    addMesh(parent, new RoundedBoxGeometry(w, h, d, seg, rad), mat, x, y, z, { ...cast, ...o });

  // ============================================================
  //  LEGS
  // ============================================================
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.112, 1.01, 0);
    rig.add(hip);
    // thigh
    addMesh(hip, new THREE.CapsuleGeometry(0.091, 0.25, 4, 12), pants, 0, -0.225, 0, cast);
    // thigh strap (right leg only) + buckle
    if (side === 1) {
      addMesh(hip, new THREE.CylinderGeometry(0.098, 0.098, 0.038, 14), leather, 0, -0.285, 0, cast);
      box(hip, steel, 0.04, 0.048, 0.03, side * 0.082, -0.285, 0.048, { cast: false });
      box(hip, leatherHi, 0.03, 0.032, 0.022, side * 0.082, -0.285, 0.066, { cast: false });
    }
    // trouser seam
    box(hip, coatDeep, 0.016, 0.34, 0.02, side * 0.06, -0.2, 0.078, { cast: false });

    const knee = new THREE.Group();
    knee.position.set(0, -0.45, 0);
    hip.add(knee);
    // knee joint + armor
    addMesh(knee, new THREE.SphereGeometry(0.082, 12, 10), pants, 0, 0.0, 0.01, cast);
    addMesh(knee, new THREE.SphereGeometry(0.075, 10, 8), darkSteel, 0, 0.012, 0.045, { ...cast, sx: 0.92, sy: 0.95, sz: 0.72 });
    rbox(knee, steel, 0.108, 0.098, 0.045, 2, 0.02, 0, 0.022, 0.072, { cast: true });
    box(knee, cyanSoft, 0.062, 0.014, 0.016, 0, 0.04, 0.098, { cast: false });

    // shin
    addMesh(knee, new THREE.CapsuleGeometry(0.074, 0.2, 4, 12), pants, 0, -0.2, 0, cast);
    // boot shaft
    addMesh(knee, new THREE.CylinderGeometry(0.086, 0.08, 0.27, 14), boot, 0, -0.272, 0, cast);
    // boot cuff
    addMesh(knee, new THREE.CylinderGeometry(0.094, 0.09, 0.052, 14), leatherHi, 0, -0.145, 0, cast);
    box(knee, steel, 0.036, 0.044, 0.03, side * 0.088, -0.145, 0.022, { cast: false });
    box(knee, cyanSoft, 0.016, 0.036, 0.026, side * 0.096, -0.145, 0.04, { cast: false });
    // shin plate
    rbox(knee, darkSteel, 0.1, 0.18, 0.036, 2, 0.016, 0, -0.268, 0.072, { cast: false });
    box(knee, steel, 0.012, 0.15, 0.02, 0, -0.268, 0.092, { cast: false });
    box(knee, cyanSoft, 0.05, 0.012, 0.016, 0, -0.2, 0.092, { cast: false });

    const foot = new THREE.Group();
    foot.position.set(0, -0.43, 0);
    knee.add(foot);
    // boot body, sole, heel, toe cap
    rbox(foot, boot, 0.142, 0.095, 0.275, 3, 0.04, 0, -0.03, 0.05, { cast: true });
    rbox(foot, sole, 0.152, 0.036, 0.305, 2, 0.016, 0, -0.105, 0.05, { cast: true });
    rbox(foot, sole, 0.12, 0.05, 0.095, 2, 0.018, 0, -0.086, -0.062, { cast: true });
    rbox(foot, darkSteel, 0.128, 0.072, 0.1, 2, 0.03, 0, -0.022, 0.168, { cast: true });
    box(foot, steel, 0.118, 0.012, 0.02, 0, 0.008, 0.166, { cast: false });
    // ankle strap + buckle
    box(foot, leatherHi, 0.148, 0.03, 0.062, 0, 0.012, 0.03, { cast: false });
    box(foot, steel, 0.03, 0.04, 0.03, side * 0.074, 0.012, 0.05, { cast: false });
    return { hip, knee, foot };
  }
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // ============================================================
  //  PELVIS / WAIST
  // ============================================================
  rbox(rig, pants, 0.36, 0.2, 0.245, 3, 0.075, 0, 1.055, 0, cast);
  // belt
  rbox(rig, leather, 0.395, 0.075, 0.272, 2, 0.028, 0, 1.155, 0, cast);
  // belt loops
  for (const [bx, bz] of [[-0.13, 0.128], [0.13, 0.128], [-0.135, -0.128], [0.135, -0.128]]) {
    box(rig, coat, 0.032, 0.095, 0.026, bx, 1.155, bz, { cast: false });
  }
  // buckle with gem
  rbox(rig, steel, 0.1, 0.086, 0.036, 2, 0.014, 0, 1.155, 0.142, { cast: false });
  box(rig, coatDeep, 0.066, 0.052, 0.03, 0, 1.155, 0.154, { cast: false });
  addMesh(rig, new THREE.OctahedronGeometry(0.03, 0), cyan, 0, 1.155, 0.172, { cast: false, sx: 0.85, sy: 1.1, sz: 0.42 });
  // side pouch (left hip) + strap
  const pouch = new THREE.Group(); pouch.position.set(-0.215, 1.075, 0.025); rig.add(pouch);
  rbox(pouch, leatherHi, 0.095, 0.125, 0.085, 2, 0.028, 0, 0, 0, cast);
  rbox(pouch, leather, 0.1, 0.05, 0.09, 2, 0.02, 0, 0.045, 0.004, cast);
  addMesh(pouch, new THREE.SphereGeometry(0.02, 8, 6), steel, 0, 0.02, 0.05, { cast: false });
  box(rig, leather, 0.035, 0.15, 0.03, -0.2, 1.15, 0.06, { rz: -0.15, cast: false });
  // hanging belt tail + ring (right hip)
  box(rig, leatherHi, 0.048, 0.3, 0.024, 0.15, 1.0, 0.128, { rz: -0.07, cast: false });
  box(rig, steel, 0.054, 0.03, 0.03, 0.163, 0.865, 0.13, { rz: -0.07, cast: false });
  addMesh(rig, new THREE.TorusGeometry(0.034, 0.01, 5, 12), steel, 0.205, 1.06, 0.09, { ry: 0.4, cast: false });
  addMesh(rig, new THREE.TorusGeometry(0.026, 0.009, 5, 10), steel, 0.222, 1.02, 0.075, { ry: 0.4, cast: false });

  // ============================================================
  //  TORSO (tailored coat)
  // ============================================================
  // abdomen
  rbox(rig, coat, 0.33, 0.26, 0.225, 3, 0.07, 0, 1.29, 0.005, cast);
  box(rig, coatDeep, 0.02, 0.24, 0.02, 0.085, 1.3, 0.118, { rz: -0.04, cast: false });
  for (const by of [1.36, 1.3, 1.24]) addMesh(rig, new THREE.SphereGeometry(0.016, 8, 6), steel, 0.14, by, 0.113, { cast: false, sz: 0.6 });
  // chest
  rbox(rig, coat, 0.45, 0.42, 0.285, 4, 0.09, 0, 1.52, 0.005, cast);
  // inner shirt V
  rbox(rig, shirt, 0.15, 0.3, 0.035, 2, 0.014, 0, 1.585, 0.138, cast);
  // coat lapels
  for (const s of [-1, 1]) {
    const lap = rbox(rig, coatHi, 0.086, 0.31, 0.042, 2, 0.018, s * 0.082, 1.585, 0.148, cast);
    lap.rotation.z = s * 0.19; lap.rotation.x = -0.06;
    const edge = box(rig, steel, 0.014, 0.285, 0.032, s * 0.126, 1.575, 0.166, { rz: s * 0.19, cast: false });
    edge.rotation.x = -0.06;
    // chest armor plate
    const plate = rbox(rig, coatHi, 0.135, 0.23, 0.05, 2, 0.022, s * 0.165, 1.545, 0.126, cast);
    plate.rotation.z = s * 0.06; plate.rotation.y = s * -0.18;
    const seam = box(rig, cyan, 0.015, 0.155, 0.016, s * 0.115, 1.55, 0.165, { rz: s * 0.42, cast: false });
    seam.rotation.y = s * -0.18;
    box(rig, steel, 0.07, 0.022, 0.03, s * 0.19, 1.645, 0.108, { rz: s * 0.18, cast: false });
    addMesh(rig, new THREE.SphereGeometry(0.017, 8, 6), steel, s * 0.205, 1.635, 0.116, { cast: false });
  }
  // sternum gem
  addMesh(rig, new THREE.OctahedronGeometry(0.033, 0), cyan, 0, 1.475, 0.162, { cast: false, sx: 0.8, sy: 1.2, sz: 0.45 });
  // diagonal leather harness (left shoulder -> right hip)
  box(rig, leatherHi, 0.058, 0.66, 0.03, 0.012, 1.49, 0.15, { rz: 0.64, cast: false });
  for (const [sy, sx] of [[1.62, -0.085], [1.48, 0.06], [1.34, 0.19]]) {
    addMesh(rig, new THREE.SphereGeometry(0.018, 8, 6), steel, sx, sy, 0.168, { cast: false, sz: 0.6 });
  }
  const hb = rbox(rig, steel, 0.078, 0.07, 0.036, 2, 0.012, 0.075, 1.555, 0.163, { cast: false });
  hb.rotation.z = 0.64;
  // pendant on a thin chain
  box(rig, steel, 0.008, 0.1, 0.008, -0.03, 1.69, 0.135, { rz: -0.5, cast: false });
  box(rig, steel, 0.008, 0.1, 0.008, 0.03, 1.69, 0.135, { rz: 0.5, cast: false });
  addMesh(rig, new THREE.OctahedronGeometry(0.026, 0), cyanSoft, 0, 1.635, 0.148, { cast: false, sy: 1.25, sz: 0.5 });
  // popped collar
  rbox(rig, coatHi, 0.235, 0.145, 0.055, 2, 0.02, 0, 1.775, -0.085, { ...cast, rx: -0.28 });
  for (const s of [-1, 1]) {
    const cl = rbox(rig, coatHi, 0.078, 0.2, 0.056, 2, 0.02, s * 0.1, 1.77, -0.018, cast);
    cl.rotation.z = s * 0.34; cl.rotation.x = -0.16;
    const ce = box(rig, steel, 0.014, 0.175, 0.03, s * 0.132, 1.758, 0.002, { rz: s * 0.34, cast: false });
    ce.rotation.x = -0.16;
  }
  // shirt collar at throat
  for (const s of [-1, 1]) box(rig, shirt, 0.055, 0.085, 0.03, s * 0.04, 1.765, 0.092, { rz: s * 0.5, cast: false });

  // ============================================================
  //  ARMS
  // ============================================================
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.286, 1.63, 0);
    rig.add(shoulder);
    addMesh(shoulder, new THREE.SphereGeometry(0.08, 12, 10), coat, 0, 0, 0, cast);
    // sleek tailored shoulder cap (low profile, layered like the coat)
    rbox(shoulder, coatHi, 0.152, 0.082, 0.188, 3, 0.036, side * 0.012, 0.018, 0, cast);
    const cap = rbox(shoulder, coat, 0.126, 0.052, 0.168, 3, 0.024, side * 0.022, 0.066, 0, cast);
    cap.rotation.z = side * -0.2;
    box(shoulder, steel, 0.014, 0.018, 0.158, side * 0.083, 0.048, 0, { rz: side * -0.1, cast: false });
    box(shoulder, cyanSoft, 0.012, 0.02, 0.128, side * 0.09, 0.068, 0, { rz: side * -0.2, cast: false });
    addMesh(shoulder, new THREE.SphereGeometry(0.015, 8, 6), steel, side * 0.038, 0.096, 0.07, { cast: false });
    // upper arm
    addMesh(shoulder, new THREE.CapsuleGeometry(0.062, 0.185, 4, 10), coat, 0, -0.15, 0, cast);
    // sleeve seam + small outer plate
    box(shoulder, coatDeep, 0.012, 0.18, 0.016, side * 0.046, -0.16, 0.04, { cast: false });
    rbox(shoulder, coatHi, 0.026, 0.075, 0.085, 2, 0.012, side * 0.056, -0.17, 0, { cast: false });

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.305, 0);
    shoulder.add(elbow);
    addMesh(elbow, new THREE.SphereGeometry(0.068, 10, 8), coat, 0, 0, 0, cast);
    addMesh(elbow, new THREE.SphereGeometry(0.058, 8, 8), darkSteel, 0, 0.005, 0.04, { ...cast, sx: 0.95, sy: 0.9, sz: 0.72 });
    // forearm
    addMesh(elbow, new THREE.CapsuleGeometry(0.06, 0.16, 4, 10), coat, 0, -0.145, 0, cast);
    // leather bracer
    rbox(elbow, leather, 0.128, 0.195, 0.136, 3, 0.036, 0, -0.16, 0.004, cast);
    // guard plate + cyan cross
    rbox(elbow, darkSteel, 0.108, 0.135, 0.03, 2, 0.012, 0, -0.15, 0.073, { cast: false });
    box(elbow, cyan, 0.078, 0.016, 0.016, 0, -0.108, 0.09, { cast: false });
    box(elbow, cyan, 0.016, 0.085, 0.016, 0, -0.155, 0.09, { cast: false });
    // bracer straps
    for (const sy of [-0.085, -0.235]) {
      rbox(elbow, leatherHi, 0.136, 0.026, 0.144, 2, 0.012, 0, sy, 0.002, { cast: false });
      box(elbow, steel, 0.028, 0.032, 0.02, side * 0.062, sy, 0.062, { cast: false });
    }
    // glove with cuff, palm, thumb
    rbox(elbow, steel, 0.112, 0.04, 0.118, 2, 0.014, 0, -0.26, 0.004, { cast: false });
    rbox(elbow, leather, 0.09, 0.108, 0.1, 3, 0.034, 0, -0.324, 0.004, cast);
    rbox(elbow, darkSteel, 0.092, 0.038, 0.032, 2, 0.014, 0, -0.296, 0.048, { cast: false });
    const thumb = addMesh(elbow, new THREE.CapsuleGeometry(0.021, 0.048, 3, 8), leather, -side * 0.05, -0.318, 0.036, cast);
    thumb.rotation.z = -side * 0.55; thumb.rotation.x = 0.35;
    // finger seams
    for (let i = -1; i <= 1; i++) box(elbow, coatDeep, 0.006, 0.06, 0.012, i * 0.022, -0.365, 0.045, { cast: false });
    return { shoulder, elbow };
  }
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // ============================================================
  //  COAT TAILS & FRONT PANELS
  // ============================================================
  function makeTail(x, z, wTop, wBot, h, point, rz, liningOn) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.14, z);
    rig.add(pivot);
    addMesh(pivot, clothPanelGeo(wTop, wBot, h, 0.042, point), coatCloth, 0, 0, 0, cast);
    if (liningOn) {
      addMesh(pivot, clothPanelGeo(wTop * 0.66, wBot * 0.66, h * 0.8, 0.014, point * 0.6), lining, 0, -0.03, 0.029, { cast: false });
    }
    addPanelTrim(pivot, wBot, h, point, steel, 0);
    // waist seam button
    addMesh(pivot, new THREE.SphereGeometry(0.02, 8, 6), steel, 0, -0.06, -0.028, { cast: false });
    pivot.rotation.z = rz;
    return pivot;
  }
  const tailBackL = makeTail(-0.132, -0.142, 0.202, 0.245, 0.78, 0.085, 0.05, true);
  const tailBackR = makeTail(0.132, -0.142, 0.202, 0.245, 0.78, 0.085, -0.05, true);
  // back waist cinch + small buckle (visible under the crossed swords)
  box(rig, leather, 0.34, 0.06, 0.03, 0, 1.16, -0.146, { cast: false });
  rbox(rig, steel, 0.075, 0.07, 0.03, 2, 0.012, 0, 1.16, -0.162, { cast: false });
  box(rig, coatDeep, 0.046, 0.042, 0.024, 0, 1.16, -0.172, { cast: false });
  // back yoke seam
  box(rig, steel, 0.25, 0.014, 0.022, 0, 1.68, -0.135, { cast: false });
  // side coat panels
  const sideHL = new THREE.Group(); sideHL.position.set(-0.238, 1.14, -0.015); rig.add(sideHL);
  rbox(sideHL, coatCloth, 0.046, 0.66, 0.25, 2, 0.02, -0.012, -0.335, 0.022, cast);
  box(sideHL, steel, 0.052, 0.022, 0.24, -0.012, -0.66, 0.022, { cast: false });
  addMesh(sideHL, new THREE.SphereGeometry(0.018, 8, 6), steel, -0.04, -0.06, 0.0, { cast: false });
  const sideHR = new THREE.Group(); sideHR.position.set(0.238, 1.14, -0.015); rig.add(sideHR);
  rbox(sideHR, coatCloth, 0.046, 0.66, 0.25, 2, 0.02, 0.012, -0.335, 0.022, cast);
  box(sideHR, steel, 0.052, 0.022, 0.24, 0.012, -0.66, 0.022, { cast: false });
  addMesh(sideHR, new THREE.SphereGeometry(0.018, 8, 6), steel, 0.04, -0.06, 0.0, { cast: false });
  // front coat panels (pointed, shorter, open in the middle)
  const frontL = new THREE.Group(); frontL.position.set(-0.148, 1.14, 0.118); rig.add(frontL);
  addMesh(frontL, clothPanelGeo(0.16, 0.19, 0.5, 0.036, 0.05), coatCloth, 0, 0, 0, cast);
  addPanelTrim(frontL, 0.19, 0.5, 0.05, steel, 0, 0.008);
  addMesh(frontL, new THREE.SphereGeometry(0.017, 8, 6), steel, 0, -0.06, 0.022, { cast: false });
  const frontR = new THREE.Group(); frontR.position.set(0.148, 1.14, 0.118); rig.add(frontR);
  addMesh(frontR, clothPanelGeo(0.16, 0.19, 0.5, 0.036, 0.05), coatCloth, 0, 0, 0, cast);
  addPanelTrim(frontR, 0.19, 0.5, 0.05, steel, 0, 0.008);
  addMesh(frontR, new THREE.SphereGeometry(0.017, 8, 6), steel, 0, -0.06, 0.022, { cast: false });

  // ============================================================
  //  BACK SWORDS (crossed, sheathed, slim)
  // ============================================================
  function makeSword(scabMat, guardMat, accentMat, gripMat, accentFull = false) {
    const g = new THREE.Group();
    const len = 1.0;
    // scabbard
    rbox(g, scabMat, 0.072, len, 0.038, 2, 0.014, 0, -len / 2 - 0.02, 0, cast);
    box(g, accentMat, 0.012, len * 0.72, 0.044, 0, -len / 2 - 0.07, 0.002, { cast: false });
    for (const yy of [-0.12, -0.5, -0.88]) {
      rbox(g, guardMat, 0.084, 0.034, 0.048, 2, 0.01, 0, yy, 0, { cast: false });
      box(g, accentMat, 0.026, 0.03, 0.052, 0, yy, 0.002, { cast: false });
    }
    // chape
    rbox(g, guardMat, 0.078, 0.095, 0.046, 2, 0.018, 0, -len - 0.035, 0, cast);
    addMesh(g, new THREE.ConeGeometry(0.034, 0.1, 4), guardMat, 0, -len - 0.125, 0, { rx: Math.PI, cast: false });
    // guard
    rbox(g, guardMat, 0.215, 0.048, 0.062, 2, 0.016, 0, 0.018, 0, cast);
    for (const s of [-1, 1]) {
      addMesh(g, new THREE.OctahedronGeometry(0.034, 0), guardMat, s * 0.11, 0.018, 0, { cast: false, sx: 1.1, sy: 0.72, sz: 0.6 });
    }
    addMesh(g, new THREE.OctahedronGeometry(0.028, 0), accentMat, 0, 0.018, 0.038, { cast: false, sz: 0.6 });
    // grip
    addMesh(g, new THREE.CylinderGeometry(0.026, 0.03, 0.28, 10), gripMat, 0, 0.175, 0, cast);
    for (let i = 0; i < 6; i++) {
      addMesh(g, new THREE.CylinderGeometry(0.031, 0.031, 0.014, 10), i % 2 ? guardMat : accentMat, 0, 0.068 + i * 0.043, 0, { cast: false });
    }
    addMesh(g, new THREE.SphereGeometry(0.04, 10, 8), guardMat, 0, 0.335, 0, cast);
    addMesh(g, new THREE.OctahedronGeometry(0.032, 0), accentMat, 0, 0.385, 0, { cast: false, sy: 1.15 });
    if (accentFull) box(g, accentMat, 0.02, len * 0.95, 0.042, 0, -len / 2 - 0.03, 0.002, { cast: false });
    return g;
  }
  const swordA = makeSword(scabA, steel, cyan, coat);
  swordA.position.set(0.1, 1.585, -0.19);
  swordA.rotation.set(-0.1, 0, -0.55);
  rig.add(swordA);
  const swordB = makeSword(scabB, brass, cyan, leather, true);
  swordB.position.set(-0.1, 1.575, -0.21);
  swordB.rotation.set(-0.085, 0, 0.55);
  rig.add(swordB);
  // back harness straps
  box(rig, leatherHi, 0.058, 0.64, 0.028, 0.01, 1.49, -0.152, { rz: -0.64, cast: false });
  box(rig, leatherHi, 0.04, 0.3, 0.024, -0.03, 1.28, -0.135, { rz: 0.3, cast: false });
  addMesh(rig, new THREE.TorusGeometry(0.05, 0.014, 6, 14), steel, 0.02, 1.47, -0.16, { rz: 0.64, cast: false });

  // ============================================================
  //  NECK + HEAD
  // ============================================================
  addMesh(rig, new THREE.CylinderGeometry(0.054, 0.066, 0.16, 14), skinShade, 0, 1.79, -0.008, cast);
  // collar bone hint
  addMesh(rig, new THREE.SphereGeometry(0.07, 10, 8), skin, 0, 1.84, 0.01, { ...cast, sx: 1.75, sy: 0.42, sz: 0.8 });

  const head = new THREE.Group();
  head.position.set(0, 1.945, 0.012);
  rig.add(head);
  // cranium + jaw + chin (anime proportions)
  addMesh(head, new THREE.SphereGeometry(0.19, 26, 20), skin, 0, 0.02, 0, { ...cast, sx: 0.89, sy: 1.03, sz: 0.96 });
  addMesh(head, new THREE.SphereGeometry(0.118, 18, 14), skin, 0, -0.098, 0.03, { ...cast, sx: 0.84, sy: 0.92, sz: 0.93 });
  addMesh(head, new THREE.SphereGeometry(0.048, 14, 10), skin, 0, -0.172, 0.07, { ...cast, sx: 1.0, sy: 0.8, sz: 0.95 });
  // ears
  for (const s of [-1, 1]) {
    addMesh(head, new THREE.SphereGeometry(0.042, 12, 10), skinShade, s * 0.162, -0.008, -0.004, { ...cast, sx: 0.4, sy: 0.95, sz: 0.66 });
    addMesh(head, new THREE.SphereGeometry(0.023, 8, 6), lips, s * 0.168, -0.007, 0.0, { cast: false, sx: 0.35, sy: 0.9, sz: 0.52 });
  }

  // ---- eyes ----
  for (const s of [-1, 1]) {
    const ex = s * 0.071, ey = 0.014;
    // sclera
    addMesh(head, new THREE.SphereGeometry(0.05, 16, 12), eyeWhite, ex, ey, 0.162, { sx: 0.82, sy: 1.0, sz: 0.3, cast: false });
    // iris layers
    addMesh(head, new THREE.SphereGeometry(0.04, 16, 12), irisOuter, ex - s * 0.002, ey - 0.003, 0.173, { sx: 0.85, sy: 1.04, sz: 0.26, cast: false });
    addMesh(head, new THREE.SphereGeometry(0.028, 14, 10), irisInner, ex - s * 0.002, ey - 0.007, 0.183, { sx: 0.88, sy: 1.02, sz: 0.22, cast: false });
    addMesh(head, new THREE.SphereGeometry(0.015, 10, 8), pupil, ex - s * 0.002, ey - 0.004, 0.189, { sx: 0.8, sy: 1.08, sz: 0.3, cast: false });
    // catchlights
    addMesh(head, new THREE.SphereGeometry(0.011, 8, 6), glint, ex - 0.015, ey + 0.021, 0.192, { cast: false, sz: 0.5 });
    addMesh(head, new THREE.SphereGeometry(0.0055, 8, 6), glint, ex + 0.014, ey - 0.014, 0.191, { cast: false, sz: 0.5 });
    // upper lash line + outer wing
    const lash = box(head, hair, 0.082, 0.019, 0.024, ex, ey + 0.039, 0.178, { rz: s * -0.11, cast: false });
    lash.rotation.y = s * -0.22;
    const wing = box(head, hair, 0.032, 0.013, 0.02, ex + s * 0.039, ey + 0.03, 0.171, { rz: s * -0.52, cast: false });
    wing.rotation.y = s * -0.46;
    // eyelid crease
    box(head, skinShade, 0.072, 0.006, 0.016, ex, ey + 0.058, 0.17, { rz: s * -0.06, cast: false }).rotation.y = s * -0.22;
    // eyebrow (peeks out beneath the parted fringe)
    const brow = box(head, hair, 0.07, 0.012, 0.02, ex + s * 0.004, ey + 0.071, 0.172, { rz: s * 0.1, cast: false });
    brow.rotation.y = s * -0.22;
    // lower lid hint
    box(head, skinShade, 0.05, 0.006, 0.014, ex, ey - 0.041, 0.172, { cast: false }).rotation.y = s * -0.22;
  }
  // nose: bridge shadow + tip
  box(head, skinShade, 0.011, 0.038, 0.015, 0, -0.008, 0.174, { cast: false });
  addMesh(head, new THREE.SphereGeometry(0.016, 10, 8), skinShade, 0, -0.032, 0.18, { sx: 0.85, sy: 1.08, sz: 0.95, cast: false });
  // mouth: calm gentle smile
  box(head, lips, 0.036, 0.0075, 0.013, 0, -0.092, 0.158, { cast: false });
  for (const s of [-1, 1]) {
    box(head, lips, 0.018, 0.007, 0.012, s * 0.025, -0.089, 0.156, { rz: s * 0.34, ry: s * -0.32, cast: false });
  }
  box(head, skinShade, 0.02, 0.0075, 0.011, 0, -0.102, 0.154, { cast: false });

  // ============================================================
  //  HAIR (layered, smooth — no spikes)
  // ============================================================
  const hairRoot = new THREE.Group();
  head.add(hairRoot);
  // 1) tilted cap covering crown, temples and back of skull (tilted back to open the hairline)
  {
    const capGeo = new THREE.SphereGeometry(0.22, 36, 20, 0, TAU, 0, Math.PI * 0.6);
    addMesh(hairRoot, capGeo, hair, 0, 0.05, -0.03, { rx: -0.5, sx: 0.975, sy: 0.97, ...cast });
  }
  // 2) back / nape volume + side volume
  addMesh(hairRoot, new THREE.SphereGeometry(0.186, 24, 16), hair, 0, 0.012, -0.07, { ...cast, sx: 0.955, sy: 0.99, sz: 0.92 });
  for (const s of [-1, 1]) {
    addMesh(hairRoot, new THREE.SphereGeometry(0.115, 18, 14), hair, s * 0.122, 0.032, -0.038, { ...cast, sx: 0.8, sy: 1.03, sz: 1.0 });
  }
  const lock = (pts, opts) => { const m = hairLock(pts, { center: [0, 0.03, -0.01], mat: hair, ...opts }); hairRoot.add(m); return m; };

  // 3) fringe / bangs — parted near the centre and swept to both sides, revealing the forehead
  lock([[0.02, 0.2, 0.112], [0.075, 0.165, 0.178], [0.116, 0.116, 0.204], [0.142, 0.068, 0.207], [0.166, 0.026, 0.195]], { width: 0.09, thickness: 0.034 });
  lock([[0.036, 0.202, 0.118], [0.062, 0.172, 0.18], [0.08, 0.138, 0.202], [0.094, 0.108, 0.207], [0.1, 0.08, 0.2]], { width: 0.058, thickness: 0.027 });
  lock([[-0.025, 0.2, 0.114], [-0.066, 0.168, 0.178], [-0.096, 0.128, 0.202], [-0.12, 0.09, 0.206], [-0.136, 0.058, 0.196]], { width: 0.08, thickness: 0.032 });
  lock([[-0.02, 0.204, 0.12], [-0.042, 0.178, 0.182], [-0.057, 0.15, 0.203], [-0.064, 0.122, 0.209], [-0.068, 0.098, 0.203]], { width: 0.05, thickness: 0.025 });
  lock([[-0.004, 0.206, 0.127], [-0.03, 0.18, 0.187], [-0.052, 0.156, 0.205], [-0.064, 0.138, 0.207]], { width: 0.036, thickness: 0.019, mat: hairSheen });
  // temple locks framing the face
  lock([[-0.088, 0.186, 0.092], [-0.146, 0.13, 0.152], [-0.178, 0.056, 0.176], [-0.192, -0.024, 0.168], [-0.188, -0.092, 0.15]], { width: 0.074, thickness: 0.033 });
  lock([[0.088, 0.186, 0.092], [0.146, 0.132, 0.152], [0.18, 0.06, 0.176], [0.195, -0.02, 0.166], [0.191, -0.085, 0.148]], { width: 0.072, thickness: 0.033 });
  // sideburn strands in front of ears
  lock([[-0.152, 0.125, 0.03], [-0.186, 0.07, 0.064], [-0.197, 0.008, 0.068], [-0.19, -0.052, 0.06]], { width: 0.052, thickness: 0.027 });
  lock([[0.152, 0.125, 0.03], [0.186, 0.072, 0.064], [0.199, 0.01, 0.068], [0.192, -0.048, 0.06]], { width: 0.05, thickness: 0.027 });

  // 4) soft top layers sweeping across the crown
  lock([[-0.1, 0.215, 0.0], [-0.025, 0.248, 0.048], [0.055, 0.246, 0.082], [0.125, 0.218, 0.098], [0.172, 0.175, 0.092]], { width: 0.085, thickness: 0.032, mat: hair });
  lock([[-0.12, 0.195, -0.055], [-0.045, 0.238, -0.016], [0.04, 0.242, 0.014], [0.115, 0.22, 0.03], [0.16, 0.185, 0.026]], { width: 0.078, thickness: 0.03, mat: hair });
  lock([[0.072, 0.224, -0.078], [0.122, 0.204, -0.038], [0.16, 0.17, 0.0], [0.182, 0.128, 0.04]], { width: 0.058, thickness: 0.028, mat: hair });
  // small natural flick at the crown
  lock([[0.006, 0.242, -0.018], [0.02, 0.274, 0.004], [0.042, 0.284, 0.04], [0.058, 0.268, 0.076]], { width: 0.036, thickness: 0.02, mat: hair });

  // 5) layered back hair — overlapping strands that follow the skull and taper at the nape
  lock([[0.0, 0.19, -0.14], [0.004, 0.125, -0.212], [0.008, 0.042, -0.25], [0.01, -0.042, -0.234], [0.01, -0.125, -0.182]], { width: 0.092, thickness: 0.036 });
  lock([[-0.058, 0.186, -0.132], [-0.074, 0.12, -0.206], [-0.08, 0.04, -0.246], [-0.088, -0.038, -0.23], [-0.092, -0.112, -0.186]], { width: 0.088, thickness: 0.034 });
  lock([[0.058, 0.186, -0.132], [0.074, 0.12, -0.206], [0.08, 0.04, -0.246], [0.088, -0.038, -0.23], [0.092, -0.112, -0.186]], { width: 0.088, thickness: 0.034 });
  lock([[-0.126, 0.146, -0.098], [-0.15, 0.085, -0.166], [-0.156, 0.006, -0.21], [-0.15, -0.066, -0.196], [-0.13, -0.128, -0.165]], { width: 0.076, thickness: 0.03 });
  lock([[0.126, 0.146, -0.098], [0.15, 0.085, -0.166], [0.156, 0.006, -0.21], [0.15, -0.066, -0.196], [0.13, -0.128, -0.165]], { width: 0.076, thickness: 0.03 });
  lock([[-0.104, 0.186, -0.092], [-0.128, 0.132, -0.162], [-0.132, 0.065, -0.208], [-0.128, 0.012, -0.21]], { width: 0.062, thickness: 0.028, mat: hair });
  lock([[0.104, 0.186, -0.092], [0.128, 0.132, -0.162], [0.132, 0.065, -0.208], [0.128, 0.012, -0.21]], { width: 0.062, thickness: 0.028, mat: hair });
  // nape wisps
  lock([[-0.04, 0.02, -0.192], [-0.05, -0.05, -0.205], [-0.055, -0.11, -0.182], [-0.05, -0.155, -0.152]], { width: 0.052, thickness: 0.024 });
  lock([[0.04, 0.02, -0.192], [0.05, -0.05, -0.205], [0.055, -0.11, -0.182], [0.05, -0.155, -0.152]], { width: 0.052, thickness: 0.024 });

  // 6) subtle sheen strands (front + back)
  lock([[-0.062, 0.193, 0.148], [-0.096, 0.158, 0.192], [-0.122, 0.12, 0.206], [-0.138, 0.09, 0.202]], { width: 0.028, thickness: 0.015, mat: hairSheen });
  lock([[0.07, 0.193, 0.14], [0.102, 0.162, 0.184], [0.124, 0.128, 0.198], [0.136, 0.1, 0.198]], { width: 0.026, thickness: 0.014, mat: hairSheen });
  lock([[-0.06, 0.224, 0.058], [0.012, 0.248, 0.08], [0.088, 0.238, 0.092], [0.142, 0.208, 0.092]], { width: 0.024, thickness: 0.013, mat: hairHi });
  lock([[-0.045, 0.2, -0.12], [-0.025, 0.15, -0.196], [-0.004, 0.09, -0.242], [0.006, 0.04, -0.252]], { width: 0.026, thickness: 0.013, mat: hairSheen });
  lock([[0.05, 0.19, -0.118], [0.068, 0.14, -0.188], [0.076, 0.085, -0.234], [0.082, 0.03, -0.246]], { width: 0.024, thickness: 0.012, mat: hairHi });

  // ============================================================
  //  ANIMATION
  // ============================================================
  let phase = 0;
  let blend = 0;
  let turnLean = 0;

  function update(dt, t, state = {}) {
    const speed = state.speed || 0;
    const moving = !!state.moving;
    const targetBlend = moving ? clamp(speed / 6.0, 0, 1.15) : 0;
    blend = damp(blend, targetBlend, 9, dt);
    if (moving) phase += dt * (2.4 + speed * 1.12);
    const sw = Math.sin(phase);
    const cw = Math.cos(phase);
    const b = clamp(blend, 0, 1.15);

    // legs
    legL.hip.rotation.x = -sw * 0.68 * b;
    legR.hip.rotation.x = sw * 0.68 * b;
    legL.knee.rotation.x = 0.05 + (0.08 + Math.max(0, cw) * 0.92) * b;
    legR.knee.rotation.x = 0.05 + (0.08 + Math.max(0, -cw) * 0.92) * b;
    legL.foot.rotation.x = -(legL.hip.rotation.x + legL.knee.rotation.x) * 0.62;
    legR.foot.rotation.x = -(legR.hip.rotation.x + legR.knee.rotation.x) * 0.62;

    // arms
    const idleSway = Math.sin(t * 1.6) * 0.022;
    armL.shoulder.rotation.x = sw * 0.5 * b + idleSway;
    armR.shoulder.rotation.x = -sw * 0.5 * b - idleSway;
    armL.shoulder.rotation.z = 0.075 + 0.035 * b + Math.sin(t * 1.6) * 0.01;
    armR.shoulder.rotation.z = -0.075 - 0.035 * b - Math.sin(t * 1.6) * 0.01;
    armL.elbow.rotation.x = -0.22 - Math.max(0, -sw) * 0.4 * b - Math.sin(t * 1.6) * 0.025;
    armR.elbow.rotation.x = -0.22 - Math.max(0, sw) * 0.4 * b + Math.sin(t * 1.6) * 0.025;

    // body bob & lean
    const bob = Math.abs(Math.sin(phase)) * 0.05 * b + Math.sin(t * 1.7) * 0.01;
    rig.position.y = bob;
    turnLean = damp(turnLean, clamp(state.turning || 0, -1.2, 1.2), 8, dt);
    rig.rotation.x = 0.075 * b + Math.sin(t * 1.7) * 0.005;
    rig.rotation.z = -turnLean * 0.09 + Math.sin(t * 0.85) * 0.01 * (1 - Math.min(1, b));

    // head & hair secondary motion
    head.rotation.x = -0.04 * b + Math.sin(t * 1.2) * 0.014 - Math.sin(phase * 2) * 0.016 * b;
    head.rotation.y = Math.sin(t * 0.55) * 0.1 * (1 - Math.min(1, b * 0.65));
    head.rotation.z = Math.sin(t * 0.8) * 0.018 * (1 - Math.min(1, b));
    hairRoot.rotation.x = Math.sin(phase * 2 + 0.6) * 0.012 * b + Math.sin(t * 1.3) * 0.004 - 0.02 * b;
    hairRoot.rotation.z = Math.sin(phase + 0.4) * 0.008 * b;

    // coat panels
    const wave = Math.sin(t * 2.4) * 0.032;
    tailBackL.rotation.x = 0.08 + 0.32 * b + Math.sin(phase * 2 + 0.3) * 0.085 * b + wave;
    tailBackR.rotation.x = 0.08 + 0.32 * b + Math.sin(phase * 2 + 1.5) * 0.085 * b + Math.sin(t * 2.2 + 1.1) * 0.032;
    tailBackL.rotation.z = 0.05 + 0.07 * b + Math.sin(phase) * 0.03 * b;
    tailBackR.rotation.z = -0.05 - 0.07 * b - Math.sin(phase) * 0.03 * b;
    sideHL.rotation.x = 0.03 + 0.2 * b + Math.sin(phase * 2 + 0.9) * 0.055 * b + wave * 0.6;
    sideHR.rotation.x = 0.03 + 0.2 * b + Math.sin(phase * 2 + 2.2) * 0.055 * b + wave * 0.6;
    sideHL.rotation.z = 0.05 + 0.14 * b;
    sideHR.rotation.z = -0.05 - 0.14 * b;
    frontL.rotation.x = 0.02 + 0.14 * b + Math.sin(phase * 2 + 0.5) * 0.035 * b;
    frontR.rotation.x = 0.02 + 0.14 * b + Math.sin(phase * 2 + 1.9) * 0.035 * b;
    frontL.rotation.z = 0.025 + 0.05 * b;
    frontR.rotation.z = -0.025 - 0.05 * b;

    // sword bounce
    swordA.rotation.x = -0.1 + Math.sin(phase * 2 + 0.4) * 0.018 * b;
    swordB.rotation.x = -0.085 + Math.sin(phase * 2 + 1.3) * 0.018 * b;

    // ground ring
    const pulse = 1 + Math.sin(t * 2.6) * 0.05;
    ring.scale.set(pulse, pulse, 1);
    ring2.scale.set(pulse, pulse, 1);
    ringMat.opacity = 0.32 + Math.sin(t * 2.6) * 0.08;
  }

  return {
    root,
    rig,
    update,
    get phase() { return phase; },
    parts: { head, legL, legR, armL, armR, tailBackL, tailBackR },
  };
}
