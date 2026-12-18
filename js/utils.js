import * as THREE from 'three';

// 精简版几何合并（仅保留项目需要的 mergeGeometries，替代 33KB 的 addons/BufferGeometryUtils）
export function mergeGeometries(geometries) {
  if (!geometries || !geometries.length) return null;
  const first = geometries[0];
  const isIndexed = first.index !== null;
  const names = Object.keys(first.attributes);
  for (const g of geometries) {
    if ((g.index !== null) !== isIndexed) return null;
    const keys = Object.keys(g.attributes);
    if (keys.length !== names.length) return null;
    for (const name of names) {
      const a = g.attributes[name], b = first.attributes[name];
      if (!a || !b || a.itemSize !== b.itemSize || a.normalized !== b.normalized) return null;
    }
  }
  const merged = new THREE.BufferGeometry();
  for (const name of names) {
    const ref = first.attributes[name];
    let total = 0;
    for (const g of geometries) total += g.attributes[name].array.length;
    const arr = new ref.array.constructor(total);
    let offset = 0;
    for (const g of geometries) {
      arr.set(g.attributes[name].array, offset);
      offset += g.attributes[name].array.length;
    }
    merged.setAttribute(name, new THREE.BufferAttribute(arr, ref.itemSize, ref.normalized));
  }
  if (isIndexed) {
    let count = 0, verts = 0;
    for (const g of geometries) { count += g.index.count; verts += g.attributes.position.count; }
    const idx = verts > 65535 ? new Uint32Array(count) : new Uint16Array(count);
    let offset = 0, vOff = 0;
    for (const g of geometries) {
      const src = g.index.array;
      for (let i = 0; i < src.length; i++) idx[offset + i] = src[i] + vOff;
      offset += src.length;
      vOff += g.attributes.position.count;
    }
    merged.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  return merged;
}

// 静态网格合并：把同一节点下共享材质的静态 mesh 合并，极大减少 draw call。
// 动画节点需在自身或其祖先上标记 userData.dyn = true。
export function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return;
    if (Array.isArray(o.material) || o.userData.noMerge) return;
    let p = o;
    while (p && p !== root) {
      if (p.userData.dyn) return;
      p = p.parent;
    }
    const mat = o.material;
    const key = [mat.uuid, o.castShadow ? 1 : 0, o.receiveShadow ? 1 : 0, o.renderOrder || 0].join('|');
    let b = buckets.get(key);
    if (!b) { b = { mat, cast: o.castShadow, receive: o.receiveShadow, renderOrder: o.renderOrder || 0, list: [] }; buckets.set(key, b); }
    b.list.push(o);
  });
  let mergedCount = 0;
  for (const b of buckets.values()) {
    if (b.list.length < 2) continue;
    const geos = [];
    for (const o of b.list) {
      let g = o.geometry.clone();
      if (g.index) g = g.toNonIndexed();
      for (const name of Object.keys(g.attributes)) {
        // color 需保留：植被叶片 / 花瓣使用顶点色做明暗与色相过渡
        if (name !== 'position' && name !== 'normal' && name !== 'uv' && name !== 'color') g.deleteAttribute(name);
      }
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) {
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      }
      const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      g.applyMatrix4(m);
      geos.push(g);
    }
    let mergedGeo = null;
    try { mergedGeo = mergeGeometries(geos, false); } catch (e) { mergedGeo = null; }
    if (!mergedGeo) { geos.forEach((g) => g.dispose()); continue; }
    const mm = new THREE.Mesh(mergedGeo, b.mat);
    mm.castShadow = b.cast; mm.receiveShadow = b.receive; mm.renderOrder = b.renderOrder;
    mm.userData.noMerge = true;
    for (const o of b.list) {
      if (o.parent) o.parent.remove(o);
      o.geometry.dispose();
    }
    geos.forEach((g) => g.dispose());
    root.add(mm);
    mergedCount += b.list.length - 1;
  }
  return mergedCount;
}

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (cur, target, lambda, dt) => lerp(cur, target, 1 - Math.exp(-lambda * dt));
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export function angleDelta(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}
export function dampAngle(cur, target, lambda, dt) {
  return cur + angleDelta(cur, target) * (1 - Math.exp(-lambda * dt));
}
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------
//  Canvas textures
// ------------------------------------------------------------
function makeCanvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function toTexture(canvas, { repeat = null, srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  t.anisotropy = aniso;
  return t;
}
function grain(ctx, w, h, amount, alpha, rng) {
  for (let i = 0; i < amount; i++) {
    const v = rng() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha * rng()})`;
    ctx.fillRect(rng() * w, rng() * h, 1 + rng() * 2.2, 1 + rng() * 2.2);
  }
}

function makeGrass() {
  const [c, x] = makeCanvas(512);
  const rng = mulberry32(11);
  x.fillStyle = '#6f9c4d'; x.fillRect(0, 0, 512, 512);
  const cols = ['#5d8a41', '#78a854', '#88b862', '#639146', '#93c26d', '#557f3c', '#82b05c'];
  for (let i = 0; i < 90; i++) {
    x.globalAlpha = 0.18 + rng() * 0.2;
    x.fillStyle = cols[(rng() * cols.length) | 0];
    x.beginPath();
    x.ellipse(rng() * 512, rng() * 512, 20 + rng() * 60, 12 + rng() * 34, rng() * 3, 0, TAU);
    x.fill();
  }
  x.globalAlpha = 1;
  for (let i = 0; i < 2600; i++) {
    const px = rng() * 512, py = rng() * 512;
    x.strokeStyle = cols[(rng() * cols.length) | 0];
    x.globalAlpha = 0.35 + rng() * 0.45;
    x.lineWidth = 1 + rng();
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + (rng() - 0.5) * 5, py - 3 - rng() * 7);
    x.stroke();
  }
  x.globalAlpha = 1;
  grain(x, 512, 512, 2200, 0.06, rng);
  return toTexture(c, { repeat: [10, 10] });
}

function makeStone() {
  const [c, x] = makeCanvas(512);
  const rng = mulberry32(21);
  x.fillStyle = '#d7cfc0'; x.fillRect(0, 0, 512, 512);
  const rows = 5, rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    let px = -(rng() * 90);
    while (px < 512) {
      const bw = 90 + rng() * 70;
      const l = 76 + rng() * 8;
      x.fillStyle = `hsl(${36 + rng() * 8}, ${16 + rng() * 8}%, ${l}%)`;
      x.fillRect(px + 3, r * rh + 3, bw - 6, rh - 6);
      // bevel highlight + shadow
      x.fillStyle = 'rgba(255,255,255,0.28)';
      x.fillRect(px + 5, r * rh + 5, bw - 10, 4);
      x.fillStyle = 'rgba(70,60,45,0.25)';
      x.fillRect(px + 5, r * rh + rh - 10, bw - 10, 4);
      // surface irregularities
      for (let k = 0; k < 5; k++) {
        x.fillStyle = `rgba(${rng() > 0.5 ? 255 : 60},${rng() > 0.5 ? 250 : 55},${rng() > 0.5 ? 240 : 40},${0.05 + rng() * 0.07})`;
        x.beginPath();
        x.ellipse(px + rng() * bw, r * rh + rng() * rh, 8 + rng() * 22, 5 + rng() * 10, rng() * 3, 0, TAU);
        x.fill();
      }
      px += bw;
    }
    x.fillStyle = 'rgba(92,82,68,0.65)';
    x.fillRect(0, r * rh - 2, 512, 4);
  }
  grain(x, 512, 512, 2400, 0.09, rng);
  return toTexture(c);
}

function makeWood() {
  const [c, x] = makeCanvas(512);
  const rng = mulberry32(31);
  x.fillStyle = '#b38358'; x.fillRect(0, 0, 512, 512);
  const planks = 4, pw = 512 / planks;
  for (let p = 0; p < planks; p++) {
    const base = 106 + rng() * 26;
    x.fillStyle = `hsl(${27 + rng() * 6}, ${36 + rng() * 8}%, ${base}%)`;
    x.fillRect(p * pw + 3, 0, pw - 6, 512);
    for (let g = 0; g < 26; g++) {
      x.strokeStyle = `rgba(${60 + rng() * 30},${35 + rng() * 20},${18 + rng() * 12},${0.1 + rng() * 0.22})`;
      x.lineWidth = 1 + rng() * 1.6;
      x.beginPath();
      const gx = p * pw + 8 + rng() * (pw - 16);
      x.moveTo(gx, 0);
      for (let y = 0; y <= 512; y += 32) x.lineTo(gx + Math.sin(y * 0.02 + g) * 4 + (rng() - 0.5) * 3, y);
      x.stroke();
    }
    // knots
    for (let k = 0; k < 2; k++) {
      x.strokeStyle = 'rgba(62,38,20,0.35)';
      x.lineWidth = 2;
      const kx = p * pw + 20 + rng() * (pw - 40), ky = 40 + rng() * 430;
      for (let rr = 3; rr < 14; rr += 4) { x.beginPath(); x.ellipse(kx, ky, rr, rr * 1.7, 0, 0, TAU); x.stroke(); }
    }
    x.fillStyle = 'rgba(48,28,14,0.72)';
    x.fillRect(p * pw - 2, 0, 5, 512);
    x.fillStyle = 'rgba(255,230,200,0.16)';
    x.fillRect(p * pw + 5, 0, 3, 512);
  }
  grain(x, 512, 512, 1600, 0.08, rng);
  return toTexture(c);
}

function makeRoof() {
  const [c, x] = makeCanvas(512);
  const rng = mulberry32(41);
  x.fillStyle = '#aeb9cb'; x.fillRect(0, 0, 512, 512);
  const rows = 8, rh = 512 / rows, cols = 8, cw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * cw * 0.5;
    for (let k = -1; k <= cols; k++) {
      const px = k * cw + off;
      const l = 66 + rng() * 14;
      x.fillStyle = `hsl(${212 + rng() * 14}, ${16 + rng() * 12}%, ${l}%)`;
      const grad = x.createLinearGradient(0, r * rh, 0, (r + 1) * rh);
      grad.addColorStop(0, 'rgba(255,255,255,0.24)');
      grad.addColorStop(0.35, 'rgba(255,255,255,0.02)');
      grad.addColorStop(1, 'rgba(10,18,35,0.28)');
      x.fillStyle = grad;
      x.fillRect(px + 2, r * rh + 1, cw - 4, rh - 3);
      x.strokeStyle = 'rgba(36,46,66,0.6)';
      x.lineWidth = 3;
      x.strokeRect(px + 1.5, r * rh + 0.5, cw - 3, rh - 2);
      x.fillStyle = 'rgba(255,255,255,0.2)';
      x.fillRect(px + 4, r * rh + 4, cw - 8, 3);
    }
  }
  grain(x, 512, 512, 1500, 0.06, rng);
  return toTexture(c, { repeat: [2, 2] });
}

function makeCobble() {
  const [c, x] = makeCanvas(512);
  const rng = mulberry32(51);
  x.fillStyle = '#6b665c'; x.fillRect(0, 0, 512, 512);
  const rows = 6, rh = 512 / rows, cols = 5, cw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * cw * 0.5;
    for (let k = -1; k <= cols; k++) {
      const px = k * cw + off + 4, py = r * rh + 4, w = cw - 9, h = rh - 9;
      const l = 64 + rng() * 14;
      x.fillStyle = `hsl(${34 + rng() * 14}, ${10 + rng() * 10}%, ${l}%)`;
      const rr = 12;
      x.beginPath();
      x.roundRect(px + rng() * 3, py + rng() * 2, w - rng() * 4, h - rng() * 3, rr);
      x.fill();
      x.fillStyle = 'rgba(255,255,255,0.2)';
      x.beginPath(); x.roundRect(px + 5, py + 4, w - 16, 5, 3); x.fill();
      x.fillStyle = 'rgba(30,28,24,0.22)';
      x.beginPath(); x.roundRect(px + 6, py + h - 11, w - 12, 6, 3); x.fill();
    }
  }
  grain(x, 512, 512, 2800, 0.1, rng);
  return toTexture(c, { repeat: [1, 1] });
}

function makePlaza() {
  const [c, x] = makeCanvas(1024);
  const rng = mulberry32(61);
  const C = 512;
  x.fillStyle = '#8e8779'; x.fillRect(0, 0, 1024, 1024);
  const ring = (r0, r1, baseL, hue = 35, sat = 14) => {
    const steps = Math.max(16, Math.round(r1 * 1.3));
    for (let i = 0; i < steps; i++) {
      const a0 = (i / steps) * TAU, a1 = ((i + 1) / steps) * TAU;
      const l = baseL + (rng() - 0.5) * 10;
      x.beginPath();
      x.arc(C, C, r1, a0, a1);
      x.arc(C, C, r0, a1, a0, true);
      x.closePath();
      x.fillStyle = `hsl(${hue + (rng() - 0.5) * 10}, ${sat + rng() * 8}%, ${l}%)`;
      x.fill();
      x.strokeStyle = 'rgba(58,52,44,0.55)';
      x.lineWidth = 2.5;
      x.stroke();
    }
  };
  const band = (r0, r1, color) => {
    x.beginPath(); x.arc(C, C, r1, 0, TAU); x.arc(C, C, r0, 0, TAU, true);
    x.fillStyle = color; x.fill();
    x.strokeStyle = 'rgba(46,42,38,0.6)'; x.lineWidth = 3; x.stroke();
  };
  ring(0, 142, 58, 215, 20);
  band(142, 154, '#3f516b');
  ring(154, 204, 80, 38, 16);
  band(204, 222, '#32445f');
  ring(222, 352, 76, 36, 14);
  band(352, 370, '#2f415c');
  ring(370, 494, 70, 38, 12);
  band(494, 512, '#2b3b53');

  // center compass star medallion
  const star = (points, rOut, rIn, color, rot = 0) => {
    x.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = rot + (i / (points * 2)) * TAU;
      const r = i % 2 === 0 ? rOut : rIn;
      const px = C + Math.cos(a) * r, py = C + Math.sin(a) * r;
      i === 0 ? x.moveTo(px, py) : x.lineTo(px, py);
    }
    x.closePath(); x.fillStyle = color; x.fill();
    x.strokeStyle = 'rgba(20,26,38,0.5)'; x.lineWidth = 2; x.stroke();
  };
  star(8, 128, 52, '#c9b58a', Math.PI / 8);
  star(8, 105, 44, '#e4d4ae', 0);
  x.beginPath(); x.arc(C, C, 40, 0, TAU); x.fillStyle = '#2c3d57'; x.fill();
  x.strokeStyle = '#d6b676'; x.lineWidth = 5; x.stroke();
  x.beginPath(); x.arc(C, C, 24, 0, TAU); x.fillStyle = '#54d8f0'; x.fill();

  // diamond inlays on dark bands
  const diamonds = (r, count, size, color) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + 0.2;
      const px = C + Math.cos(a) * r, py = C + Math.sin(a) * r;
      x.save(); x.translate(px, py); x.rotate(a + Math.PI / 4);
      x.fillStyle = color; x.fillRect(-size / 2, -size / 2, size, size);
      x.restore();
    }
  };
  diamonds(158, 24, 12, '#e9c57e');
  diamonds(213, 32, 11, '#7fe8ff');
  diamonds(361, 40, 13, '#e9c57e');
  diamonds(503, 48, 13, '#7fe8ff');
  // concentric thin strokes
  for (const r of [142, 154, 204, 222, 352, 370, 494]) {
    x.beginPath(); x.arc(C, C, r, 0, TAU);
    x.strokeStyle = 'rgba(28,30,36,0.4)'; x.lineWidth = 2.5; x.stroke();
  }
  grain(x, 1024, 1024, 5200, 0.07, rng);
  return toTexture(c, { aniso: 16 });
}

function makeRuneCircle() {
  const [c, x] = makeCanvas(1024);
  const C = 512, R = 500;
  x.clearRect(0, 0, 1024, 1024);
  const rng = mulberry32(71);
  x.strokeStyle = '#8ff4ff';
  x.fillStyle = '#8ff4ff';
  x.shadowColor = '#37d8ff';
  x.shadowBlur = 16;
  const circ = (r, lw, alpha = 1, dash = null) => {
    x.save(); x.globalAlpha = alpha; x.lineWidth = lw;
    if (dash) x.setLineDash(dash);
    x.beginPath(); x.arc(C, C, r, 0, TAU); x.stroke(); x.restore();
  };
  circ(486, 7, 0.95);
  circ(462, 2.5, 0.8);
  circ(408, 4, 0.9, [26, 12]);
  circ(318, 2.5, 0.8);
  circ(196, 4, 0.95);
  circ(120, 2, 0.75, [10, 8]);
  // polygons
  const poly = (n, r, rot, lw, alpha = 0.8) => {
    x.save(); x.globalAlpha = alpha; x.lineWidth = lw;
    x.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = rot + (i / n) * TAU;
      const px = C + Math.cos(a) * r, py = C + Math.sin(a) * r;
      i === 0 ? x.moveTo(px, py) : x.lineTo(px, py);
    }
    x.stroke(); x.restore();
  };
  poly(8, 408, Math.PI / 8, 3.5, 0.85);
  poly(8, 408, 0, 2.5, 0.7);
  poly(4, 408, Math.PI / 4, 3, 0.6);
  poly(6, 318, Math.PI / 6, 2.5, 0.5);
  poly(3, 318, -Math.PI / 2, 2.5, 0.5);
  // runes ring
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TAU;
    x.save();
    x.translate(C + Math.cos(a) * 435, C + Math.sin(a) * 435);
    x.rotate(a + Math.PI / 2);
    x.lineWidth = 4; x.lineCap = 'round'; x.globalAlpha = 0.95;
    const s = 13;
    x.beginPath();
    const kind = (rng() * 5) | 0;
    x.moveTo(-s * 0.5, -s); x.lineTo(-s * 0.5, s);
    if (kind === 0) { x.moveTo(-s * 0.5, 0); x.lineTo(s * 0.6, -s * 0.7); x.moveTo(-s * 0.5, 0); x.lineTo(s * 0.6, s * 0.5); }
    else if (kind === 1) { x.moveTo(-s * 0.5, -s); x.lineTo(s * 0.5, 0); x.lineTo(-s * 0.5, s); }
    else if (kind === 2) { x.moveTo(s * 0.5, -s); x.lineTo(s * 0.5, s); x.moveTo(-s * 0.5, -s * 0.4); x.lineTo(s * 0.5, 0); }
    else if (kind === 3) { x.moveTo(s * 0.5, -s); x.lineTo(-s * 0.5, 0); x.lineTo(s * 0.5, s); }
    else { x.moveTo(-s * 0.5, -s * 0.6); x.lineTo(s * 0.5, -s * 0.6); x.moveTo(0, -s * 0.6); x.lineTo(0, s); }
    x.stroke();
    x.restore();
  }
  // nodes + inner star
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    x.beginPath(); x.arc(C + Math.cos(a) * 408, C + Math.sin(a) * 408, 13, 0, TAU); x.fill();
  }
  x.beginPath(); x.arc(C, C, 56, 0, TAU); x.strokeStyle = '#b7fbff'; x.lineWidth = 5; x.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    x.beginPath(); x.arc(C + Math.cos(a) * 92, C + Math.sin(a) * 92, 5, 0, TAU); x.fill();
  }
  return toTexture(c, { aniso: 16 });
}

function makeClockFace() {
  const [c, x] = makeCanvas(512);
  const C = 256;
  x.clearRect(0, 0, 512, 512);
  const bg = x.createRadialGradient(C, C, 20, C, C, 240);
  bg.addColorStop(0, '#fff6dd'); bg.addColorStop(0.75, '#eddfbe'); bg.addColorStop(1, '#cdb88e');
  x.beginPath(); x.arc(C, C, 236, 0, TAU); x.fillStyle = bg; x.fill();
  x.lineWidth = 20; x.strokeStyle = '#c9973f'; x.stroke();
  x.beginPath(); x.arc(C, C, 216, 0, TAU); x.lineWidth = 5; x.strokeStyle = '#6c5a3a'; x.stroke();
  x.beginPath(); x.arc(C, C, 150, 0, TAU); x.lineWidth = 3; x.strokeStyle = 'rgba(108,90,58,0.5)'; x.stroke();
  // minute ticks
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU;
    const major = i % 5 === 0;
    x.save(); x.translate(C, C); x.rotate(a);
    x.fillStyle = major ? '#463a26' : '#8a7650';
    x.fillRect(-(major ? 5 : 2), -208, major ? 10 : 4, major ? 34 : 16);
    x.restore();
  }
  // roman numerals
  const nums = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  x.fillStyle = '#3c3223'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 46px Georgia, "Times New Roman", serif';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU - Math.PI / 2;
    x.save();
    x.translate(C + Math.cos(a) * 160, C + Math.sin(a) * 160);
    x.rotate(a + Math.PI / 2);
    x.fillText(nums[i], 0, 0);
    x.restore();
  }
  x.font = '700 22px Georgia, serif'; x.fillStyle = '#8a6c3a';
  x.fillText('AINCRAD', C, C - 82);
  x.font = '600 18px Georgia, serif';
  x.fillText('CHRONO', C, C + 88);
  return toTexture(c);
}

function makeGlow() {
  const [c, x] = makeCanvas(128);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.72)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return toTexture(c, { srgb: false });
}

function makePuff() {
  const [c, x] = makeCanvas(256);
  const rng = mulberry32(81);
  for (let i = 0; i < 26; i++) {
    const px = 60 + rng() * 136, py = 80 + rng() * 100, r = 26 + rng() * 42;
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, 'rgba(255,255,255,0.34)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.14)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill();
  }
  return toTexture(c, { srgb: false });
}

function drawEmblem(ctx, id, s) {
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const fill = '#f8ecd2', line = '#f8ecd2';
  ctx.fillStyle = fill; ctx.strokeStyle = line;
  if (id === 'home') {
    // crown + keep
    ctx.lineWidth = s * 0.07;
    ctx.beginPath();
    ctx.moveTo(-s * 0.62, s * 0.12); ctx.lineTo(-s * 0.62, -s * 0.42); ctx.lineTo(-s * 0.34, -s * 0.16);
    ctx.lineTo(-s * 0.2, -s * 0.56); ctx.lineTo(0, -s * 0.22); ctx.lineTo(s * 0.2, -s * 0.56);
    ctx.lineTo(s * 0.34, -s * 0.16); ctx.lineTo(s * 0.62, -s * 0.42); ctx.lineTo(s * 0.62, s * 0.12);
    ctx.closePath(); ctx.stroke();
    ctx.fillRect(-s * 0.48, s * 0.22, s * 0.96, s * 0.36);
    ctx.beginPath(); ctx.arc(0, s * 0.58, s * 0.17, Math.PI, 0); ctx.lineTo(s * 0.17, s * 0.58); ctx.lineTo(-s * 0.17, s * 0.58); ctx.fill();
    ctx.fillStyle = '#1c2534'; ctx.beginPath(); ctx.arc(0, s * 0.58, s * 0.09, Math.PI, 0); ctx.fill();
    for (let i = -1; i <= 1; i++) { ctx.fillStyle = fill; ctx.fillRect(i * s * 0.28 - s * 0.05, -s * 0.02, s * 0.1, s * 0.16); }
  } else if (id === 'archive') {
    ctx.lineWidth = s * 0.09;
    ctx.beginPath(); ctx.arc(0, -s * 0.08, s * 0.5, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -s * 0.08, s * 0.4, 0, TAU); ctx.lineWidth = s * 0.04; ctx.stroke();
    ctx.lineWidth = s * 0.085;
    ctx.beginPath(); ctx.moveTo(0, -s * 0.08); ctx.lineTo(0, -s * 0.42); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -s * 0.08); ctx.lineTo(s * 0.28, s * 0.06); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -s * 0.08, s * 0.06, 0, TAU); ctx.fill();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.56, -s * 0.08 + Math.sin(a) * s * 0.56);
      ctx.lineTo(Math.cos(a) * s * 0.64, -s * 0.08 + Math.sin(a) * s * 0.64); ctx.lineWidth = s * 0.05; ctx.stroke();
    }
    ctx.fillRect(-s * 0.5, s * 0.6, s, s * 0.13);
  } else if (id === 'about') {
    ctx.lineWidth = s * 0.075;
    ctx.beginPath(); ctx.moveTo(-s * 0.64, s * 0.02); ctx.lineTo(0, -s * 0.56); ctx.lineTo(s * 0.64, s * 0.02); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-s * 0.44, s * 0.02); ctx.lineTo(-s * 0.44, s * 0.58); ctx.lineTo(s * 0.44, s * 0.58); ctx.lineTo(s * 0.44, s * 0.02); ctx.stroke();
    ctx.fillRect(s * 0.22, -s * 0.52, s * 0.16, s * 0.36);
    ctx.beginPath(); ctx.arc(0, s * 0.36, s * 0.14, Math.PI, 0); ctx.fillRect(-s * 0.14, s * 0.36, s * 0.28, s * 0.22); ctx.fill();
    // small windmill cross
    ctx.lineWidth = s * 0.055;
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; ctx.beginPath(); ctx.moveTo(-s * 0.08 + Math.cos(a) * s * 0.1, -s * 0.2 + Math.sin(a) * s * 0.1); ctx.lineTo(-s * 0.08 + Math.cos(a) * s * 0.42, -s * 0.2 + Math.sin(a) * s * 0.42); ctx.stroke(); }
  } else if (id === 'links') {
    ctx.lineWidth = s * 0.085;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.54, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, s * 0.32, 0.4, Math.PI * 1.4); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, s * 0.32, Math.PI * 1.4, Math.PI * 2.4); ctx.globalAlpha = 0.6; ctx.stroke(); ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.09, 0, TAU); ctx.fill();
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; ctx.beginPath(); ctx.arc(Math.cos(a) * s * 0.54, Math.sin(a) * s * 0.54, s * 0.08, 0, TAU); ctx.fill(); }
  } else if (id === 'tags' || id === 'projects') {
    // layered tags
    const tag = (dx, dy, sc) => {
      ctx.save(); ctx.translate(dx, dy); ctx.scale(sc, sc);
      ctx.beginPath();
      ctx.moveTo(-s * 0.72, 0); ctx.lineTo(-s * 0.32, -s * 0.42); ctx.lineTo(s * 0.66, -s * 0.42);
      ctx.lineTo(s * 0.66, s * 0.42); ctx.lineTo(-s * 0.32, s * 0.42); ctx.closePath(); ctx.stroke();
      ctx.restore();
    };
    ctx.globalAlpha = 0.5; ctx.lineWidth = s * 0.075; ctx.lineJoin = 'round';
    tag(s * 0.12, s * 0.13, 0.92);
    ctx.globalAlpha = 1; ctx.lineWidth = s * 0.085; ctx.lineJoin = 'round';
    tag(0, 0, 1);
    ctx.beginPath(); ctx.arc(-s * 0.38, 0, s * 0.105, 0, TAU); ctx.fill();
    ctx.lineWidth = s * 0.06;
    ctx.beginPath(); ctx.moveTo(s * 0.02, -s * 0.15); ctx.lineTo(s * 0.42, -s * 0.15); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.02, s * 0.15); ctx.lineTo(s * 0.42, s * 0.15); ctx.stroke();
  } else {
    // open book
    ctx.lineWidth = s * 0.075;
    ctx.beginPath(); ctx.moveTo(0, -s * 0.28); ctx.quadraticCurveTo(-s * 0.3, -s * 0.48, -s * 0.66, -s * 0.36);
    ctx.lineTo(-s * 0.66, s * 0.44); ctx.quadraticCurveTo(-s * 0.3, s * 0.32, 0, s * 0.54);
    ctx.quadraticCurveTo(s * 0.3, s * 0.32, s * 0.66, s * 0.44); ctx.lineTo(s * 0.66, -s * 0.36);
    ctx.quadraticCurveTo(s * 0.3, -s * 0.48, 0, -s * 0.28); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -s * 0.28); ctx.lineTo(0, s * 0.54); ctx.stroke();
    for (let i = 0; i < 3; i++) {
      ctx.lineWidth = s * 0.04;
      ctx.beginPath(); ctx.moveTo(-s * 0.5, -s * 0.16 + i * s * 0.17); ctx.quadraticCurveTo(-s * 0.28, -s * 0.2 + i * s * 0.17, -s * 0.12, -s * 0.1 + i * s * 0.17); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.5, -s * 0.16 + i * s * 0.17); ctx.quadraticCurveTo(s * 0.28, -s * 0.2 + i * s * 0.17, s * 0.12, -s * 0.1 + i * s * 0.17); ctx.stroke();
    }
  }
  ctx.restore();
}

function shadeColor(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = clamp(Math.round(r + amt), 0, 255); g = clamp(Math.round(g + amt), 0, 255); b = clamp(Math.round(b + amt), 0, 255);
  return `rgb(${r},${g},${b})`;
}

function makeBanner(mod) {
  const [c, x] = makeCanvas(256, 512);
  const rng = mulberry32(mod.id.length * 97 + mod.index.charCodeAt(1) * 13);
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, shadeColor(mod.color, -92));
  g.addColorStop(0.55, shadeColor(mod.color, -128));
  g.addColorStop(1, shadeColor(mod.color, -154));
  x.fillStyle = g; x.fillRect(0, 0, 256, 512);
  // subtle fabric weave
  for (let i = 0; i < 500; i++) {
    x.fillStyle = `rgba(255,255,255,${0.015 + rng() * 0.03})`;
    x.fillRect(rng() * 256, rng() * 512, 1, 10 + rng() * 30);
  }
  // gold borders
  x.strokeStyle = '#e7c27c'; x.lineWidth = 9; x.strokeRect(13, 13, 230, 486);
  x.strokeStyle = 'rgba(231,194,124,0.55)'; x.lineWidth = 2.5; x.strokeRect(26, 26, 204, 460);
  // corner diamonds
  x.fillStyle = '#e7c27c';
  for (const [px, py] of [[13, 13], [243, 13], [13, 499], [243, 499]]) {
    x.save(); x.translate(px, py); x.rotate(Math.PI / 4); x.fillRect(-11, -11, 22, 22); x.restore();
  }
  // emblem halo
  x.beginPath(); x.arc(128, 178, 80, 0, TAU); x.fillStyle = 'rgba(255,255,255,0.07)'; x.fill();
  x.strokeStyle = 'rgba(231,194,124,0.75)'; x.lineWidth = 3; x.stroke();
  x.save(); x.translate(128, 174); drawEmblem(x, mod.id, 86); x.restore();
  // title text
  x.fillStyle = '#fbf1dd'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 52px "Microsoft YaHei", "Noto Serif SC", serif';
  x.fillText(mod.title, 128, 318);
  x.fillStyle = '#e7c27c';
  x.fillRect(58, 362, 140, 2.5);
  x.save(); x.translate(128, 362); x.rotate(Math.PI / 4); x.fillRect(-6, -6, 12, 12); x.restore();
  x.font = '700 17px "Rajdhani", Arial, sans-serif';
  x.fillStyle = 'rgba(251,241,221,0.82)';
  const en = mod.en.length > 15 ? mod.en.split(' ')[0] : mod.en;
  x.fillText(en, 128, 390);
  x.font = '600 20px "Microsoft YaHei", serif';
  x.fillStyle = 'rgba(251,241,221,0.6)';
  x.fillText(mod.building, 128, 424);
  // swallow-tail cut
  x.globalCompositeOperation = 'destination-out';
  x.beginPath(); x.moveTo(0, 512); x.lineTo(128, 446); x.lineTo(256, 512); x.closePath(); x.fill();
  x.globalCompositeOperation = 'source-over';
  return toTexture(c);
}

export function createTextures() {
  const tex = {
    grass: makeGrass(),
    stone: makeStone(),
    wood: makeWood(),
    roof: makeRoof(),
    cobble: makeCobble(),
    plaza: makePlaza(),
    rune: makeRuneCircle(),
    clock: makeClockFace(),
    glow: makeGlow(),
    puff: makePuff(),
  };
  return tex;
}
export function makeBannerTexture(mod) { return makeBanner(mod); }
export { drawEmblem };

// ------------------------------------------------------------
//  Materials
// ------------------------------------------------------------
export function createMaterials(tex) {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    stone: std({ map: tex.stone, color: 0xffffff, roughness: 0.9, metalness: 0.02 }),
    stoneLight: std({ map: tex.stone, color: 0xfff8ec, roughness: 0.86, metalness: 0.02 }),
    stoneCool: std({ map: tex.stone, color: 0xaebbd0, roughness: 0.85, metalness: 0.04 }),
    stoneDark: std({ map: tex.stone, color: 0x8c8377, roughness: 0.94, metalness: 0.02 }),
    plaster: std({ color: 0xf1e4cc, roughness: 0.95, metalness: 0 }),
    plasterWarm: std({ color: 0xe8cfa8, roughness: 0.95, metalness: 0 }),
    woodDark: std({ map: tex.wood, color: 0x6b4b36, roughness: 0.85 }),
    wood: std({ map: tex.wood, color: 0xb27d50, roughness: 0.82 }),
    woodLight: std({ map: tex.wood, color: 0xd8a878, roughness: 0.8 }),
    roofBlue: std({ map: tex.roof, color: 0x42649b, roughness: 0.62, metalness: 0.18 }),
    roofDeep: std({ map: tex.roof, color: 0x2c3e6b, roughness: 0.6, metalness: 0.2 }),
    roofTeal: std({ map: tex.roof, color: 0x2f8185, roughness: 0.58, metalness: 0.22 }),
    roofCopper: std({ map: tex.roof, color: 0x47a398, roughness: 0.45, metalness: 0.5 }),
    roofIron: std({ map: tex.roof, color: 0x4a3b3e, roughness: 0.6, metalness: 0.45 }),
    gold: std({ color: 0xe6b45a, metalness: 0.86, roughness: 0.3 }),
    brass: std({ color: 0xb9863f, metalness: 0.8, roughness: 0.38 }),
    iron: std({ color: 0x4b5260, metalness: 0.72, roughness: 0.42 }),
    darkIron: std({ color: 0x252a34, metalness: 0.6, roughness: 0.5 }),
    window: std({ color: 0xffe3a3, emissive: 0xffa63a, emissiveIntensity: 2.1, roughness: 0.45 }),
    windowSoft: std({ color: 0xffd58c, emissive: 0xff9430, emissiveIntensity: 1.3, roughness: 0.5 }),
    windowCool: std({ color: 0xbdf4ff, emissive: 0x45d4ff, emissiveIntensity: 2.0, roughness: 0.4 }),
    windowDark: std({ color: 0x1d2c40, emissive: 0x183a5a, emissiveIntensity: 0.5, roughness: 0.25, metalness: 0.4 }),
    crystal: std({ color: 0xb4f7ff, emissive: 0x36d8ff, emissiveIntensity: 2.8, roughness: 0.15, metalness: 0.1, flatShading: true }),
    crystalSoft: std({ color: 0x8defff, emissive: 0x1fbde8, emissiveIntensity: 1.7, roughness: 0.2, metalness: 0.1, flatShading: true, transparent: true, opacity: 0.9 }),
    crystalGold: std({ color: 0xffe6b0, emissive: 0xffb347, emissiveIntensity: 2.4, roughness: 0.2, metalness: 0.2, flatShading: true }),
    lava: std({ color: 0xffb057, emissive: 0xff5a1c, emissiveIntensity: 3.4, roughness: 0.5 }),
    ember: std({ color: 0xffd28a, emissive: 0xff7b20, emissiveIntensity: 3.2, roughness: 0.5 }),
    water: std({ color: 0x2f93b5, emissive: 0x0c4560, emissiveIntensity: 0.7, roughness: 0.12, metalness: 0.45, transparent: true, opacity: 0.9 }),
    pine: std({ color: 0x2e6f4e, roughness: 0.88, flatShading: true }),
    pineLight: std({ color: 0x3f865d, roughness: 0.86, flatShading: true }),
    leaf: std({ color: 0x548f3c, roughness: 0.88 }),
    leafLight: std({ color: 0x7cae4f, roughness: 0.86 }),
    leafDark: std({ color: 0x3d7335, roughness: 0.9 }),
    trunk: std({ color: 0x5c3f2c, roughness: 0.95 }),
    trunkLight: std({ color: 0x7d5940, roughness: 0.92 }),
    rock: std({ color: 0x84807c, roughness: 0.95, flatShading: true }),
    rockDark: std({ color: 0x5a5660, roughness: 0.95, flatShading: true }),
    clothRed: std({ color: 0xa83345, roughness: 0.85, side: THREE.DoubleSide }),
    clothBlue: std({ color: 0x2d4f8e, roughness: 0.85, side: THREE.DoubleSide }),
    dark: std({ color: 0x171b24, roughness: 0.9 }),
    steel: std({ color: 0x9aa4b5, metalness: 0.85, roughness: 0.34 }),
    leather: std({ color: 0x3b2f28, roughness: 0.8 }),
  };
  // Unlit additive helpers (no fog, no tone-mapped whiteness loss)
  M.flowerMats = [
    std({ color: 0xff7f9f, roughness: 0.7 }),
    std({ color: 0xffd166, roughness: 0.7 }),
    std({ color: 0xf7f2ea, roughness: 0.7 }),
    std({ color: 0xff9e5e, roughness: 0.7 }),
    std({ color: 0xc4a1ff, roughness: 0.7 }),
    std({ color: 0xff6b8b, roughness: 0.7 }),
  ];
  M.glowCyan = new THREE.MeshBasicMaterial({ color: 0x86f3ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  M.glowGold = new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  M.runeLine = new THREE.MeshBasicMaterial({ color: 0x9bf6ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  M.bannerCache = {};
  return M;
}

// ------------------------------------------------------------
//  Geometry helpers
// ------------------------------------------------------------
export function addMesh(parent, geo, mat, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (o.rx !== undefined || o.ry !== undefined || o.rz !== undefined) {
    m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  }
  if (o.sx !== undefined || o.sy !== undefined || o.sz !== undefined) {
    m.scale.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
  }
  m.castShadow = o.cast !== undefined ? o.cast : true;
  m.receiveShadow = o.receive !== undefined ? o.receive : true;
  if (o.name) m.name = o.name;
  if (o.renderOrder !== undefined) m.renderOrder = o.renderOrder;
  parent.add(m);
  return m;
}
export const box = (p, mat, w, h, d, x = 0, y = 0, z = 0, o = {}) =>
  addMesh(p, new THREE.BoxGeometry(w, h, d), mat, x, y, z, o);
export const cyl = (p, mat, rT, rB, h, seg, x = 0, y = 0, z = 0, o = {}) =>
  addMesh(p, new THREE.CylinderGeometry(rT, rB, h, seg, o.hSeg || 1, o.open || false), mat, x, y, z, o);
export const cone = (p, mat, r, h, seg, x = 0, y = 0, z = 0, o = {}) =>
  addMesh(p, new THREE.ConeGeometry(r, h, seg, 1, o.open || false), mat, x, y, z, o);
export const sphere = (p, mat, r, x = 0, y = 0, z = 0, o = {}) =>
  addMesh(p, new THREE.SphereGeometry(r, o.wSeg || 14, o.hSeg || 10, o.phiStart || 0, o.phiLength || TAU, o.thetaStart || 0, o.thetaLength || Math.PI), mat, x, y, z, o);
export const torus = (p, mat, r, tube, x = 0, y = 0, z = 0, o = {}) =>
  addMesh(p, new THREE.TorusGeometry(r, tube, o.rSeg || 8, o.tSeg || 24, o.arc || TAU), mat, x, y, z, o);
export const plane = (p, mat, w, h, x = 0, y = 0, z = 0, o = {}) =>
  addMesh(p, new THREE.PlaneGeometry(w, h, o.segW || 1, o.segH || 1), mat, x, y, z, o);
export function grp(parent, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.set(rx, ry, rz);
  parent.add(g);
  return g;
}
export function beam(parent, mat, a, b, radius, seg = 6, o = {}) {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
  const len = start.distanceTo(end);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, seg), mat);
  m.position.copy(start).add(end).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize());
  m.castShadow = o.cast !== undefined ? o.cast : true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
function archGeo(w, h, depth, seg = 12) {
  const r = w / 2;
  const s = new THREE.Shape();
  s.moveTo(-r, 0);
  s.lineTo(-r, h - r);
  s.absarc(0, h - r, r, Math.PI, 0, true);
  s.lineTo(r, 0);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: seg });
}
export function archMesh(parent, mat, w, h, depth, x = 0, y = 0, z = 0, o = {}) {
  return addMesh(parent, archGeo(w, h, depth), mat, x, y, z, o);
}

// Detailed window; front faces local +z. (x,y,z) = center of window.
export function addWindow(parent, M, o) {
  const {
    x = 0, y = 0, z = 0, w = 0.7, h = 1.1, ry = 0,
    glow = 'warm', arch = false, shutters = false, flowerbox = false,
    frameMat = M.stoneLight, sillMat = M.stoneLight, dark = false, barMat = M.darkIron,
  } = o;
  const g = grp(parent, x, y, z, ry);
  const glassMat = dark ? M.windowDark : glow === 'cool' ? M.windowCool : glow === 'soft' ? M.windowSoft : M.window;
  const rectH = arch ? h - w / 2 : h;
  // glass slightly proud to avoid z-fighting
  box(g, glassMat, w, rectH, 0.04, 0, arch ? -(w / 2) * 0.5 : 0, 0.015, { cast: false });
  const yBase = arch ? -(w / 2) * 0.5 : 0;
  if (arch) {
    const half = new THREE.CircleGeometry(w / 2, 14, 0, Math.PI);
    addMesh(g, half, glassMat, 0, yBase + rectH / 2, 0.035, { cast: false });
    const arc = new THREE.TorusGeometry(w / 2 + 0.02, 0.055, 6, 16, Math.PI);
    addMesh(g, arc, frameMat, 0, yBase + rectH / 2, 0.07);
  } else {
    box(g, frameMat, w + 0.16, 0.1, 0.13, 0, h / 2 + 0.03, 0.05);
  }
  // outer frame posts
  box(g, frameMat, 0.09, h, 0.13, -w / 2 - 0.03, 0, 0.05);
  box(g, frameMat, 0.09, h, 0.13, w / 2 + 0.03, 0, 0.05);
  box(g, frameMat, w + 0.22, 0.09, 0.13, 0, arch ? -(h / 2) - 0.01 : -h / 2 - 0.02, 0.05);
  // sill
  box(g, sillMat, w + 0.34, 0.11, 0.3, 0, -h / 2 - 0.1, 0.1);
  // mullions
  box(g, barMat, 0.045, rectH, 0.06, 0, yBase, 0.06, { cast: false });
  box(g, barMat, w, 0.045, 0.06, 0, yBase + rectH * 0.16, 0.06, { cast: false });
  if (arch) box(g, barMat, w * 0.72, 0.045, 0.06, 0, yBase + rectH / 2, 0.06, { cast: false });
  if (shutters) {
    for (const s of [-1, 1]) {
      box(g, M.wood, w * 0.42, h + 0.04, 0.07, s * (w * 0.5 + w * 0.24 + 0.05), 0, 0.035);
      box(g, M.darkIron, w * 0.34, 0.05, 0.08, s * (w * 0.5 + w * 0.24 + 0.05), h * 0.22, 0.05, { cast: false });
      box(g, M.darkIron, w * 0.34, 0.05, 0.08, s * (w * 0.5 + w * 0.24 + 0.05), -h * 0.22, 0.05, { cast: false });
    }
  }
  if (flowerbox) {
    box(g, M.wood, w + 0.28, 0.22, 0.28, 0, -h / 2 - 0.28, 0.22);
    box(g, M.leafDark, w + 0.14, 0.12, 0.2, 0, -h / 2 - 0.14, 0.24, { cast: false });
    const rng = mulberry32(Math.round(x * 131 + y * 71 + z * 17) + 5);
    for (let i = 0; i < 8; i++) {
      const fx = -w / 2 - 0.04 + (i / 7) * (w + 0.08);
      const fm = M.flowerMats[(rng() * M.flowerMats.length) | 0];
      addMesh(g, new THREE.SphereGeometry(0.075, 7, 6), fm, fx, -h / 2 - 0.08 + rng() * 0.04, 0.28 + rng() * 0.06, { cast: false });
    }
  }
  return g;
}

// Gable roof, ridge along local X. Origin at wall-top center.
export function gableRoof(parent, M, o) {
  const {
    w, d, h, x = 0, y = 0, z = 0, rotY = 0,
    mat = M.roofBlue, gableMat = M.plaster, trimMat = M.woodDark, ridgeMat = M.gold,
    overhang = 0.32, battens = 3, gableFill = true,
  } = o;
  const root = grp(parent, x, y, z, rotY);
  const halfD = d / 2;
  const ang = Math.atan2(h, halfD);
  const slopeL = Math.hypot(halfD, h);
  const ext = overhang * 0.9;
  const len = slopeL + ext + 0.08;
  const thick = 0.18;
  const slabW = w + overhang * 2 + 0.1;
  for (const side of [1, -1]) {
    const outer = grp(root, 0, h + 0.02, 0, side === 1 ? 0 : Math.PI);
    const inner = grp(outer, 0, 0, 0, 0, ang);
    // slab starts a touch uphill of ridge to close the ridge gap
    box(inner, mat, slabW, thick, len, 0, thick / 2, len / 2 - 0.06, {});
    // battens / shingle rows for relief
    for (let i = 1; i <= battens; i++) {
      const zz = (len * i) / (battens + 1) - 0.06;
      box(inner, trimMat, slabW + 0.02, 0.045, 0.075, 0, thick + 0.02, zz, { cast: false });
    }
    // eave fascia
    box(inner, trimMat, slabW + 0.03, 0.2, 0.09, 0, thick * 0.45, len - 0.09, {});
    // barge boards at gable ends
    for (const sx of [-1, 1]) {
      box(inner, trimMat, 0.09, 0.24, len + 0.02, sx * (slabW / 2 + 0.02), thick * 0.48, len / 2 - 0.07, {});
    }
  }
  // ridge cap
  box(root, mat, slabW + 0.1, 0.16, 0.34, 0, h + 0.14, 0, {});
  if (ridgeMat) {
    box(root, ridgeMat, slabW + 0.16, 0.055, 0.42, 0, h + 0.235, 0, { cast: false });
  }
  // gable triangles
  if (gableFill) {
    for (const sx of [-1, 1]) {
      const s = new THREE.Shape();
      s.moveTo(-halfD, 0); s.lineTo(halfD, 0); s.lineTo(0, h); s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false });
      const gm = addMesh(root, geo, gableMat, sx * (w / 2) - 0.05, 0, 0, { ry: Math.PI / 2 });
      gm.castShadow = true;
      // king post / gable trim
      box(root, trimMat, 0.08, h * 0.86, 0.1, sx * (w / 2 + 0.06), 0.02 + h * 0.43, 0, {});
    }
  }
  return root;
}

// Stacked-cone fantasy spire. Origin at base center.
export function coneRoof(parent, M, o) {
  const {
    r, h, seg = 10, x = 0, y = 0, z = 0, mat = M.roofBlue, trimMat = M.gold,
    tiers = true, finial = true, flat = true, rotY = 0, finialMat = M.gold,
  } = o;
  const g = grp(parent, x, y, z, rotY);
  const addCone = (rr, hh, yy) => addMesh(g, new THREE.ConeGeometry(rr, hh, seg, 1, false, 0, TAU), mat, 0, yy + hh / 2, 0, {});
  addCone(r, h, 0);
  if (tiers) {
    addCone(r * 0.7, h * 0.52, h * 0.33);
    addCone(r * 0.4, h * 0.42, h * 0.6);
  }
  // eave ring
  addMesh(g, new THREE.CylinderGeometry(r * 1.03, r * 1.05, 0.14, seg), trimMat, 0, 0.05, 0, {});
  if (finial) {
    addMesh(g, new THREE.SphereGeometry(r * 0.11, 10, 8), finialMat, 0, h + 0.12, 0, {});
    addMesh(g, new THREE.CylinderGeometry(0.025, 0.035, 0.62, 6), finialMat, 0, h + 0.44, 0, {});
    addMesh(g, new THREE.OctahedronGeometry(r * 0.09, 0), finialMat, 0, h + 0.82, 0, {});
  }
  return g;
}
