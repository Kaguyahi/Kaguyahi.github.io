import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, mulberry32 } from './utils.js';

// ============================================================
//  PARTICLES: motes, smoke, sparks
// ============================================================
export function createParticles(scene, tex, data) {
  const group = new THREE.Group();
  scene.add(group);
  const rng = mulberry32(4242);
  const uniformsShared = { uTime: { value: 0 }, uScale: { value: 1200 } };

  // ---------------- glowing motes ----------------
  const moteItems = [];
  for (const em of data.motes) {
    for (let i = 0; i < em.count; i++) {
      const a = rng() * TAU;
      const rr = Math.sqrt(rng()) * em.radius;
      moteItems.push({
        x: em.x + Math.cos(a) * rr, y: em.y + rng() * em.height, z: em.z + Math.sin(a) * rr,
        seed: rng(), speed: 0.25 + rng() * 0.55, amp: 0.25 + rng() * 0.55, size: 0.16 + rng() * 0.24,
        color: new THREE.Color(em.color).lerp(new THREE.Color(0xffffff), rng() * 0.45),
      });
    }
  }
  if (moteItems.length) {
    const n = moteItems.length;
    const pos = new Float32Array(n * 3), aSeed = new Float32Array(n * 4), aColor = new Float32Array(n * 3);
    moteItems.forEach((m, i) => {
      pos.set([m.x, m.y, m.z], i * 3);
      aSeed.set([m.seed, m.speed, m.amp, m.size], i * 4);
      aColor.set([m.color.r, m.color.g, m.color.b], i * 3);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 4));
    geo.setAttribute('aColor', new THREE.BufferAttribute(aColor, 3));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: uniformsShared,
      vertexShader: /* glsl */`
        attribute vec4 aSeed;
        attribute vec3 aColor;
        uniform float uTime;
        uniform float uScale;
        varying vec3 vColor;
        varying float vTw;
        void main() {
          vec3 p = position;
          float s = aSeed.x;
          float t = uTime * aSeed.y + s * 20.0;
          p.x += sin(t * 0.9 + s * 6.0) * aSeed.z + sin(t * 0.3 + s * 3.0) * aSeed.z * 0.8;
          p.z += cos(t * 0.7 + s * 4.0) * aSeed.z;
          p.y += sin(t * 0.8 + s * 8.0) * aSeed.z * 0.9 + sin(uTime * 0.22 + s * 12.0) * 0.45;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          vTw = 0.55 + 0.45 * sin(uTime * (1.1 + aSeed.y) + s * 31.0);
          gl_PointSize = aSeed.w * (0.75 + 0.35 * vTw) * uScale / max(1.0, -mv.z);
          vColor = aColor;
        }
      `,
      fragmentShader: /* glsl */`
        varying vec3 vColor;
        varying float vTw;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c);
          if (d > 0.5) discard;
          float glow = smoothstep(0.5, 0.0, d);
          float core = smoothstep(0.16, 0.0, d);
          vec3 col = vColor * (0.55 + core * 1.9) * (0.65 + 0.7 * vTw);
          gl_FragColor = vec4(col, glow * glow * (0.55 + 0.45 * vTw));
        }
      `,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.renderOrder = 6;
    group.add(pts);
  }

  // ---------------- smoke ----------------
  const smokeItems = [];
  for (const em of data.smoke) {
    const count = Math.max(4, Math.round(em.rate * 10));
    for (let i = 0; i < count; i++) {
      smokeItems.push({
        x: em.x, y: em.y, z: em.z,
        seed: i / count + rng() * 0.02, speed: 0.11 + rng() * 0.05 + em.rate * 0.015,
        size: (em.scale || 0.8) * (0.7 + rng() * 0.4), rise: (em.rise || 2.2) * (0.8 + rng() * 0.4),
        dark: em.dark ? 1 : 0, drift: rng() * TAU, add: rng(),
      });
    }
  }
  if (smokeItems.length) {
    const n = smokeItems.length;
    const pos = new Float32Array(n * 3), aSeed = new Float32Array(n * 4), aMisc = new Float32Array(n * 3);
    smokeItems.forEach((s, i) => {
      pos.set([s.x, s.y, s.z], i * 3);
      aSeed.set([s.seed, s.speed, s.size, s.rise], i * 4);
      aMisc.set([s.dark, s.drift, s.add], i * 3);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 4));
    geo.setAttribute('aMisc', new THREE.BufferAttribute(aMisc, 3));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uTime: uniformsShared.uTime, uScale: uniformsShared.uScale, uMap: { value: tex.puff } },
      vertexShader: /* glsl */`
        attribute vec4 aSeed;
        attribute vec3 aMisc;
        uniform float uTime;
        uniform float uScale;
        varying float vAlpha;
        varying float vDark;
        varying float vSeed;
        void main() {
          float life = fract(uTime * aSeed.y + aSeed.x);
          vec3 p = position;
          p.y += life * aSeed.w;
          p.x += sin(life * 4.0 + aMisc.y + uTime * 0.4) * (0.25 + life * 0.75);
          p.z += cos(life * 3.2 + aMisc.y) * (0.2 + life * 0.5);
          p.x += life * 0.35;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float sz = aSeed.z * (0.7 + life * 2.6);
          gl_PointSize = sz * uScale / max(1.0, -mv.z);
          vAlpha = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.45, 1.0, life));
          vDark = aMisc.x;
          vSeed = aSeed.x * 7.0;
        }
      `,
      fragmentShader: /* glsl */`
        uniform sampler2D uMap;
        varying float vAlpha;
        varying float vDark;
        varying float vSeed;
        void main() {
          vec4 t = texture2D(uMap, gl_PointCoord);
          vec3 lightCol = vec3(0.86, 0.85, 0.9);
          vec3 darkCol = vec3(0.24, 0.22, 0.27);
          vec3 col = mix(lightCol, darkCol, vDark);
          float a = t.a * 2.4 * vAlpha * mix(0.42, 0.62, vDark);
          if (a < 0.004) discard;
          gl_FragColor = vec4(col, a);
        }
      `,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.renderOrder = 7;
    group.add(pts);
  }

  // ---------------- sparks ----------------
  const sparkItems = [];
  for (const em of data.sparks) {
    for (let i = 0; i < em.count; i++) {
      const a = rng() * TAU;
      sparkItems.push({
        x: em.x, y: em.y, z: em.z, dx: Math.cos(a) * em.spread, dz: Math.sin(a) * em.spread,
        h: em.rise * (0.6 + rng() * 0.7), seed: rng(), speed: 0.65 + rng() * 0.7, size: 0.075 + rng() * 0.075,
        color: new THREE.Color(em.color).lerp(new THREE.Color(0xffffff), rng() * 0.35),
      });
    }
  }
  if (sparkItems.length) {
    const n = sparkItems.length;
    const pos = new Float32Array(n * 3), aVel = new Float32Array(n * 4), aColor = new Float32Array(n * 3), aSeed = new Float32Array(n * 2);
    sparkItems.forEach((s, i) => {
      pos.set([s.x, s.y, s.z], i * 3);
      aVel.set([s.dx, s.dz, s.h, s.size], i * 4);
      aColor.set([s.color.r, s.color.g, s.color.b], i * 3);
      aSeed.set([s.seed, s.speed], i * 2);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aVel', new THREE.BufferAttribute(aVel, 4));
    geo.setAttribute('aColor', new THREE.BufferAttribute(aColor, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 2));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: uniformsShared,
      vertexShader: /* glsl */`
        attribute vec4 aVel;
        attribute vec3 aColor;
        attribute vec2 aSeed;
        uniform float uTime;
        uniform float uScale;
        varying vec3 vColor;
        varying float vLife;
        void main() {
          float life = fract(uTime * aSeed.y + aSeed.x);
          vec3 p = position;
          float t = life;
          p.x += aVel.x * t * 2.2 + sin(t * 9.0 + aSeed.x * 20.0) * 0.18 * t;
          p.z += aVel.y * t * 2.2 + cos(t * 8.0 + aSeed.x * 17.0) * 0.18 * t;
          p.y += aVel.z * (t * 1.8 - t * t * 1.1);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aVel.w * (1.0 - t * 0.6) * uScale / max(1.0, -mv.z);
          vColor = aColor;
          vLife = 1.0 - t;
        }
      `,
      fragmentShader: /* glsl */`
        varying vec3 vColor;
        varying float vLife;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c);
          if (d > 0.5) discard;
          float core = smoothstep(0.2, 0.0, d);
          float glow = smoothstep(0.5, 0.0, d);
          vec3 col = vColor * (1.0 + core * 2.6);
          gl_FragColor = vec4(col, (core + glow * 0.55) * vLife);
        }
      `,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.renderOrder = 8;
    group.add(pts);
  }

  return {
    group,
    uniforms: uniformsShared,
    update(t) { uniformsShared.uTime.value = t; },
    setScale(px) { uniformsShared.uScale.value = px; },
  };
}

// ============================================================
//  FLOATING 3D MARKERS ABOVE BUILDINGS + ENTRY RINGS
// ============================================================
export function createMarkers(scene, tex, interactables) {
  const group = new THREE.Group();
  scene.add(group);
  const markers = [];
  // one merged geometry for each entry ring + its 4 ticks (shared by all markers, -18 draw calls)
  const ringBase = new THREE.RingGeometry(0.78, 0.94, 40);
  ringBase.rotateX(-Math.PI / 2);
  const rgParts = [ringBase];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU;
    const tk = new THREE.PlaneGeometry(0.16, 0.42);
    tk.rotateX(-Math.PI / 2);
    tk.rotateY(-a);
    tk.translate(Math.cos(a) * 1.22, 0.005, Math.sin(a) * 1.22);
    rgParts.push(tk);
  }
  const rgGeo = mergeGeometries(rgParts, false);
  rgParts.forEach((g) => g.dispose());
  for (const it of interactables) {
    const col = new THREE.Color(it.mod.color);
    const g = new THREE.Group();
    g.position.copy(it.markerPos);
    const mat = new THREE.MeshBasicMaterial({ color: col.clone().lerp(new THREE.Color(0xffffff), 0.35), fog: false });
    const octa = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mat);
    octa.scale.y = 1.55;
    g.add(octa);
    const ringMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 6, 30), ringMat);
    g.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.022, 5, 30), ringMat);
    ring2.rotation.x = Math.PI / 2;
    g.add(ring2);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow, color: col, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    glow.scale.set(2.8, 2.8, 1);
    g.add(glow);
    // invisible hit sphere for click picking
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    hit.userData.markerId = it.mod.id;
    g.add(hit);
    group.add(g);

    // ground targeting ring at the interaction point
    const rg = new THREE.Group();
    rg.position.set(it.entryPos.x, 0.1, it.entryPos.z);
    const rgMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const r1 = new THREE.Mesh(rgGeo, rgMat);
    rg.add(r1);
    group.add(rg);

    markers.push({ id: it.mod.id, g, octa, ring, ring2, glow, rg, rgMat, base: it.markerPos.clone(), phase: markers.length * 1.13, active: 0, hit });
  }
  return {
    group,
    markers,
    update(t, dt, nearbyId, hoverId) {
      for (const m of markers) {
        const target = m.id === nearbyId || m.id === hoverId ? 1 : 0;
        m.active += (target - m.active) * (1 - Math.exp(-dt * 8));
        const a = m.active;
        const bob = Math.sin(t * 1.5 + m.phase) * 0.18;
        m.g.position.y = m.base.y + bob + a * 0.15;
        m.octa.rotation.y = t * 1.1 + m.phase;
        m.ring.rotation.x = t * 0.8 + m.phase;
        m.ring.rotation.y = t * 0.55;
        m.ring2.rotation.z = -t * 0.7;
        const sc = 1 + a * 0.28;
        m.g.scale.setScalar(sc);
        m.glow.material.opacity = 0.55 + a * 0.35 + Math.sin(t * 2.2 + m.phase) * 0.08;
        m.rg.children[0].rotation.y = t * 0.35;
        m.rgMat.opacity = 0.2 + a * 0.55 + Math.sin(t * 2.4 + m.phase) * 0.05;
        const rs = 1 + a * 0.12 + Math.sin(t * 2.0 + m.phase) * 0.03;
        m.rg.scale.setScalar(rs);
      }
    },
  };
}
