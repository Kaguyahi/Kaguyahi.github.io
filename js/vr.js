// 共享的 2D / 3D（曲面 VR 投影）视图切换与交互
// 2D 页面经透视 + 侧列内折 + 全景天空投影为 3D 页面，支持拖拽转头与滚轮推拉。
import { initVRDrag } from './vr-drag.js?v=5d84644b';
import { hasWebGL } from './utils.js?v=5d84644b';

// Link Start 按需动态加载：仅在用户切到 3D 视图时下载并播放开场动画
function triggerLinkStartLazy() {
	import('./linkstart.js?v=5d84644b').then((m) => m.triggerLinkStart()).catch(() => {});
}

export function initVR({ stage, panoCanvas }) {
	if (!stage) return null;
	const buttons = [...document.querySelectorAll('.view-switch button')];
	const webgl = hasWebGL();
	const btn3d = buttons.find((b) => b.dataset.view === '3d');
	if (btn3d && !webgl) {
		btn3d.disabled = true;
		btn3d.title = '当前浏览器不支持 WebGL，无法使用 3D 视图';
	}
	let pano = null;
	let panoLoading = false;
	let currentView = null;
	let bound = false;
	let cleanup = null;
	const drag = initVRDrag({ stage });

	// 全景与 Three.js 仅在进入 3D 视图时按需动态加载，2D 访客不下载 vendor/three.min.js
	function loadPano() {
		if (pano || panoLoading) return;
		panoLoading = true;
		import('./pano.js?v=5d84644b')
			.then((m) => {
				panoLoading = false;
				if (pano) return;
				pano = m.initPano(panoCanvas);
				// 动态加载完成前用户可能已切回 2D：按当前视图决定运行或暂停
				if (currentView === '3d' && webgl) pano?.resume();
				else pano?.pause();
			})
			.catch(() => {
				panoLoading = false;
			});
	}

	// 初始视角与镜头缩放（不含正文字号缩放）
	const INIT = { yaw: 0, pitch: 0, dolly: 0 };
	// 全景初始朝向：只让背景全景对准浮空城堡（艾恩葛朗特），卡片位置与舞台视角保持不变
	const PANO0 = { yaw: 92, pitch: 9 };
	let yaw = INIT.yaw;
	let pitch = INIT.pitch;
	let targetYaw = INIT.yaw;
	let targetPitch = INIT.pitch;
	let dolly = INIT.dolly;
	let targetDolly = INIT.dolly;
	let resetting = false;

	function resetView() {
		targetYaw = INIT.yaw;
		targetPitch = INIT.pitch;
		targetDolly = INIT.dolly;
		resetting = true;
		drag?.reset();
	}

	function setView(view, { persist = false } = {}) {
		const is3d = view === '3d';
		currentView = view;
		document.body.classList.toggle('is-3d', is3d);
		for (const b of buttons) {
			const on = b.dataset.view === view;
			b.classList.toggle('active', on);
			b.setAttribute('aria-pressed', on ? 'true' : 'false');
		}
		if (is3d && webgl) {
			if (pano) pano.resume();
			else loadPano();
			bind();
			drag?.activate();
		} else {
			pano?.pause();
			unbind();
			drag?.deactivate();
			stage.style.transform = '';
		}
		if (persist) {
			try {
				localStorage.setItem('sao-view', view);
			} catch {}
		}
		// 通知其它组件（如 HP 血条）视图已切换，便于在 3D 显示时立即重绘
		window.dispatchEvent(new CustomEvent('sao:viewchange', { detail: { view } }));
	}

	function bind() {
		if (bound) return;
		bound = true;
		yaw = INIT.yaw;
		pitch = INIT.pitch;
		targetYaw = INIT.yaw;
		targetPitch = INIT.pitch;
		dolly = INIT.dolly;
		targetDolly = INIT.dolly;
		resetting = false;

		let dragging = false;
		let startX = 0;
		let startY = 0;
		let startYaw = 0;
		let startPitch = 0;

		const onPointerDown = (e) => {
			if (e.button !== 0 && e.pointerType === 'mouse') return;
			const t = e.target;
			if (t.closest('a, button, .sao-window, .profile-inner, .modal, input, .vr-dock')) return;
			if (drag?.isDragging?.() || document.body.classList.contains('vr-edge-hover')) return;
			resetting = false;
			dragging = true;
			startX = e.clientX;
			startY = e.clientY;
			startYaw = targetYaw;
			startPitch = targetPitch;
			e.preventDefault();
		};
		const onPointerMove = (e) => {
			if (!dragging) return;
			targetYaw = startYaw - (e.clientX - startX) * 0.12;
			targetPitch = Math.max(-30, Math.min(25, startPitch + (e.clientY - startY) * 0.08));
		};
		const onPointerUp = () => {
			dragging = false;
		};
		const onWheel = (e) => {
			if (e.target.closest('.sao-window, .profile-inner, .modal, input, .vr-dock')) return;
			e.preventDefault();
			targetDolly = Math.max(-600, Math.min(300, targetDolly - e.deltaY * 0.5));
		};

		let raf = 0;
		let lastTime = performance.now();
		const loop = (now = performance.now()) => {
			raf = requestAnimationFrame(loop);
			const dt = Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000));
			lastTime = now;
			// 基于时间差的平滑系数：60fps 下约 0.1/帧，低帧率下也能在 ~1s 内收敛
			const ease = resetting ? 1 - Math.exp(-dt * 9) : 1 - Math.exp(-dt * 6);
			yaw += (targetYaw - yaw) * ease;
			pitch += (targetPitch - pitch) * ease;
			dolly += (targetDolly - dolly) * ease;
			if (resetting && Math.abs(targetYaw - yaw) < 0.05 && Math.abs(targetPitch - pitch) < 0.05 && Math.abs(targetDolly - dolly) < 0.5) {
				yaw = INIT.yaw;
				pitch = INIT.pitch;
				dolly = INIT.dolly;
				resetting = false;
			}
			stage.style.transform = `translateZ(${dolly.toFixed(1)}px) rotateX(${pitch.toFixed(2)}deg) rotateY(${yaw.toFixed(2)}deg)`;
			pano?.look(yaw + PANO0.yaw, pitch + PANO0.pitch);
		};
		loop();

		window.addEventListener('pointerdown', onPointerDown);
		window.addEventListener('pointermove', onPointerMove);
		window.addEventListener('pointerup', onPointerUp);
		window.addEventListener('pointercancel', onPointerUp);
		window.addEventListener('wheel', onWheel, { passive: false });

		cleanup = () => {
			cancelAnimationFrame(raf);
			window.removeEventListener('pointerdown', onPointerDown);
			window.removeEventListener('pointermove', onPointerMove);
			window.removeEventListener('pointerup', onPointerUp);
			window.removeEventListener('pointercancel', onPointerUp);
			window.removeEventListener('wheel', onWheel);
			bound = false;
			resetting = false;
		};
	}

	function unbind() {
		cleanup?.();
		cleanup = null;
		bound = false;
	}

	for (const b of buttons) {
		b.addEventListener('click', () => {
			const next = b.dataset.view;
			if (next === '3d' && currentView !== '3d' && webgl && window.innerWidth >= 861) triggerLinkStartLazy();
			setView(next, { persist: true });
		});
	}

	// 首次访问（没有 sao-view 记录）默认进入 3D 视图；之后恢复用户上次选择。
	// 无 WebGL 或窄屏（≤860px）不支持 3D 时回退 2D。
	let saved = '3d';
	try {
		const stored = localStorage.getItem('sao-view');
		if (stored === '2d' || stored === '3d') saved = stored;
	} catch {}
	const can3d = webgl && window.innerWidth >= 861;
	setView(can3d ? saved : '2d');

	return { setView, resetView };
}
