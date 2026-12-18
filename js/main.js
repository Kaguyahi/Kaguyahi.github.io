import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { LINKS, WORLD } from './config.js';
import { damp, dampAngle, clamp, angleDelta } from './utils.js';
import { createWorld } from './world.js';
import { createHero } from './character.js';
import { GameUI } from './ui.js';
import { PagesUI, parseRoute } from './pages.js';
import { Sfx } from './audio.js';
import { PlaylistPlayer } from './playlist.js';

const canvas = document.getElementById('scene');
const IS_TOUCH = window.matchMedia('(hover: none), (pointer: coarse)').matches || navigator.maxTouchPoints > 0;
if (IS_TOUCH) document.body.classList.add('is-touch');

// ---------------- 画质分级：按设备能力自动选择，可用 ?quality=high|low 覆盖 ----------------
//  · 高配：完整植被密度 + 泛光 + 1.6x 像素比上限 + 2048 阴影
//  · 低配（小屏触控 / 低内存 / 少核心）：省电 62% 植被密度、关闭泛光、1024 阴影、1.2x 像素比上限
//  · 运行期还会按实际帧时间自动升降渲染分辨率（?adaptive=0 可关闭）
const QS = new URLSearchParams(location.search);
const Q_OVERRIDE = QS.get('quality');
const DEVICE_LOW = (IS_TOUCH && Math.min(window.screen.width, window.screen.height) < 900)
  || (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4)
  || (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4);
const LOW_TIER = Q_OVERRIDE ? Q_OVERRIDE === 'low' : DEVICE_LOW;
const QUALITY = {
  tier: LOW_TIER ? 'low' : 'high',
  pixelCap: LOW_TIER ? 1.2 : 1.6,
  shadowSize: LOW_TIER ? 1024 : 2048,
  shadowInterval: LOW_TIER ? 3 : 2,
  bloom: !LOW_TIER,
  bloomScale: LOW_TIER ? 0.38 : 0.5,
  adaptive: QS.get('adaptive') !== '0',
  dprScale: 1,
};
function currentPR() { return Math.min(window.devicePixelRatio || 1, QUALITY.pixelCap) * QUALITY.dprScale; }

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOW_TIER, powerPreference: 'high-performance', alpha: false });
} catch (e) {
  document.getElementById('fatalMsg').textContent = '初始化 WebGL 失败：' + e.message;
  document.getElementById('fatal').classList.remove('hidden');
  throw e;
}
renderer.setPixelRatio(currentPR());
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = LOW_TIER ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
// 阴影贴图由主循环按帧间隔手动触发更新（30Hz 左右），省掉一半阴影 pass
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(0x060b1a, 1);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 900);
camera.position.set(12, 15, 40);

const composer = new EffectComposer(renderer);
composer.setPixelRatio(currentPR());
composer.setSize(window.innerWidth, window.innerHeight);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.2, 0.38, 0.92);
bloomPass.enabled = QUALITY.bloom;
const initialPR = currentPR();
bloomPass.setSize(window.innerWidth * initialPR * QUALITY.bloomScale, window.innerHeight * initialPR * QUALITY.bloomScale);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

const __T0 = performance.now();
const world = createWorld(scene, QUALITY);
const __T_WORLD = performance.now();
const hero = createHero();
const __T_HERO = performance.now();
hero.root.scale.setScalar(1.06);
scene.add(hero.root);
hero.root.position.set(WORLD.startX, 0, WORLD.startZ);
renderer.shadowMap.needsUpdate = true;
const __TIMING__ = { worldMs: Math.round(__T_WORLD - __T0), heroMs: Math.round(__T_HERO - __T_WORLD), firstFrameMs: 0 };

const sfx = new Sfx();
const PLAYER_R = 0.42;
// 自由镜头：默认机位与原固定机位完全一致（pitch ≈ 22.3°，距离 ≈ 27.1）
const CAM_DEF = { dist: Math.hypot(25.1, 10.3), pitch: Math.atan2(10.3, 25.1), pivotY: 3.3, lookZ: -0.6 };
const CAM_ZOOM_MIN = 0.58;
const CAM_ZOOM_MAX = 2.15;
const CAM_PITCH_MIN = 0.30;
const CAM_PITCH_MAX = 1.25;
const CAM_DRAG_YAW = 0.0058;
const CAM_DRAG_PITCH = 0.0042;
const camPointers = new Map();
let pinchPrevDist = 0;

const state = {
  mode: 'title',
  started: false,
  time: 0,
  titleT: 0,
  loadT: 0,
  flight: null,
  keys: new Set(),
  player: { x: WORLD.startX, z: WORLD.startZ, yaw: 0.16, vx: 0, vz: 0, speed: 0, moving: false, turning: 0 },
  targetPos: null,
  autoInteractId: null,
  autoDeflect: null,
  nearbyId: null,
  hoverId: null,
  labelHoverId: null,
  domHover: false,
  teleport: null,
  zone: '',
  camZoom: 1,
  camZoomTarget: 1,
  camOrbit: { yaw: 0, yawT: 0, pitch: CAM_DEF.pitch, pitchT: CAM_DEF.pitch },
  camDrag: null,
  camRig: { pos: new THREE.Vector3(12, 15, 40), look: new THREE.Vector3(-3.6, 4.6, -5.2), init: false },
  pointer: { x: window.innerWidth / 2, y: window.innerHeight / 2, ndc: new THREE.Vector2(), down: false, downX: 0, downY: 0, moved: false },
  hoverPickPending: false,
  hoverPickTimer: 0,
  destFx: 0,
  debugCam: false,
  pageId: null,
  currentRoute: null,
  pendingRoute: null,
};

const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const tmpV = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();

// destination ring for click-to-move feedback
const destRing = new THREE.Mesh(
  new THREE.RingGeometry(0.34, 0.46, 28),
  new THREE.MeshBasicMaterial({ color: 0x7fe9ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })
);
destRing.rotation.x = -Math.PI / 2;
destRing.position.y = 0.11;
scene.add(destRing);

const interById = Object.fromEntries(world.interactables.map((it) => [it.id, it]));
const interByMod = Object.fromEntries(world.interactables.map((it) => [it.mod.id, it]));
const pickTargets = [...world.buildingGroups, ...world.markers.markers.map((m) => m.hit)];

// ============================================================
//  UI
// ============================================================
const ui = new GameUI({
  onStart: () => startSequence(),
  onTogglePlaylist: () => { if (playlist) playlist.toggle(); },
  onFullscreen: () => toggleFullscreen(),
  onZoomIn: () => { zoomBy(0.83); sfx.click(); },
  onZoomOut: () => { zoomBy(1.2); sfx.click(); },
  onResetView: () => { if (resetCameraView()) { ui.toast('视角已重置'); sfx.click(); } },
  onSearchFocus: () => { state.keys.clear(); state.targetPos = null; state.autoInteractId = null; state.camDrag = null; camPointers.clear(); pinchPrevDist = 0; },
  onSearch: (url) => { window.open(url, '_blank', 'noopener,noreferrer'); },
  onLabelClick: (id) => { if (state.mode === 'play') focusModule(id); },
  onLabelHover: (id, on) => {
    if (on) { state.labelHoverId = id; if (state.started) sfx.hover(); }
    else if (state.labelHoverId === id) state.labelHoverId = null;
  },
  onMenuOpen: () => {
    if (state.mode !== 'play') return;
    ui.blurSearch();
    state.mode = 'menu';
    state.keys.clear();
    state.targetPos = null;
    state.autoInteractId = null;
    state.camDrag = null;
    camPointers.clear();
    pinchPrevDist = 0;
    ui.setNearby(null);
    state.nearbyId = null;
    enterOverlayPerf();
    sfx.open();
  },
  onMenuClose: () => {
    if (state.mode !== 'menu') return;
    state.mode = 'play';
    state.keys.clear();
    exitOverlayPerf();
    sfx.close();
  },
  onMenuSelect: (id) => {
    if (state.mode !== 'menu') return;
    ui.closeMenu();
    const inter = interByMod[id];
    if (inter) {
      // 传送门直接启动传送
      triggerInteract(inter);
    }
  },
  onTeleportBack: () => closeTeleport(),
  onMinimapClick: (x, z) => {
    if (state.mode !== 'play') return;
    setMoveTarget(x, z);
  },
});

const pages = new PagesUI({
  onClose: () => closePage(),
  onToast: (msg, type) => ui.toast(msg, type),
  onSfx: (name) => { if (name === 'hover') sfx.hover(); else sfx.click(); },
  onOpenArticle: (id) => {
    if (state.mode !== 'page') return;
    const route = 'article:' + id;
    if (openRouteInternal(route)) setUrlForPage(route, false);
  },
  onNavigate: (route) => {
    if (state.mode !== 'page') return;
    if (openRouteInternal(route)) setUrlForPage(route, false);
  },
});

const playlist = new PlaylistPlayer({
  onState: (active) => ui.setPlaylistUI(active),
  onToast: (msg, type) => ui.toast(msg, type),
});

// ============================================================
//  Helpers
// ============================================================
function pickModule(ndc) {
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(pickTargets, true);
  for (const h of hits) {
    let o = h.object;
    while (o) {
      if (o.userData && o.userData.markerId) return o.userData.markerId;
      if (o.userData && o.userData.moduleId) return o.userData.moduleId;
      o = o.parent;
    }
  }
  return null;
}
function groundPoint(ndc) {
  raycaster.setFromCamera(ndc, camera);
  const p = new THREE.Vector3();
  return raycaster.ray.intersectPlane(groundPlane, p) ? p : null;
}

function resolveColliders(pos) {
  let hit = null;
  const cols = world.colliders;
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    const dx = pos.x - c.x, dz = pos.z - c.z;
    const min = c.r + PLAYER_R;
    const d2 = dx * dx + dz * dz;
    if (d2 < min * min) {
      const d = Math.sqrt(d2) || 0.0001;
      const nx = dx / d, nz = dz / d;
      const push = min - d + 0.002;
      pos.x += nx * push; pos.z += nz * push;
      hit = { nx, nz, c };
    }
  }
  const rr = Math.hypot(pos.x, pos.z);
  const maxR = WORLD.playRadius - PLAYER_R;
  if (rr > maxR) {
    pos.x *= maxR / rr; pos.z *= maxR / rr;
    if (!hit) hit = { nx: -pos.x / maxR, nz: -pos.z / maxR, boundary: true };
  }
  return hit;
}

function setMoveTarget(x, z) {
  const r = Math.hypot(x, z);
  const maxR = WORLD.playRadius - 0.8;
  if (r > maxR) { x *= maxR / r; z *= maxR / r; }
  state.targetPos = { x, z };
  state.autoInteractId = null;
  state.autoDeflect = null;
  destRing.position.set(x, 0.11, z);
  state.destFx = 1;
  sfx.whoosh();
}

function focusModule(id) {
  const inter = interByMod[id];
  if (!inter) return;
  state.targetPos = { x: inter.entryPos.x, z: inter.entryPos.z };
  state.autoInteractId = id;
  state.autoDeflect = null;
  destRing.position.set(inter.entryPos.x, 0.11, inter.entryPos.z);
  state.destFx = 1;
  sfx.click();
  ui.toast(`自动寻路 · ${inter.mod.building}`, 'gold');
}

function zoneName(x, z) {
  const r = Math.hypot(x, z);
  if (r < 7.0) return '起始广场 · 中央水晶';
  if (r < 9.6) return '广场外环';
  if (r > 19.5 && z > 18.5 && Math.abs(x) < 8.5) return '镜湖花园';
  if (r < 13.3) return '环形石板路';
  if (r < 20) return '城镇街道';
  return '外环林地';
}

// ============================================================
//  Secondary page routing (hash based, map stays rendered behind)
// ============================================================
function normalizeLink(raw) {
  const link = (raw || '').trim();
  if (!link) return { type: 'none' };
  if (link.startsWith('#')) return { type: 'internal', route: parseRoute(link) || 'home' };
  return { type: 'external', href: link };
}
let pagePerf = null;
let pageRenderSkip = 0;
// 打开菜单 / 二级 / 三级页面时降低背景渲染负载（关闭泛光、冻结阴影、半帧率上屏），关闭后恢复，保证指针在界面上滑动流畅
function enterOverlayPerf() {
  if (pagePerf) return;
  pagePerf = { bloom: bloomPass.enabled };
  bloomPass.enabled = false;
}
function exitOverlayPerf() {
  // 回到地图：重置准星的悬停/按下残留状态，避免刚关闭菜单或页面时准星停留在高亮样式
  state.domHover = false;
  state.hoverPickPending = true;
  const reticle = document.getElementById('cursor');
  if (reticle) reticle.classList.remove('is-hover', 'is-down');
  if (!pagePerf) return;
  bloomPass.enabled = pagePerf.bloom;
  renderer.shadowMap.needsUpdate = true;
  pagePerf = null;
  pageRenderSkip = 0;
}
function setUrlForPage(route, replace = false) {
  let url = location.pathname + location.search;
  let hash = '';
  if (route && route !== 'home') {
    if (route.startsWith('article:')) hash = '#/articles/' + encodeURIComponent(route.slice(8));
    else hash = '#/' + route;
    url += hash;
  }
  try {
    history[replace ? 'replaceState' : 'pushState']({ route }, '', url);
  } catch (e) {
    if (route && route !== 'home') location.hash = hash;
    else location.hash = '';
  }
}
function activatePageMode(route) {
  ui.blurSearch();
  if (ui.menuOpen) ui.closeMenu();
  enterOverlayPerf();
  state.mode = 'page';
  state.currentRoute = route;
  state.pageId = route.startsWith('article:') ? 'articles' : route;
  state.pendingRoute = null;
  state.keys.clear();
  state.targetPos = null;
  state.autoInteractId = null;
  state.autoDeflect = null;
  state.camDrag = null;
  camPointers.clear();
  pinchPrevDist = 0;
  state.nearbyId = null;
  state.hoverId = null;
  state.labelHoverId = null;
  ui.setNearby(null);
  ui.setHover(null);
  document.body.classList.add('is-page');
}
function openPageInternal(id) {
  if (!id || id === 'home') return false;
  if (!pages.open(id)) return false;
  activatePageMode(id);
  return true;
}
function openArticleInternal(id) {
  if (!id || !pages.openArticle(id)) return false;
  activatePageMode('article:' + id);
  return true;
}
function openRouteInternal(route) {
  if (!route || route === 'home') return false;
  if (route.startsWith('article:')) return openArticleInternal(route.slice(8));
  return openPageInternal(route);
}
function showPage(route, { push = true } = {}) {
  if (!route || route === 'home') return false;
  const ok = openRouteInternal(route);
  if (ok && push) setUrlForPage(route, false);
  return ok;
}
function closePage(pushHistory = true) {
  pages.close();
  const wasPage = state.mode === 'page' || !!state.pageId;
  state.pageId = null;
  state.currentRoute = null;
  if (wasPage) {
    exitOverlayPerf();
    state.mode = 'play';
    state.keys.clear();
    state.hoverId = null;
    state.labelHoverId = null;
    document.body.classList.remove('is-page');
    if (pushHistory) setUrlForPage('home', true);
    updateNearby();
  }
}
function syncFromLocation() {
  const route = parseRoute(location.hash);
  if (route === null || route === 'home') {
    if (state.mode === 'page') closePage(false);
    return;
  }
  // 未知的文章 id：回退到文章列表
  if (route.startsWith('article:') && !pages.hasArticle(route.slice(8))) {
    if (!state.started) { state.pendingRoute = null; return; }
    if (state.mode === 'teleport') return;
    if (ui.menuOpen) ui.closeMenu();
    if (openPageInternal('articles')) setUrlForPage('articles', true);
    return;
  }
  if (!state.started) { state.pendingRoute = route; return; }
  if (state.mode === 'page') {
    if (state.currentRoute !== route) openRouteInternal(route);
    return;
  }
  if (state.mode === 'teleport') return;
  if (ui.menuOpen) ui.closeMenu();
  openRouteInternal(route);
}
function finishInternalTeleport(mod, route) {
  ui.hideTeleport();
  state.teleport = null;
  state.mode = 'play';
  if (route === 'home') {
    if (location.hash) setUrlForPage('home', true);
    ui.toast('已抵达 起始之镇 · 第 1 层', 'gold');
    ui.pushLog('传送完成，欢迎回到起始之镇。', 'gold');
    return;
  }
  ui.toast(`已抵达 · ${mod.title}`, 'gold');
  showPage(route, { push: true });
}

// ============================================================
//  Start sequence
// ============================================================
function startSequence() {
  if (state.mode !== 'title') return;
  sfx.init();
  sfx.resume();
  sfx.start();
  state.mode = 'loading';
  state.loadT = 0;
  ui.setStartLoading(true);
  ui.setStartProgress(0, '正在初始化 NERvGear…', 0);
}

function finishStart() {
  state.started = true;
  markVisited();
  state.mode = 'play';
  state.flight = {
    t: 0, dur: 2.5,
    fromPos: camera.position.clone(),
    fromLook: state.camRig.look.clone(),
  };
  ui.hideStart();
  ui.showHud();
  sfx.arrive();
  // 支持直接通过 #/articles 等地址进入二级页面
  const route = parseRoute(location.hash);
  const startRoute = route && route !== 'home' ? route : (state.pendingRoute && state.pendingRoute !== 'home' ? state.pendingRoute : null);
  if (startRoute) {
    state.pendingRoute = null;
    setTimeout(() => {
      if (state.started && state.mode === 'play' && !state.teleport) openRouteInternal(startRoute);
    }, 650);
  }
  setTimeout(() => {
    ui.pushLog('欢迎回到 <b style="color:#9ff2ff">起始之镇</b>，黑衣剑士。', '');
    ui.pushLog('靠近建筑按 <b style="color:#ffe3a8">E</b> 交互，或点击铭牌自动寻路。', 'gold');
    ui.toast('欢迎回到 艾恩葛朗特 · 第 1 层', 'gold');
  }, 500);
}

// 首次访问后记住标记：之后刷新直接进入地图，不再展示 LINK START
function markVisited() {
  try { localStorage.setItem('aincrad:visited', '1'); } catch (e) { /* ignore */ }
}
function skipStartScreen() {
  state.started = true;
  state.mode = 'play';
  state.flight = null;
  state.camRig.init = false;
  ui.hideStartImmediate();
  ui.showHud();
  sfx.init();
  const route = parseRoute(location.hash);
  const startRoute = route && route !== 'home' ? route : null;
  if (startRoute) {
    setTimeout(() => {
      if (state.started && state.mode === 'play' && !state.teleport) openRouteInternal(startRoute);
    }, 200);
  }
}

const LOAD_STEPS = [
  [0, '正在初始化 NERvGear…', 0],
  [18, '校准视觉与五感…', 1],
  [42, '载入浮空城 · 艾恩葛朗特…', 2],
  [68, '构筑起始之镇 · 第 1 层…', 2],
  [90, '连接六座传送建筑…', 3],
  [100, 'LINK START — 连接完成', 3],
];
function updateLoading(dt) {
  state.loadT += dt;
  const dur = 0.8;
  const k = clamp(state.loadT / dur, 0, 1);
  const eased = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  const pct = Math.round(eased * 100);
  let step = LOAD_STEPS[0];
  for (const s of LOAD_STEPS) if (pct >= s[0]) step = s;
  ui.setStartProgress(pct, step[1], step[2]);
  if (state.loadT >= dur) finishStart();
}

// ============================================================
//  Interaction & teleport
// ============================================================
function triggerInteract(inter) {
  if (!inter || state.mode !== 'play') return;
  ui.blurSearch();
  const mod = inter.mod;
  state.mode = 'teleport';
  state.targetPos = null;
  state.autoInteractId = null;
  state.autoDeflect = null;
  state.teleport = { mod, t: 0, done: false };
  const p = state.player;
  p.vx = 0; p.vz = 0; p.speed = 0; p.moving = false;
  p.yaw = inter.faceYaw;
  ui.setNearby(null);
  state.nearbyId = null;
  ui.setHover(null);
  ui.showTeleport(mod);
  sfx.teleport();
  ui.pushLog(`启动传送水晶 → ${mod.title} · ${mod.building}`, 'gold');
}

function closeTeleport() {
  if (!state.teleport) return;
  ui.hideTeleport();
  state.teleport = null;
  state.mode = 'play';
  state.keys.clear();
  sfx.close();
  ui.pushLog('传送已中断，留在起始之镇。', 'warn');
}

const TP_STATUS = [
  [0.0, '建立精神链接中…'],
  [0.24, '解析传送坐标…'],
  [0.5, '展开传送水晶…'],
  [0.76, '稳定空间航路…'],
  [0.94, '即将抵达目的地…'],
];
function updateTeleport(dt) {
  const tp = state.teleport;
  if (!tp) return;
  tp.t += dt;
  const k = clamp(tp.t / 0.8, 0, 1);
  const eased = 1 - Math.pow(1 - k, 2.2);
  if (!tp.done) {
    let st = TP_STATUS[0][1];
    for (const s of TP_STATUS) if (eased >= s[0]) st = s[1];
    ui.setTeleportProgress(eased, st);
    // face the building during teleport
    const inter = interByMod[tp.mod.id];
    if (inter) state.player.yaw = dampAngle(state.player.yaw, inter.faceYaw, 5, dt);
    if (k >= 1) {
      tp.done = true;
      const nav = normalizeLink(LINKS[tp.mod.id]);
      if (nav.type !== 'none') {
        ui.setTeleportLinked(tp.mod);
        sfx.arrive();
        if (nav.type === 'external') {
          setTimeout(() => { window.location.href = nav.href; }, 650);
        } else {
          const route = nav.route || 'home';
          setTimeout(() => { if (state.teleport === tp) finishInternalTeleport(tp.mod, route); }, 620);
        }
      } else {
        ui.setTeleportUnlinked(tp.mod);
        sfx.unlinked();
        ui.pushLog(`「${tp.mod.title}」传送门尚未配置链接。`, 'warn');
      }
    }
  }
}

// ============================================================
//  Player update
// ============================================================
function updatePlayer(dt) {
  const p = state.player;
  let ix = 0, iz = 0;
  if (state.mode === 'play') {
    const k = state.keys;
    if (k.has('KeyW') || k.has('ArrowUp')) iz -= 1;
    if (k.has('KeyS') || k.has('ArrowDown')) iz += 1;
    if (k.has('KeyA') || k.has('ArrowLeft')) ix -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) ix += 1;
  }
  const hasKeys = ix !== 0 || iz !== 0;
  let want = false, dirX = 0, dirZ = 0;
  let toTX = 0, toTZ = 0;

  if (hasKeys) {
    state.targetPos = null; state.autoInteractId = null; state.autoDeflect = null;
    // 按键方向相对当前镜头朝向：W 永远朝屏幕前方走，A/D 左右横移
    const yaw = state.camOrbit.yaw;
    const fwd = -iz;
    const mx = Math.cos(yaw) * ix - Math.sin(yaw) * fwd;
    const mz = -Math.sin(yaw) * ix - Math.cos(yaw) * fwd;
    const len = Math.hypot(mx, mz) || 1;
    dirX = mx / len; dirZ = mz / len; want = true;
  } else if (state.targetPos && state.mode === 'play') {
    toTX = state.targetPos.x - p.x; toTZ = state.targetPos.z - p.z;
    const dist = Math.hypot(toTX, toTZ);
    if (dist > 0.16) {
      dirX = toTX / dist; dirZ = toTZ / dist; want = true;
    } else {
      state.targetPos = null; state.destFx = 0;
    }
  }
  // auto deflect around obstacles while auto-walking
  if (want && state.autoDeflect) {
    state.autoDeflect.time -= dt;
    if (state.autoDeflect.time <= 0) state.autoDeflect = null;
    else {
      const tdx = state.autoDeflect.dx, tdz = state.autoDeflect.dz;
      const bx = dirX * 0.35 + tdx * 0.9, bz = dirZ * 0.35 + tdz * 0.9;
      const bl = Math.hypot(bx, bz) || 1;
      dirX = bx / bl; dirZ = bz / bl;
    }
  }
  const sprint = state.keys.has('ShiftLeft') || state.keys.has('ShiftRight');
  const maxSpeed = sprint ? 8.4 : 5.9;
  const tvx = want ? dirX * maxSpeed : 0, tvz = want ? dirZ * maxSpeed : 0;
  p.vx = damp(p.vx, tvx, want ? 11 : 15, dt);
  p.vz = damp(p.vz, tvz, want ? 11 : 15, dt);
  let sp = Math.hypot(p.vx, p.vz);
  if (!want && sp < 0.05) { p.vx = 0; p.vz = 0; sp = 0; }

  if (sp > 0.4) {
    const targetYaw = Math.atan2(p.vx, p.vz);
    const diff = angleDelta(p.yaw, targetYaw);
    p.yaw = dampAngle(p.yaw, targetYaw, 12, dt);
    p.turning = damp(p.turning, clamp(diff * 2.0, -1.3, 1.3), 7, dt);
  } else {
    p.turning = damp(p.turning, 0, 7, dt);
  }

  // integrate with substeps for thin colliders
  const steps = sp * dt > 0.26 ? 2 : 1;
  let hit = null;
  for (let s = 0; s < steps; s++) {
    const pos = { x: p.x + (p.vx * dt) / steps, z: p.z + (p.vz * dt) / steps };
    const h = resolveColliders(pos);
    p.x = pos.x; p.z = pos.z;
    if (h) hit = h;
  }
  if (hit && hit.c) {
    const vn = p.vx * hit.nx + p.vz * hit.nz;
    if (vn < 0) { p.vx -= vn * hit.nx; p.vz -= vn * hit.nz; }
    // if auto-walking head-on into a round obstacle, set a tangential deflection
    if (state.targetPos && !hasKeys) {
      const tl = Math.hypot(toTX, toTZ) || 1;
      const tx = toTX / tl, tz = toTZ / tl;
      const headOn = -(tx * hit.nx + tz * hit.nz);
      if (headOn > 0.72) {
        const t1x = -hit.nz, t1z = hit.nx;
        const t2x = hit.nz, t2z = -hit.nx;
        const d1 = t1x * tx + t1z * tz, d2 = t2x * tx + t2z * tz;
        const use1 = d1 > d2;
        state.autoDeflect = { dx: use1 ? t1x : t2x, dz: use1 ? t1z : t2z, time: 0.5 };
      }
    }
  }
  p.speed = Math.hypot(p.vx, p.vz);
  p.moving = p.speed > 0.35;

  hero.root.position.set(p.x, 0, p.z);
  hero.root.rotation.y = p.yaw;
  hero.update(dt, state.time, { speed: p.speed, moving: p.moving, turning: p.turning });

  // arrive at auto-walk destination
  if (state.autoInteractId && state.mode === 'play') {
    const inter = interByMod[state.autoInteractId];
    if (inter) {
      const d = Math.hypot(p.x - inter.entryPos.x, p.z - inter.entryPos.z);
      if (d < 2.9) {
        state.autoInteractId = null;
        state.targetPos = null;
        triggerInteract(inter);
      }
    }
  }
}

function updateNearby() {
  if (state.mode !== 'play') return;
  const p = state.player;
  let best = null, bestD = Infinity;
  for (const it of world.interactables) {
    const d = Math.hypot(p.x - it.entryPos.x, p.z - it.entryPos.z);
    if (d < it.promptRadius + 0.15 && d < bestD) { bestD = d; best = it; }
  }
  const id = best ? best.id : null;
  if (id !== state.nearbyId) {
    state.nearbyId = id;
    ui.setNearby(best);
    if (best) {
      ui.setMapHint(`${best.mod.title} · ${best.mod.building} — 按 E ${best.mod.verb}`);
      sfx.hover();
    }
  }
  // zone tracking
  const zn = zoneName(p.x, p.z);
  if (zn !== state.zone) {
    state.zone = zn;
    if (!best) ui.setMapHint(zn);
    if (state.started && !best) ui.pushLog(`进入 · ${zn}`, '');
  }
}

// ============================================================
//  Camera
// ============================================================
function titleCamera(t) {
  const px = 11.5 + Math.sin(t * 0.06) * 3.2;
  const py = 15.2 + Math.sin(t * 0.11) * 0.6;
  const pz = 42.5 + Math.cos(t * 0.045) * 1.6;
  camera.position.set(px, py, pz);
  state.camRig.look.set(-3.4 + Math.sin(t * 0.05) * 0.6, 5.0, -5.0);
  camera.lookAt(state.camRig.look);
}

function gameplayCamDesired(outPos, outLook) {
  const p = state.player;
  const orbit = state.camOrbit;
  const dist = CAM_DEF.dist * state.camZoom;
  const horiz = Math.cos(orbit.pitch) * dist;
  const vert = Math.sin(orbit.pitch) * dist;
  const lx = p.x, ly = CAM_DEF.pivotY, lz = p.z + CAM_DEF.lookZ;
  outLook.set(lx, ly, lz);
  outPos.set(lx + Math.sin(orbit.yaw) * horiz, ly + vert, lz + Math.cos(orbit.yaw) * horiz);
}

function zoomBy(factor) {
  if (state.mode !== 'play') return;
  state.camZoomTarget = clamp(state.camZoomTarget * factor, CAM_ZOOM_MIN, CAM_ZOOM_MAX);
}

function resetCameraView() {
  if (state.mode !== 'play') return false;
  const orbit = state.camOrbit;
  orbit.yawT = 0;
  orbit.pitchT = CAM_DEF.pitch;
  state.camZoomTarget = 1;
  return true;
}

function updateCamera(dt) {
  if (state.debugCam) return;
  if (state.mode === 'title' || state.mode === 'loading') {
    titleCamera(state.titleT);
    return;
  }
  const orbit = state.camOrbit;
  state.camZoom = damp(state.camZoom, state.camZoomTarget, 7, dt);
  orbit.yaw = dampAngle(orbit.yaw, orbit.yawT, 14, dt);
  orbit.pitch = damp(orbit.pitch, orbit.pitchT, 14, dt);
  gameplayCamDesired(tmpV, tmpV2);
  if (state.flight) {
    const f = state.flight;
    f.t += dt;
    const k = clamp(f.t / f.dur, 0, 1);
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    camera.position.lerpVectors(f.fromPos, tmpV, e);
    state.camRig.look.lerpVectors(f.fromLook, tmpV2, e);
    state.camRig.pos.copy(camera.position);
    camera.lookAt(state.camRig.look);
    if (k >= 1) { state.flight = null; state.camRig.init = true; }
    return;
  }
  if (!state.camRig.init) { state.camRig.pos.copy(camera.position); state.camRig.init = true; }
  state.camRig.pos.x = damp(state.camRig.pos.x, tmpV.x, 4.2, dt);
  state.camRig.pos.y = damp(state.camRig.pos.y, tmpV.y, 4.2, dt);
  state.camRig.pos.z = damp(state.camRig.pos.z, tmpV.z, 4.2, dt);
  state.camRig.look.x = damp(state.camRig.look.x, tmpV2.x, 5.5, dt);
  state.camRig.look.y = damp(state.camRig.look.y, tmpV2.y, 5.5, dt);
  state.camRig.look.z = damp(state.camRig.look.z, tmpV2.z, 5.5, dt);
  camera.position.copy(state.camRig.pos);
  camera.lookAt(state.camRig.look);
}

// ============================================================
//  Labels / compass / minimap
// ============================================================
const labelAnchor = new THREE.Vector3();
function updateLabels() {
  const w = window.innerWidth, h = window.innerHeight;
  const p = state.player;
  for (const inter of world.interactables) {
    labelAnchor.copy(inter.labelPos);
    labelAnchor.project(camera);
    const sx = (labelAnchor.x * 0.5 + 0.5) * w;
    const sy = (-labelAnchor.y * 0.5 + 0.5) * h;
    const inView = labelAnchor.z < 1 && sx > -10 && sx < w + 10 && sy > 14 && sy < h + 20;
    const small = w < 600;
    // avoid the fixed HUD zones (status, area title, minimap) on wider screens; on phones plates are clamped below the HUD
    const inHud = !small && ((sx < 428 && sy < 206 && w > 900) || (Math.abs(sx - w / 2) < 248 && sy < 94) || (sx > w - 248 && sy < 230));
    const visible = state.started && inView && !inHud;
    // keep the plate fully on-screen even when the building is near an edge
    let cx = clamp(sx, small ? 86 : 104, w - (small ? 86 : 104));
    const cy = clamp(sy, small ? 190 : 104, h - (small ? 150 : 98));
    // plates with a high anchor (near the top HUD) stay clear of the minimap column
    if (!small && cy < 240 && cx > w - 358) cx = w - 358;
    const d = Math.hypot(p.x - inter.entryPos.x, p.z - inter.entryPos.z);
    ui.updateLabel(inter.id, cx, cy, visible, inter.id === state.nearbyId || inter.id === state.hoverId, d > 27);
  }
}

function updateCompass() {
  // 指南针反映镜头朝向：默认 yaw=0 面向北（N），向右拖动旋转视角时顺时针增加
  const heading = (-state.camOrbit.yaw * 180) / Math.PI;
  ui.updateCompass(heading);
}

// ============================================================
//  Input
// ============================================================
const cursorEl = document.getElementById('cursor');
function updateCursorPosition(x, y) {
  cursorEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;
}
window.addEventListener('pointermove', (e) => {
  state.pointer.x = e.clientX; state.pointer.y = e.clientY;
  state.pointer.ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  updateCursorPosition(e.clientX, e.clientY);
  cursorEl.classList.add('is-on');
  const domHover = !!(e.target && e.target.closest && e.target.closest('button, [data-action], .world-label, #minimap, .menu-card, .tp-back-btn'));
  state.domHover = domHover;
  state.hoverPickPending = true;
  if (state.pointer.down && (Math.abs(e.clientX - state.pointer.downX) > 6 || Math.abs(e.clientY - state.pointer.downY) > 6)) state.pointer.moved = true;

  // 触屏双指捏合缩放
  if (e.pointerType === 'touch' && camPointers.has(e.pointerId)) {
    camPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (camPointers.size >= 2) {
      const pts = [...camPointers.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchPrevDist > 0 && d > 0) zoomBy(pinchPrevDist / d);
      pinchPrevDist = d;
      state.pointer.moved = true;
      return;
    }
  }
  // 鼠标 / 单指按住拖动：环绕主角旋转镜头（左右转向、上下调整俯仰）
  const drag = state.camDrag;
  if (drag && drag.id === e.pointerId) {
    const dx = e.clientX - drag.lastX;
    const dy = e.clientY - drag.lastY;
    drag.lastX = e.clientX; drag.lastY = e.clientY;
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 4) return;
      drag.moved = true;
    }
    const orbit = state.camOrbit;
    orbit.yawT -= dx * CAM_DRAG_YAW;
    orbit.pitchT = clamp(orbit.pitchT + dy * CAM_DRAG_PITCH, CAM_PITCH_MIN, CAM_PITCH_MAX);
    state.pointer.moved = true;
  }
});
window.addEventListener('pointerdown', (e) => {
  const onCanvas = e.target === canvas && state.mode === 'play';
  if (e.pointerType === 'touch' && onCanvas) {
    camPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (camPointers.size === 1) {
      state.pointer.down = true; state.pointer.moved = false;
      state.pointer.downX = e.clientX; state.pointer.downY = e.clientY;
      state.camDrag = { id: e.pointerId, lastX: e.clientX, lastY: e.clientY, startX: e.clientX, startY: e.clientY, moved: false };
    } else if (camPointers.size === 2) {
      const pts = [...camPointers.values()];
      pinchPrevDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      state.pointer.moved = true;
      state.camDrag = null;
    }
    sfx.resume();
    return;
  }
  if (e.button === 0) {
    state.pointer.down = true; state.pointer.moved = false;
    state.pointer.downX = e.clientX; state.pointer.downY = e.clientY;
    cursorEl.classList.add('is-down');
  }
  if (onCanvas && (e.button === 0 || e.button === 2)) {
    state.camDrag = { id: e.pointerId, lastX: e.clientX, lastY: e.clientY, startX: e.clientX, startY: e.clientY, moved: false };
    cursorEl.classList.add('is-down');
  }
  sfx.resume();
});
window.addEventListener('pointerup', (e) => {
  cursorEl.classList.remove('is-down');
  if (state.camDrag && state.camDrag.id === e.pointerId) {
    if (state.camDrag.moved) state.pointer.moved = true;
    state.camDrag = null;
  }
  if (e.pointerType === 'touch' && camPointers.has(e.pointerId)) {
    camPointers.delete(e.pointerId);
    pinchPrevDist = 0;
    if (camPointers.size === 0) {
      state.camDrag = null;
    } else if (camPointers.size === 1) {
      const [rid, rp] = camPointers.entries().next().value;
      state.camDrag = { id: rid, lastX: rp.x, lastY: rp.y, startX: rp.x, startY: rp.y, moved: true };
    }
  }
  if (e.button !== 0 || !state.pointer.down) return;
  state.pointer.down = false;
  if (e.target !== canvas || state.pointer.moved) return;
  if (state.mode !== 'play') return;
  const ndc = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  const id = pickModule(ndc);
  if (id) { focusModule(id); return; }
  const gp = groundPoint(ndc);
  if (gp) {
    const r = Math.hypot(gp.x, gp.z);
    if (r < 28.2) setMoveTarget(gp.x, gp.z);
  }
});
window.addEventListener('pointercancel', (e) => {
  if (e.pointerType === 'touch') camPointers.delete(e.pointerId);
  if (state.camDrag && state.camDrag.id === e.pointerId) state.camDrag = null;
  if (camPointers.size === 0) pinchPrevDist = 0;
  state.pointer.down = false;
  cursorEl.classList.remove('is-down');
});
document.addEventListener('pointerleave', () => { cursorEl.classList.remove('is-on'); });
window.addEventListener('pointerenter', () => { cursorEl.classList.add('is-on'); });
window.addEventListener('contextmenu', (e) => { if (e.target === canvas) e.preventDefault(); });
window.addEventListener('wheel', (e) => {
  if (state.mode !== 'play') return;
  if (e.target && e.target.closest && e.target.closest('#hudLog')) return;
  e.preventDefault();
  const unit = e.deltaMode === 1 ? 33 : (e.deltaMode === 2 ? 600 : 1);
  const dy = clamp(e.deltaY * unit, -300, 300);
  zoomBy(Math.exp(dy * 0.0009));
}, { passive: false });

window.addEventListener('keydown', (e) => {
  const code = e.code;
  // 搜索框聚焦时，键盘输入全部交给输入框，不触发角色移动与游戏快捷键
  const active = document.activeElement;
  if (active === document.getElementById('searchInput')) return;
  // 音量滑条聚焦时保留方向键的原生调节行为
  if (active && active.tagName === 'INPUT' && active.type === 'range') {
    if (code === 'Escape' && ui.menuOpen) ui.closeMenu();
    return;
  }
  if (state.mode === 'page') {
    if (code === 'Escape') { e.preventDefault(); closePage(); }
    return;
  }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(code)) e.preventDefault();
  if (e.repeat) return;
  if (state.mode === 'title') {
    if (code === 'Enter' || code === 'Space') startSequence();
    return;
  }
  if (state.mode === 'loading') return;
  if (code === 'Escape') {
    if (state.teleport) {
      const nav = normalizeLink(LINKS[state.teleport.mod.id]);
      if (state.teleport.done && nav.type === 'none') closeTeleport();
    } else if (ui.menuOpen) {
      ui.closeMenu();
    }
    return;
  }
  if (code === 'KeyM' || code === 'Tab') {
    if (state.teleport) return;
    if (ui.menuOpen) ui.closeMenu(); else if (state.mode === 'play') ui.openMenu();
    return;
  }
  if (state.mode !== 'play') return;
  if (code === 'Enter' || code === 'NumpadEnter') {
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      state.keys.clear();
      state.targetPos = null;
      state.autoInteractId = null;
      ui.focusSearch();
    }
    return;
  }
  if (code === 'KeyE' || code === 'Space') {
    const inter = state.nearbyId ? interById[state.nearbyId] : null;
    if (inter) triggerInteract(inter);
    return;
  }
  if (!e.ctrlKey && !e.metaKey) {
    if (code === 'KeyR') { if (resetCameraView()) ui.toast('视角已重置'); return; }
    if (code === 'Equal' || code === 'NumpadAdd') { zoomBy(0.84); return; }
    if (code === 'Minus' || code === 'NumpadSubtract') { zoomBy(1.19); return; }
  }
  state.keys.add(code);
});
window.addEventListener('keyup', (e) => {
  state.keys.delete(e.code);
});
window.addEventListener('blur', () => {
  state.keys.clear();
  state.camDrag = null;
  camPointers.clear();
  pinchPrevDist = 0;
  cursorEl.classList.remove('is-down');
});

function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().then(() => ui.toast('已进入全屏模式')).catch(() => ui.toast('浏览器阻止了全屏请求', 'warn'));
    else document.exitFullscreen();
  } catch (e) { ui.toast('当前环境不支持全屏', 'warn'); }
}

// hover picking (throttled)
function updateHover(dt) {
  if (!state.started) { return; }
  state.hoverPickTimer -= dt;
  if (state.mode === 'play' && state.hoverPickPending && state.hoverPickTimer <= 0) {
    state.hoverPickPending = false;
    state.hoverPickTimer = 0.09;
    let id = null;
    if (state.pointer.x > 0 && state.pointer.y > 0) id = pickModule(state.pointer.ndc);
    const combined = id || state.labelHoverId;
    if (combined !== state.hoverId) {
      state.hoverId = combined;
      ui.setHover(combined);
    }
  } else if (state.mode !== 'play') {
    if (state.hoverId) { state.hoverId = null; ui.setHover(null); }
  }
  // label hover also counts for 3D marker highlight
  const hl = state.hoverId || state.labelHoverId;
  if (hl !== state._markerHover) {
    state._markerHover = hl;
  }
  cursorEl.classList.toggle('is-hover', state.domHover || (state.mode === 'play' && !!(state.hoverId || state.labelHoverId)));
}

// ============================================================
//  Resize
// ============================================================
function updateParticleScale() {
  const h = renderer.domElement.height;
  world.particles.setScale(h / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)));
}
function applyRenderSize() {
  const w = window.innerWidth, h = window.innerHeight;
  const pr = currentPR();
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h);
  composer.setPixelRatio(pr);
  composer.setSize(w, h);
  bloomPass.setSize(w * pr * QUALITY.bloomScale, h * pr * QUALITY.bloomScale);
  updateParticleScale();
}
let resizePending = false;
window.addEventListener('resize', () => {
  if (resizePending) return;
  resizePending = true;
  requestAnimationFrame(() => {
    resizePending = false;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    applyRenderSize();
  });
});
updateParticleScale();

// ---------------- 运行期自适应分辨率 ----------------
// 每 ~1.5 秒统计一次实际帧间隔：低于 ~38fps 逐级降低渲染像素比（最低 0.62x），
// 先关闭泛光再降分辨率；持续高帧率（>69fps）时再逐步恢复。避免在繁忙设备上卡顿。
const PERF = { frames: 0, time: 0, cooldown: 0, fastStreak: 0 };
function updateAdaptiveQuality(rawDt) {
  if (!QUALITY.adaptive) return;
  // >1s gaps are usually tab switches / stalls, not sustained frame time
  if (state.mode !== 'play' || document.hidden || rawDt > 1.0) {
    PERF.frames = 0; PERF.time = 0;
    return;
  }
  if (PERF.cooldown > 0) {
    PERF.cooldown -= rawDt;
    PERF.frames = 0; PERF.time = 0;
    return;
  }
  PERF.frames++; PERF.time += Math.min(rawDt, 0.25);
  if (PERF.frames < 60) return;
  const avg = PERF.time / PERF.frames;
  PERF.frames = 0; PERF.time = 0;
  if (avg > 0.027) {
    PERF.fastStreak = 0;
    if (QUALITY.dprScale > 0.62) {
      QUALITY.dprScale = Math.max(0.62, QUALITY.dprScale * 0.86);
      PERF.cooldown = 2.2;
      applyRenderSize();
    } else if (bloomPass.enabled) {
      bloomPass.enabled = false;
      PERF.cooldown = 2.5;
    }
  } else if (avg < 0.0145 && QUALITY.dprScale < 1) {
    PERF.fastStreak++;
    if (PERF.fastStreak >= 3) {
      QUALITY.dprScale = Math.min(1, QUALITY.dprScale + 0.07);
      PERF.cooldown = 4;
      PERF.fastStreak = 0;
      applyRenderSize();
    }
  } else {
    PERF.fastStreak = 0;
  }
}

// ============================================================
//  Main loop
// ============================================================
const clock = new THREE.Clock();
let mapFrame = 0;
let renderFrame = 0;

function tick() {
  requestAnimationFrame(tick);
  const rawDt = clock.getDelta();
  const dt = Math.min(rawDt, 0.05);
  updateAdaptiveQuality(rawDt);
  state.time += dt;
  if (state.mode === 'title' || state.mode === 'loading') state.titleT += dt;

  if (state.mode === 'loading') updateLoading(dt);
  if (state.mode === 'teleport') updateTeleport(dt);

  // 主菜单 / 二级 / 三级页面：背景地图仍实时更新，但跳过角色/悬停/标签/小地图、阴影更新，并以半帧率渲染
  if (state.mode === 'page' || state.mode === 'menu') {
    updateCamera(dt);
    world.update(state.time, dt, camera, null, null);
    pageRenderSkip ^= 1;
    if (pageRenderSkip === 0) composer.render();
    return;
  }

  updatePlayer(dt);
  updateNearby();
  updateHover(dt);
  updateCamera(dt);

  // destination ring fx
  if (state.destFx > 0) {
    state.destFx = Math.max(0, state.destFx - dt * 1.5);
    const k = 1 - state.destFx;
    const sc = 1 + k * 0.9;
    destRing.scale.set(sc, sc, 1);
    destRing.material.opacity = state.destFx * 0.85;
  }

  // world animations
  world.update(state.time, dt, camera, state.nearbyId, state.hoverId || state.labelHoverId);

  // ui updates
  updateLabels();
  updateCompass();
  if (state.started) {
    ui.updateCoords(state.player.x, state.player.z);
    mapFrame++;
    if (state.mode !== 'page' && mapFrame % 3 === 0) {
      ui.drawMinimap({ x: state.player.x, z: state.player.z, yaw: state.player.yaw, nearbyId: state.nearbyId, hoverId: state.hoverId || state.labelHoverId, t: state.time });
    }
  }

  // 阴影贴图按间隔刷新（约 30Hz；低配每 3 帧），其余帧复用上一帧阴影
  renderFrame++;
  if (renderFrame === 1 || renderFrame % QUALITY.shadowInterval === 0) renderer.shadowMap.needsUpdate = true;
  const __r0 = performance.now();
  composer.render();
  if (!__TIMING__.firstFrameMs) __TIMING__.firstFrameMs = Math.round(performance.now() - __r0);
}

window.addEventListener('popstate', () => syncFromLocation());
window.addEventListener('hashchange', () => syncFromLocation());

// kick off
if (document.documentElement.classList.contains('skip-start')) skipStartScreen();
requestAnimationFrame(tick);
window.__AINCRAD_READY__ = true;
window.__AINCRAD__ = { state, world, ui, pages, playlist, hero, camera, renderer, scene, composer, bloomPass, LINKS, triggerInteract, focusModule, closeTeleport, showPage, openArticleInternal, closePage, syncFromLocation, interByMod, quality: QUALITY, applyRenderSize, timing: __TIMING__ };
