import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, clamp, mulberry32 } from './utils.js';

// ============================================================
//  Realistic procedural vegetation
//  · textures: bark / leaf sprays / pine needles / blossoms / fern / lily pad
//  · geometry: branch tubes + curved alpha cards + real blade geometry
//  · performance: prototypes are built once and drawn with InstancedMesh,
//    wind is animated in the vertex shader (no per-frame CPU work)
// ============================================================

let ASSETS = null;
const windTime = { value: 0 };

// ------------------------------------------------------------
//  Canvas helpers
// ------------------------------------------------------------
function makeCanvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function toTex(canvas, { repeat = false, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
  } else {
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  }
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}
const rgba = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;

// ------------------------------------------------------------
//  Bark
// ------------------------------------------------------------
function makeBarkTexture() {
  const [c, x] = makeCanvas(256, 512);
  const rng = mulberry32(717);
  x.fillStyle = '#8f6d52'; x.fillRect(0, 0, 256, 512);
  // broad warm / cool patches
  for (let i = 0; i < 90; i++) {
    x.fillStyle = rng() > 0.45 ? rgba(182, 146, 112, 0.14 + rng() * 0.14) : rgba(66, 46, 32, 0.09 + rng() * 0.10);
    x.beginPath();
    x.ellipse(rng() * 256, rng() * 512, 8 + rng() * 26, 26 + rng() * 70, (rng() - 0.5) * 0.3, 0, TAU);
    x.fill();
  }
  // vertical fissures (two passes: soft shadow, crisp crack)
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < 42; i++) {
      const bx = rng() * 256, top = rng() * 512, len = 60 + rng() * 190;
      const amp = 4 + rng() * 8, ph = rng() * TAU;
      x.strokeStyle = pass === 0 ? rgba(48, 31, 21, 0.18 + rng() * 0.13) : rgba(34, 22, 15, 0.34 + rng() * 0.18);
      x.lineWidth = pass === 0 ? 5 + rng() * 7 : 1.2 + rng() * 2.2;
      x.lineCap = 'round';
      x.beginPath();
      for (let k = 0; k <= 12; k++) {
        const yy = top + (k / 12) * len;
        const xx = bx + Math.sin(k * 0.8 + ph) * amp + (rng() - 0.5) * 2;
        if (k === 0) x.moveTo(xx, yy); else x.lineTo(xx, yy);
      }
      x.stroke();
    }
  }
  // ridges highlight
  for (let i = 0; i < 60; i++) {
    const bx = rng() * 256, top = rng() * 512, len = 26 + rng() * 90;
    x.strokeStyle = rgba(214, 180, 142, 0.10 + rng() * 0.15);
    x.lineWidth = 1 + rng() * 2;
    x.beginPath();
    x.moveTo(bx, top); x.quadraticCurveTo(bx + (rng() - 0.5) * 5, top + len * 0.5, bx + (rng() - 0.5) * 4, top + len);
    x.stroke();
  }
  // moss / lichen flecks
  for (let i = 0; i < 26; i++) {
    x.fillStyle = rgba(126, 138, 86, 0.10 + rng() * 0.12);
    x.beginPath();
    x.ellipse(rng() * 256, rng() * 512, 4 + rng() * 12, 3 + rng() * 7, rng() * 3, 0, TAU);
    x.fill();
  }
  return toTex(c, { repeat: true, aniso: 4 });
}

// ------------------------------------------------------------
//  Leaf painter (neutral bright palette so instanceColor can tint)
// ------------------------------------------------------------
function drawLeaf2D(x, px, py, len, wid, ang, light = 1, bend = 0.10) {
  x.save();
  x.translate(px, py);
  x.rotate(ang);
  const v = (n) => clamp(Math.round(n * light), 0, 255);
  const g = x.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, rgba(v(184), v(202), v(162)));
  g.addColorStop(0.42, rgba(v(236), v(244), v(216)));
  g.addColorStop(0.78, rgba(v(224), v(236), v(202)));
  g.addColorStop(1, rgba(v(198), v(216), v(176)));
  x.fillStyle = g;
  x.beginPath();
  x.moveTo(0, 0);
  x.bezierCurveTo(len * 0.16, -wid * 1.18, len * 0.72, -wid * 0.88, len, -wid * bend * 0.4);
  x.bezierCurveTo(len * 0.72, wid * 0.82, len * 0.16, wid * 1.12, 0, 0);
  x.closePath();
  x.fill();
  // shaded underside half
  const sg = x.createLinearGradient(0, -wid, 0, wid);
  sg.addColorStop(0, 'rgba(255,255,240,0.10)');
  sg.addColorStop(0.5, 'rgba(255,255,255,0)');
  sg.addColorStop(1, 'rgba(42,62,34,0.16)');
  x.fillStyle = sg;
  x.fill();
  x.strokeStyle = 'rgba(50,70,38,0.32)';
  x.lineWidth = Math.max(1.4, len * 0.014);
  x.stroke();
  // midrib
  x.lineCap = 'round';
  x.strokeStyle = 'rgba(252,255,236,0.66)';
  x.lineWidth = Math.max(2, len * 0.03);
  x.beginPath();
  x.moveTo(len * 0.03, 0);
  x.quadraticCurveTo(len * 0.5, -wid * 0.14, len * 0.955, -wid * bend * 0.34);
  x.stroke();
  // lateral veins
  x.strokeStyle = 'rgba(66,90,46,0.34)';
  x.lineWidth = Math.max(1.1, len * 0.011);
  for (let i = 1; i <= 5; i++) {
    const t = i / 6.2;
    const vx = len * t;
    const vy = -wid * 0.12 * Math.sin(t * Math.PI);
    const ww = wid * 0.72 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.06));
    x.beginPath(); x.moveTo(vx, vy); x.quadraticCurveTo(vx + len * 0.07, vy - ww * 0.4, vx + len * 0.125, vy - ww * 0.86); x.stroke();
    x.beginPath(); x.moveTo(vx, vy); x.quadraticCurveTo(vx + len * 0.07, vy + ww * 0.36, vx + len * 0.11, vy + ww * 0.78); x.stroke();
  }
  // soft highlight along upper half
  x.strokeStyle = 'rgba(255,255,240,0.30)';
  x.lineWidth = Math.max(2, len * 0.036);
  x.beginPath();
  x.moveTo(len * 0.14, -wid * 0.46);
  x.quadraticCurveTo(len * 0.44, -wid * 0.80, len * 0.82, -wid * 0.36);
  x.stroke();
  x.restore();
}

function drawTwig(x, ox, oy, pts, width, color = 'rgba(160,146,108,0.95)') {
  x.save();
  x.strokeStyle = color;
  x.lineCap = 'round';
  x.lineJoin = 'round';
  x.lineWidth = width;
  x.beginPath();
  pts.forEach(([px, py], i) => { if (i === 0) x.moveTo(ox + px, oy + py); else x.lineTo(ox + px, oy + py); });
  x.stroke();
  x.restore();
}

// 4 cells, each 512×512 in a 1024 atlas
const LEAF_SPRAY_CELLS = [
  // cell 0: broad alternating spray
  {
    twig: [[244, 494], [240, 410], [252, 320], [248, 225], [270, 140], [292, 56]],
    leaves: [
      [244, 446, 154, 62, -2.62, 0.94], [247, 410, 166, 66, -0.64, 1.0],
      [247, 360, 162, 68, -2.38, 0.98], [251, 322, 168, 66, -0.58, 1.03],
      [250, 266, 158, 64, -2.50, 1.0], [256, 226, 152, 62, -0.86, 1.04],
      [262, 178, 142, 60, -2.02, 1.02], [272, 140, 132, 56, -1.22, 1.05],
      [286, 92, 122, 50, -1.52, 1.06],
    ],
  },
  // cell 1: dense smaller leaf cluster
  {
    twig: [[256, 496], [250, 420], [262, 340], [252, 255], [264, 170], [272, 86]],
    leaves: [
      [253, 462, 122, 48, -2.72, 0.94], [255, 438, 128, 50, -0.44, 0.98],
      [255, 408, 130, 52, -2.24, 0.96], [259, 380, 134, 52, -0.78, 1.0],
      [259, 345, 132, 52, -2.56, 1.0], [256, 314, 134, 50, -0.52, 1.03],
      [255, 280, 126, 48, -2.36, 1.02], [258, 248, 128, 48, -0.72, 1.04],
      [262, 212, 120, 46, -2.05, 1.03], [266, 180, 118, 44, -1.10, 1.05],
      [270, 142, 110, 42, -1.48, 1.06], [275, 100, 100, 40, -1.60, 1.07],
    ],
  },
  // cell 2: broad lobed silhouette
  {
    twig: [[250, 494], [248, 400], [266, 310], [258, 210], [282, 120], [300, 54]],
    leaves: [
      [249, 442, 176, 86, -2.56, 0.95], [251, 392, 190, 92, -0.60, 1.0],
      [258, 330, 190, 92, -2.36, 1.0], [264, 274, 176, 86, -0.68, 1.03],
      [263, 220, 162, 78, -2.20, 1.03], [274, 168, 148, 72, -1.10, 1.05],
      [286, 112, 134, 64, -1.42, 1.06],
    ],
  },
  // cell 3: slender willow-like leaves
  {
    twig: [[258, 498], [250, 420], [262, 330], [254, 240], [272, 150], [286, 66]],
    leaves: [
      [255, 456, 174, 44, -2.74, 0.94], [254, 432, 178, 44, -0.48, 0.98],
      [256, 392, 182, 46, -2.28, 0.98], [258, 364, 178, 44, -0.72, 1.0],
      [260, 326, 178, 44, -2.52, 1.0], [258, 296, 172, 44, -0.52, 1.03],
      [256, 260, 164, 42, -2.34, 1.02], [260, 228, 158, 42, -0.76, 1.04],
      [264, 192, 148, 40, -2.02, 1.04], [270, 158, 138, 38, -1.15, 1.05],
      [278, 112, 128, 36, -1.46, 1.06], [286, 74, 110, 32, -1.58, 1.07],
    ],
  },
];

function makeLeafAtlas(res = 1024) {
  const [c, x] = makeCanvas(res);
  const cell = res / 2;
  const S = cell / 512;
  for (let k = 0; k < 4; k++) {
    const ox = (k % 2) * cell, oy = ((k / 2) | 0) * cell;
    const data = LEAF_SPRAY_CELLS[k];
    x.save();
    x.beginPath(); x.rect(ox, oy, cell, cell); x.clip();
    drawTwig(x, ox, oy, data.twig.map(([px, py]) => [px * S, py * S]), 11 * S);
    for (const [px, py, len, wid, ang, light] of data.leaves) {
      drawLeaf2D(x, ox + px * S, oy + py * S, len * S, wid * S, ang, light);
    }
    x.restore();
  }
  return toTex(c, { aniso: 8 });
}

// ------------------------------------------------------------
//  Pine needle atlas (2×2 cells)
// ------------------------------------------------------------
function drawNeedleSpray(x, ox, oy, cell, variant, rng) {
  const S = cell / 256;
  const baseX = ox + (variant === 1 ? 120 : 128) * S;
  const baseY = oy + 250 * S;
  // central twig
  const twigPts = [];
  const curve = variant === 1 ? 10 : -6;
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    twigPts.push([baseX + Math.sin(t * 2.2) * curve * S, baseY - t * 238 * S]);
  }
  drawTwig(x, 0, 0, twigPts, 4.5 * S, 'rgba(134,118,86,0.95)');

  const layers = [
    { n: 46, a0: 0.95, len: [74, 92], lw: 2.5, l: 0.86, col: [126, 150, 118] },
    { n: 58, a0: 0.72, len: [58, 86], lw: 2.2, l: 1.0, col: [178, 202, 164] },
    { n: 46, a0: 0.55, len: [42, 66], lw: 1.7, l: 1.08, col: [214, 232, 198] },
  ];
  for (const ly of layers) {
    for (let i = 0; i < ly.n; i++) {
      const t = 0.08 + (i / ly.n) * 0.88;
      const bx = ox + baseX + Math.sin(t * 2.2) * curve * S;
      const by = baseY - t * 230 * S;
      const side = i % 2 === 0 ? 1 : -1;
      const tilt = ly.a0 * (0.55 + rng() * 0.8);
      const upBias = variant === 1 ? -0.1 : 0;
      const ang = -Math.PI / 2 + side * tilt + upBias;
      const len = (ly.len[0] + rng() * (ly.len[1] - ly.len[0])) * S * (0.72 + 0.42 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)));
      const ex = bx + Math.cos(ang) * len, ey = by + Math.sin(ang) * len;
      const mx = (bx + ex) / 2 + Math.cos(ang + side * 0.2) * 3 * S;
      const my = (by + ey) / 2 + Math.sin(ang + side * 0.2) * 3 * S;
      const v = ly.l * (0.86 + rng() * 0.24);
      x.strokeStyle = rgba(ly.col[0] * v, ly.col[1] * v, ly.col[2] * v, 0.95);
      x.lineWidth = ly.lw * S;
      x.lineCap = 'round';
      x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo(mx, my, ex, ey); x.stroke();
      // small highlight along needle
      x.strokeStyle = rgba(245, 252, 230, 0.20);
      x.lineWidth = Math.max(0.8, ly.lw * S * 0.4);
      x.beginPath(); x.moveTo(mx, my); x.lineTo(ex, ey); x.stroke();
    }
  }
  // a pair of short side twigs
  if (variant !== 1) {
    for (const [sy, dir] of [[150, 1], [122, -1]]) {
      const sx = baseX, px = sx + dir * 34 * S, py = baseY - (sy + 26) * S;
      drawTwig(x, ox, oy, [[sx, baseY - sy * S], [sx + dir * 16 * S, baseY - (sy + 10) * S], [px, py]], 2.6 * S, 'rgba(134,118,86,0.9)');
      for (let i = 0; i < 16; i++) {
        const t = i / 16;
        const bx = sx + dir * 34 * t * S, by = baseY - (sy + 26 * t) * S;
        const a = -Math.PI / 2 + dir * (0.55 + rng() * 0.7) * (i % 2 ? 1 : -0.7);
        const len = (36 + rng() * 26) * S;
        const v = 0.9 + rng() * 0.22;
        x.strokeStyle = rgba(188 * v, 212 * v, 172 * v, 0.92);
        x.lineWidth = 1.8 * S; x.lineCap = 'round';
        x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + Math.cos(a) * len, by + Math.sin(a) * len); x.stroke();
      }
    }
  }
}

function makePineAtlas(res = 512) {
  const [c, x] = makeCanvas(res);
  const cell = res / 2;
  const rng = mulberry32(313);
  for (let k = 0; k < 4; k++) {
    const ox = (k % 2) * cell, oy = ((k / 2) | 0) * cell;
    x.save();
    x.beginPath(); x.rect(ox, oy, cell, cell); x.clip();
    drawNeedleSpray(x, ox, oy, cell, k === 1 || k === 3 ? 1 : 0, rng);
    x.restore();
  }
  return toTex(c, { aniso: 8 });
}

// ------------------------------------------------------------
//  Sakura blossom atlas (2×2 cells)
// ------------------------------------------------------------
function drawBlossom2D(x, cx, cy, r, rot, pink = 1) {
  x.save();
  x.translate(cx, cy);
  x.rotate(rot);
  for (let i = 0; i < 5; i++) {
    x.save();
    x.rotate((i / 5) * TAU);
    const g = x.createLinearGradient(0, 0, 0, -r);
    g.addColorStop(0, rgba(214 + 8 * pink, 150 + 16 * pink, 180 + 12 * pink));
    g.addColorStop(0.42, rgba(244, 212, 226));
    g.addColorStop(0.86, rgba(255, 242, 247));
    g.addColorStop(1, rgba(255, 250, 252));
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(0, -r * 0.18);
    x.bezierCurveTo(-r * 0.34, -r * 0.32, -r * 0.52, -r * 0.82, -r * 0.22, -r * 1.0);
    x.quadraticCurveTo(-r * 0.07, -r * 0.90, 0, -r * 0.80);
    x.quadraticCurveTo(r * 0.07, -r * 0.90, r * 0.22, -r * 1.0);
    x.bezierCurveTo(r * 0.52, -r * 0.82, r * 0.34, -r * 0.32, 0, -r * 0.18);
    x.closePath();
    x.fill();
    x.strokeStyle = rgba(190, 124, 154, 0.32);
    x.lineWidth = 2.2;
    x.stroke();
    x.strokeStyle = rgba(220, 156, 184, 0.42);
    x.lineWidth = 1.6;
    x.beginPath(); x.moveTo(0, -r * 0.24); x.lineTo(0, -r * 0.70); x.stroke();
    // petal highlight
    x.fillStyle = 'rgba(255,255,250,0.35)';
    x.beginPath(); x.ellipse(-r * 0.16, -r * 0.66, r * 0.10, r * 0.20, 0.3, 0, TAU); x.fill();
    x.restore();
  }
  const cg = x.createRadialGradient(0, 0, 0, 0, 0, r * 0.28);
  cg.addColorStop(0, rgba(255, 220, 150));
  cg.addColorStop(0.38, rgba(210, 108, 142));
  cg.addColorStop(1, rgba(146, 52, 88));
  x.fillStyle = cg;
  x.beginPath(); x.arc(0, 0, r * 0.24, 0, TAU); x.fill();
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU + 0.25;
    x.strokeStyle = 'rgba(250, 226, 176, 0.8)';
    x.lineWidth = 2;
    x.beginPath(); x.moveTo(Math.cos(a) * r * 0.12, Math.sin(a) * r * 0.12); x.lineTo(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36); x.stroke();
    x.fillStyle = 'rgb(255, 240, 188)';
    x.beginPath(); x.arc(Math.cos(a) * r * 0.38, Math.sin(a) * r * 0.38, r * 0.045, 0, TAU); x.fill();
  }
  x.restore();
}

const BLOSSOM_CELLS = [
  {
    twig: [[256, 504], [238, 420], [278, 336], [248, 244], [286, 156], [296, 46]],
    flowers: [[276, 404, 58, 0.2, 1.1], [196, 350, 56, 0.7, 0.9], [356, 326, 54, 0.1, 1.0], [264, 250, 62, 0.4, 1.05], [372, 200, 52, 0.6, 0.92], [176, 188, 50, 0.2, 0.96], [286, 112, 50, 0.9, 1.0]],
    buds: [[330, 408, 16], [206, 276, 14], [316, 168, 13], [214, 118, 12]],
  },
  {
    twig: [[250, 504], [270, 424], [236, 342], [282, 256], [252, 168], [278, 58]],
    flowers: [[212, 416, 56, 0.5, 1.0], [310, 372, 58, 0.1, 1.08], [168, 286, 54, 0.8, 0.94], [286, 292, 62, 0.3, 1.02], [376, 246, 52, 0.6, 0.96], [208, 174, 56, 0.2, 1.0], [320, 168, 54, 0.5, 0.98], [262, 84, 48, 0.7, 1.04]],
    buds: [[330, 446, 15], [152, 372, 13], [252, 220, 13], [362, 122, 12]],
  },
  {
    twig: [[260, 500], [294, 420], [264, 340], [308, 268], [286, 180], [310, 62]],
    flowers: [[252, 428, 54, 0.3, 0.96], [350, 388, 56, 0.7, 1.02], [194, 324, 58, 0.2, 1.04], [322, 300, 58, 0.5, 0.98], [246, 240, 60, 0.1, 1.06], [376, 190, 50, 0.4, 0.94], [188, 174, 52, 0.8, 1.0], [300, 118, 52, 0.2, 0.98]],
    buds: [[218, 452, 15], [398, 316, 13], [264, 164, 13], [230, 100, 12], [344, 76, 11]],
  },
  {
    twig: [[246, 502], [226, 426], [262, 348], [238, 258], [266, 172], [258, 64]],
    flowers: [[196, 432, 54, 0.4, 0.95], [292, 400, 56, 0.1, 1.0], [160, 326, 56, 0.7, 1.04], [268, 304, 62, 0.3, 1.02], [356, 294, 52, 0.5, 0.95], [198, 222, 56, 0.2, 1.02], [320, 194, 54, 0.6, 0.98], [258, 116, 50, 0.4, 1.03]],
    buds: [[326, 450, 15], [156, 396, 13], [296, 234, 13], [200, 128, 12]],
  },
];

function makeBlossomAtlas(res = 1024) {
  const [c, x] = makeCanvas(res);
  const cell = res / 2;
  const S = cell / 512;
  for (let k = 0; k < 4; k++) {
    const ox = (k % 2) * cell, oy = ((k / 2) | 0) * cell;
    const data = BLOSSOM_CELLS[k];
    x.save();
    x.beginPath(); x.rect(ox, oy, cell, cell); x.clip();
    // twigs
    drawTwig(x, ox, oy, data.twig.map(([px, py]) => [px * S, py * S]), 10 * S, 'rgba(124, 84, 76, 0.95)');
    for (const [fx, fy, fr, rot, pink] of data.flowers) {
      // short stem to blossom
      drawTwig(x, ox, oy, [[256 * S, fy * S + 12 * S], [fx * S, fy * S]], 5 * S, 'rgba(124, 84, 76, 0.8)');
      drawBlossom2D(x, ox + fx * S, oy + fy * S, fr * S, rot, pink);
    }
    for (const [bx, by, br] of data.buds) {
      x.save();
      x.translate(ox + bx * S, oy + by * S);
      x.fillStyle = 'rgb(228, 132, 164)';
      x.beginPath(); x.ellipse(0, 0, br * S * 0.75, br * S * 1.15, 0.3, 0, TAU); x.fill();
      x.fillStyle = 'rgba(255, 220, 232, 0.7)';
      x.beginPath(); x.ellipse(-br * S * 0.2, -br * S * 0.3, br * S * 0.3, br * S * 0.45, 0.3, 0, TAU); x.fill();
      x.restore();
    }
    x.restore();
  }
  return toTex(c, { aniso: 8 });
}

// ------------------------------------------------------------
//  Fern frond atlas (2×2 cells)
// ------------------------------------------------------------
function makeFernAtlas(res = 512) {
  const [c, x] = makeCanvas(res);
  const cell = res / 2;
  const S = cell / 256;
  const rng = mulberry32(55);
  for (let k = 0; k < 4; k++) {
    const ox = (k % 2) * cell, oy = ((k / 2) | 0) * cell;
    x.save();
    x.beginPath(); x.rect(ox, oy, cell, cell); x.clip();
    const curve = k % 2 ? 16 : -14;
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      pts.push([ox + (128 + Math.sin(t * Math.PI * 1.2) * curve) * S, oy + (248 - t * 232) * S]);
    }
    drawTwig(x, 0, 0, pts, 3.6 * S, 'rgba(168, 186, 128, 0.95)');
    const pairs = 17;
    for (let i = 0; i < pairs; i++) {
      const t = 0.06 + (i / pairs) * 0.92;
      const bx = ox + (128 + Math.sin(t * Math.PI * 1.2) * curve) * S;
      const by = oy + (248 - t * 232) * S;
      const len = (12 + 68 * Math.pow(1 - t, 0.72) * (0.86 + rng() * 0.25)) * S;
      const wid = (5.5 + 10.5 * Math.pow(1 - t, 0.6)) * S;
      for (const side of [-1, 1]) {
        // leaflet angled upward along the frond
        const ang = -Math.PI / 2 + side * (1.12 - t * 0.22) + (rng() - 0.5) * 0.12;
        const ex = bx + Math.cos(ang) * len;
        const ey = by + Math.sin(ang) * len;
        const mx = (bx + ex) / 2, my = (by + ey) / 2;
        const nx = -Math.sin(ang) * side, ny = Math.cos(ang) * side;
        const light = 0.86 + rng() * 0.24 + (1 - t) * 0.08;
        const g = x.createLinearGradient(bx, by, ex, ey);
        g.addColorStop(0, rgba(170 * light, 196 * light, 146 * light));
        g.addColorStop(0.55, rgba(224 * light, 238 * light, 196 * light));
        g.addColorStop(1, rgba(202 * light, 224 * light, 174 * light));
        x.fillStyle = g;
        x.beginPath();
        x.moveTo(bx, by);
        x.quadraticCurveTo(mx + nx * wid, my + ny * wid, ex, ey);
        x.quadraticCurveTo(mx - nx * wid * 0.8, my - ny * wid * 0.8, bx, by);
        x.fill();
        x.strokeStyle = 'rgba(44, 68, 38, 0.28)'; x.lineWidth = Math.max(1.1, len * 0.03); x.stroke();
        x.strokeStyle = 'rgba(250, 255, 235, 0.45)'; x.lineWidth = Math.max(1, len * 0.03);
        x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo(mx, my, ex * 0.94 + bx * 0.06, ey * 0.94 + by * 0.06); x.stroke();
      }
    }
    // little leaflets along the tip
    const tipX = pts[12][0], tipY = pts[12][1];
    drawLeaf2D(x, tipX, tipY + 8 * S, 24 * S, 9 * S, -Math.PI / 2, 1.05);
    x.restore();
  }
  return toTex(c, { aniso: 8 });
}

// ------------------------------------------------------------
//  Lily pad texture
// ------------------------------------------------------------
function makePadTexture() {
  const [c, x] = makeCanvas(256);
  const cx = 128, cy = 128, R = 120;
  const notch = -0.55;
  const g = x.createRadialGradient(cx - 20, cy - 24, 20, cx, cy, R);
  g.addColorStop(0, 'rgb(132, 178, 92)');
  g.addColorStop(0.72, 'rgb(88, 142, 64)');
  g.addColorStop(1, 'rgb(56, 104, 46)');
  x.fillStyle = g;
  x.beginPath();
  x.moveTo(cx, cy);
  x.arc(cx, cy, R, notch + 0.10, notch - 0.10 + TAU);
  x.closePath();
  x.fill();
  // outer rim
  x.strokeStyle = 'rgba(46, 68, 36, 0.5)'; x.lineWidth = 4;
  x.beginPath(); x.arc(cx, cy, R - 2, notch + 0.10, notch - 0.10 + TAU); x.closePath(); x.stroke();
  // veins
  x.strokeStyle = 'rgba(226, 238, 196, 0.5)'; x.lineWidth = 2.2;
  for (let i = 0; i < 16; i++) {
    const a = notch + 0.18 + (i / 15) * (TAU - 0.36);
    x.beginPath(); x.moveTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12);
    x.quadraticCurveTo(cx + Math.cos(a + 0.05) * 64, cy + Math.sin(a + 0.05) * 64, cx + Math.cos(a) * (R - 8), cy + Math.sin(a) * (R - 8));
    x.stroke();
  }
  // wet highlight
  const hg = x.createRadialGradient(cx - 34, cy - 38, 2, cx - 34, cy - 38, 60);
  hg.addColorStop(0, 'rgba(255,255,240,0.30)'); hg.addColorStop(1, 'rgba(255,255,240,0)');
  x.fillStyle = hg; x.beginPath(); x.arc(cx, cy, R - 4, 0, TAU); x.fill();
  return toTex(c, { aniso: 4 });
}

// ------------------------------------------------------------
//  Wind material (vertex shader sway, zero per-frame CPU cost)
// ------------------------------------------------------------
function windify(mat, amp = 0.09, speed = 1.35) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windTime;
    shader.uniforms.uWindAmp = { value: amp };
    shader.uniforms.uWindSpeed = { value: speed };
    shader.vertexShader = `uniform float uWindTime;\nuniform float uWindAmp;\nuniform float uWindSpeed;\nattribute float aWind;\n${shader.vertexShader}`;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', /* glsl */`
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 wOrigin = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      #else
        vec3 wOrigin = vec3(0.0);
      #endif
      float wPh = uWindTime * uWindSpeed + wOrigin.x * 0.27 + wOrigin.z * 0.33;
      float wA = aWind;
      // gust envelope + two sway frequencies
      float gust = 0.72 + 0.28 * sin(uWindTime * 0.31 + wOrigin.x * 0.05);
      transformed.x += (sin(wPh) * 0.62 + sin(wPh * 2.17 + 1.3) * 0.22) * wA * uWindAmp * gust;
      transformed.z += (cos(wPh * 0.83 + 0.7) * 0.48 + sin(wPh * 1.7 + position.y) * 0.18) * wA * uWindAmp * gust;
      transformed.y += sin(wPh * 3.1 + position.x * 2.0 + position.z) * wA * uWindAmp * 0.30;
    `);
  };
  mat.customProgramCacheKey = () => 'veg-wind-v1';
  return mat;
}

// ------------------------------------------------------------
//  Assets (textures + materials), cached
// ------------------------------------------------------------
export function getVegetationAssets(tex, quality) {
  if (ASSETS) return ASSETS;
  const low = quality && quality.tier === 'low';
  const txt = {
    bark: makeBarkTexture(),
    leaf: makeLeafAtlas(low ? 512 : 1024),
    pine: makePineAtlas(low ? 256 : 512),
    blossom: makeBlossomAtlas(low ? 512 : 1024),
    fern: makeFernAtlas(low ? 256 : 512),
    pad: makePadTexture(),
  };
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const wind = (mat, amp, speed) => windify(mat, amp, speed);
  const mats = {
    bark: std({ map: txt.bark, roughness: 0.93, metalness: 0 }),
    leafWind: wind(std({ map: txt.leaf, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.82, metalness: 0, vertexColors: true }), 0.085, 1.25),
    leafStatic: std({ map: txt.leaf, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.82, metalness: 0, vertexColors: true }),
    pineWind: wind(std({ map: txt.pine, alphaTest: 0.34, side: THREE.DoubleSide, roughness: 0.86, metalness: 0, vertexColors: true }), 0.075, 1.15),
    blossomWind: wind(std({ map: txt.blossom, alphaTest: 0.30, side: THREE.DoubleSide, roughness: 0.76, metalness: 0, vertexColors: true, emissive: 0x481526, emissiveIntensity: 0.36 }), 0.085, 1.3),
    fernWind: wind(std({ map: txt.fern, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.84, metalness: 0, vertexColors: true }), 0.075, 1.5),
    grassWind: wind(std({ color: 0xffffff, roughness: 0.88, metalness: 0, vertexColors: true, side: THREE.DoubleSide }), 0.095, 1.7),
    flowerWind: wind(std({ color: 0xffffff, roughness: 0.66, metalness: 0, vertexColors: true, side: THREE.DoubleSide, emissive: 0x14100a, emissiveIntensity: 0.35 }), 0.045, 1.7),
    stem: std({ color: 0x4c7438, roughness: 0.85, metalness: 0 }),
    pad: std({ map: txt.pad, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.58, metalness: 0.05 }),
    lotus: std({ color: 0xffffff, roughness: 0.62, metalness: 0, vertexColors: true, side: THREE.DoubleSide, emissive: 0x160a10, emissiveIntensity: 0.35 }),
    reedHead: std({ color: 0x5e4128, roughness: 0.9, metalness: 0 }),
    groundPetal: std({ color: 0xffffff, roughness: 0.82, vertexColors: true, side: THREE.DoubleSide }),
    cattail: std({ color: 0x6b4a2e, roughness: 0.9 }),
  };
  ASSETS = { txt, mats, windTime };
  if (tex) tex.veg = txt;
  return ASSETS;
}

// ============================================================
//  Geometry helpers
// ============================================================
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

function makeBuf() {
  return { pos: [], uv: [], col: [], wind: [], idx: [] };
}
function bufToGeo(b, withUV = true) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
  if (withUV && b.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
  if (b.col.length) g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
  if (b.wind.length) g.setAttribute('aWind', new THREE.Float32BufferAttribute(b.wind, 1));
  g.setIndex(b.idx);
  g.computeVertexNormals();
  return g;
}
function mergeGeos(geos) {
  const norm = [];
  for (const src of geos) {
    const g = src.index ? src.toNonIndexed() : src;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    // mergeGeometries requires identical attribute sets
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    }
    norm.push(g);
  }
  const merged = mergeGeometries(norm, false);
  norm.forEach((g) => g.dispose());
  geos.forEach((g) => g.dispose());
  return merged;
}

function branchTubeGeo(points, r0, r1, radial = 5, segs = 5, power = 0.85) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => V3(p[0], p[1], p[2])), false, 'catmullrom', 0.5);
  const frames = curve.computeFrenetFrames(segs, false);
  const len = curve.getLength();
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    const r = (r0 + (r1 - r0) * Math.pow(t, power)) * (0.94 + 0.06 * Math.sin(t * 11.0));
    const N = frames.normals[i], B = frames.binormals[i];
    for (let k = 0; k < radial; k++) {
      const a = (k / radial) * TAU;
      const cs = Math.cos(a), sn = Math.sin(a);
      pos.push(p.x + (N.x * cs + B.x * sn) * r, p.y + (N.y * cs + B.y * sn) * r, p.z + (N.z * cs + B.z * sn) * r);
      uv.push((k / radial) * 2.0, t * Math.max(1.5, len * 0.85));
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let k = 0; k < radial; k++) {
      const k2 = (k + 1) % radial;
      const a = i * radial + k, b = i * radial + k2, c = (i + 1) * radial + k, d = (i + 1) * radial + k2;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function cellRect(cell) {
  const cu = cell % 2, cv = (cell / 2) | 0;
  return [cu / 2, 1 - (cv + 1) / 2, (cu + 1) / 2, 1 - cv / 2]; // u0, v0(bottom), u1, v1(top)
}

// Curved alpha card, added into a buffer
function addCard(buf, {
  pos, normal, upHint, w, h, cell = 0, cols = 2, rows = 2,
  bow = 0.08, curve = 0.0, color = [1, 1, 1], colorTip = null,
  windBase = 0.85, windTip = 1.06, shadeBottom = 0.82,
}) {
  const n = normal.clone().normalize();
  let upTmp = upHint.clone();
  const right = new THREE.Vector3().crossVectors(upTmp, n);
  if (right.lengthSq() < 1e-6) right.set(1, 0, 0).cross(n);
  if (right.lengthSq() < 1e-6) right.set(0, 0, 1).cross(n);
  right.normalize();
  const up = new THREE.Vector3().crossVectors(n, right).normalize();
  const [u0, v0, u1, v1] = cellRect(cell);
  const base = buf.pos.length / 3;
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    const ly = (v - 0.5) * h;
    for (let i = 0; i <= cols; i++) {
      const u = i / cols;
      const lx = (u - 0.5) * w;
      const z = bow * (1 - Math.pow(2 * u - 1, 2)) * 0.5 + curve * (Math.pow(2 * v - 1, 2) * h * 0.5);
      const p = pos.clone().addScaledVector(right, lx).addScaledVector(up, ly).addScaledVector(n, z);
      buf.pos.push(p.x, p.y, p.z);
      if (buf.uv) buf.uv.push(u0 + (u1 - u0) * u, v0 + (v1 - v0) * v);
      const sh = shadeBottom + (1 - shadeBottom) * v;
      const top = colorTip || color;
      const c0 = color[0] + (top[0] - color[0]) * v;
      const c1 = color[1] + (top[1] - color[1]) * v;
      const c2 = color[2] + (top[2] - color[2]) * v;
      buf.col.push(c0 * sh, c1 * sh, c2 * sh);
      buf.wind.push(windBase + (windTip - windBase) * v);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = base + j * (cols + 1) + i;
      const b = a + 1, c = a + cols + 1, d = c + 1;
      buf.idx.push(a, b, c, b, d, c);
    }
  }
}

// Card facing roughly outward from `outward`, with random cone + roll
function randomCardOrientation(rng, outward, cone = 0.85, roll = TAU) {
  const n = outward.clone().normalize();
  const ref = Math.abs(n.y) < 0.86 ? V3(0, 1, 0) : V3(1, 0, 0);
  const t1 = new THREE.Vector3().crossVectors(n, ref).normalize();
  const t2 = new THREE.Vector3().crossVectors(n, t1).normalize();
  const ca = rng() * TAU, cr = Math.sqrt(rng()) * cone;
  const nn = n.clone().addScaledVector(t1, Math.cos(ca) * cr).addScaledVector(t2, Math.sin(ca) * cr).normalize();
  // tangent up, rolled around the card normal
  const ref2 = Math.abs(nn.y) < 0.86 ? V3(0, 1, 0) : V3(1, 0, 0);
  const up = ref2.clone().addScaledVector(nn, -ref2.dot(nn)).normalize().applyAxisAngle(nn, rng() * roll - roll * 0.5);
  return { n: nn, up };
}

function addInstance(mesh, i, x, y, z, s, sy, rotY, color) {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), rotY);
  m.compose(V3(x, y, z), q, V3(s, s * sy, s));
  mesh.setMatrixAt(i, m);
  if (color) mesh.setColorAt(i, color);
}
function finalizeInstanced(mesh, cast = true, receive = true) {
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  if (mesh.computeBoundingSphere) mesh.computeBoundingSphere();
  return mesh;
}

// ============================================================
//  Broadleaf / oak-like tree prototypes
// ============================================================
function buildBroadleafTemplate(seed, variant) {
  const rng = mulberry32(seed);
  const woods = [];
  const leafBuf = makeBuf();
  const sc = variant === 2 ? 0.94 : 1.0;
  const H = (variant === 1 ? 5.5 : variant === 2 ? 4.8 : 5.1) * sc;
  const crownCY = H * 0.69;
  const crownR = (variant === 1 ? 2.25 : variant === 2 ? 1.72 : 1.95) * sc;
  const leanX = variant === 1 ? 0.42 : (rng() - 0.5) * 0.3;
  const leanZ = (rng() - 0.5) * 0.35;
  const tipX = leanX * 0.95, tipZ = leanZ * 0.85;

  // trunk
  woods.push(branchTubeGeo([
    [0, 0, 0], [leanX * 0.12, 0.55, leanZ * 0.1], [leanX * 0.32, 1.25, leanZ * 0.25],
    [leanX * 0.72, 2.0, leanZ * 0.55], [leanX * 0.98, 2.72, leanZ * 0.82],
  ], 0.27 * sc, 0.115 * sc, 7, 8, 0.8));

  // roots
  const rootN = 5;
  for (let i = 0; i < rootN; i++) {
    const a = (i / rootN) * TAU + rng() * 0.5;
    const r = 0.55 + rng() * 0.3;
    const dx = Math.cos(a), dz = Math.sin(a);
    woods.push(branchTubeGeo([
      [dx * 0.08, 0.34, dz * 0.08], [dx * 0.26, 0.16, dz * 0.26], [dx * r * 0.8, 0.05, dz * r * 0.8], [dx * r, 0.0, dz * r],
    ], 0.1 * sc, 0.024 * sc, 4, 4, 0.75));
  }

  // branches + leaf clusters
  const clusters = [];
  const mainN = variant === 1 ? 6 : 5;
  const tmpA = V3(), tmpB = V3();
  for (let i = 0; i < mainN; i++) {
    const a = (i / mainN) * TAU + (rng() - 0.5) * 0.45 + variant * 0.6;
    const dx = Math.cos(a), dz = Math.sin(a);
    const y0 = 1.8 + (i / mainN) * 0.62 + rng() * 0.12;
    const p0 = [leanX * 0.55, y0, leanZ * 0.5];
    const r1 = crownR * (0.5 + rng() * 0.16);
    const r2 = crownR * (0.78 + rng() * 0.18);
    const r3 = crownR * (0.9 + rng() * 0.16);
    const cy = crownCY + (rng() - 0.42) * 0.95;
    const p1 = [leanX * 0.8 + dx * r1 * 0.58, y0 + (cy - y0) * 0.38 + 0.18, leanZ * 0.7 + dz * r1 * 0.58];
    const p2 = [tipX + dx * r2 * 0.86, cy - 0.22 + rng() * 0.2, tipZ + dz * r2 * 0.86];
    const p3 = [tipX + dx * r3, cy + 0.22 + rng() * 0.28, tipZ + dz * r3];
    woods.push(branchTubeGeo([p0, p1, p2, p3], 0.105 * sc, 0.04 * sc, 5, 5, 0.85));
    clusters.push({ x: p3[0], y: p3[1], z: p3[2], r: crownR * (0.4 + rng() * 0.08) });
    // side branches
    const subN = 2 + ((rng() * 2) | 0);
    for (let j = 0; j < subN; j++) {
      const b = a + (j - (subN - 1) / 2) * 0.85 + (rng() - 0.5) * 0.35;
      const sbx = Math.cos(b), sbz = Math.sin(b);
      const sr = crownR * (0.62 + rng() * 0.36);
      const sy = crownCY + (rng() - 0.45) * 1.15;
      const q0 = [tipX + dx * r1 * 0.72, y0 + (cy - y0) * 0.62, tipZ + dz * r1 * 0.72];
      const q1 = [tipX + (dx * 0.45 + sbx * 0.55) * r1 * 0.95, sy - 0.3, tipZ + (dz * 0.45 + sbz * 0.55) * r1 * 0.95];
      const q2 = [tipX + sbx * sr, sy, tipZ + sbz * sr];
      woods.push(branchTubeGeo([q0, q1, q2], 0.05 * sc, 0.018 * sc, 4, 4, 0.9));
      clusters.push({ x: q2[0], y: q2[1] + 0.15, z: q2[2], r: crownR * (0.32 + rng() * 0.1) });
    }
  }
  // top crown cluster
  clusters.push({ x: tipX + (rng() - 0.5) * 0.3, y: crownCY + 0.95, z: tipZ + (rng() - 0.5) * 0.3, r: crownR * 0.42 });

  // foliage cards
  const cardCount = 112;
  for (let i = 0; i < cardCount; i++) {
    const cl = clusters[(rng() * clusters.length) | 0];
    const dir = V3(rng() * 2 - 1, rng() * 1.3 - 0.45, rng() * 2 - 1).normalize();
    const frac = 0.5 + 0.52 * Math.pow(rng(), 0.55);
    tmpA.copy(dir);
    const px = cl.x + dir.x * cl.r * frac;
    const py = cl.y + dir.y * cl.r * frac * 0.86;
    const pz = cl.z + dir.z * cl.r * frac;
    tmpB.set(px, py, pz);
    const out = dir.clone();
    const { n, up } = randomCardOrientation(rng, out, 0.95, TAU);
    const size = (0.72 + rng() * 0.46) * sc;
    const sh = (0.66 + 0.36 * clamp((frac - 0.5) / 0.5, 0, 1)) * (0.88 + 0.12 * clamp((py - (crownCY - 1.2)) / 2.2, 0, 1));
    addCard(leafBuf, {
      pos: tmpB, normal: n, upHint: up, w: size * (0.94 + rng() * 0.25), h: size,
      cell: (rng() * 4) | 0, cols: 2, rows: 2, bow: 0.12, curve: (rng() - 0.5) * 0.05,
      color: [sh * 0.94, sh * 0.99, sh * 0.86], colorTip: [Math.min(1.12, sh * 1.08), Math.min(1.12, sh * 1.1), Math.min(1.08, sh * 1.02)],
      windBase: 0.82, windTip: 1.08, shadeBottom: 0.82,
    });
  }
  return { woodGeo: mergeGeos(woods), leafGeo: bufToGeo(leafBuf), height: H };
}

// ============================================================
//  Conifer prototypes
// ============================================================
function buildConiferTemplate(seed, variant) {
  const rng = mulberry32(seed);
  const woods = [];
  const leafBuf = makeBuf();
  const H = variant === 1 ? 6.9 : 6.2;
  const baseR = variant === 1 ? 2.08 : 1.8;
  const leanX = (rng() - 0.5) * 0.16, leanZ = (rng() - 0.5) * 0.16;

  const trunkTop = H - 0.15;
  woods.push(branchTubeGeo([
    [0, 0, 0], [leanX * 0.2, 0.9, leanZ * 0.2], [-leanX * 0.3, 2.2, leanZ * 0.4],
    [leanX * 0.5, 3.8, -leanZ * 0.3], [leanX * 0.2, trunkTop, 0],
  ], 0.23, 0.028, 7, 8, 0.8));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + rng() * 0.5;
    const dx = Math.cos(a), dz = Math.sin(a);
    woods.push(branchTubeGeo([[dx * 0.06, 0.26, dz * 0.06], [dx * 0.26, 0.08, dz * 0.26], [dx * 0.5, 0.0, dz * 0.5]], 0.08, 0.02, 4, 3, 0.8));
  }

  const tiers = 7;
  const topY = H - 1.35;
  const startY = 1.45;
  for (let t = 0; t < tiers; t++) {
    const f = t / (tiers - 1);
    const y = startY + f * (topY - startY);
    const tierLen = baseR * (1 - 0.86 * f) * (0.9 + rng() * 0.18);
    const nBranch = f > 0.62 ? 5 : 6;
    const droopBase = 0.12 + f * 0.12;
    for (let k = 0; k < nBranch; k++) {
      const ang = (k / nBranch) * TAU + t * 1.07 + (rng() - 0.5) * 0.3;
      const dx = Math.cos(ang), dz = Math.sin(ang);
      const len = tierLen * (0.86 + rng() * 0.3);
      const lx = -dz, lz = dx;
      const p0 = V3(leanX * 0.3, y, leanZ * 0.3);
      const p1 = V3(p0.x + dx * len * 0.48, y + 0.12 + rng() * 0.06, p0.z + dz * len * 0.48);
      const p2 = V3(p0.x + dx * len, y - droopBase * len * 0.55, p0.z + dz * len);
      woods.push(branchTubeGeo([[p0.x, p0.y, p0.z], [p1.x, p1.y, p1.z], [p2.x, p2.y, p2.z]], 0.034 + 0.022 * (1 - f), 0.01, 4, 3, 0.9));
      // needle sprays: 3 cards along the outer branch, fanned
      const scaleCard = 0.58 + 0.55 * (1 - f);
      for (let c = 0; c < 3; c++) {
        const s = [0.42, 0.68, 0.93][c] + (rng() - 0.5) * 0.08;
        // quadratic bezier p0,p1,p2
        const inv = 1 - s;
        const bx = inv * inv * p0.x + 2 * inv * s * p1.x + s * s * p2.x;
        const by = inv * inv * p0.y + 2 * inv * s * p1.y + s * s * p2.y;
        const bz = inv * inv * p0.z + 2 * inv * s * p1.z + s * s * p2.z;
        const tx = 2 * inv * (p1.x - p0.x) + 2 * s * (p2.x - p1.x);
        const ty = 2 * inv * (p1.y - p0.y) + 2 * s * (p2.y - p1.y);
        const tz = 2 * inv * (p1.z - p0.z) + 2 * s * (p2.z - p1.z);
        const tan = V3(tx, ty, tz).normalize();
        const side = c === 0 ? 1 : c === 1 ? -1 : 0;
        const lat = [lx, 0, lz];
        const normal = V3(lat[0] * side * 0.62 + (rng() - 0.5) * 0.2, 1.0, lat[2] * side * 0.62 + (rng() - 0.5) * 0.2).normalize();
        const pos = V3(bx + lat[0] * side * 0.15 * scaleCard, by + 0.03, bz + lat[2] * side * 0.15 * scaleCard);
        const hh = (0.78 + rng() * 0.28) * scaleCard;
        const sh = (0.7 + 0.32 * s) * (0.86 + 0.14 * (1 - f));
        addCard(leafBuf, {
          pos, normal, upHint: tan, w: hh * (0.78 + rng() * 0.12), h: hh, cell: (rng() * 4) | 0,
          cols: 2, rows: 2, bow: 0.08, curve: (rng() - 0.5) * 0.06,
          color: [sh * 0.9, sh * 0.98, sh * 0.9], colorTip: [sh * 1.06, sh * 1.1, sh * 1.02],
          windBase: 0.86, windTip: 1.06, shadeBottom: 0.82,
        });
      }
    }
  }
  // leader tip sprays
  const tipBase = V3(leanX * 0.2, H - 1.5, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.4;
    const out = V3(Math.cos(a), 0.45, Math.sin(a)).normalize();
    addCard(leafBuf, {
      pos: V3(leanX * 0.2 + Math.cos(a) * 0.12, H - 0.82 + rng() * 0.1, Math.sin(a) * 0.12),
      normal: out, upHint: V3(0, 1, 0), w: 0.44 + rng() * 0.1, h: 0.78 + rng() * 0.2,
      cell: (rng() * 4) | 0, cols: 2, rows: 2, bow: 0.07,
      color: [0.9, 0.98, 0.9], colorTip: [1.05, 1.1, 1.02], windBase: 0.85, windTip: 1.1,
    });
  }
  return { woodGeo: mergeGeos(woods), leafGeo: bufToGeo(leafBuf), height: H };
}

// ============================================================
//  Shrub prototypes
// ============================================================
function buildShrubTemplate(seed, variant) {
  const rng = mulberry32(seed);
  const woods = [];
  const leafBuf = makeBuf();
  const R = variant === 1 ? 1.15 : 0.92;
  const H = variant === 1 ? 1.3 : 1.08;
  const clusters = [];
  const twigN = 8;
  for (let i = 0; i < twigN; i++) {
    const a = (i / twigN) * TAU + rng() * 0.5;
    const rr = R * (0.5 + rng() * 0.36);
    const top = V3(Math.cos(a) * rr, H * (0.52 + rng() * 0.42), Math.sin(a) * rr);
    const mid = V3(top.x * 0.52 + (rng() - 0.5) * 0.16, top.y * 0.55, top.z * 0.52 + (rng() - 0.5) * 0.16);
    woods.push(branchTubeGeo([[0, 0, 0], [mid.x, mid.y, mid.z], [top.x, top.y, top.z]], 0.032, 0.008, 4, 4, 0.85));
    clusters.push({ x: top.x, y: top.y + 0.12, z: top.z, r: 0.36 + rng() * 0.12 });
  }
  clusters.push({ x: 0, y: H * 0.55, z: 0, r: 0.5 });
  clusters.push({ x: 0.1, y: H * 0.78, z: -0.06, r: 0.42 });
  const cardCount = variant === 1 ? 54 : 44;
  for (let i = 0; i < cardCount; i++) {
    const cl = clusters[(rng() * clusters.length) | 0];
    const dir = V3(rng() * 2 - 1, rng() * 1.4 - 0.5, rng() * 2 - 1).normalize();
    const frac = 0.55 + 0.5 * Math.pow(rng(), 0.6);
    const pos = V3(cl.x + dir.x * cl.r * frac, cl.y + dir.y * cl.r * frac * 0.9, cl.z + dir.z * cl.r * frac);
    const { n, up } = randomCardOrientation(rng, dir, 1.0, TAU);
    const size = 0.5 + rng() * 0.32;
    const sh = 0.66 + 0.38 * clamp((frac - 0.55) / 0.45, 0, 1);
    addCard(leafBuf, {
      pos, normal: n, upHint: up, w: size * (0.95 + rng() * 0.25), h: size, cell: (rng() * 4) | 0,
      cols: 2, rows: 2, bow: 0.09,
      color: [sh * 0.93, sh * 0.99, sh * 0.86], colorTip: [Math.min(1.1, sh * 1.08), Math.min(1.1, sh * 1.1), Math.min(1.06, sh * 1.02)],
      windBase: 0.8, windTip: 1.08, shadeBottom: 0.84,
    });
  }
  return { woodGeo: mergeGeos(woods), leafGeo: bufToGeo(leafBuf) };
}

// ============================================================
//  Sakura (real branching + blossom cards)
// ============================================================
function buildSakuraTemplate(seed) {
  const rng = mulberry32(seed);
  const woods = [];
  const blossomBuf = makeBuf();
  const trunkTop = 2.25;
  const leanX = (rng() - 0.5) * 0.35, leanZ = (rng() - 0.5) * 0.3;
  woods.push(branchTubeGeo([
    [0, 0, 0], [0.09, 0.45, 0.02], [-0.03, 1.0, -0.04], [leanX * 0.4 + 0.08, 1.65, 0.03], [leanX, trunkTop, leanZ],
  ], 0.34, 0.17, 8, 8, 0.82));
  // gnarled roots
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + rng() * 0.35;
    const dx = Math.cos(a), dz = Math.sin(a);
    const rr = 0.72 + rng() * 0.35;
    woods.push(branchTubeGeo([
      [dx * 0.12, 0.4, dz * 0.12], [dx * 0.36, 0.18, dz * 0.36], [dx * rr * 0.8, 0.06, dz * rr * 0.8], [dx * rr, 0.0, dz * rr],
    ], 0.13, 0.028, 5, 4, 0.8));
  }

  const clusters = [];
  const mainN = 6;
  for (let i = 0; i < mainN; i++) {
    const a = (i / mainN) * TAU + (rng() - 0.5) * 0.4 + 0.25;
    const dx = Math.cos(a), dz = Math.sin(a);
    const y0 = 1.65 + (i % 3) * 0.2;
    const reach = 1.65 + rng() * 0.55;
    const topY = 3.75 + rng() * 0.75;
    const p0 = [leanX * 0.5, y0, leanZ * 0.5];
    const p1 = [leanX + dx * reach * 0.52, y0 + 0.55, leanZ + dz * reach * 0.52];
    const p2 = [leanX + dx * reach * 0.86, topY - 0.55, leanZ + dz * reach * 0.86];
    const p3 = [leanX + dx * reach, topY - 0.12, leanZ + dz * reach];
    woods.push(branchTubeGeo([p0, p1, p2, p3], 0.145, 0.04, 5, 5, 0.85));
    clusters.push({ x: p3[0], y: p3[1] + 0.15, z: p3[2], r: 1.0 + rng() * 0.22 });
    clusters.push({ x: p2[0], y: p2[1] + 0.35, z: p2[2], r: 0.84 + rng() * 0.16 });
    // sub branches
    for (let j = 0; j < 3; j++) {
      const b = a + (j - 1) * 0.72 + (rng() - 0.5) * 0.3;
      const bx = Math.cos(b), bz = Math.sin(b);
      const sr = reach * (0.68 + rng() * 0.34);
      const sy = topY + (rng() - 0.3) * 1.0;
      const q0 = [p1[0] + (p2[0] - p1[0]) * 0.55, p1[1] + 0.25, p1[2] + (p2[2] - p1[2]) * 0.55];
      const q1 = [leanX + bx * sr * 0.62, sy - 0.25, leanZ + bz * sr * 0.62];
      const q2 = [leanX + bx * sr, sy, leanZ + bz * sr];
      woods.push(branchTubeGeo([q0, q1, q2], 0.062, 0.018, 4, 4, 0.85));
      clusters.push({ x: q2[0], y: q2[1] + 0.12, z: q2[2], r: 0.72 + rng() * 0.16 });
    }
  }
  // upper crown filler clusters
  clusters.push({ x: leanX, y: 4.15, z: leanZ, r: 1.12 });
  clusters.push({ x: leanX + 0.3, y: 4.75, z: leanZ - 0.2, r: 0.86 });
  clusters.push({ x: leanX - 0.55, y: 4.35, z: leanZ + 0.45, r: 0.8 });

  // blossom cards on cluster shells
  const cardCount = 470;
  for (let i = 0; i < cardCount; i++) {
    const cl = clusters[(rng() * clusters.length) | 0];
    const dir = V3(rng() * 2 - 1, rng() * 1.15 - 0.38, rng() * 2 - 1).normalize();
    const frac = 0.58 + 0.48 * Math.pow(rng(), 0.52);
    const pos = V3(cl.x + dir.x * cl.r * frac, cl.y + dir.y * cl.r * frac * 0.82, cl.z + dir.z * cl.r * frac);
    const { n, up } = randomCardOrientation(rng, dir, 0.95, TAU);
    const size = 0.62 + rng() * 0.44;
    const hFrac = clamp((pos.y - 2.6) / 2.8, 0, 1);
    const depthSh = clamp((frac - 0.58) / 0.48, 0, 1);
    const base = 0.66 + 0.18 * hFrac + 0.15 * depthSh;
    // vertex colours are linear: keep green/blue low so dusk lighting still reads as warm sakura pink
    addCard(blossomBuf, {
      pos, normal: n, upHint: up, w: size * (0.92 + rng() * 0.22), h: size, cell: (rng() * 4) | 0,
      cols: 2, rows: 2, bow: 0.12, curve: (rng() - 0.5) * 0.05,
      color: [base * (0.95 + 0.08 * rng()), base * (0.44 + 0.06 * rng()), base * 0.48],
      colorTip: [Math.min(1.04, base * 1.04), Math.min(0.86, base * 0.68 + 0.08), Math.min(0.88, base * 0.66 + 0.05)],
      windBase: 0.8, windTip: 1.1, shadeBottom: 0.88,
    });
  }
  return { woodGeo: mergeGeos(woods), blossomGeo: bufToGeo(blossomBuf) };
}

function buildPetalGeometry() {
  // tiny curved petal (two quads): 4×3 grid would be overkill, use 2×2 grid
  const b = { pos: [], uv: [], col: [], wind: [], idx: [] };
  addCard(b, {
    pos: V3(0, 0, 0), normal: V3(0, 1, 0), upHint: V3(0, 0, 1), w: 0.075, h: 0.105,
    cell: 0, cols: 1, rows: 2, bow: 0.03, curve: 0.04,
    color: [0.95, 0.72, 0.82], colorTip: [1.0, 0.93, 0.96], windBase: 0, windTip: 0, shadeBottom: 0.98,
  });
  const g = bufToGeo(b, false);
  // flatten orientation: petal stands in XZ plane facing up
  return g;
}

// ============================================================
//  Grass / flower / fern builders
// ============================================================
function makeBladeClumpGeo(seed, bladeCount, hBase, leanBase, widthBase, segs = 3) {
  const rng = mulberry32(seed);
  const pos = [], uv = [], col = [], wind = [], idx = [];
  for (let b = 0; b < bladeCount; b++) {
    const ang = rng() * TAU;
    const ox = Math.cos(ang) * rng() * 0.085, oz = Math.sin(ang) * rng() * 0.085;
    const leanA = ang + (rng() - 0.5) * 1.0;
    const lean = leanBase * (0.55 + rng() * 0.85);
    const h = hBase * (0.68 + rng() * 0.62);
    const w = widthBase * (0.78 + rng() * 0.5);
    const dirX = Math.cos(leanA), dirZ = Math.sin(leanA);
    const rx = -dirZ, rz = dirX;
    const baseI = pos.length / 3;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const ww = w * (1 - Math.pow(t, 1.35) * 0.94) * (0.55 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 0.72 + 0.2)));
      const cx = ox + dirX * lean * h * t * t;
      const cz = oz + dirZ * lean * h * t * t;
      const cy = h * (t - 0.16 * t * t * lean * 2.2);
      for (const sgn of [-1, 1]) {
        pos.push(cx + rx * ww * sgn, cy, cz + rz * ww * sgn);
        uv.push(sgn * 0.5 + 0.5, t);
        const c = 0.48 + 0.58 * t;
        col.push(c * 0.92, c, c * 0.78);
        wind.push(Math.pow(t, 1.65));
      }
    }
    for (let s = 0; s < segs; s++) {
      const a = baseI + s * 2, b2 = a + 1, c = a + 2, d = a + 3;
      idx.push(a, b2, c, b2, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aWind', new THREE.Float32BufferAttribute(wind, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// petal / dome helpers for flower heads
function addPetal(buf, cx, cy, cz, angle, len, wid, tilt, r0 = 0.018, baseCol = [0.88, 0.72, 0.8], midCol = [1, 0.97, 1], tipCol = [1, 1, 1]) {
  const dirX = Math.cos(angle), dirZ = Math.sin(angle);
  const sideX = -dirZ, sideZ = dirX;
  const rows = 3, cols = 2;
  const base = buf.pos.length / 3;
  for (let j = 0; j < rows; j++) {
    const s = j / (rows - 1);
    const ww = wid * Math.sin(Math.PI * Math.pow(clamp(s * 0.92 + 0.04, 0, 1), 0.72)) * (1 - 0.15 * s);
    const rad = r0 + s * len;
    const yy = cy + len * tilt * (s - 0.34 * s * s) + (s === 0 ? 0 : 0);
    for (let i = 0; i < cols; i++) {
      const a = i === 0 ? -1 : 1;
      const cup = (1 - Math.abs(a)) * len * 0.09;
      const px = cx + dirX * rad + sideX * ww * a;
      const pz = cz + dirZ * rad + sideZ * ww * a;
      const py = yy + (1 - Math.abs(a)) * 0 + (a === 0 ? len * 0.07 : 0) + (j === 0 ? 0 : cup * 0.0);
      buf.pos.push(px, py + (j === 1 ? len * 0.06 : 0), pz);
      // colors: base -> mid -> tip
      const c = j === 0 ? baseCol : (j === 1 ? midCol : tipCol);
      buf.col.push(c[0], c[1], c[2]);
      buf.wind.push(0.35 + 0.65 * s);
      if (buf.uv) buf.uv.push(0, 0);
    }
  }
  for (let j = 0; j < rows - 1; j++) {
    const a = base + j * 2, b = a + 1, c = a + 2, d = a + 3;
    buf.idx.push(a, b, c, b, d, c);
  }
}

function addDome(buf, cx, cy, cz, r, h, col, colTip) {
  const seg = 7, rings = 3;
  const base = buf.pos.length / 3;
  // top pole
  buf.pos.push(cx, cy + h, cz); buf.col.push(...(colTip || col)); buf.wind.push(0.55); if (buf.uv) buf.uv.push(0.5, 0.5);
  for (let j = 0; j < rings; j++) {
    const lat = (j + 1) / rings; // 0..1 from top to base
    const yy = cy + h * Math.cos(lat * Math.PI * 0.5);
    const rr = r * Math.sin(lat * Math.PI * 0.5);
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * TAU;
      buf.pos.push(cx + Math.cos(a) * rr, yy, cz + Math.sin(a) * rr);
      const c = col; buf.col.push(c[0], c[1], c[2]); buf.wind.push(0.55); if (buf.uv) buf.uv.push(0.5, 0.5);
    }
  }
  for (let i = 0; i < seg; i++) {
    const i2 = (i + 1) % seg;
    buf.idx.push(base, base + 1 + i, base + 1 + i2);
  }
  for (let j = 0; j < rings - 1; j++) {
    for (let i = 0; i < seg; i++) {
      const i2 = (i + 1) % seg;
      const a = base + 1 + j * seg + i, b = base + 1 + j * seg + i2;
      const c = a + seg, d = b + seg;
      buf.idx.push(a, c, b, b, c, d);
    }
  }
}

function buildFlowerClusterGeos() {
  // three blossoms per cluster; heads geometry uses vertex colors, stems separate
  const heads = [[0.0, 0.44, 0.0, 0.95, 0.4], [0.14, 0.33, 0.07, 0.78, 2.1], [-0.12, 0.29, -0.06, 0.72, 4.2]];
  const headBuf = makeBuf();
  const headCols = [
    [[0.94, 0.72, 0.82], [1.0, 0.97, 1.0], [1.0, 1.0, 1.0]],
    [[0.96, 0.80, 0.86], [1.0, 0.98, 1.0], [1.0, 1.0, 1.0]],
    [[0.90, 0.70, 0.80], [0.98, 0.94, 0.98], [1.0, 0.99, 1.0]],
  ];
  for (const [hx, hy, hz, sc, rot] of heads) {
    // outer petals
    for (let i = 0; i < 6; i++) addPetal(headBuf, hx, hy, hz, rot + (i / 6) * TAU, 0.105 * sc, 0.048 * sc, 0.46, 0.014, headCols[0][0], headCols[0][1], headCols[0][2]);
    // inner petals
    for (let i = 0; i < 4; i++) addPetal(headBuf, hx, hy, hz, rot + 0.5 + (i / 4) * TAU, 0.075 * sc, 0.034 * sc, 0.92, 0.008, headCols[1][0], headCols[1][1], headCols[1][2]);
    // golden dome center
    addDome(headBuf, hx, hy + 0.008, hz, 0.026 * sc, 0.028 * sc, [1.0, 0.8, 0.38], [1.0, 0.88, 0.5]);
  }
  const stems = [];
  for (const [hx, hy, hz] of heads) {
    stems.push(branchTubeGeo([[hx * 0.2, 0, hz * 0.2], [hx * 0.55, hy * 0.5, hz * 0.55], [hx, hy, hz]], 0.009, 0.0055, 3, 4, 1));
  }
  return { headGeo: bufToGeo(headBuf), stemGeo: mergeGeos(stems) };
}

function buildFernClumpGeo(seed) {
  const rng = mulberry32(seed);
  const buf = makeBuf();
  const fronds = 8;
  const rows = 5, cols = 2;
  for (let f = 0; f < fronds; f++) {
    const ang = (f / fronds) * TAU + (rng() - 0.5) * 0.5;
    const elev = 0.74 + rng() * 0.44;
    const len = 0.62 + rng() * 0.36;
    const wid = 0.44 + rng() * 0.14;
    const droop = 0.36 + rng() * 0.28;
    const dx = Math.cos(ang), dz = Math.sin(ang);
    const sx = -dz, sz = dx;
    const [u0, v0, u1, v1] = cellRect((rng() * 4) | 0);
    const baseI = buf.pos.length / 3;
    for (let j = 0; j <= rows; j++) {
      const s = j / rows;
      const rad = Math.cos(elev) * len * s * (1 - 0.1 * s);
      const yy = Math.sin(elev) * len * s - droop * len * s * s;
      const cx = dx * rad, cz = dz * rad;
      const ww = wid * (0.36 + 0.64 * Math.sin(Math.PI * Math.min(1, s * 0.85 + 0.16)));
      for (let i = 0; i <= cols; i++) {
        const u = i / cols;
        const bend = (u - 0.5) * 0.08 * s;
        buf.pos.push(cx + sx * (u - 0.5) * ww, yy + bend, cz + sz * (u - 0.5) * ww);
        buf.uv.push(u0 + (u1 - u0) * u, v0 + (v1 - v0) * s);
        const sh = 0.64 + 0.42 * s;
        buf.col.push(sh * 0.95, sh * 1.02, sh * 0.88);
        buf.wind.push(Math.pow(s, 1.35) * 1.05);
      }
    }
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const a = baseI + j * (cols + 1) + i;
        const b = a + 1, c = a + cols + 1, d = c + 1;
        buf.idx.push(a, b, c, b, d, c);
      }
    }
  }
  return bufToGeo(buf);
}

function makeReedClumpGeo(seed) {
  return makeBladeClumpGeo(seed, 9, 1.22, 0.34, 0.036, 4);
}
function buildCattailGeo(seed) {
  const rng = mulberry32(seed);
  const geos = [];
  for (let i = 0; i < 4; i++) {
    const a = rng() * TAU, rr = 0.06 + rng() * 0.12;
    const bx = Math.cos(a) * rr, bz = Math.sin(a) * rr;
    const h = 0.95 + rng() * 0.42;
    const lean = (rng() - 0.5) * 0.2;
    const tx = bx + lean, tz = bz + sinLike(rng() * 3) * 0.13;
    geos.push(branchTubeGeo([[bx, 0, bz], [bx + lean * 0.4, h * 0.5, bz], [tx, h, tz]], 0.011, 0.007, 4, 5, 1));
    const cap = new THREE.CapsuleGeometry(0.034, 0.13 + rng() * 0.05, 3, 6);
    cap.translate(tx, h - 0.06, tz);
    geos.push(cap);
  }
  return mergeGeos(geos);
}
function sinLike(v) { return Math.sin(v * 2.1); }

// ============================================================
//  Builders called by scenery.js
// ============================================================
export function buildSakuraGrove(parent, ctx, quality) {
  const A = getVegetationAssets(null, quality);
  const templates = [buildSakuraTemplate(901), buildSakuraTemplate(1457)];
  const defs = [
    { x: -5.9, z: 21.5, s: 1.08, sy: 1.03, ry: 0.4, tpl: 0, c: [0.95, 0.92, 0.97] },
    { x: 5.7, z: 22.2, s: 1.0, sy: 1.05, ry: 2.3, tpl: 1, c: [1.0, 0.95, 0.97] },
    { x: -4.2, z: 27.3, s: 0.9, sy: 0.98, ry: 4.1, tpl: 0, c: [0.93, 0.86, 0.94] },
  ];
  const byTpl = [defs.filter((d) => d.tpl === 0), defs.filter((d) => d.tpl === 1)];
  for (let ti = 0; ti < templates.length; ti++) {
    const tpl = templates[ti];
    const list = byTpl[ti];
    if (!list.length) continue;
    const wood = new THREE.InstancedMesh(tpl.woodGeo, A.mats.bark, list.length);
    const blossoms = new THREE.InstancedMesh(tpl.blossomGeo, A.mats.blossomWind, list.length);
    list.forEach((d, i) => {
      addInstance(wood, i, d.x, 0, d.z, d.s, d.sy, d.ry, new THREE.Color(1, 0.96, 0.95));
      addInstance(blossoms, i, d.x, 0, d.z, d.s, d.sy, d.ry, null);
    });
    finalizeInstanced(wood, true, true);
    finalizeInstanced(blossoms, true, true);
    parent.add(wood, blossoms);
  }
  for (const d of defs) ctx.colliders.push({ x: d.x, z: d.z, r: 0.66 * d.s });

  // fallen petals on the lawn around the trees
  const grounds = new THREE.InstancedMesh(buildPetalGeometry(), A.mats.groundPetal, 170);
  const rng = mulberry32(551);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler();
  const cnt = 170;
  let placed = 0, guard = 0;
  while (placed < cnt && guard++ < 1400) {
    const d = defs[(rng() * defs.length) | 0];
    const a = rng() * TAU, rr = 0.6 + Math.sqrt(rng()) * (3.4 * d.s);
    const x = d.x + Math.cos(a) * rr, z = d.z + Math.sin(a) * rr;
    if (Math.hypot(x / 5.25, (z - 24.05) / 3.2) < 1.04) continue;
    if (Math.abs(x) < 1.35 && z < 20.1) continue;
    if (z > 23.4 && x > 2.8 && x < 17 && Math.abs(z - (24.4 + x * 0.24)) < 1.75) continue;
    if (Math.hypot(x, z - 19.8) < 1.75) continue;
    const s = 0.7 + rng() * 0.75;
    // petal card already lies in the XZ plane (normal +Y): just yaw + a little tilt
    eu.set((rng() - 0.5) * 0.35, rng() * TAU, (rng() - 0.5) * 0.35);
    q.setFromEuler(eu);
    m.compose(V3(x, 0.055 + rng() * 0.02, z), q, V3(s, s, s));
    grounds.setMatrixAt(placed, m);
    const c = new THREE.Color().setHSL(0.94 + rng() * 0.03, 0.55 + rng() * 0.25, 0.78 + rng() * 0.14, THREE.SRGBColorSpace);
    grounds.setColorAt(placed, c);
    placed++;
  }
  grounds.count = placed;
  finalizeInstanced(grounds, false, false);
  parent.add(grounds);

  if (ctx.animate) ctx.animate((t) => { windTime.value = t; });
}

// 环城石路外缘半径 = WORLD.ringRoadR(11.6) + ringRoadW/2(1.3) = 12.9；广场圆环以内清空植物
const PLAZA_RING_CLEAR_R = 13.02;

export function buildForestVegetation(parent, ctx, isFree, quality, terrainHeight) {
  const A = getVegetationAssets(null, quality);
  const low = quality && quality.tier === 'low';
  const dens = low ? 0.62 : 1;
  const rng = mulberry32(20261217);

  // ---------- prototypes ----------
  const pinTpl = [buildConiferTemplate(71, 0), buildConiferTemplate(113, 1)];
  const oakTpl = [buildBroadleafTemplate(31, 0), buildBroadleafTemplate(67, 1), buildBroadleafTemplate(97, 2)];
  const shrubTpl = [buildShrubTemplate(13, 0), buildShrubTemplate(29, 1)];

  // ---------- conifers ----------
  const pines = [];
  let guard = 0;
  const pineTarget = Math.round(54 * dens);
  while (pines.length < pineTarget && guard++ < 5000) {
    const a = rng() * TAU;
    const r = 14.3 + Math.sqrt(rng()) * 17.0;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!isFree(x, z, 0.9)) continue;
    if (pines.some((p) => Math.hypot(p.x - x, p.z - z) < 2.05)) continue;
    if (pines.some((p) => p.inner && Math.hypot(p.x - x, p.z - z) < 2.4)) continue;
    const s = 0.78 + rng() * 0.5;
    const c = new THREE.Color().setHSL(0.385 + rng() * 0.06, 0.34 + rng() * 0.15, 0.3 + rng() * 0.11, THREE.SRGBColorSpace);
    pines.push({ x, z, y: terrainHeight(x, z), s, sy: 0.9 + rng() * 0.26, rot: rng() * TAU, c, tpl: (rng() * 2) | 0 });
    if (r < 27.7) ctx.colliders.push({ x, z, r: 0.4 * s });
  }
  // hand-placed inner pines are kept in the array only to preserve RNG sequence + spacing checks;
  // they sit inside the plaza ring and are excluded from rendering and colliders
  const innerPines = [[-7.9, -7.6, 0.88], [7.9, -7.2, 0.92], [-8.2, 7.5, 0.84], [8.4, -5.0, 0.82]];
  for (const [x, z, s] of innerPines) {
    const c = new THREE.Color().setHSL(0.39 + rng() * 0.04, 0.38, 0.34 + rng() * 0.06, THREE.SRGBColorSpace);
    pines.push({ x, z, y: 0, s, sy: 1.0, rot: rng() * TAU, c, tpl: pines.length % 2, inner: true });
  }
  for (let ti = 0; ti < pinTpl.length; ti++) {
    const list = pines.filter((p) => p.tpl === ti);
    if (!list.length) continue;
    const wood = new THREE.InstancedMesh(pinTpl[ti].woodGeo, A.mats.bark, list.length);
    const needle = new THREE.InstancedMesh(pinTpl[ti].leafGeo, A.mats.pineWind, list.length);
    list.forEach((p, i) => {
      const wc = new THREE.Color(0.9 + rng() * 0.14, 0.86 + rng() * 0.12, 0.82 + rng() * 0.1);
      // inner-circle trees stay in the list (keeps RNG + outer instances identical) but are scaled to zero
      const sc = p.inner ? 0 : p.s;
      addInstance(wood, i, p.x, p.y, p.z, sc, p.sy, p.rot, wc);
      addInstance(needle, i, p.x, p.y, p.z, sc, p.sy, p.rot, p.c);
    });
    finalizeInstanced(wood, true, true);
    finalizeInstanced(needle, true, true);
    parent.add(wood, needle);
  }

  // ---------- broadleaf trees ----------
  const oaks = [];
  guard = 0;
  const oakTarget = Math.round(35 * dens);
  const oakPalette = [
    [0.255, 0.42, 0.43], [0.27, 0.46, 0.46], [0.22, 0.48, 0.48],
    [0.16, 0.46, 0.47], [0.115, 0.5, 0.49], [0.07, 0.55, 0.5],
    [0.3, 0.36, 0.42],
  ];
  while (oaks.length < oakTarget && guard++ < 6000) {
    const a = rng() * TAU;
    const r = 14.6 + Math.sqrt(rng()) * 16.2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!isFree(x, z, 1.05)) continue;
    if (pines.some((p) => Math.hypot(p.x - x, p.z - z) < 2.1)) continue;
    if (oaks.some((p) => Math.hypot(p.x - x, p.z - z) < 2.45)) continue;
    const s = 0.82 + rng() * 0.46;
    // keep golden/autumn colours a minority; most trees lush green
    let hsl = oakPalette[(rng() * oakPalette.length) | 0];
    if (hsl[0] < 0.18 && rng() > 0.55) hsl = oakPalette[(rng() * 3) | 0];
    let h = hsl[0] + (rng() - 0.5) * 0.025;
    if (h < 0) h += 1;
    const c = new THREE.Color().setHSL(h, hsl[1] + (rng() - 0.5) * 0.1, hsl[2] + (rng() - 0.5) * 0.07, THREE.SRGBColorSpace);
    oaks.push({ x, z, y: terrainHeight(x, z), s, sy: 0.9 + rng() * 0.24, rot: rng() * TAU, c, tpl: (rng() * 3) | 0 });
    if (r < 27.7) ctx.colliders.push({ x, z, r: 0.44 * s });
  }
  // hand-placed inner oaks: same as inner pines — kept for RNG parity only, not rendered / not colliders
  const innerOaks = [[-5.2, -6.2, 0.84], [5.4, -5.6, 0.8], [-6.4, 5.6, 0.82]];
  for (const [x, z, s] of innerOaks) {
    if (!isFree(x, z, 0.25)) continue;
    const c = new THREE.Color().setHSL(0.275 + rng() * 0.03, 0.44, 0.45, THREE.SRGBColorSpace);
    oaks.push({ x, z, y: 0, s, sy: 1.0, rot: rng() * TAU, c, tpl: oaks.length % 3, inner: true });
  }
  for (let ti = 0; ti < oakTpl.length; ti++) {
    const list = oaks.filter((p) => p.tpl === ti);
    if (!list.length) continue;
    const wood = new THREE.InstancedMesh(oakTpl[ti].woodGeo, A.mats.bark, list.length);
    const leaves = new THREE.InstancedMesh(oakTpl[ti].leafGeo, A.mats.leafWind, list.length);
    list.forEach((p, i) => {
      const wc = new THREE.Color(0.88 + rng() * 0.16, 0.85 + rng() * 0.13, 0.8 + rng() * 0.12);
      const sc = p.inner ? 0 : p.s;
      addInstance(wood, i, p.x, p.y, p.z, sc, p.sy, p.rot, wc);
      addInstance(leaves, i, p.x, p.y, p.z, sc, p.sy, p.rot, p.c);
    });
    finalizeInstanced(wood, true, true);
    finalizeInstanced(leaves, true, true);
    parent.add(wood, leaves);
  }

  // ---------- garden shrubs ----------
  const shrubs = [];
  guard = 0;
  const shrubTarget = Math.round(58 * dens);
  while (shrubs.length < shrubTarget && guard++ < 3000) {
    const a = rng() * TAU;
    const r = 29.1 + rng() * 1.9;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(z - 28.2) < 2 && Math.abs(x - 15.2) < 2.4) continue;
    // stream corridor / waterfall
    if (z > 23.5 && x > 3 && x < 17 && Math.abs(z - (24.4 + x * 0.24)) < 2.4) continue;
    shrubs.push({ x, z, y: terrainHeight(x, z), s: 0.62 + rng() * 0.62, rot: rng() * TAU, tpl: (rng() * 2) | 0, c: new THREE.Color().setHSL(0.28 + rng() * 0.08, 0.38 + rng() * 0.12, 0.36 + rng() * 0.1, THREE.SRGBColorSpace) });
  }
  // inner scattered shrubs on empty lawn
  guard = 0;
  const innerShrubTarget = Math.round(16 * dens);
  let innerCount = 0;
  while (innerCount < innerShrubTarget && guard++ < 1500) {
    const a = rng() * TAU, r = 14.2 + rng() * 13.4;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!isFree(x, z, 0.4)) continue;
    if (pines.some((p) => Math.hypot(p.x - x, p.z - z) < 1.2) || oaks.some((p) => Math.hypot(p.x - x, p.z - z) < 1.5)) continue;
    if (shrubs.some((s) => Math.hypot(s.x - x, s.z - z) < 1.5)) continue;
    shrubs.push({ x, z, y: terrainHeight(x, z), s: 0.55 + rng() * 0.45, rot: rng() * TAU, tpl: innerCount % 2, c: new THREE.Color().setHSL(0.26 + rng() * 0.07, 0.42 + rng() * 0.1, 0.38 + rng() * 0.1, THREE.SRGBColorSpace) });
    innerCount++;
  }
  for (let ti = 0; ti < shrubTpl.length; ti++) {
    const list = shrubs.filter((p) => p.tpl === ti);
    if (!list.length) continue;
    const wood = new THREE.InstancedMesh(shrubTpl[ti].woodGeo, A.mats.bark, list.length);
    const leaves = new THREE.InstancedMesh(shrubTpl[ti].leafGeo, A.mats.leafWind, list.length);
    list.forEach((p, i) => {
      addInstance(wood, i, p.x, p.y, p.z, p.s, p.s, p.rot, new THREE.Color(0.92, 0.9, 0.86));
      addInstance(leaves, i, p.x, p.y, p.z, p.s, p.s, p.rot, p.c);
    });
    finalizeInstanced(wood, true, true);
    finalizeInstanced(leaves, true, true);
    parent.add(wood, leaves);
  }

  // ---------- ground cover placement ----------
  const pondClear = (x, z) => Math.hypot(x / 5.25, (z - 24.05) / 3.2) >= 1.05;
  const inGarden = (x, z) => Math.hypot(x / 8.1, (z - 24.2) / 5.0) < 1.0;
  function gardenGroundOk(x, z) {
    if (!inGarden(x, z)) return false;
    if (!pondClear(x, z)) return false;
    if (Math.abs(x) < 1.45 && z > 11.5 && z < 21.4) return false; // garden path
    if (Math.hypot(x, z - 19.8) < 1.96) return false; // overlook
    if (z > 23.4 && x > 2.8 && x < 17 && Math.abs(z - (24.4 + x * 0.24)) < 1.95) return false; // stream
    if (z > 20.0 && z < 21.9 && Math.abs(Math.abs(x) - 2.65) < 1.08) return false; // benches
    return true;
  }
  function grassAllowed(x, z) {
    const r = Math.hypot(x, z);
    if (r < 7.08 || r > 31.25) return false;
    if (z > 23.5 && x > 3 && x < 17 && Math.abs(z - (24.4 + x * 0.24)) < 1.95) return false;
    if (isFree(x, z, -0.26)) return true;
    return inGarden(x, z) && gardenGroundOk(x, z);
  }

  // grass tufts
  const grassGeo = makeBladeClumpGeo(301, 5, 0.4, 0.42, 0.032, 3);
  const grass = [];
  const grassTarget = Math.round(2500 * dens);
  guard = 0;
  let gGuard = 0;
  while (grass.length < grassTarget * 0.72 && guard++ < grassTarget * 9) {
    const a = rng() * TAU;
    const r = 7.1 + Math.sqrt(rng()) * 24.0;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!grassAllowed(x, z)) continue;
    const hue = 0.258 + rng() * 0.058;
    const sat = 0.46 + rng() * 0.14;
    const lit = 0.33 + rng() * 0.17;
    grass.push({ x, z, y: terrainHeight(x, z), s: 0.85 + rng() * 0.9, rot: rng() * TAU, c: new THREE.Color().setHSL(hue, sat, lit, THREE.SRGBColorSpace) });
  }
  // garden lawn tufts (lush)
  const gardenGrassTarget = Math.round(460 * dens);
  gGuard = 0;
  while (gGuard++ < gardenGrassTarget * 14 && grass.length < grassTarget * 0.72 + gardenGrassTarget) {
    const a = rng() * TAU, rr = Math.sqrt(rng());
    const x = Math.cos(a) * 8.0 * rr, z = 24.2 + Math.sin(a) * 4.85 * rr;
    if (!gardenGroundOk(x, z)) continue;
    const hue = 0.262 + rng() * 0.05;
    const sat = 0.48 + rng() * 0.14;
    const lit = 0.35 + rng() * 0.16;
    grass.push({ x, z, y: 0, s: 0.8 + rng() * 0.85, rot: rng() * TAU, c: new THREE.Color().setHSL(hue, sat, lit, THREE.SRGBColorSpace) });
  }
  // 广场圆环以内（环城石路外缘 12.9 以内）清空植物：保留列表顺序与随机序列，仅把环内实例缩放到 0，
  // 这样环外所有植物的位置、颜色、数量都与修改前完全一致
  const inPlazaRing = (p) => Math.hypot(p.x, p.z) < PLAZA_RING_CLEAR_R;
  const grassMesh = new THREE.InstancedMesh(grassGeo, A.mats.grassWind, grass.length);
  grass.forEach((p, i) => {
    const sc = inPlazaRing(p) ? 0 : p.s;
    addInstance(grassMesh, i, p.x, p.y, p.z, sc, p.s, p.rot, p.c);
  });
  finalizeInstanced(grassMesh, false, true);
  parent.add(grassMesh);

  // taller wild grass / meadow wisps along the rim and meadow edges
  const tall = [];
  const tallTarget = Math.round(230 * dens);
  guard = 0;
  while (tall.length < tallTarget && guard++ < 4000) {
    const a = rng() * TAU;
    const r = 24.5 + rng() * 6.3;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!grassAllowed(x, z)) continue;
    if (z > 23.5 && x > 3 && x < 17 && Math.abs(z - (24.4 + x * 0.24)) < 1.95) continue;
    const c = new THREE.Color().setHSL(0.19 + rng() * 0.08, 0.34 + rng() * 0.12, 0.42 + rng() * 0.14, THREE.SRGBColorSpace);
    tall.push({ x, z, y: terrainHeight(x, z), s: 0.7 + rng() * 0.65, rot: rng() * TAU, c });
  }
  const tallGeo = makeBladeClumpGeo(733, 4, 0.86, 0.46, 0.034, 4);
  const tallMesh = new THREE.InstancedMesh(tallGeo, A.mats.grassWind, tall.length);
  tall.forEach((p, i) => addInstance(tallMesh, i, p.x, p.y, p.z, p.s, p.s, p.rot, p.c));
  finalizeInstanced(tallMesh, false, true);
  parent.add(tallMesh);

  // wild flowers: clusters of 3 blossoms anchored around grass tufts
  const fl = buildFlowerClusterGeos();
  const flowers = [];
  const flowerTarget = Math.round(178 * dens);
  const colorSets = [
    [[1.0, 0.96, 0.9], [0.96, 0.98, 1.0]], // white / pale blue
    [[1.0, 0.62, 0.74], [0.98, 0.5, 0.62]], // pink
    [[1.0, 0.82, 0.34], [1.0, 0.7, 0.26]], // yellow
    [[0.78, 0.65, 1.0], [0.64, 0.55, 0.96]], // lavender
    [[1.0, 0.6, 0.38], [1.0, 0.48, 0.3]], // coral
    [[0.58, 0.84, 1.0], [0.45, 0.7, 0.98]], // sky
  ];
  guard = 0;
  while (flowers.length < flowerTarget && guard++ < flowerTarget * 10) {
    const base = grass[(rng() * grass.length) | 0];
    const x = base.x + (rng() - 0.5) * 0.9, z = base.z + (rng() - 0.5) * 0.9;
    if (!grassAllowed(x, z)) continue;
    // natural drifts: colour chosen by smooth spatial function
    const drift = Math.sin(x * 0.19 + 1.4) + Math.cos(z * 0.23 - 0.6) + Math.sin((x + z) * 0.11);
    const setI = ((Math.floor((drift + 3.0) * 1.1) % colorSets.length) + colorSets.length) % colorSets.length;
    const cs = colorSets[(rng() < 0.78 ? setI : (rng() * colorSets.length) | 0) % colorSets.length];
    const col = cs[(rng() * 2) | 0];
    const c = new THREE.Color().setRGB(col[0], col[1], col[2], THREE.SRGBColorSpace);
    flowers.push({ x, z, y: terrainHeight(x, z), s: 0.8 + rng() * 0.55, rot: rng() * TAU, c, sy: 0.82 + rng() * 0.35 });
  }
  const flowerGeo = fl.headGeo, stemGeo = fl.stemGeo;
  const flowerMesh = new THREE.InstancedMesh(flowerGeo, A.mats.flowerWind, flowers.length);
  const stemMesh = new THREE.InstancedMesh(stemGeo, A.mats.stem, flowers.length);
  flowers.forEach((p, i) => {
    const sc = inPlazaRing(p) ? 0 : p.s;
    addInstance(flowerMesh, i, p.x, p.y, p.z, sc, p.sy, p.rot, p.c);
    addInstance(stemMesh, i, p.x, p.y, p.z, sc, p.sy, p.rot, null);
  });
  finalizeInstanced(flowerMesh, false, true);
  finalizeInstanced(stemMesh, false, true);
  parent.add(flowerMesh, stemMesh);

  // ferns in damp / shaded spots
  const fernPos = [
    [1.78, 21.3], [-1.76, 20.86], [-6.72, 22.75], [6.55, 21.15], [-5.15, 26.55], [5.05, 20.9],
    [-3.05, 27.75], [3.05, 27.6], [7.15, 23.05], [-7.0, 24.8], [1.9, 16.2], [-2.0, 15.4],
  ];
  guard = 0;
  while (fernPos.length < (low ? 26 : 42) && guard++ < 2000) {
    const a = rng() * TAU, r = 14.6 + Math.sqrt(rng()) * 14.2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!isFree(x, z, 0.25)) continue;
    if (fernPos.some(([fx, fz]) => Math.hypot(fx - x, fz - z) < 1.7)) continue;
    fernPos.push([x, z]);
  }
  const ferns = [];
  for (const [x, z] of fernPos) {
    const r = Math.hypot(x, z);
    const y = terrainHeight(x, z);
    const ok = r > 20 && inGarden(x, z) ? (gardenGroundOk(x, z) && pondClear(x, z)) : !(inGarden(x, z) && !gardenGroundOk(x, z));
    if (inGarden(x, z) && !gardenGroundOk(x, z)) continue;
    if (!ok) continue;
    ferns.push({ x, z, y, s: 0.72 + rng() * 0.48, rot: rng() * TAU, c: new THREE.Color().setHSL(0.29 + rng() * 0.035, 0.42 + rng() * 0.1, 0.37 + rng() * 0.09, THREE.SRGBColorSpace) });
  }
  const fernGeo = buildFernClumpGeo(4102);
  const fernMesh = new THREE.InstancedMesh(fernGeo, A.mats.fernWind, ferns.length);
  ferns.forEach((p, i) => addInstance(fernMesh, i, p.x, p.y, p.z, p.s, p.s, p.rot, p.c));
  finalizeInstanced(fernMesh, false, true);
  parent.add(fernMesh);
}

// ============================================================
//  Garden water flora: lily pads, lotus flowers, reeds, cattails
// ============================================================
export function buildGardenFlora(parent, ctx, quality) {
  const A = getVegetationAssets(null, quality);
  const rng = mulberry32(842);
  const pondZ = 24.05;

  // lily pads: merged planes with alpha-vein texture, slight vertex ripple
  const padDefs = [[-2.6, 23.6, 0.34], [-1.7, 24.7, 0.28], [2.2, 23.4, 0.3], [1.1, 25.0, 0.26], [3.0, 24.7, 0.24], [-3.3, 24.4, 0.23], [0.2, 23.1, 0.22], [-0.55, 24.85, 0.2], [2.65, 25.25, 0.21], [-2.95, 25.35, 0.22]];
  for (const [px, pz, pr] of padDefs) {
    const geo = new THREE.PlaneGeometry(1, 1, 4, 4);
    geo.rotateX(-Math.PI / 2);
    const pa = geo.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), z = pa.getZ(i);
      pa.setY(i, 0.02 * Math.sin(x * 7 + pz) * Math.cos(z * 6 + px) + 0.018 * (1 - 4 * (x * x + z * z)));
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, A.mats.pad);
    m.position.set(px, 0.082 + rng() * 0.007, pz);
    m.rotation.y = rng() * TAU;
    const sc = pr * 2.55;
    m.scale.set(sc, 1, sc);
    m.castShadow = false; m.receiveShadow = false;
    parent.add(m);
  }

  // lotus flowers (real layered petals, vertex-coloured)
  {
    const buf = makeBuf();
    const defs = [[-1.72, 24.68, 0.16], [2.22, 23.42, 0.14], [0.22, 23.12, 0.15], [-0.55, 24.85, 0.12], [1.1, 25.0, 0.11]];
    for (const [fx, fy, fz] of defs) {
      const baseY = 0.09 + fy;
      const open = fy > 0.135 ? 1 : 0.7;
      // outer petals
      for (let i = 0; i < 8; i++) {
        addPetal(buf, fx, baseY, fz, (i / 8) * TAU + 0.2, 0.215 * open + 0.02, 0.092, 0.36, 0.03, [0.98, 0.68, 0.8], [1.0, 0.93, 0.96], [1.0, 0.99, 1.0]);
      }
      // middle petals, cupped more upright
      for (let i = 0; i < 7; i++) {
        addPetal(buf, fx, baseY + 0.012, fz, (i / 7) * TAU + 0.65, 0.17 * open + 0.02, 0.074, 0.78, 0.022, [1.0, 0.72, 0.82], [1.0, 0.95, 0.97], [1.0, 1.0, 1.0]);
      }
      // inner petals
      for (let i = 0; i < 5; i++) {
        addPetal(buf, fx, baseY + 0.022, fz, (i / 5) * TAU + 1.1, 0.115 * open + 0.015, 0.055, 1.15, 0.012, [1.0, 0.84, 0.86], [1.0, 0.98, 0.97], [1.0, 1.0, 1.0]);
      }
      addDome(buf, fx, baseY + 0.016, fz, 0.058, 0.06, [1.0, 0.86, 0.42], [1.0, 0.92, 0.56]);
    }
    const geo = bufToGeo(buf, false);
    const mesh = new THREE.Mesh(geo, A.mats.lotus);
    mesh.castShadow = false; mesh.receiveShadow = true;
    parent.add(mesh);
  }

  // reeds + cattails around the pond
  const reedSpots = [[-4.05, 22.35, 1.05], [-3.65, 26.05, 0.95], [3.95, 25.75, 1.0], [3.25, 22.05, 0.9], [-4.55, 24.55, 0.92], [4.55, 24.35, 0.88], [-1.35, 26.75, 0.78], [1.55, 21.45, 0.72]];
  const reedGeo = makeReedClumpGeo(52);
  const reedMesh = new THREE.InstancedMesh(reedGeo, A.mats.grassWind, reedSpots.length);
  reedSpots.forEach(([x, z, s], i) => {
    const c = new THREE.Color().setHSL(0.24 + rng() * 0.05, 0.42 + rng() * 0.08, 0.36 + rng() * 0.1, THREE.SRGBColorSpace);
    addInstance(reedMesh, i, x, 0.015, z, s, 1, rng() * TAU, c);
  });
  finalizeInstanced(reedMesh, false, true);
  parent.add(reedMesh);

  const catGeo = buildCattailGeo(88);
  const catMesh = new THREE.InstancedMesh(catGeo, A.mats.cattail, 6);
  [[-4.05, 22.35, 0.95], [-3.65, 26.05, 0.86], [3.95, 25.75, 0.9], [3.25, 22.05, 0.82], [-4.55, 24.55, 0.8], [4.55, 24.35, 0.78]].forEach(([x, z, s], i) => {
    addInstance(catMesh, i, x + 0.08, 0.02, z + 0.05, s, 1, rng() * TAU, null);
  });
  finalizeInstanced(catMesh, false, true);
  parent.add(catMesh);
}

// ============================================================
//  Ivy cards for the traveller's cottage (used by buildings/about.js)
// ============================================================
export function makeIvyCards(assets, { cx, cy, cz, rx = 0.5, ry = 0.85, rz = 0.2, count = 10, seed = 1, facing = 1 }) {
  const rng = mulberry32(seed);
  const buf = makeBuf();
  for (let i = 0; i < count; i++) {
    // clusters of leaves on a wall, mostly facing outward along ±z
    const px = cx + (rng() - 0.5) * rx * 2;
    const py = cy + (rng() - 0.5) * ry * 2;
    const pz = cz + facing * (0.04 + rng() * rz);
    const pos = V3(px, py, pz);
    const n = V3((rng() - 0.5) * 0.9, (rng() - 0.5) * 0.5, facing * (1.0 + rng() * 0.25)).normalize();
    const ref = V3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(ref, n).normalize();
    const up = new THREE.Vector3().crossVectors(n, right).normalize().applyAxisAngle(n, (rng() - 0.5) * 2.0);
    const size = 0.34 + rng() * 0.2;
    const sh = 0.7 + rng() * 0.36;
    addCard(buf, {
      pos, normal: n, upHint: up, w: size, h: size, cell: (rng() * 4) | 0, cols: 2, rows: 2, bow: 0.06,
      color: [sh * 0.88, sh * 0.96, sh * 0.8], colorTip: [sh * 1.04, sh * 1.08, sh * 0.98],
      windBase: 0, windTip: 0, shadeBottom: 0.86,
    });
  }
  const geo = bufToGeo(buf);
  const mesh = new THREE.Mesh(geo, assets.mats.leafStatic);
  mesh.castShadow = false; mesh.receiveShadow = true;
  return mesh;
}
