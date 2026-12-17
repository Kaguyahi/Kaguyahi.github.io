import * as THREE from 'three';
import { TAU, clamp, mulberry32 } from './utils.js';

// ============================================================
//  Sculpt / cloth / armor geometry kit for the hero model
// ============================================================
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Smooth lofted limb / torso. rings: [y, rx, rz, z0?, x0?] ordered top -> bottom.
export function loftGeo(rings, radial = 16, { capTop = true, capBottom = true } = {}) {
  const pos = [], uv = [], idx = [];
  const n = rings.length;
  for (let r = 0; r < n; r++) {
    const [y, rx, rz, z0 = 0, x0 = 0] = rings[r];
    for (let k = 0; k < radial; k++) {
      const a = (k / radial) * TAU;
      pos.push(x0 + Math.cos(a) * rx, y, z0 + Math.sin(a) * rz);
      uv.push(k / radial, r / Math.max(1, n - 1));
    }
  }
  for (let r = 0; r < n - 1; r++) {
    for (let k = 0; k < radial; k++) {
      const k2 = (k + 1) % radial;
      const a = r * radial + k, b = r * radial + k2;
      const c = (r + 1) * radial + k, d = (r + 1) * radial + k2;
      idx.push(a, c, b, b, c, d);
    }
  }
  let count = n * radial;
  if (capTop) {
    const [y, , , z0 = 0, x0 = 0] = rings[0];
    const ci = count / 1;
    pos.push(x0, y + 0.006, z0); uv.push(0.5, 0);
    for (let k = 0; k < radial; k++) {
      const k2 = (k + 1) % radial;
      idx.push(ci, k2, k);
    }
    count += 1;
  }
  if (capBottom) {
    const [y, , , z0 = 0, x0 = 0] = rings[n - 1];
    const ci = count;
    pos.push(x0, y - 0.006, z0); uv.push(0.5, 1);
    const base = (n - 1) * radial;
    for (let k = 0; k < radial; k++) {
      const k2 = (k + 1) % radial;
      idx.push(ci, base + k, base + k2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Curved armor / cloth shell segment around Y, angles measured from +X toward +Z.
export function shellGeo(rTop, rBot, h, arcStart, arcLen, thick = 0.016, seg = 12, { caps = true } = {}) {
  const pos = [], idx = [];
  const full = arcLen >= TAU - 0.02;
  for (let k = 0; k <= seg; k++) {
    const a = arcStart + (arcLen * k) / seg;
    const ca = Math.cos(a), sa = Math.sin(a);
    pos.push(ca * rTop, h / 2, sa * rTop);                     // 0 outer top
    pos.push(ca * rBot, -h / 2, sa * rBot);                    // 1 outer bottom
    pos.push(ca * (rTop - thick), h / 2, sa * (rTop - thick)); // 2 inner top
    pos.push(ca * (rBot - thick), -h / 2, sa * (rBot - thick));// 3 inner bottom
  }
  for (let k = 0; k < seg; k++) {
    const A = k * 4, B = A + 1, C = A + 4, D = A + 5;
    const IA = A + 2, IB = A + 3, IC = C + 2, ID = C + 3;
    // outer + inner walls
    idx.push(A, C, B, B, C, D);
    idx.push(IA, IB, IC, IB, ID, IC);
    // top + bottom rims
    idx.push(A, IA, C, IA, IC, C);
    idx.push(B, D, IB, IB, D, ID);
  }
  if (caps && !full) {
    const E = seg * 4;
    idx.push(0, 1, 3, 0, 3, 2);
    idx.push(E, E + 3, E + 1, E, E + 2, E + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Hanging cloth panel with pointed hem, gentle billow and vertical folds. Origin at top center.
// u in [-1,1] across, v in [0,1] downward. DoubleSide material expected.
export function clothTailGeo({ wTop, wBot, h, point = 0.06, bulge = 0.05, fold = 0.022, wrap = 0.0, seam = 0.0, segX = 6, segY = 9 }) {
  const pos = [], uv = [], idx = [];
  const rows = segY + 1, cols = segX + 1;
  for (let j = 0; j < rows; j++) {
    const v = j / segY;
    const halfW = (wTop / 2) + ((wBot / 2) - (wTop / 2)) * Math.pow(v, 0.92);
    for (let i = 0; i < cols; i++) {
      const u = (i / segX) * 2 - 1;
      const au = Math.abs(u);
      const x = u * halfW;
      const y = -v * h - point * v * v * Math.pow(1 - au, 1.25);
      let z = bulge * Math.sin(Math.PI * v * 0.86) * (0.35 + 0.65 * (1 - au * 0.65));
      z += fold * Math.sin(u * Math.PI * 2.2 + v * 2.4) * v * (0.3 + 0.7 * au);
      z += wrap * (u * u - 0.33) * (0.35 + 0.65 * v);
      z += seam * Math.pow(au, 1.6) * v;
      pos.push(x, y, z);
      uv.push(i / segX, v);
    }
  }
  for (let j = 0; j < segY; j++) {
    for (let i = 0; i < segX; i++) {
      const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function tubeGeo(points, radius, radial = 6, segs = 0, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => (Array.isArray(p) ? V3(p[0], p[1], p[2]) : p)), closed, 'catmullrom', 0.5);
  return new THREE.TubeGeometry(curve, segs || Math.max(10, points.length * 6), radius, radial, closed);
}

// ============================================================
//  Torso parametric surface (torso-local coordinates, y from 0 waist -> 0.56 neck)
// ============================================================
export const TORSO_RINGS = [
  [0.56, 0.083, 0.074],
  [0.52, 0.155, 0.097],
  [0.47, 0.198, 0.111],
  [0.41, 0.206, 0.120],
  [0.33, 0.189, 0.118],
  [0.24, 0.162, 0.110],
  [0.15, 0.137, 0.099],
  [0.07, 0.129, 0.094],
  [0.0, 0.135, 0.098],
];
const TORSO_ASC = [...TORSO_RINGS].sort((a, b) => a[0] - b[0]);

export function torsoRad(y) {
  const yy = clamp(y, 0, 0.56);
  for (let i = 0; i < TORSO_ASC.length - 1; i++) {
    const a = TORSO_ASC[i], b = TORSO_ASC[i + 1];
    if (yy >= a[0] && yy <= b[0]) {
      const t = (yy - a[0]) / Math.max(1e-5, b[0] - a[0]);
      return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    }
  }
  const e = yy > 0.56 ? TORSO_ASC[TORSO_ASC.length - 1] : TORSO_ASC[0];
  return [e[1], e[2]];
}

// ang = 0 at front center (+Z), positive toward +X (character's left / viewer right)
export function torsoPoint(y, ang, off = 0) {
  const [rx, rz] = torsoRad(y);
  const sa = Math.sin(ang), ca = Math.cos(ang);
  // approximate outward offset
  const nx = sa / Math.max(0.02, rx), nz = ca / Math.max(0.02, rz);
  const nl = Math.hypot(nx, nz) || 1;
  return V3(sa * (rx + off * (nx / nl) * 1.0), y, ca * (rz + off * (nz / nl) * 1.0));
}

// Patch that conforms to the torso between y0 and y1 with half-angle halfAng(t) (t=0 bottom..1 top)
export function torsoPatchGeo({ y0, y1, halfAng, rows = 10, cols = 6, off = 0.006, shape = null }) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const y = y0 + (y1 - y0) * t;
    for (let i = 0; i <= cols; i++) {
      const u = (i / cols) * 2 - 1;
      let yv = y;
      if (shape) yv = shape(u, t, y);
      const ang = u * halfAng(t);
      const p = torsoPoint(yv, ang, off);
      pos.push(p.x, p.y, p.z);
      uv.push(i / cols, t);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Band on the torso between angular edges angRange(t) = [angA, angB] (t=0 bottom .. 1 top)
export function torsoSpanGeo({ y0, y1, angRange, rows = 12, cols = 4, off = 0.009 }) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const y = y0 + (y1 - y0) * t;
    const [aA, aB] = angRange(t);
    for (let i = 0; i <= cols; i++) {
      const u = i / cols;
      const p = torsoPoint(y, aA + (aB - aA) * u, off);
      pos.push(p.x, p.y, p.z);
      uv.push(u, t);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Ribbon following a (y, angle) path on the torso (leather harness / belts / piping base)
export function torsoRibbonGeo(path, width = 0.05, off = 0.012, rows = 18, cols = 2) {
  const curve = new THREE.CatmullRomCurve3(path.map(([y, a]) => V3(y, a, 0)), false, 'catmullrom', 0.4);
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const p0 = curve.getPointAt(t);
    const p1 = curve.getPointAt(Math.min(1, t + 0.01));
    const p2 = curve.getPointAt(Math.max(0, t - 0.01));
    const y = p0.x, ang = p0.y;
    const [, rz] = torsoRad(y);
    // tangent in (y, arcLength) space, perpendicular gives width direction
    const ty = p1.x - p2.x, ta = (p1.y - p2.y) * rz;
    const tl = Math.hypot(ty, ta) || 1;
    const py = -ta / tl, pa = ty / tl; // perpendicular (y, arc)
    for (let i = 0; i <= cols; i++) {
      const u = (i / cols) * 2 - 1;
      const dy = py * (width / 2) * u;
      const da = (pa * (width / 2) * u) / Math.max(0.03, rz);
      const p = torsoPoint(clamp(y + dy, 0, 0.56), ang + da, off);
      pos.push(p.x, p.y, p.z);
      uv.push(i / cols, t);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function torsoArcPoints(y, a0, a1, off = 0.008, n = 16) {
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push(torsoPoint(y, a0 + ((a1 - a0) * i) / n, off));
  return pts;
}

// ============================================================
//  Sculpted hair strand (flattened tapered tube + vertex-colour sheen gradient)
// ============================================================
export function hairLockGeo(points, {
  width = 0.05, thickness = 0.024, segs = 14, radial = 8,
  center = [0, 0.02, -0.01], power = 0.74, bulge = 0.7,
  rootShade = 0.56, midShade = 1.0, tipShade = 1.12,
} = {}) {
  const pts = points.map((p) => V3(p[0], p[1], p[2]));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  const c = V3(center[0], center[1], center[2]);
  const pos = [], col = [], uv = [], idx = [];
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
    // stream-like: root slim, body full, sharp tip
    const wProf = Math.pow(1 - u, power) * (bulge + (1 - bulge) * Math.sin(Math.PI * Math.min(1, u * 1.55 + 0.06)));
    const thProf = Math.pow(1 - u, 0.6) * (0.74 + 0.26 * Math.sin(Math.PI * Math.min(1, u * 1.3 + 0.1)));
    const w = Math.max(0.0007, width * 0.5 * wProf);
    const th = Math.max(0.0005, thickness * 0.5 * thProf);
    let shade = u < 0.42
      ? rootShade + (midShade - rootShade) * Math.sin((u / 0.42) * Math.PI * 0.5)
      : midShade + (tipShade - midShade) * Math.pow((u - 0.42) / 0.58, 1.2);
    // hue shifts slightly cooler toward tip
    const cr = clamp(shade * 0.9, 0, 1.4), cg = clamp(shade * 0.96, 0, 1.4), cb = clamp(shade * 1.1, 0, 1.4);
    for (let k = 0; k < radial; k++) {
      const a = (k / radial) * TAU;
      const cs = Math.cos(a) * w, sn = Math.sin(a) * th;
      pos.push(
        p.x + S.x * cs + O.x * sn,
        p.y + S.y * cs + O.y * sn,
        p.z + S.z * cs + O.z * sn,
      );
      // brighter ridge on the outer face, darker on the inner side
      const sideK = 0.82 + 0.24 * Math.max(0, Math.sin(a));
      col.push(clamp(cr * sideK, 0, 1.4), clamp(cg * sideK, 0, 1.4), clamp(cb * sideK, 0, 1.4));
      uv.push(k / radial, u);
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let k = 0; k < radial; k++) {
      const k2 = (k + 1) % radial;
      const a = i * radial + k, b = i * radial + k2;
      const c2 = (i + 1) * radial + k, d = (i + 1) * radial + k2;
      idx.push(a, c2, b, b, c2, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Small deterministic helper
export function rngFrom(seed) { return mulberry32(seed); }
