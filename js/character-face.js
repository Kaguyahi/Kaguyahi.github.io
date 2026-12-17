import * as THREE from 'three';
import { TAU, clamp } from './utils.js';
import { V3 } from './character-kit.js';

// ============================================================
//  Anime face kit: painted eye / mouth textures on curved patches
// ============================================================
function makeCanvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function canvasTex(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export function makeEyeTexture() {
  const [c, x] = makeCanvas(256, 320);
  x.clearRect(0, 0, 256, 320);
  x.lineCap = 'round';
  x.lineJoin = 'round';

  // sclera (almond shape)
  const sclera = () => {
    x.beginPath();
    x.moveTo(32, 186);
    x.bezierCurveTo(70, 102, 158, 66, 222, 130);
    x.quadraticCurveTo(236, 146, 231, 168);
    x.bezierCurveTo(196, 246, 92, 254, 32, 186);
    x.closePath();
  };
  sclera();
  let g = x.createLinearGradient(0, 80, 0, 250);
  g.addColorStop(0, '#c3d0e0');
  g.addColorStop(0.42, '#f4f5f6');
  g.addColorStop(1, '#fffdf8');
  x.fillStyle = g;
  x.fill();

  // clip everything inside the eye white
  x.save();
  sclera();
  x.clip();

  // soft upper shadow cast by the lashes
  g = x.createLinearGradient(0, 64, 0, 206);
  g.addColorStop(0, 'rgba(36, 58, 92, 0.42)');
  g.addColorStop(0.45, 'rgba(72, 98, 130, 0.14)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 40, 256, 200);

  // iris
  const ix = 130, iy = 164, irx = 55, iry = 77;
  x.save();
  x.beginPath();
  x.ellipse(ix, iy, irx, iry, 0, 0, TAU);
  g = x.createLinearGradient(0, iy - iry, 0, iy + iry);
  g.addColorStop(0, '#0d1d3a');
  g.addColorStop(0.34, '#1c3f70');
  g.addColorStop(0.62, '#3675ab');
  g.addColorStop(0.84, '#6fbde2');
  g.addColorStop(1, '#c2eff8');
  x.fillStyle = g;
  x.fill();

  // inner radial glow, biased to the lower half
  x.save();
  x.clip();
  const rg = x.createRadialGradient(ix, iy + 42, 3, ix, iy + 26, 72);
  rg.addColorStop(0, 'rgba(188, 244, 255, 0.78)');
  rg.addColorStop(0.42, 'rgba(96, 190, 228, 0.34)');
  rg.addColorStop(1, 'rgba(30, 80, 140, 0)');
  x.fillStyle = rg;
  x.fillRect(ix - irx, iy - 10, irx * 2, iry + 20);
  // radial fibres
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU + 0.12;
    const r0 = 26 + (i % 3) * 5;
    const r1 = 50 + (i % 4) * 8;
    x.strokeStyle = i % 2 ? 'rgba(196, 240, 255, 0.22)' : 'rgba(6, 16, 38, 0.22)';
    x.lineWidth = i % 2 ? 3 : 4;
    x.beginPath();
    x.moveTo(ix + Math.cos(a) * r0, iy + Math.sin(a) * r0 * 1.25);
    x.lineTo(ix + Math.cos(a) * r1, iy + Math.sin(a) * r1 * 1.28);
    x.stroke();
  }
  // top shadow inside the iris
  g = x.createLinearGradient(0, iy - iry, 0, iy - 6);
  g.addColorStop(0, 'rgba(4, 10, 26, 0.78)');
  g.addColorStop(0.55, 'rgba(8, 20, 44, 0.28)');
  g.addColorStop(1, 'rgba(8, 20, 44, 0)');
  x.fillStyle = g;
  x.fillRect(ix - irx, iy - iry, irx * 2, iry);
  // bright reflected crescent at the bottom
  g = x.createLinearGradient(0, iy + 22, 0, iy + iry);
  g.addColorStop(0, 'rgba(190, 242, 255, 0)');
  g.addColorStop(1, 'rgba(214, 248, 255, 0.62)');
  x.fillStyle = g;
  x.beginPath();
  x.ellipse(ix, iy + 44, 38, 24, 0, 0, TAU);
  x.fill();
  x.restore();

  // limbal ring
  x.strokeStyle = '#0b1830';
  x.lineWidth = 6;
  x.beginPath();
  x.ellipse(ix, iy, irx - 1, iry - 1, 0, 0, TAU);
  x.stroke();
  // pupil
  x.fillStyle = '#060d19';
  x.beginPath();
  x.ellipse(ix, iy - 4, 23, 34, 0, 0, TAU);
  x.fill();
  // soft pupil rim
  x.strokeStyle = 'rgba(34, 66, 110, 0.55)';
  x.lineWidth = 3;
  x.stroke();
  // upper iris shade (again, to sit above pupil)
  g = x.createLinearGradient(0, iy - iry, 0, iy - 12);
  g.addColorStop(0, 'rgba(4, 9, 22, 0.62)');
  g.addColorStop(1, 'rgba(4, 9, 22, 0)');
  x.fillStyle = g;
  x.fillRect(ix - irx, iy - iry, irx * 2, iry);

  // catchlights
  x.save();
  x.translate(ix - 26, iy - 34);
  x.rotate(-0.28);
  g = x.createRadialGradient(0, 0, 1, 0, 0, 23);
  g.addColorStop(0, 'rgba(255,255,255,0.98)');
  g.addColorStop(0.72, 'rgba(255,255,255,0.92)');
  g.addColorStop(1, 'rgba(230,248,255,0)');
  x.fillStyle = g;
  x.beginPath();
  x.ellipse(0, 0, 17, 22, 0, 0, TAU);
  x.fill();
  x.restore();
  x.fillStyle = 'rgba(255,255,255,0.92)';
  x.beginPath();
  x.ellipse(ix + 26, iy + 28, 8.5, 10.5, 0.2, 0, TAU);
  x.fill();
  x.fillStyle = 'rgba(255,255,255,0.72)';
  x.beginPath();
  x.arc(ix - 8, iy - 6, 4.2, 0, TAU);
  x.fill();
  x.restore(); // iris clip

  // inner eye corner hint (pinkish tear duct)
  x.fillStyle = 'rgba(214, 142, 138, 0.55)';
  x.beginPath();
  x.ellipse(38, 186, 8, 5, 0.5, 0, TAU);
  x.fill();
  x.restore(); // sclera clip

  // upper lash — bold tapered ink shape with an outer wing
  x.fillStyle = '#0c1018';
  x.beginPath();
  x.moveTo(22, 188);
  x.bezierCurveTo(52, 105, 148, 44, 218, 112);
  x.bezierCurveTo(228, 122, 240, 118, 255, 98);   // wing tip
  x.bezierCurveTo(248, 128, 238, 144, 228, 152);  // wing underside
  x.bezierCurveTo(166, 86, 74, 116, 34, 192);     // back along the eye
  x.closePath();
  x.fill();
  // extra outer lash spikes
  x.beginPath();
  x.moveTo(214, 112); x.lineTo(240, 90); x.lineTo(226, 124); x.closePath(); x.fill();
  x.beginPath();
  x.moveTo(228, 150); x.lineTo(250, 146); x.lineTo(234, 164); x.closePath(); x.fill();
  x.beginPath();
  x.moveTo(196, 96); x.lineTo(220, 72); x.lineTo(212, 104); x.closePath(); x.fill();
  // soft brown gradient line just above the lash for depth
  x.strokeStyle = 'rgba(110, 70, 60, 0.42)';
  x.lineWidth = 5;
  x.beginPath();
  x.moveTo(44, 150);
  x.bezierCurveTo(86, 92, 152, 62, 204, 94);
  x.stroke();

  // eyelid crease
  x.strokeStyle = 'rgba(142, 92, 78, 0.6)';
  x.lineWidth = 4.5;
  x.beginPath();
  x.moveTo(58, 128);
  x.bezierCurveTo(102, 72, 168, 62, 210, 102);
  x.stroke();

  // lower lash line (thin, outer half)
  x.strokeStyle = 'rgba(58, 36, 40, 0.55)';
  x.lineWidth = 4.5;
  x.beginPath();
  x.moveTo(84, 238);
  x.quadraticCurveTo(144, 250, 210, 216);
  x.stroke();

  // lower lash outer flick
  x.strokeStyle = 'rgba(30, 24, 30, 0.7)';
  x.lineWidth = 4;
  x.beginPath();
  x.moveTo(196, 228); x.lineTo(224, 224);
  x.stroke();

  // faint warm blush under the eye
  g = x.createRadialGradient(130, 258, 2, 130, 258, 76);
  g.addColorStop(0, 'rgba(236, 150, 140, 0.16)');
  g.addColorStop(1, 'rgba(236, 150, 140, 0)');
  x.fillStyle = g;
  x.fillRect(40, 212, 180, 90);

  return canvasTex(c);
}

export function makeMouthTexture() {
  const [c, x] = makeCanvas(256, 128);
  x.clearRect(0, 0, 256, 128);
  x.lineCap = 'round';
  x.lineJoin = 'round';
  // soft lower lip tint
  let g = x.createRadialGradient(128, 90, 2, 128, 90, 56);
  g.addColorStop(0, 'rgba(206, 126, 118, 0.36)');
  g.addColorStop(1, 'rgba(206, 126, 118, 0)');
  x.fillStyle = g;
  x.beginPath(); x.ellipse(128, 90, 54, 16, 0, 0, TAU); x.fill();
  // upper lip shadow
  g = x.createRadialGradient(128, 66, 2, 128, 66, 46);
  g.addColorStop(0, 'rgba(150, 86, 82, 0.26)');
  g.addColorStop(1, 'rgba(150, 86, 82, 0)');
  x.fillStyle = g;
  x.beginPath(); x.ellipse(128, 68, 44, 10, 0, 0, TAU); x.fill();
  // calm gentle smile
  x.strokeStyle = 'rgba(88, 48, 46, 0.95)';
  x.lineWidth = 9;
  x.beginPath();
  x.moveTo(38, 58);
  x.bezierCurveTo(82, 76, 108, 82, 128, 77);
  x.bezierCurveTo(150, 82, 174, 74, 218, 54);
  x.stroke();
  // corner lift
  x.lineWidth = 6;
  x.strokeStyle = 'rgba(88, 48, 46, 0.8)';
  x.beginPath(); x.moveTo(38, 58); x.quadraticCurveTo(32, 55, 30, 49); x.stroke();
  x.beginPath(); x.moveTo(218, 54); x.quadraticCurveTo(224, 52, 227, 46); x.stroke();
  // lower lip highlight
  x.strokeStyle = 'rgba(250, 214, 202, 0.5)';
  x.lineWidth = 4;
  x.beginPath();
  x.moveTo(98, 93);
  x.quadraticCurveTo(128, 101, 160, 91);
  x.stroke();
  return canvasTex(c);
}

// ============================================================
//  Head shape
// ============================================================
export const HEAD_R = { x: 0.133, y: 0.165, z: 0.152 };

// Directional point on the sculpted head (dir is a unit-sphere direction)
export function headDeform(dx, dy, dz) {
  const len = Math.hypot(dx, dy, dz) || 1;
  dx /= len; dy /= len; dz /= len;
  let x = dx * HEAD_R.x, y = dy * HEAD_R.y, z = dz * HEAD_R.z;
  if (z > 0) z *= 0.955;
  // anime jawline: taper begins around the cheekbones and narrows to a soft pointed chin
  const t = clamp((-y + 0.015) / (HEAD_R.y + 0.015), 0, 1);
  if (t > 0) {
    const taper = 1 - 0.41 * Math.pow(t, 1.05);
    x *= taper;
    if (z > 0) z += 0.03 * Math.pow(t, 1.5) * (z / HEAD_R.z);
    z *= 1 - 0.06 * Math.pow(t, 1.8);
  }
  // soft cheeks
  const cheek = Math.exp(-Math.pow((y + 0.03) / 0.05, 2)) * clamp(dz, 0, 1) * 0.003;
  x += Math.sign(dx) * cheek * Math.abs(dx);
  return V3(x, y, z);
}

export function headGeo() {
  const g = new THREE.SphereGeometry(1, 48, 36);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = headDeform(p.getX(i), p.getY(i), p.getZ(i));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

// Surface point + outward normal at azimuth (0 = front) and elevation
export function headSurface(az, el, offset = 0) {
  const ce = Math.cos(el);
  const dx = Math.sin(az) * ce, dy = Math.sin(el), dz = Math.cos(az) * ce;
  const p = headDeform(dx, dy, dz);
  if (offset) {
    const nx = dx / HEAD_R.x, ny = dy / HEAD_R.y, nz = dz / HEAD_R.z;
    const nl = Math.hypot(nx, ny, nz) || 1;
    p.x += (nx / nl) * offset; p.y += (ny / nl) * offset; p.z += (nz / nl) * offset;
  }
  return p;
}

// Curved patch mapped onto the head. Geometry is centred on the patch centre (for blink scaling).
export function facePatchGeo({ az, el, dAz, dEl, side = 1, offset = 0.0038, cols = 8, rows = 8 }) {
  const center = headSurface(az, el, offset);
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= rows; j++) {
    const v = (j / rows) * 2 - 1;
    for (let i = 0; i <= cols; i++) {
      const u = (i / cols) * 2 - 1;
      const p = headSurface(az + u * dAz, el + v * dEl, offset).sub(center);
      pos.push(p.x, p.y, p.z);
      const tu = side > 0 ? (u + 1) / 2 : 1 - (u + 1) / 2;
      uv.push(tu, (v + 1) / 2);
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
  return { geo: g, center };
}

// Slender curved eyebrow strip hugging the brow ridge
export function browGeo(side) {
  const N = 12;
  const pos = [], idx = [];
  const halfWidthEl = (t) => 0.015 * (0.5 + 0.72 * Math.sin(Math.PI * clamp(t * 0.9 + 0.08, 0, 1)));
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const az = side * (0.185 + 0.5 * t);
    const el = 0.378 + 0.034 * Math.sin(Math.PI * t) - 0.04 * t;
    const hw = halfWidthEl(t);
    for (const s of [-1, 1]) {
      const p = headSurface(az, el + s * hw, 0.0045);
      pos.push(p.x, p.y, p.z);
    }
  }
  for (let i = 0; i < N; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    // orientation: material is DoubleSide
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
