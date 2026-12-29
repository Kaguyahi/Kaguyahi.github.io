// Three.js 360° 全景天空：把等距柱状全景图贴到球体内侧，相机随 3D 视图拖拽转头。
// 时段按北京时间（Asia/Shanghai）在 dawn / day / dusk / night / deepnight 之间交叉淡入淡出。
// 全景与开场动画共用精简版 Three.js（vendor/three.min.js）
import * as THREE from '../vendor/three.min.js?v=5d84644b';
import { beijingHour } from './utils.js?v=5d84644b';

// 以本模块位置解析资源路径，首页与 articles/ 下页面都能正确加载
const asset = (name) => new URL(`../assets/vr/${name}?v=5d84644b`, import.meta.url).href;
const PANO = {
	dawn: asset('pano-dawn.webp'),
	day: asset('pano-day.webp'),
	dusk: asset('pano-dusk.webp'),
	night: asset('pano-night.webp'),
	deepnight: asset('pano-deepnight.webp')
};

// [小时, 起始, 结束]（北京时间）
const SCHEDULE = [
	[0, 'deepnight', 'deepnight'],
	[4, 'deepnight', 'dawn'],
	[5.5, 'dawn', 'dawn'],
	[6.5, 'dawn', 'day'],
	[8, 'day', 'day'],
	[16, 'day', 'dusk'],
	[18, 'dusk', 'dusk'],
	[19.5, 'dusk', 'night'],
	[21, 'night', 'night'],
	[22.5, 'night', 'deepnight']
];

function panoFor(hour) {
	let i = SCHEDULE.length - 1;
	while (i > 0 && hour < SCHEDULE[i][0]) i--;
	const [h, a, b] = SCHEDULE[i];
	if (a === b) return { a, b, mix: 0 };
	const next = SCHEDULE[i + 1]?.[0] ?? 24;
	return { a, b, mix: Math.max(0, Math.min(1, (hour - h) / (next - h))) };
}

/**
 * @param {HTMLCanvasElement} canvas
 * @returns {{ look: (yaw:number,pitch:number)=>void, resume: ()=>void, pause: ()=>void } | null}
 */
export function initPano(canvas) {
	if (!canvas) return null;

	let renderer;
	try {
		renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
	} catch {
		return null;
	}
	renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
	renderer.setClearColor(0xeef2f6, 1);

	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 2000);
	camera.rotation.order = 'YXZ';

	const geo = new THREE.SphereGeometry(500, 64, 40);
	const matA = new THREE.MeshBasicMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, opacity: 0 });
	const matB = new THREE.MeshBasicMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, opacity: 0 });
	const meshA = new THREE.Mesh(geo, matA);
	const meshB = new THREE.Mesh(geo, matB);
	meshA.renderOrder = 0;
	meshB.renderOrder = 1;
	scene.add(meshA, meshB);

	const loader = new THREE.TextureLoader();
	const cache = new Map();
	const loadTexture = (key) =>
		new Promise((resolve) => {
			const url = PANO[key];
			if (cache.has(url)) return resolve(cache.get(url));
			loader.load(
				url,
				(tex) => {
					tex.colorSpace = THREE.SRGBColorSpace;
					tex.wrapS = THREE.RepeatWrapping;
					cache.set(url, tex);
					resolve(tex);
				},
				undefined,
				() => resolve(null)
			);
		});

	let hour = beijingHour();
	let current = panoFor(hour);
	let loadedA = null;
	let loadedB = null;
	let fadeStart = 0;
	let yawRad = 0;
	let pitchRad = 0;
	let raf = 0;
	let paused = false;
	let timer = 0;

	function resize() {
		const w = window.innerWidth;
		const h = window.innerHeight;
		renderer.setSize(w, h, false);
		camera.aspect = w / h;
		camera.updateProjectionMatrix();
	}
	resize();
	window.addEventListener('resize', resize);

	async function applyPano() {
		const { a, b } = current;
		const [ta, tb] = await Promise.all([loadTexture(a), loadTexture(b)]);
		if (ta) {
			matA.map = ta;
			matA.needsUpdate = true;
			loadedA = a;
		}
		if (tb) {
			matB.map = tb;
			matB.needsUpdate = true;
			loadedB = b;
		}
	}
	applyPano();

	function startTimer() {
		if (timer) return;
		timer = setInterval(() => {
			hour = beijingHour();
			const next = panoFor(hour);
			if (next.a !== current.a || next.b !== current.b) {
				current = next;
				applyPano();
			} else {
				current = next;
			}
		}, 60_000);
	}
	function stopTimer() {
		if (!timer) return;
		clearInterval(timer);
		timer = 0;
	}

	function loop() {
		raf = requestAnimationFrame(loop);
		if (paused) return;
		const { a, b, mix } = current;
		if (loadedA && loadedB) {
			if (!fadeStart) fadeStart = performance.now();
			const fade = Math.min(1, (performance.now() - fadeStart) / 300);
			matA.opacity = (a === b ? 1 : 1 - mix) * fade;
			matB.opacity = (a === b ? 0 : mix) * fade;
		}
		camera.rotation.y = yawRad;
		camera.rotation.x = pitchRad;
		renderer.render(scene, camera);
	}
	loop();

	return {
		look(yaw, pitch) {
			yawRad = -(yaw * Math.PI) / 180;
			pitchRad = (pitch * Math.PI) / 180;
		},
		resume() {
			paused = false;
			cancelAnimationFrame(raf);
			resize();
			raf = requestAnimationFrame(loop);
			startTimer();
		},
		pause() {
			paused = true;
			cancelAnimationFrame(raf);
			raf = 0;
			stopTimer();
		}
	};
}
