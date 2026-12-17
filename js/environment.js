import * as THREE from 'three';
import { TAU, clamp, smoothstep, mulberry32, addMesh, box, cyl, cone, sphere, grp, mergeStatic } from './utils.js';
import { WORLD, MODULES } from './config.js';

// ============================================================
//  SKY DOME
// ============================================================
export function createSky(scene) {
  const geo = new THREE.SphereGeometry(460, 40, 28);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(-0.4, -0.16, -0.9).normalize() },
    },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform float uTime;
      uniform vec3 uSunDir;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
        return v;
      }
      void main() {
        vec3 d = normalize(vDir);
        float e = d.y;
        vec3 cZenith = vec3(0.012, 0.03, 0.10);
        vec3 cUpper  = vec3(0.03, 0.10, 0.28);
        vec3 cMid    = vec3(0.13, 0.25, 0.50);
        vec3 cPeach  = vec3(0.90, 0.46, 0.30);
        vec3 cWarm   = vec3(1.00, 0.40, 0.20);
        vec3 cDusk   = vec3(0.32, 0.17, 0.40);
        vec3 cDeep   = vec3(0.09, 0.08, 0.24);
        vec3 cAbyss  = vec3(0.025, 0.035, 0.10);
        vec3 col;
        if (e > 0.12) col = mix(cUpper, cZenith, smoothstep(0.12, 0.75, e));
        else if (e > -0.06) col = mix(cMid, cUpper, smoothstep(-0.06, 0.12, e));
        else if (e > -0.22) col = mix(cPeach, cMid, smoothstep(-0.22, -0.06, e));
        else if (e > -0.40) col = mix(cWarm, cPeach, smoothstep(-0.40, -0.22, e));
        else if (e > -0.58) col = mix(cDusk, cWarm, smoothstep(-0.58, -0.40, e));
        else if (e > -0.8) col = mix(cDeep, cDusk, smoothstep(-0.8, -0.58, e));
        else col = mix(cAbyss, cDeep, smoothstep(-1.0, -0.8, e));

        // sun glow low behind the floating citadel
        float sd = max(dot(d, uSunDir), 0.0);
        col += vec3(1.0, 0.5, 0.25) * pow(sd, 8.0) * 0.32;
        col += vec3(1.0, 0.72, 0.45) * pow(sd, 36.0) * 0.5;
        col += vec3(1.0, 0.92, 0.8) * pow(sd, 300.0) * 1.9;

        // painted cloud streaks in the warm band
        vec2 sp = d.xz / (abs(e) + 0.28);
        float n = fbm(sp * 1.15 + vec2(uTime * 0.006, 0.0));
        float band = smoothstep(-0.72, -0.38, e) * (1.0 - smoothstep(-0.18, -0.02, e));
        vec3 cloudCol = mix(vec3(0.3, 0.18, 0.42), vec3(0.98, 0.6, 0.42), smoothstep(-0.6, -0.2, e));
        col = mix(col, cloudCol, smoothstep(0.46, 0.78, n) * band * 0.6);
        float n2 = fbm(sp * 2.4 + 31.0 + vec2(uTime * 0.01, 0.0));
        col = mix(col, vec3(1.0, 0.8, 0.62), smoothstep(0.62, 0.9, n2) * band * 0.24);

        // stars high up
        float st = hash(floor(d.xz * 220.0));
        col += vec3(0.8, 0.9, 1.0) * smoothstep(0.9965, 1.0, st) * smoothstep(0.05, 0.45, e) * 0.7;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  scene.add(mesh);
  return { mesh, mat, update(t, cam) { mat.uniforms.uTime.value = t; mesh.position.copy(cam.position); } };
}

// ============================================================
//  LIGHTS
// ============================================================
export function createLights(scene, quality) {
  const hemi = new THREE.HemisphereLight(0xbcd7ff, 0x6a4c3c, 0.8);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffd5a8, 2.4);
  sun.position.set(-26, 37, 24);
  sun.target.position.set(0, 0, -3);
  sun.castShadow = true;
  const shadowSize = quality && quality.shadowSize ? quality.shadowSize : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.camera.left = -36;
  sun.shadow.camera.right = 36;
  sun.shadow.camera.top = 36;
  sun.shadow.camera.bottom = -36;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 110;
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.035;
  scene.add(sun);
  scene.add(sun.target);

  const fill = new THREE.DirectionalLight(0x6fa8ff, 0.45);
  fill.position.set(28, 18, -16);
  scene.add(fill);

  return { hemi, sun, fill };
}

// ============================================================
//  TERRAIN + UNDERSIDE
// ============================================================
export function terrainHeight(x, z) {
  const r = Math.hypot(x, z);
  if (r <= 27.9) return 0;
  const t = clamp((r - 27.9) / (WORLD.islandRadius + 0.1 - 27.9), 0, 1);
  const a = Math.atan2(z, x);
  const n = Math.sin(a * 9 + 1.7) * 0.5 + Math.sin(a * 17 + 0.6) * 0.3 + Math.sin(a * 5 + 4.1) * 0.2;
  return -0.24 * Math.pow(t, 1.5) - 0.9 * Math.pow(t, 2.5) * (1 + 0.22 * n) + Math.sin(x * 0.85 + z * 0.55) * 0.07 * t;
}

function buildGround(M, tex) {
  const R = WORLD.islandRadius + 0.1;
  const RINGS = 30, SEG = 128;
  const pos = [], uv = [], col = [], idx = [];
  const Rc = clamp;
  // center
  pos.push(0, 0, 0); uv.push(0.5, 0.5); col.push(1, 1, 1);
  for (let ri = 1; ri <= RINGS; ri++) {
    const r = (ri / RINGS) * R;
    for (let si = 0; si < SEG; si++) {
      const a = (si / SEG) * TAU;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      pos.push(x, terrainHeight(x, z), z);
      uv.push(x / 63.2 + 0.5, z / 63.2 + 0.5);
      const t = clamp((r - 25) / 6.6, 0, 1);
      const shade = 0.9 + 0.08 * Math.sin(x * 0.33 + 1.2) * Math.cos(z * 0.29 - 0.4) + 0.04 * Math.sin(a * 13 + r * 0.4);
      col.push(0.94 * (1 - t * 0.18) * shade, 0.98 * (1 - t * 0.14) * shade, 0.88 * (1 - t * 0.1) * shade);
    }
  }
  // triangles: center fan
  for (let si = 0; si < SEG; si++) {
    const a = 1 + si, b = 1 + ((si + 1) % SEG);
    idx.push(0, b, a);
  }
  for (let ri = 1; ri < RINGS; ri++) {
    const baseA = 1 + (ri - 1) * SEG, baseB = 1 + ri * SEG;
    for (let si = 0; si < SEG; si++) {
      const s2 = (si + 1) % SEG;
      const a0 = baseA + si, a1 = baseA + s2, b0 = baseB + si, b1 = baseB + s2;
      idx.push(a0, b1, b0, a0, a1, b1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ map: tex.grass, vertexColors: true, roughness: 0.96, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function buildCliff(M) {
  const SEG = 120;
  // (y, radius)
  const profile = [
    [-0.72, 32.05], [-1.85, 31.75], [-3.5, 29.9], [-5.7, 27.1], [-8.3, 23.0],
    [-11.3, 17.6], [-14.7, 11.9], [-18.3, 6.9], [-21.8, 3.2], [-24.8, 1.05], [-27.2, 0.04],
  ];
  const palette = [
    [0.42, 0.32, 0.23], [0.48, 0.38, 0.27], [0.46, 0.41, 0.38], [0.40, 0.37, 0.38], [0.34, 0.34, 0.39],
    [0.30, 0.30, 0.40], [0.26, 0.28, 0.40], [0.22, 0.24, 0.37], [0.18, 0.21, 0.34], [0.15, 0.17, 0.29], [0.11, 0.13, 0.23],
  ];
  const rng = mulberry32(404);
  const rows = profile.length;
  // deterministic noise values for vertices
  const grid = [];
  for (let r = 0; r < rows; r++) {
    grid.push([]);
    for (let s = 0; s < SEG; s++) {
      const a = (s / SEG) * TAU;
      const n1 = Math.sin(a * 5 + r * 1.3) * 0.5 + Math.sin(a * 11 - r * 0.7 + 1.2) * 0.32 + Math.sin(a * 19 + r * 2.1) * 0.18;
      const rNoise = 1 + n1 * (r === 0 ? 0.012 : 0.055);
      const rr = profile[r][1] * rNoise;
      const y = profile[r][0] + (r > 0 && r < rows - 1 ? (rng() - 0.5) * 0.55 : 0);
      grid[r].push({ x: Math.cos(a) * rr, y, z: Math.sin(a) * rr, c: n1 });
    }
  }
  const pos = [], cols = [];
  const pushV = (v, ri, cShift) => {
    pos.push(v.x, v.y, v.z);
    const base = palette[ri];
    const sh = 0.86 + v.c * 0.16 + cShift;
    cols.push(clamp(base[0] * sh, 0, 1), clamp(base[1] * sh, 0, 1), clamp(base[2] * sh, 0, 1));
  };
  for (let r = 0; r < rows - 1; r++) {
    for (let s = 0; s < SEG; s++) {
      const s2 = (s + 1) % SEG;
      const a = grid[r][s], b = grid[r + 1][s], c = grid[r + 1][s2], d = grid[r][s2];
      const cs = (rng() - 0.5) * 0.08;
      pushV(a, r, cs); pushV(b, r + 1, cs); pushV(c, r + 1, cs);
      pushV(a, r, cs); pushV(c, r + 1, cs); pushV(d, r, cs);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0.02, flatShading: true, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

export function buildTerrain(scene, M, tex) {
  const g = new THREE.Group();
  g.add(buildGround(M, tex));
  g.add(buildCliff(M));
  // hanging glow crystals on the far cliff face
  const cMat = M.crystalSoft;
  const cPos = [[-8, -9, -29.6], [6, -11, -29.2], [14, -7, -26.5], [-17, -8, -24.6], [22, -10, -17.5], [-24, -6, -19]];
  for (const [x, y, z] of cPos) {
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.55 + Math.abs(x % 3) * 0.2, 0), cMat);
    c.position.set(x, y, z);
    c.scale.y = 2.1;
    c.rotation.z = x * 0.1;
    g.add(c);
  }
  scene.add(g);
  return g;
}

// ============================================================
//  PATHS & PLAZA
// ============================================================
function stripGeo(ax, az, bx, bz, width, y, uvScale = 0.42) {
  const dx = bx - ax, dz = bz - az;
  const len = Math.hypot(dx, dz);
  const nx = -dz / len, nz = dx / len;
  const hw = width / 2;
  const p0 = [ax + nx * hw, az + nz * hw], p1 = [bx + nx * hw, bz + nz * hw];
  const p2 = [bx - nx * hw, bz - nz * hw], p3 = [ax - nx * hw, az - nz * hw];
  const pos = [p0[0], y, p0[1], p1[0], y, p1[1], p2[0], y, p2[1], p3[0], y, p3[1]];
  const uv = [0, 0, 0, len * uvScale, width * uvScale, len * uvScale, width * uvScale, 0];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.computeVertexNormals();
  return geo;
}

function ringGeo(rIn, rOut, segs, y, uvScale = 0.42) {
  const pos = [], uv = [], idx = [];
  for (let s = 0; s <= segs; s++) {
    const a = (s / segs) * TAU;
    const ca = Math.cos(a), sa = Math.sin(a);
    pos.push(ca * rIn, y, sa * rIn, ca * rOut, y, sa * rOut);
    const u = (a * (rIn + rOut) / 2) * uvScale;
    uv.push(u, rIn * uvScale, u, rOut * uvScale);
  }
  for (let s = 0; s < segs; s++) {
    const i0 = s * 2, o0 = s * 2 + 1, i1 = (s + 1) * 2, o1 = (s + 1) * 2 + 1;
    idx.push(i0, i1, o1, i0, o1, o0);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function buildPaths(scene, M, tex) {
  const g = new THREE.Group();
  const cobbleMat = new THREE.MeshStandardMaterial({ map: tex.cobble, color: 0xf4ede0, roughness: 0.88, metalness: 0.02 });
  const plazaMat = new THREE.MeshStandardMaterial({ map: tex.plaza, roughness: 0.8, metalness: 0.05 });
  const diaMat = new THREE.MeshStandardMaterial({ color: 0x2f415c, roughness: 0.6, metalness: 0.2 });
  const entries = [];
  for (const mod of MODULES) {
    const a = (mod.angle * Math.PI) / 180;
    entries.push({ mod, a });
  }

  // plaza disc
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(WORLD.plazaR, 96), plazaMat);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.06;
  plaza.receiveShadow = true;
  g.add(plaza);
  // curb around plaza
  const curb = new THREE.Mesh(new THREE.TorusGeometry(WORLD.plazaR + 0.12, 0.17, 8, 96), M.stoneDark);
  curb.rotation.x = Math.PI / 2;
  curb.position.y = 0.05;
  curb.scale.z = 0.55;
  curb.receiveShadow = true; curb.castShadow = false;
  g.add(curb);
  // glowing rune circle overlay on plaza
  const runeMat = new THREE.MeshBasicMaterial({
    map: tex.rune, color: 0x79e9ff, transparent: true, opacity: 0.55,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
  });
  const runePivot = grp(g, 0, 0.088, 0);
  runePivot.userData.dyn = true; // animated: keep out of the static merge
  const runeMesh = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 12.2), runeMat);
  runeMesh.rotation.x = -Math.PI / 2;
  runeMesh.renderOrder = 2;
  runeMesh.userData.noMerge = true;
  runePivot.add(runeMesh);

  // ring road
  const road = new THREE.Mesh(ringGeo(WORLD.ringRoadR - WORLD.ringRoadW / 2, WORLD.ringRoadR + WORLD.ringRoadW / 2, 128, 0.055), cobbleMat);
  road.receiveShadow = true;
  g.add(road);
  // road curbs (thin dark edging)
  for (const rr of [WORLD.ringRoadR - WORLD.ringRoadW / 2 - 0.06, WORLD.ringRoadR + WORLD.ringRoadW / 2 + 0.06]) {
    const c = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.1, 6, 128), M.stoneDark);
    c.rotation.x = Math.PI / 2; c.position.y = 0.045; c.scale.z = 0.5; c.castShadow = false; c.receiveShadow = true;
    g.add(c);
  }
  // radial spokes
  const rIn = WORLD.plazaR + 0.1, rOut = WORLD.ringRoadR - WORLD.ringRoadW / 2 + 0.05;
  for (const { mod, a } of entries) {
    const ax = Math.cos(a) * rIn, az = Math.sin(a) * rIn;
    const bx = Math.cos(a) * rOut, bz = Math.sin(a) * rOut;
    const m = new THREE.Mesh(stripGeo(ax, az, bx, bz, 2.1, 0.052), cobbleMat);
    m.receiveShadow = true; g.add(m);
    // entrance apron from outer road edge toward building steps
    const apronEnd = mod.id === 'home' ? 14.6 : mod.id === 'links' ? 14.8 : 14.9;
    const c0x = Math.cos(a) * (WORLD.ringRoadR + WORLD.ringRoadW / 2 - 0.1), c0z = Math.sin(a) * (WORLD.ringRoadR + WORLD.ringRoadW / 2 - 0.1);
    const c1x = Math.cos(a) * apronEnd, c1z = Math.sin(a) * apronEnd;
    const apron = new THREE.Mesh(stripGeo(c0x, c0z, c1x, c1z, mod.id === 'home' ? 3.8 : 3.0, 0.054), cobbleMat);
    apron.receiveShadow = true; g.add(apron);
    // little inlaid diamond at each entry
    const dia = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), diaMat);
    dia.rotation.x = -Math.PI / 2; dia.rotation.z = Math.PI / 4;
    dia.position.set(Math.cos(a) * 13.0, 0.062, Math.sin(a) * 13.0);
    dia.receiveShadow = true; g.add(dia);
    const gem = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.4, 4, 1), new THREE.MeshBasicMaterial({ color: mod.color, fog: false, side: THREE.DoubleSide }));
    gem.rotation.x = -Math.PI / 2; gem.rotation.z = Math.PI / 4;
    gem.position.set(Math.cos(a) * 13.0, 0.072, Math.sin(a) * 13.0);
    g.add(gem);
  }
  // south garden path (leading to the pond)
  const gp = new THREE.Mesh(stripGeo(0, 12.8, 0, 19.6, 2.0, 0.052), cobbleMat);
  gp.receiveShadow = true; g.add(gp);
  // overlook pad
  const pad = new THREE.Mesh(new THREE.CircleGeometry(1.75, 28), new THREE.MeshStandardMaterial({ map: tex.cobble, color: 0xf4ede0, roughness: 0.88 }));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0, 0.056, 19.8);
  pad.receiveShadow = true; g.add(pad);
  const padCurb = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.11, 6, 28), M.stoneDark);
  padCurb.rotation.x = Math.PI / 2; padCurb.position.set(0, 0.045, 19.8); padCurb.scale.z = 0.5; g.add(padCurb);

  // merge every static path / plaza mesh by material (the rune overlay stays separate)
  mergeStatic(g);
  scene.add(g);
  return {
    group: g,
    update(t) {
      runePivot.rotation.y = t * 0.06;
      runeMat.opacity = 0.46 + Math.sin(t * 1.4) * 0.1;
    },
  };
}

// ============================================================
//  DISTANT AINCRAD BACKDROP
// ============================================================
export function buildBackdrop(scene, tex) {
  const root = new THREE.Group();
  root.position.set(6, -3, -152);
  scene.add(root);
  const rng = mulberry32(909);
  const tierMats = [];
  const rimMats = [];
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    // deep blue-violet at the bottom, warming / lightening toward the top
    const col = new THREE.Color().setHSL(0.63 - t * 0.045, 0.46 + t * 0.04, 0.2 + t * 0.2);
    tierMats.push(new THREE.MeshLambertMaterial({ color: col, flatShading: true, fog: false }));
    const rim = new THREE.Color().setHSL(0.45 + t * 0.02, 0.34, 0.19 + t * 0.15);
    rimMats.push(new THREE.MeshLambertMaterial({ color: rim, flatShading: true, fog: false }));
  }
  const treeMatA = new THREE.MeshLambertMaterial({ color: 0x243d5a, flatShading: true, fog: false });
  const treeMatB = new THREE.MeshLambertMaterial({ color: 0x315670, flatShading: true, fog: false });
  const towerMat = new THREE.MeshLambertMaterial({ color: 0x7389c0, flatShading: true, fog: false });
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x4d60a0, flatShading: true, fog: false });
  const winPositions = [];
  const winPositionsCyan = [];

  const baseY = -62, tierH = 7.0;
  for (let i = 0; i < 9; i++) {
    const rTop = 27.5 - i * 2.05;
    const rBot = rTop * 0.72;
    const by = baseY + i * tierH;
    const fr = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, tierH + 0.4, 18, 1), tierMats[i]);
    fr.position.y = by + tierH / 2;
    root.add(fr);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(rTop + 0.55, rTop + 0.35, 0.8, 18), rimMats[i]);
    rim.position.y = by + tierH + 0.15;
    root.add(rim);
    // jagged underside skirt between tiers
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(rBot + 0.2, tierH * 0.55, 18, 1, true), tierMats[Math.max(0, i - 1)]);
    skirt.position.y = by - tierH * 0.22;
    skirt.rotation.x = Math.PI; // pointing down
    root.add(skirt);
    // rim trees & turrets
    const topY = by + tierH + 0.55;
    const count = 12;
    for (let k = 0; k < count; k++) {
      const a = (k / count) * TAU + i * 0.35 + rng() * 0.16;
      const rr = rTop * (0.72 + rng() * 0.2);
      const px = Math.cos(a) * rr, pz = Math.sin(a) * rr;
      if (rng() < 0.3) {
        const h = 2.4 + rng() * 2.8;
        const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, h, 6), towerMat);
        tw.position.set(px, topY + h / 2, pz); root.add(tw);
        const rf = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.2 + rng() * 1.4, 6), roofMat);
        rf.position.set(px, topY + h + 1.1, pz); root.add(rf);
      } else {
        const h = 1.8 + rng() * 2.2;
        const tr = new THREE.Mesh(new THREE.ConeGeometry(0.85 + rng() * 0.3, h, 5), k % 2 ? treeMatA : treeMatB);
        tr.position.set(px, topY + h / 2 - 0.1, pz); root.add(tr);
      }
    }
    // window lights on the tier face
    const nWin = 26;
    for (let k = 0; k < nWin; k++) {
      const a = rng() * TAU;
      const yy = by + 1.2 + rng() * (tierH - 2.0);
      const tt = (yy - by) / tierH;
      const rr = rBot + (rTop - rBot) * tt + 0.12;
      const p = [Math.cos(a) * rr, yy, Math.sin(a) * rr];
      if (rng() < 0.22) winPositionsCyan.push(...p); else winPositions.push(...p);
    }
  }
  const makePoints = (arr, color, size) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const mat = new THREE.PointsMaterial({ color, size, map: tex.glow, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, fog: false });
    const pts = new THREE.Points(geo, mat);
    root.add(pts);
    return pts;
  };
  makePoints(winPositions, 0xffcf8a, 1.85);
  makePoints(winPositionsCyan, 0x8fe8ff, 1.7);

  // top citadel
  const topY = baseY + 9 * tierH;
  const keepMat = tierMats[8];
  const keep = new THREE.Mesh(new THREE.BoxGeometry(9.2, 6.0, 9.2), towerMat);
  keep.position.y = topY + 3.0; root.add(keep);
  const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 4.6, 4), roofMat);
  keepRoof.position.y = topY + 8.2; keepRoof.rotation.y = Math.PI / 4; root.add(keepRoof);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.6, 7.2, 8), towerMat);
    tw.position.set(sx * 4.4, topY + 3.6, sz * 4.4); root.add(tw);
    const rf = new THREE.Mesh(new THREE.ConeGeometry(1.9, 5.2, 8), roofMat);
    rf.position.set(sx * 4.4, topY + 9.8, sz * 4.4); root.add(rf);
  }
  // grand central spire
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 2.2, 7.8, 10), towerMat);
  spire.position.y = topY + 9.6; root.add(spire);
  const spireRoof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 8.4, 10), roofMat);
  spireRoof.position.y = topY + 17.6; root.add(spireRoof);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, 4.2, 6), roofMat);
  tip.position.y = topY + 23.4; root.add(tip);
  // giant central trunk rising along lower tiers
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 9.5, 58, 12), tierMats[3]);
  trunk.position.y = baseY + 26; root.add(trunk);

  // waterfalls streaming off the tiers
  const wfMat = new THREE.MeshBasicMaterial({ color: 0xb9e2ff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const wfDefs = [[-20, 1, 2.0], [11, 4, 1.5], [17, 2, 1.7], [-9, 6, 1.3]];
  for (const [lx, tier, w] of wfDefs) {
    const y0 = baseY + tier * tierH + 2.5;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, 22), wfMat);
    plane.position.set(lx, y0 - 11, 17 - tier * 0.5);
    plane.rotation.y = lx * -0.04;
    root.add(plane);
  }

  // mist / clouds hugging the citadel
  const cloudGroup = new THREE.Group();
  root.add(cloudGroup);
  const puffs = [];
  const rng2 = mulberry32(17);
  for (let i = 0; i < 14; i++) {
    const mat = new THREE.SpriteMaterial({ map: tex.puff, color: i % 3 === 0 ? 0xffd9c2 : 0xd8d2ff, transparent: true, opacity: 0.3 + rng2() * 0.16, depthWrite: false, fog: false });
    const sp = new THREE.Sprite(mat);
    sp.position.set((rng2() - 0.5) * 72, baseY + 6 + rng2() * 44, -14 + rng2() * 14);
    const s = 24 + rng2() * 26;
    sp.scale.set(s * 1.5, s * 0.75, 1);
    sp.userData = { x0: sp.position.x, sp: 0.04 + rng2() * 0.05, ph: rng2() * TAU };
    cloudGroup.add(sp);
    puffs.push(sp);
  }

  // birds circling the citadel
  const birds = [];
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x394666, side: THREE.DoubleSide, fog: false });
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Group();
    const wingGeo = new THREE.BoxGeometry(1.3, 0.08, 0.3);
    wingGeo.translate(0.65, 0, 0);
    const wl = new THREE.Mesh(wingGeo, birdMat);
    const wr = new THREE.Mesh(wingGeo, birdMat); wr.rotation.y = Math.PI;
    b.add(wl, wr);
    b.userData = { r: 26 + i * 3.5, y: 4 + i * 1.8, sp: 0.12 + i * 0.02, ph: i * 1.3, wl, wr, cx: 12, cz: 15, dyn: true };
    root.add(b);
    birds.push(b);
  }

  mergeStatic(root);
  return {
    root,
    update(t, dt) {
      for (const sp of puffs) {
        sp.position.x = sp.userData.x0 + Math.sin(t * sp.userData.sp + sp.userData.ph) * 6;
      }
      for (const b of birds) {
        const a = t * b.userData.sp + b.userData.ph;
        b.position.set(b.userData.cx + Math.cos(a) * b.userData.r, b.userData.y + Math.sin(t * 0.5 + b.userData.ph) * 1.2, b.userData.cz + Math.sin(a) * b.userData.r * 0.55);
        b.rotation.y = -a;
        const flap = Math.sin(t * 5.5 + b.userData.ph) * 0.55;
        b.userData.wl.rotation.z = flap;
        b.userData.wr.rotation.z = -flap;
      }
    },
  };
}

// ============================================================
//  CLOUDS AROUND THE ISLAND
// ============================================================
export function buildClouds(scene, tex) {
  // All 58 clouds are drawn in ONE draw call with a custom instanced billboard mesh.
  // Motion (orbit / drift / bob) is computed in the vertex shader, so there is no per-frame CPU work.
  const group = new THREE.Group();
  scene.add(group);
  const rng = mulberry32(73);
  const defs = [];
  const palette = [0xffe2d2, 0xdcd6ff, 0xfff0e2, 0xc9d6ff];
  // ring clouds peeking around/below the island
  for (let i = 0; i < 26; i++) {
    const a0 = (i / 26) * TAU + rng() * 0.3;
    const R = 34 + rng() * 26;
    const y = -20 + rng() * 24;
    const s = 18 + rng() * 20;
    defs.push({
      kind: 0, center: [0, y, 0], scale: [s * 1.65, s * 0.72], rot: (rng() - 0.5) * 0.4,
      color: palette[i % palette.length], opacity: 0.34 + rng() * 0.26,
      anim: [0, a0, R, 0.012 + rng() * 0.02], bob: rng() * TAU,
    });
  }
  // distant warm cloud banks in front of the sunset horizon
  for (let i = 0; i < 10; i++) {
    const x = -62 + i * 13 + (rng() - 0.5) * 8;
    const y = 3 + rng() * 15;
    const z = -104 - rng() * 26;
    const s = 26 + rng() * 18;
    defs.push({
      kind: 1, center: [x, y, z], scale: [s * 1.75, s * 0.62], rot: (rng() - 0.5) * 0.25,
      color: [0xffd6c0, 0xdcc8ff, 0xffe8d8][i % 3], opacity: 0.26 + rng() * 0.16,
      anim: [1, 0, 0, 0], bob: rng() * TAU,
    });
  }
  // sea of clouds far below
  for (let i = 0; i < 22; i++) {
    const a0 = rng() * TAU;
    const R = 12 + rng() * 55;
    const y = -30 - rng() * 9;
    const s = 30 + rng() * 26;
    defs.push({
      kind: 0, center: [0, y, 0], scale: [s * 1.8, s * 0.65], rot: 0,
      color: i % 2 ? 0xb9b5e8 : 0xefe2ee, opacity: 0.22 + rng() * 0.12,
      anim: [0, a0, R, 0.006 + rng() * 0.01], bob: rng() * TAU,
    });
  }

  const quad = new THREE.PlaneGeometry(1, 1);
  const qp = quad.attributes.position.array, quv = quad.attributes.uv.array, qi = quad.index.array;
  const n = defs.length;
  const pos = new Float32Array(n * 4 * 3), uv = new Float32Array(n * 4 * 2);
  const aCenter = new Float32Array(n * 4 * 3), aScale = new Float32Array(n * 4 * 2);
  const aRot = new Float32Array(n * 4), aColor = new Float32Array(n * 4 * 3);
  const aOpacity = new Float32Array(n * 4), aAnim = new Float32Array(n * 4 * 4), aBob = new Float32Array(n * 4);
  const idx = new Uint16Array(n * 6);
  const col = new THREE.Color();
  defs.forEach((d, i) => {
    col.set(d.color);
    for (let v = 0; v < 4; v++) {
      const k = i * 4 + v;
      pos.set(qp.subarray(v * 3, v * 3 + 3), k * 3);
      uv.set(quv.subarray(v * 2, v * 2 + 2), k * 2);
      aCenter.set(d.center, k * 3);
      aScale.set(d.scale, k * 2);
      aRot[k] = d.rot;
      aColor.set([col.r, col.g, col.b], k * 3);
      aOpacity[k] = d.opacity;
      aAnim.set(d.anim, k * 4);
      aBob[k] = d.bob;
    }
    idx.set([i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 2, i * 4 + 3, i * 4 + 1], i * 6);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('aCenter', new THREE.BufferAttribute(aCenter, 3));
  geo.setAttribute('aScale', new THREE.BufferAttribute(aScale, 2));
  geo.setAttribute('aRot', new THREE.BufferAttribute(aRot, 1));
  geo.setAttribute('aColor', new THREE.BufferAttribute(aColor, 3));
  geo.setAttribute('aOpacity', new THREE.BufferAttribute(aOpacity, 1));
  geo.setAttribute('aAnim', new THREE.BufferAttribute(aAnim, 4));
  geo.setAttribute('aBob', new THREE.BufferAttribute(aBob, 1));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  quad.dispose();

  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.NormalBlending,
    uniforms: { uTime: { value: 0 }, uMap: { value: tex.puff } },
    vertexShader: /* glsl */`
      uniform float uTime;
      attribute vec3 aCenter;
      attribute vec2 aScale;
      attribute float aRot;
      attribute vec3 aColor;
      attribute float aOpacity;
      attribute vec4 aAnim;
      attribute float aBob;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vOpacity;
      void main() {
        vec3 c;
        if (aAnim.x < 0.5) {
          float ang = aAnim.y + uTime * aAnim.w;
          c = vec3(cos(ang) * aAnim.z, aCenter.y + sin(uTime * 0.22 + aBob) * 0.9, sin(ang) * aAnim.z);
        } else {
          c = vec3(aCenter.x + sin(uTime * 0.05 + aBob) * 4.5, aCenter.y + sin(uTime * 0.2 + aBob) * 0.7, aCenter.z);
        }
        vec4 mv = modelViewMatrix * vec4(c, 1.0);
        vec2 p = position.xy * aScale;
        float cr = cos(aRot), sr = sin(aRot);
        mv.xy += vec2(cr * p.x - sr * p.y, sr * p.x + cr * p.y);
        gl_Position = projectionMatrix * mv;
        vUv = uv;
        vColor = aColor;
        vOpacity = aOpacity;
      }
    `,
    fragmentShader: /* glsl */`
      uniform sampler2D uMap;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vOpacity;
      void main() {
        vec4 t = texture2D(uMap, vUv);
        float a = t.a * vOpacity;
        if (a < 0.004) discard;
        gl_FragColor = vec4(vColor * t.rgb, a);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  group.add(mesh);
  return {
    group,
    mesh,
    update(t) { mat.uniforms.uTime.value = t; },
  };
}

// ============================================================
//  FLOATING ISLETS
// ============================================================
export function buildIslets(scene, M, tex) {
  const group = new THREE.Group();
  scene.add(group);
  const defs = [
    { x: -42, y: 3, z: -14, r: 3.4, seed: 1 },
    { x: 43, y: -1, z: -20, r: 2.8, seed: 2 },
    { x: 39, y: -5, z: 22, r: 3.0, seed: 3 },
    { x: -37, y: 5, z: 24, r: 2.5, seed: 4 },
  ];
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b6170, roughness: 0.95, flatShading: true });
  const grassMat = new THREE.MeshStandardMaterial({ map: tex.grass, color: 0xbfe09a, roughness: 0.95 });
  const items = [];
  for (const d of defs) {
    const rng = mulberry32(d.seed * 97);
    const g = new THREE.Group();
    g.position.set(d.x, d.y, d.z);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(d.r, d.r * 0.92, 0.55, 9), grassMat);
    top.position.y = 0.05; top.castShadow = true; top.receiveShadow = true; g.add(top);
    const under = new THREE.Mesh(new THREE.ConeGeometry(d.r * 0.9, d.r * 2.3, 9, 2), rockMat);
    under.position.y = -d.r * 1.1; under.rotation.x = Math.PI; under.castShadow = true; g.add(under);
    // mini trees
    for (let i = 0; i < 3; i++) {
      const a = rng() * TAU, rr = rng() * d.r * 0.45;
      const px = Math.cos(a) * rr, pz = Math.sin(a) * rr;
      const th = 0.5 + rng() * 0.4;
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, th, 6), M.trunk);
      tr.position.set(px, 0.3 + th / 2, pz); g.add(tr);
      const cn = new THREE.Mesh(new THREE.ConeGeometry(0.55 + rng() * 0.2, 1.5 + rng() * 0.7, 6), rng() > 0.5 ? M.pine : M.pineLight);
      cn.position.set(px, 0.3 + th + 0.8, pz); cn.castShadow = true; g.add(cn);
    }
    // tiny crystal
    const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), M.crystal);
    cr.position.set(d.r * 0.4, 0.65, d.r * 0.25); cr.scale.y = 1.7; g.add(cr);
    mergeStatic(g);
    group.add(g);
    items.push({ g, y: d.y, ph: rng() * TAU });
  }
  return {
    group,
    update(t) {
      for (const it of items) {
        it.g.position.y = it.y + Math.sin(t * 0.45 + it.ph) * 0.45;
        it.g.rotation.y = Math.sin(t * 0.12 + it.ph) * 0.2;
      }
    },
  };
}
