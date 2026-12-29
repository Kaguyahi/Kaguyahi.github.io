// 3D 视图卡片拖动（以操作者为圆心、类似透明曲面屏上的自由平移）
// - 3D 模式下，鼠标移到卡片四周边缘（外侧 12px 与四角）：出现橙色发光描边 + grab 光标
// - 按住边缘拖动：卡片沿“以操作者为圆心的圆柱曲面”水平滑动（可跨列），纵向上下平移
// - 水平拖动按卡片中心跟随指针映射为绕操作者竖轴的旋转角，曲面上的卡片保持朝向切线
// - 仅约束卡片留在视口内，不再锁定在初始网格列中
// - 位置写入 localStorage（sao-vr-card-pos-v3），刷新/重新进入 3D 后保持
// - 卡片内部按钮/链接/滚动与点击不受影响（只有卡片外侧边缘区域触发拖动）
import { clamp } from './utils.js?v=5d84644b';

const STORE_KEY = 'sao-vr-card-pos-v3';
const OLD_STORE_KEYS = ['sao-vr-card-pos-v1', 'sao-vr-card-pos-v2'];
const EDGE_OUT = 12; // 卡片外侧可抓取距离
const EDGE_IN = 0; // 仅卡片外侧可抓取（避免干扰卡片内滚动条与按钮）
const CORNER_R = 18; // 四角额外可抓取半径
const MIN_DESKTOP = 861; // 与 CSS 断点一致：窄屏不启用 3D 拖动
const MAX_ANGLE = 78; // 绕操作者竖轴的最大滑动角（防止转到观察者背后）
const DEG = Math.PI / 180;
let currentStage = null;
const SELECTOR = '.card-profile, .card-categories, .card-articles, .card-tagsphere, #article-page, #page-toc';

function readStore() {
	try {
		const raw = localStorage.getItem(STORE_KEY);
		const data = raw ? JSON.parse(raw) : {};
		return data && typeof data === 'object' ? data : {};
	} catch {
		return {};
	}
}

function writeStore(data) {
	try {
		localStorage.setItem(STORE_KEY, JSON.stringify(data));
	} catch {}
}

function px(v) {
	const n = parseFloat(v);
	return Number.isFinite(n) ? n : 0;
}

function cardKey(el) {
	if (el.id) return el.id;
	if (el.classList.contains('card-profile')) return 'profile';
	if (el.classList.contains('card-categories')) return 'categories';
	if (el.classList.contains('card-articles')) return 'articles';
	if (el.classList.contains('card-tagsphere')) return 'tagsphere';
	return null;
}

function distToSeg(px0, py0, a, b) {
	const vx = b.x - a.x;
	const vy = b.y - a.y;
	const len2 = vx * vx + vy * vy;
	let t = len2 ? ((px0 - a.x) * vx + (py0 - a.y) * vy) / len2 : 0;
	t = Math.max(0, Math.min(1, t));
	const x = a.x + vx * t;
	const y = a.y + vy * t;
	return Math.hypot(px0 - x, py0 - y);
}

function insideQuad(px0, py0, q) {
	let sign = 0;
	for (let i = 0; i < 4; i++) {
		const a = q[i];
		const b = q[(i + 1) % 4];
		const cross = (b.x - a.x) * (py0 - a.y) - (b.y - a.y) * (px0 - a.x);
		if (Math.abs(cross) < 1e-6) continue;
		const s = cross > 0 ? 1 : -1;
		if (sign === 0) sign = s;
		else if (s !== sign) return false;
	}
	return true;
}

// ---------- 曲面投影模型（与 css/style.css 的 --vr-fold 及 --vr-* 变换严格一致） ----------
// 卡片自身折叠：左列绕右边（px=w）内折 +22°，右列绕左边（px=0）内折 -22°，中列不折叠
function foldKind(el) {
	if (el.classList.contains('card-profile') || el.classList.contains('card-categories')) return 'left';
	if (el.classList.contains('card-articles') || el.classList.contains('article-page')) return 'mid';
	return 'right';
}

// 读取卡片未变换的布局位置（相对 stage）及尺寸；offset 链不受 transform 影响
function layoutOf(el) {
	let Lx = 0;
	let Ly = 0;
	let n = el;
	while (n && n !== currentStage) {
		Lx += n.offsetLeft;
		Ly += n.offsetTop;
		n = n.offsetParent;
	}
	return { Lx, Ly, w: el.offsetWidth, h: el.offsetHeight };
}

function stageSize() {
	return { W: currentStage.clientWidth, H: currentStage.clientHeight };
}

function perspectiveOf() {
	const pageEl = currentStage.closest('.page') || currentStage.parentElement || document.body;
	const p = px(getComputedStyle(pageEl).perspective);
	return p > 0 ? p : 1100;
}

// 几何：以操作者眼睛（透视终点，屏幕中心正前方 persp 处）为圆心的竖直轴
function makeGeo(el) {
	const { Lx, Ly, w, h } = layoutOf(el);
	const { W, H } = stageSize();
	const persp = perspectiveOf();
	const kind = foldKind(el);
	const foldDeg = kind === 'left' ? 22 : kind === 'right' ? -22 : 0;
	const fpx = kind === 'left' ? w : kind === 'right' ? 0 : w / 2;
	const fz = kind === 'mid' ? 0 : -120;
	const foldRad = foldDeg * DEG;
	const fc = Math.cos(foldRad);
	const fs = Math.sin(foldRad);
	const Cx = W / 2;
	const Cy = H / 2;
	// 屏幕中心（操作者）在卡片局部坐标系中的位置
	const ox = Cx - Lx;
	const oy = Cy - Ly;
	// 折叠后的卡片中心极角（绕操作者竖轴）与半径
	const u = w / 2;
	const v = h / 2;
	const x0 = u - fpx;
	const bx0 = x0 * fc + fz * fs + fpx;
	const bz0 = -x0 * fs + fz * fc;
	const centerX = Lx + bx0;
	const centerZ = bz0;
	const psiRest = Math.atan2(centerX - Cx, persp - centerZ);
	return { Lx, Ly, w, h, W, H, persp, Cx, Cy, ox, oy, fpx, fz, fc, fs, psiRest };
}

// 折叠后的卡片局部坐标（不含绕操作者滑动）
function foldPoint(geo, u) {
	const x = u - geo.fpx;
	return { bx: x * geo.fc + geo.fz * geo.fs + geo.fpx, bz: -x * geo.fs + geo.fz * geo.fc };
}

// 投影到屏幕（绕操作者竖轴滑动 theta 度 + 纵向 dy）
function projectCorner(geo, u, v, theta, dy) {
	const { bx, bz } = foldPoint(geo, u);
	const th = theta * DEG;
	const c = Math.cos(th);
	const s = Math.sin(th);
	const X0 = bx - geo.ox;
	const Z0 = bz - geo.persp;
	const X1 = X0 * c + Z0 * s;
	const Z1 = -X0 * s + Z0 * c;
	const rx = X1 + geo.ox;
	const rz = Z1 + geo.persp;
	const sx = geo.Lx + rx;
	const sy = geo.Ly + v + dy;
	const k = geo.persp / (geo.persp - rz);
	return { x: geo.Cx + (sx - geo.Cx) * k, y: geo.Cy + (sy - geo.Cy) * k, k, rz };
}

function bboxOf(geo, theta, dy) {
	const xs = [];
	const ys = [];
	for (const [u, v] of [[0, 0], [geo.w, 0], [geo.w, geo.h], [0, geo.h]]) {
		const p = projectCorner(geo, u, v, theta, dy);
		xs.push(p.x);
		ys.push(p.y);
	}
	return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

// 卡片中心在屏幕上的 x（卡片沿以操作者为圆心的圆柱面滑动时 x = Cx + persp * tan(psi)）
function centerScreenX(geo, theta) {
	const psi = geo.psiRest - theta * DEG;
	if (Math.abs(psi) >= Math.PI / 2 - 0.02) return geo.Cx + Math.sign(psi) * 1e6;
	return geo.Cx + geo.persp * Math.tan(psi);
}

// 给定角度与视口上下边界，求使投影垂直方向完整落在 [top,bottom] 内的 dy 区间
function dyRangeFor(geo, theta, top, bottom) {
	const th = theta * DEG;
	const c = Math.cos(th);
	const s = Math.sin(th);
	let lo = -Infinity;
	let hi = Infinity;
	for (const u of [0, geo.w]) {
		const { bx, bz } = foldPoint(geo, u);
		const X0 = bx - geo.ox;
		const Z0 = bz - geo.persp;
		const rz = -X0 * s + Z0 * c + geo.persp;
		const k = geo.persp / (geo.persp - rz);
		if (!(k > 0)) continue;
		for (const v of [0, geo.h]) {
			const yBase = geo.Ly + v;
			lo = Math.max(lo, geo.Cy + (top - geo.Cy) / k - yBase);
			hi = Math.min(hi, geo.Cy + (bottom - geo.Cy) / k - yBase);
		}
	}
	return { lo, hi };
}

// 计算卡片约束：只要求投影留在视口内（不再限制在初始列内）；角度范围从 0 起连续扫描
function computeLimits(el) {
	const geo = makeGeo(el);
	const rest = bboxOf(geo, 0, 0);
	// 静止外观允许略微超出视口（例如左列折叠导致静止投影伸出左屏几像素），约束不得比静止更严
	const left = Math.min(0, rest.minX);
	const right = Math.max(geo.W, rest.maxX);
	const top = Math.min(0, rest.minY);
	const bottom = Math.max(geo.H, rest.maxY);
	const feasible = (theta) => {
		const b = bboxOf(geo, theta, 0);
		return b.minX >= left - 1e-6 && b.maxX <= right + 1e-6;
	};
	const scan = (dir) => {
		const step = 0.5;
		let prev = 0;
		if (!feasible(0)) return 0;
		for (let a = step; a <= MAX_ANGLE + 1e-9; a += step) {
			const t = dir * a;
			if (feasible(t)) {
				prev = a;
				continue;
			}
			// 在 prev 与 a 之间二分找连续可行边界
			let lo = prev;
			let hi = a;
			for (let i = 0; i < 16; i++) {
				const mid = (lo + hi) / 2;
				if (feasible(dir * mid)) lo = mid;
				else hi = mid;
			}
			return lo;
		}
		return MAX_ANGLE;
	};
	const neg = scan(-1);
	const pos = scan(1);
	return { geo, left, right, top, bottom, min: -neg, max: pos };
}

// 将候选 (theta, dy) 夹紧到合法范围
function constrain(lim, thetaRaw, dyRaw) {
	const geo = lim.geo;
	const theta = clamp(Number.isFinite(thetaRaw) ? thetaRaw : 0, lim.min, lim.max);
	const dr = dyRangeFor(geo, theta, lim.top, lim.bottom);
	let dy;
	if (dr.lo <= dr.hi) dy = clamp(Number.isFinite(dyRaw) ? dyRaw : 0, dr.lo, dr.hi);
	else dy = (dr.lo + dr.hi) / 2; // 投影高于视口时尽量上下居中
	return { geo, theta, dy };
}

export function initVRDrag({ stage }) {
	if (!stage) return null;
	currentStage = stage;
	let active = false;
	let drag = null;
	let hoverEl = null;
	let observer = null;
	let suppressNextClick = false;
	let resizeBound = false;
	let wantActive = false;
	let pendingRestore = 0;
	let resizeRaf = 0;

	const store = readStore();

	function visibleCards() {
		return [...stage.querySelectorAll(SELECTOR)].filter((el) => {
			if (el.hidden) return false;
			if (el.closest('[hidden]')) return false;
			if (!cardKey(el)) return false;
			const cs = getComputedStyle(el);
			if (cs.display === 'none' || cs.visibility === 'hidden') return false;
			return true;
		});
	}

	function ensureProbes(el) {
		if (el.querySelector(':scope > .vr-probes')) return;
		const box = document.createElement('div');
		box.className = 'vr-probes';
		box.setAttribute('aria-hidden', 'true');
		box.innerHTML = '<i></i><i></i><i></i><i></i>';
		el.appendChild(box);
		for (const cls of ['tl', 'tr', 'br', 'bl']) {
			if (el.querySelector(`:scope > .vr-frame-corner.${cls}`)) continue;
			const c = document.createElement('div');
			c.className = `vr-frame-corner ${cls}`;
			c.setAttribute('aria-hidden', 'true');
			el.appendChild(c);
		}
	}

	function removeProbes(el) {
		el.querySelector(':scope > .vr-probes')?.remove();
		el.querySelectorAll(':scope > .vr-frame-corner').forEach((c) => c.remove());
	}

	function applyPos(el, state) {
		const { geo, theta, dy } = state;
		el.style.setProperty('--vr-ox', `${geo.ox}px`);
		el.style.setProperty('--vr-oy', `${geo.oy}px`);
		el.style.setProperty('--vr-pz', `${geo.persp}px`);
		el.style.setProperty('--vr-theta', `${theta}deg`);
		el.style.setProperty('--vr-dy', `${dy}px`);
		el.dataset.vrTheta = String(theta);
		el.dataset.vrDy = String(dy);
	}

	function clearPos(el) {
		for (const p of ['--vr-ox', '--vr-oy', '--vr-pz', '--vr-theta', '--vr-dy']) el.style.removeProperty(p);
		delete el.dataset.vrTheta;
		delete el.dataset.vrDy;
	}

	function restorePositions() {
		if (!active) return;
		for (const el of visibleCards()) {
			ensureProbes(el);
			el.classList.add('vr-card');
			const key = cardKey(el);
			const saved = store[key];
			if (saved && (Number.isFinite(saved.theta) || Number.isFinite(saved.dy))) {
				const lim = computeLimits(el);
				const st = constrain(lim, Number.isFinite(saved.theta) ? saved.theta : 0, Number.isFinite(saved.dy) ? saved.dy : 0);
				applyPos(el, st);
			} else {
				// 没有保存的位置时清掉可能残留的内联变量，避免复用旧位置
				clearPos(el);
			}
		}
	}

	// 视口变化后，按当前视口重新夹紧位置：优先用 store 里的原始保存值
	function reapplyPositions() {
		if (!active) return;
		for (const el of visibleCards()) {
			const key = cardKey(el);
			const saved = store[key] || {};
			const hasStore = Number.isFinite(saved.theta) || Number.isFinite(saved.dy);
			const curTheta = Number(el.dataset.vrTheta);
			const curDy = Number(el.dataset.vrDy);
			if (!hasStore && !Number.isFinite(curTheta) && !Number.isFinite(curDy)) continue;
			const theta = hasStore && Number.isFinite(saved.theta) ? saved.theta : Number.isFinite(curTheta) ? curTheta : 0;
			const dy = hasStore && Number.isFinite(saved.dy) ? saved.dy : Number.isFinite(curDy) ? curDy : 0;
			const lim = computeLimits(el);
			const st = constrain(lim, theta, dy);
			applyPos(el, st);
		}
	}

	function setHover(el) {
		if (hoverEl === el) return;
		hoverEl?.classList.remove('vr-edge-hover');
		hoverEl = el;
		hoverEl?.classList.add('vr-edge-hover');
		document.body.classList.toggle('vr-edge-hover', !!el);
	}

	function quadOf(el) {
		const probes = el.querySelectorAll(':scope > .vr-probes > i');
		if (probes.length !== 4) return null;
		const pts = [];
		for (const p of probes) {
			const r = p.getBoundingClientRect();
			pts.push({ x: r.left, y: r.top });
		}
		return pts;
	}

	// 命中某张卡片的边缘带（仅卡片外侧或四角）；返回 el 或 null
	function edgeHit(x, y) {
		let best = null;
		let bestScore = Infinity;
		for (const el of visibleCards()) {
			const q = quadOf(el);
			if (!q) continue;
			const inside = insideQuad(x, y, q);
			let minEdge = Infinity;
			for (let i = 0; i < 4; i++) {
				minEdge = Math.min(minEdge, distToSeg(x, y, q[i], q[(i + 1) % 4]));
			}
			let minCorner = Infinity;
			for (const p of q) minCorner = Math.min(minCorner, Math.hypot(x - p.x, y - p.y));
			const edgeOk = inside ? minEdge <= EDGE_IN : minEdge <= EDGE_OUT;
			const cornerOk = minCorner <= CORNER_R;
			if (!edgeOk && !cornerOk) continue;
			const score = Math.min(minEdge, minCorner * 0.5);
			if (score < bestScore) {
				bestScore = score;
				best = el;
			}
		}
		return best;
	}

	function onPointerMove(e) {
		if (!active) return;
		if (drag) {
			const dx = e.clientX - drag.startX;
			const dyPx = e.clientY - drag.startY;
			if (Math.abs(dx) + Math.abs(dyPx) > 3) drag.moved = true;
			const geo = drag.lim.geo;
			// 水平：卡片中心跟随指针在屏幕上的 x，沿以操作者为圆心的圆柱面滑动
			const targetCenterX = drag.startCenterX + dx;
			const psiTarget = Math.atan((clamp(targetCenterX, -1e6, 1e6) - geo.Cx) / geo.persp);
			const thetaRaw = (geo.psiRest - psiTarget) / DEG;
			const st = constrain(drag.lim, thetaRaw, drag.startDy + dyPx);
			drag.theta = st.theta;
			drag.dy = st.dy;
			applyPos(drag.el, st);
			return;
		}
		const t = e.target;
		if (t?.closest?.('.modal, .top-controls, .vr-dock')) {
			setHover(null);
			return;
		}
		setHover(edgeHit(e.clientX, e.clientY));
	}

	function onPointerDown(e) {
		if (!active || drag) return;
		suppressNextClick = false;
		if (e.button !== 0 && e.pointerType === 'mouse') return;
		const target = e.target;
		if (target?.closest?.('.modal, .top-controls, .vr-dock, input, textarea, select')) return;
		// 点击卡片内按钮/链接/标签球时，绝不触发拖动
		if (target?.closest?.('a, button, canvas, .slot-btn, .toc-link, [role="button"]')) return;
		const el = edgeHit(e.clientX, e.clientY);
		if (!el) return;
		// 若指针落在某张卡片内部，只允许拖动这张卡片，避免重叠时抓到后方卡片
		const targetCard = target?.closest?.(SELECTOR);
		if (targetCard && targetCard !== el) return;
		const key = cardKey(el);
		if (!key) return;
		const saved = store[key] || {};
		const lim = computeLimits(el);
		const curTheta = Number(el.dataset.vrTheta);
		const curDy = Number(el.dataset.vrDy);
		const startTheta = Number.isFinite(curTheta) ? curTheta : Number.isFinite(saved.theta) ? saved.theta : 0;
		const startDy = Number.isFinite(curDy) ? curDy : Number.isFinite(saved.dy) ? saved.dy : 0;
		const start = constrain(lim, startTheta, startDy);
		drag = {
			el,
			key,
			pointerId: e.pointerId,
			startX: e.clientX,
			startY: e.clientY,
			startTheta: start.theta,
			startDy: start.dy,
			startCenterX: centerScreenX(lim.geo, start.theta),
			lim,
			theta: start.theta,
			dy: start.dy,
			before: {
				hasPos: el.dataset.vrTheta !== undefined || el.dataset.vrDy !== undefined,
				theta: Number(el.dataset.vrTheta),
				dy: Number(el.dataset.vrDy)
			},
			moved: false
		};
		el.classList.add('vr-dragging');
		el.classList.remove('vr-card-anim');
		document.body.classList.add('vr-dragging');
		setHover(null);
		try {
			el.setPointerCapture(e.pointerId);
		} catch {}
		e.preventDefault();
		e.stopPropagation();
	}

	function endDrag() {
		if (!drag) return;
		const info = drag;
		drag = null;
		const el = info.el;
		el.classList.remove('vr-dragging');
		document.body.classList.remove('vr-dragging');
		try {
			el.releasePointerCapture(info.pointerId);
		} catch {}
		if (!info.moved) {
			// 未移动：还原按下前的位置（轻微抖动不改变状态），不写入位置
			const before = info.before;
			if (before.hasPos) {
				applyPos(el, constrain(info.lim, Number.isFinite(before.theta) ? before.theta : 0, Number.isFinite(before.dy) ? before.dy : 0));
			} else {
				clearPos(el);
			}
			requestAnimationFrame(() => el.classList.add('vr-card-anim'));
			return;
		}
		const releaseTheta = Number.isFinite(info.theta) ? info.theta : info.startTheta;
		const releaseDy = Number.isFinite(info.dy) ? info.dy : info.startDy;
		const finalPos = constrain(info.lim, releaseTheta, releaseDy);
		store[info.key] = { theta: finalPos.theta, dy: finalPos.dy };
		writeStore(store);
		// 原本 release 与 finalPos 来自同一 constrain 入参，值完全相同；先写一次位置再强制回流，随后开启过渡动画 class
		applyPos(el, finalPos);
		void el.offsetWidth;
		el.classList.add('vr-card-anim');
		suppressNextClick = true;
	}

	function onClickCapture(e) {
		// 只吞掉本次拖动手势结束时同步派发的那一次 click；下次真实点击的 pointerdown 会复位
		if (!suppressNextClick) return;
		suppressNextClick = false;
		e.preventDefault();
		e.stopPropagation();
	}

	function onDragStart(e) {
		if (active) e.preventDefault();
	}

	function canEnable() {
		return window.innerWidth >= MIN_DESKTOP;
	}

	function syncEnable() {
		if (canEnable() && wantActive && !active) doActivate();
		else if ((!canEnable() || !wantActive) && active) doDeactivate();
	}

	function onResize() {
		syncEnable();
		if (!active || resizeRaf) return;
		resizeRaf = requestAnimationFrame(() => {
			resizeRaf = 0;
			if (!active) return;
			if (drag) endDrag();
			reapplyPositions();
		});
	}

	function activate() {
		wantActive = true;
		if (active || !canEnable()) return;
		doActivate();
	}

	function doActivate() {
		if (active) return;
		active = true;
		restorePositions();
		observer = new MutationObserver(() => {
			if (!active || pendingRestore || drag) return;
			pendingRestore = requestAnimationFrame(() => {
				pendingRestore = 0;
				if (active && !drag) restorePositions();
			});
		});
		observer.observe(stage, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
		window.addEventListener('pointerdown', onPointerDown, true);
		window.addEventListener('pointermove', onPointerMove);
		window.addEventListener('pointerup', endDrag);
		window.addEventListener('pointercancel', endDrag);
		window.addEventListener('blur', clearHover);
		document.addEventListener('click', onClickCapture, true);
		stage.addEventListener('dragstart', onDragStart);
		requestAnimationFrame(() => {
			if (!active) return;
			for (const el of visibleCards()) el.classList.add('vr-card-anim');
		});
		if (!resizeBound) {
			resizeBound = true;
			window.addEventListener('resize', onResize);
		}
	}

	function clearHover() {
		setHover(null);
	}

	function deactivate() {
		wantActive = false;
		if (!active) return;
		doDeactivate();
	}

	function doDeactivate() {
		if (!active) return;
		if (drag) endDrag();
		active = false;
		if (pendingRestore) {
			cancelAnimationFrame(pendingRestore);
			pendingRestore = 0;
		}
		if (resizeRaf) {
			cancelAnimationFrame(resizeRaf);
			resizeRaf = 0;
		}
		observer?.disconnect();
		observer = null;
		setHover(null);
		window.removeEventListener('pointerdown', onPointerDown, true);
		window.removeEventListener('pointermove', onPointerMove);
		window.removeEventListener('pointerup', endDrag);
		window.removeEventListener('pointercancel', endDrag);
		window.removeEventListener('blur', clearHover);
		document.removeEventListener('click', onClickCapture, true);
		stage.removeEventListener('dragstart', onDragStart);
		document.body.classList.remove('vr-dragging', 'vr-edge-hover');
		for (const el of stage.querySelectorAll(SELECTOR)) {
			el.classList.remove('vr-edge-hover', 'vr-dragging', 'vr-card-anim', 'vr-card');
			removeProbes(el);
		}
	}

	function reset() {
		for (const k of Object.keys(store)) delete store[k];
		writeStore({});
		try {
			for (const key of OLD_STORE_KEYS) localStorage.removeItem(key);
		} catch {}
		// 包括隐藏中的卡片（如首页时的 #article-page），避免旧位置残留到下次打开
		for (const el of stage.querySelectorAll(SELECTOR)) {
			clearPos(el);
		}
	}

	return {
		activate,
		deactivate,
		reset,
		isDragging: () => !!drag
	};
}
