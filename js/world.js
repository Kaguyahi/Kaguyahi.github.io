import * as THREE from 'three';
import { createTextures, createMaterials, mergeStatic } from './utils.js';
import { MODULES, WORLD } from './config.js';
import {
  createSky, createLights, buildTerrain, buildPaths, buildBackdrop, buildClouds, buildIslets,
} from './environment.js';
import { buildScenery } from './scenery.js';
import { buildBuilding } from './buildings/index.js';
import { createParticles, createMarkers } from './effects.js';

export function createWorld(scene, quality) {
  const tex = createTextures();
  const M = createMaterials(tex);
  scene.fog = new THREE.FogExp2(0x2c3158, 0.0032);

  const sky = createSky(scene);
  const lights = createLights(scene, quality);
  const terrain = buildTerrain(scene, M, tex);
  const paths = buildPaths(scene, M, tex);
  const clouds = buildClouds(scene, tex);
  const backdrop = buildBackdrop(scene, tex);
  const islets = buildIslets(scene, M, tex);

  const colliders = [];
  const animateFns = [];
  const fxData = { motes: [], smoke: [], sparks: [], lights: [] };
  const ctx = {
    animate: (fn) => animateFns.push(fn),
    colliders,
    lights: fxData.lights,
    motes: fxData.motes,
  };
  buildScenery(scene, M, tex, ctx, quality);

  // ---------------- buildings ----------------
  const LABEL_LOCAL = {
    home: [0, 4.2, 1.0], archive: [-0.5, 5.4, 0.4], about: [0.6, 4.8, 0.6],
    links: [0, 5.2, 0.3], tags: [0, 4.6, 0.3], articles: [-0.1, 5.4, 0.6],
  };
  const interactables = [];
  const buildingGroups = [];
  for (const mod of MODULES) {
    const a = (mod.angle * Math.PI) / 180;
    const P = { x: Math.cos(a) * mod.radius, z: Math.sin(a) * mod.radius };
    const dir = { x: -P.x / mod.radius, z: -P.z / mod.radius };
    const ry = Math.atan2(dir.x, dir.z);
    const b = buildBuilding(mod, M, tex, { animate: (fn) => animateFns.push(fn) });
    b.group.updateMatrixWorld(true);
    mergeStatic(b.group);
    b.group.position.set(P.x, 0, P.z);
    b.group.rotation.y = ry;
    b.group.userData.moduleId = mod.id;
    scene.add(b.group);
    b.group.updateMatrixWorld(true);
    const cos = Math.cos(ry), sin = Math.sin(ry);
    for (const c of b.colliders) {
      const wx = P.x + c.x * cos + c.z * sin;
      const wz = P.z - c.x * sin + c.z * cos;
      colliders.push({ x: wx, z: wz, r: c.r, building: mod.id });
    }
    const entryDist = mod.radius - WORLD.entryRadial;
    const entryWorld = new THREE.Vector3(0, 0, entryDist).applyMatrix4(b.group.matrixWorld);
    const markerWorld = new THREE.Vector3(b.marker.x, b.marker.y, b.marker.z).applyMatrix4(b.group.matrixWorld);
    const labelWorld = new THREE.Vector3(...(LABEL_LOCAL[mod.id] || [b.marker.x, b.marker.y, b.marker.z])).applyMatrix4(b.group.matrixWorld);
    const conv = (p) => new THREE.Vector3(p.x, p.y, p.z).applyMatrix4(b.group.matrixWorld);
    for (const s of b.fx.smoke) { const w = conv(s); fxData.smoke.push({ ...s, x: w.x, y: w.y, z: w.z }); }
    for (const s of b.fx.sparks) { const w = conv(s); fxData.sparks.push({ ...s, x: w.x, y: w.y, z: w.z }); }
    for (const s of b.fx.motes) { const w = conv(s); fxData.motes.push({ ...s, x: w.x, y: w.y, z: w.z }); }
    for (const s of b.fx.lights) { const w = conv(s); fxData.lights.push({ ...s, x: w.x, y: w.y, z: w.z }); }
    interactables.push({
      id: mod.id,
      mod,
      group: b.group,
      pos: new THREE.Vector3(P.x, 0, P.z),
      dir,
      ry,
      faceYaw: Math.atan2(-dir.x, -dir.z),
      entryPos: new THREE.Vector3(entryWorld.x, 0, entryWorld.z),
      markerPos: markerWorld,
      labelPos: new THREE.Vector3(labelWorld.x, labelWorld.y, labelWorld.z),
      promptRadius: 3.2,
    });
    buildingGroups.push(b.group);
  }

  // ---------------- point lights (cap count for performance) ----------------
  const pls = [...fxData.lights].sort((a, b) => b.intensity - a.intensity).slice(0, 12);
  for (const l of pls) {
    const pl = new THREE.PointLight(l.color, l.intensity, l.distance, 1.7);
    pl.position.set(l.x, l.y, l.z);
    scene.add(pl);
  }

  const particles = createParticles(scene, tex, fxData);
  const markers = createMarkers(scene, tex, interactables);

  return {
    tex, M, sky, lights, terrain, paths, clouds, backdrop, islets,
    colliders, interactables, buildingGroups, markers, particles,
    update(t, dt, cam, nearbyId, hoverId) {
      sky.update(t, cam);
      paths.update(t, dt);
      clouds.update(t, dt);
      backdrop.update(t, dt);
      islets.update(t, dt);
      particles.update(t);
      markers.update(t, dt, nearbyId, hoverId);
      for (let i = 0; i < animateFns.length; i++) animateFns[i](t, dt);
    },
  };
}
