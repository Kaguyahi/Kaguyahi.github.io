// Link Start 开场动画（复刻自 blog.nagi.fun 的 LinkStartScene）
// 视觉与时序参考原站：黑底文字序列（Nerve Gear Online / Loading... / Calibrating... / Link Start!）
// → 3D 彩色方块隧道（Three.js InstancedMesh + Fog）→ 白色淡出 → 进入主界面。
// 触发位置：1) 首次访问本站时自动播放；2) 由 2D 切换到 3D 时播放。
// 右下角提供「跳过开场」按钮，点击立即结束；无 WebGL 或系统开启「减少动态效果」时自动跳过。
import * as THREE from '../vendor/three.min.js?v=5d84644b';
import { sound } from './sound.js?v=5d84644b';
import { hasWebGL, prefersReducedMotion } from './utils.js?v=5d84644b';

const CAPTIONS = ['Nerve Gear Online', 'Loading...', 'Calibrating...', 'Link Start!'];

// 时间轴（秒），对应原站 GSAP 时间轴：boot 0 → calibrate 1.04 → linkstart 1.56 → tunnel 2.2 → whiteout 5.85
const T = {
	capEach: 0.52,
	capFade: 0.4,
	linkStart: 1.56,
	tunnel: 2.2,
	whiteout: 5.85,
	tunnelTravel: 4
};

// 隧道方块配色（与原站一致）
const PALETTE = [0x00ffff, 0xffff00, 0xff00ff, 0x00ff00, 0xff0000, 0x999999, 0x333333];

function easeOut(t) {
	return 1 - Math.pow(1 - t, 3);
}
function easeIn(t) {
	return t * t * t;
}

let activeInstance = null;

/**
 * 播放一次 Link Start 开场动画。
 * @param {{ force?: boolean }} [options]
 * @returns {Promise<void>} 动画结束（或被跳过）后 resolve
 */
export function playLinkStart({ force = false } = {}) {
	if (activeInstance) return activeInstance.promise;
	if (!force && (prefersReducedMotion() || !hasWebGL())) return Promise.resolve();

	const root = document.createElement('div');
	root.className = 'link-start-container';
	root.setAttribute('aria-hidden', 'true');
	root.innerHTML = `
		<div class="ls-canvas-wrapper"></div>
		<div class="ls-overlay-text"></div>
		<div class="ls-bloom-overlay"></div>
		<button class="ls-skip-button" type="button">跳过开场</button>`;
	document.body.appendChild(root);
	document.documentElement.classList.add('ls-lock');

	const canvasWrap = root.querySelector('.ls-canvas-wrapper');
	const overlay = root.querySelector('.ls-overlay-text');
	const bloom = root.querySelector('.ls-bloom-overlay');
	const skipBtn = root.querySelector('.ls-skip-button');

	const captions = CAPTIONS.map((text) => {
		const el = document.createElement('div');
		el.className = 'ls-caption' + (text === CAPTIONS[CAPTIONS.length - 1] ? ' ls-link-text' : '');
		el.textContent = text;
		overlay.appendChild(el);
		return el;
	});

	let finished = false;
	let audioStarted = false;
	let resolvePromise;
	const promise = new Promise((resolve) => {
		resolvePromise = resolve;
	});

	// ---------------- Three.js 隧道场景 ----------------
	let renderer = null;
	let scene = null;
	let camera = null;
	let tunnel = null;
	let raf = 0;
	let startTime = 0;
	let watchdogTimer = 0;

	function initThree() {
		try {
			renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, preserveDrawingBuffer: true });
			renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
			renderer.setSize(canvasWrap.clientWidth || window.innerWidth, canvasWrap.clientHeight || window.innerHeight);
			canvasWrap.appendChild(renderer.domElement);

			scene = new THREE.Scene();
			// 原站隧道背景与雾均为白色：远处方块淡入白色，近处方块保持鲜艳
			scene.background = new THREE.Color(0xffffff);
			scene.fog = new THREE.Fog(0xffffff, 20, 200);

			camera = new THREE.PerspectiveCamera(90, (canvasWrap.clientWidth || window.innerWidth) / (canvasWrap.clientHeight || window.innerHeight), 0.2, 500);
			camera.position.set(0, 0, 100);

			const boxGeo = new THREE.BoxGeometry(0.2, 0.2, 1);
			const material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 1 });

			// 沿深度方向分层生成随机方块（与原站一致：-100 到 -370，每 5 一层，每层 8~15 个）
			const layers = [];
			for (let depth = -100; depth >= -370; depth -= 5) {
				layers.push({ depth, num: Math.floor(8 + Math.random() * 8) });
			}
			const total = layers.reduce((sum, l) => sum + l.num, 0);
			tunnel = new THREE.InstancedMesh(boxGeo, material, total);

			const dummy = new THREE.Object3D();
			const color = new THREE.Color();
			let idx = 0;
			for (const layer of layers) {
				for (let r = 0; r < layer.num && idx < total; r++) {
					color.setHex(PALETTE[idx % PALETTE.length]);
					tunnel.setColorAt(idx, color);
					const angle = Math.random() * Math.PI * 2;
					const radius = 1 + 5 * Math.random();
					const z = layer.depth - 2 + 4 * Math.random();
					dummy.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, z);
					dummy.rotation.set(0, 0, 0);
					dummy.scale.set(1, 1, 5 + 15 * Math.random());
					dummy.updateMatrix();
					tunnel.setMatrixAt(idx, dummy.matrix);
					idx++;
				}
			}
			tunnel.instanceMatrix.needsUpdate = true;
			if (tunnel.instanceColor) tunnel.instanceColor.needsUpdate = true;
			scene.add(tunnel);
		} catch (err) {
			// WebGL 初始化失败：保留纯文字 + 白场动画
			renderer = null;
		}
	}

	function resize() {
		if (!renderer || !camera) return;
		const w = window.innerWidth;
		const h = window.innerHeight;
		renderer.setSize(w, h);
		camera.aspect = w / h;
		camera.updateProjectionMatrix();
	}
	window.addEventListener('resize', resize);

	function cleanup() {
		finished = true;
		cancelAnimationFrame(raf);
		clearTimeout(watchdogTimer);
		window.removeEventListener('resize', resize);
		skipBtn.removeEventListener('click', finish);
		document.removeEventListener('keydown', onKeydown);
		sound.stopIntroBGM();
		document.documentElement.classList.remove('ls-lock');
		root.remove();
		if (renderer) {
			try {
				renderer.dispose();
			} catch {}
		}
		activeInstance = null;
		resolvePromise?.();
	}

	function finish() {
		if (finished) return;
		cleanup();
	}

	skipBtn.addEventListener('click', finish);
	document.addEventListener('keydown', onKeydown);
	function onKeydown(e) {
		if (e.key === 'Escape') finish();
	}

	initThree();
	startTime = performance.now();

	// ---------------- 单一 rAF 循环：隧道渲染 + 文字/白场时间轴 ----------------
	function tick(now) {
		if (finished) return;
		raf = requestAnimationFrame(tick);
		const t = (now - startTime) / 1000;

		// 隧道相机推进与渲染：tunnel 阶段 4 秒内相机 z 从 100 推进到 -420，同时 fov 从 90 增到 102
		if (tunnel && camera && t >= T.tunnel) {
			const k = Math.min(1, (t - T.tunnel) / T.tunnelTravel);
			const z = 100 - 520 * k * k;
			camera.position.set(0, 0, z);
			camera.lookAt(0, 0, z - 100);
			camera.fov = 90 + k * 12;
			camera.updateProjectionMatrix();
		}
		if (renderer && scene && camera && t >= T.tunnel - 0.1) {
			renderer.render(scene, camera);
		}

		// 前 3 条 caption 依次出现与淡出
		captions.forEach((el, i) => {
			if (i === captions.length - 1) return;
			const begin = i * T.capEach;
			const show = begin + 0.32;
			const fade = begin + T.capFade;
			if (t < begin) {
				el.style.opacity = '0';
				el.style.visibility = 'hidden';
			} else if (t < show) {
				const k = easeOut((t - begin) / 0.32);
				el.style.visibility = 'visible';
				el.style.opacity = String(k);
				el.style.transform = `scale(${(1.2 - 0.2 * k).toFixed(3)}, ${(0.94 + 0.06 * k).toFixed(3)})`;
			} else if (t < fade) {
				el.style.visibility = 'visible';
				el.style.opacity = '1';
				el.style.transform = 'scale(1, 1)';
			} else if (t < fade + 0.15) {
				const k = (t - fade) / 0.15;
				el.style.opacity = String(1 - easeIn(k));
				el.style.transform = 'scale(1, 1)';
			} else {
				el.style.opacity = '0';
				el.style.visibility = 'hidden';
			}
		});

		// 最后一条「Link Start!」：在 linkstart 时刻以弹入方式出现，tunnel+0.3s 淡出
		// 同一时刻播放 linkstart 音效与 intro 开场 BGM（与原站一致）
		const last = captions[captions.length - 1];
		const linkAt = T.linkStart;
		if (!audioStarted && t >= linkAt) {
			audioStarted = true;
			sound.play('linkstart');
			sound.playIntroBGM();
		}
		if (t < linkAt) {
			last.style.opacity = '0';
			last.style.visibility = 'hidden';
		} else if (t < linkAt + 0.5) {
			const k = easeOut((t - linkAt) / 0.5);
			last.style.visibility = 'visible';
			last.style.opacity = String(Math.min(1, k * 1.4));
			last.style.transform = `scale(${(1.7 - 0.7 * k).toFixed(3)}, ${(1.4 - 0.4 * k).toFixed(3)})`;
		} else if (t < T.tunnel + 0.3) {
			last.style.visibility = 'visible';
			last.style.opacity = '1';
			last.style.transform = 'scale(1, 1)';
		} else if (t < T.tunnel + 0.65) {
			const k = easeIn((t - (T.tunnel + 0.3)) / 0.35);
			last.style.opacity = String(1 - k);
			last.style.transform = `scale(${1 + 0.08 * k})`;
		} else {
			last.style.opacity = '0';
			last.style.visibility = 'hidden';
		}

		// 隧道开始：canvas 淡入
		if (t >= T.tunnel) {
			canvasWrap.style.opacity = String(Math.min(1, (t - T.tunnel) / 0.6));
		} else {
			canvasWrap.style.opacity = '0';
		}

		// 白场淡出
		if (t >= T.whiteout) {
			const k = Math.min(1, (t - T.whiteout) / 0.5);
			bloom.style.visibility = 'visible';
			bloom.style.opacity = String(k);
		} else {
			bloom.style.visibility = 'hidden';
			bloom.style.opacity = '0';
		}

		if (t >= T.whiteout + 0.65) {
			finish();
		}
	}

	// 启动唯一的动画帧循环
	raf = requestAnimationFrame(tick);

	// 兜底：极端低帧率/卡死时最多 20 秒自动结束（正常约 6.5 秒）
	watchdogTimer = setTimeout(finish, 20000);

	activeInstance = { promise, finish };
	return promise;
}

/** 供外部（如 vr.js 的 2D→3D 切换）触发 Link Start */
export function triggerLinkStart() {
	return playLinkStart({ force: true });
}
