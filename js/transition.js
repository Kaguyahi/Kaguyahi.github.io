// 页面切换过渡：复刻参考站点的扫描线（nav-wipe）+ 内容淡出 / 淡入
// 离开：内容淡出并略微上移，扫描线从屏幕上方滑入；
// 进入：新内容自下方淡入，扫描线继续向下滑出屏幕。
// 所有页面内容变化（导航、分类 / 标签切换等）由 MutationObserver 统一监测并自动播放特效。
import { prefersReducedMotion } from './utils.js?v=5d84644b';

const DUR_LEAVE = 180;
const DUR_ENTER = 270;
const DUR_WIPE_OUT = 220;
const DUR_SWEEP = 560;
// 近似 GSAP power2.in / power2.out 以及参考站的 saoOut 缓动
const EASE_IN = 'cubic-bezier(0.32, 0, 0.67, 0)';
const EASE_OUT = 'cubic-bezier(0.33, 1, 0.68, 1)';
const EASE_SAO_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
// 内容切换时扫描线单次从上到下扫过屏幕
const SWEEP_FRAMES = [
	{ transform: 'translateY(-100%)', opacity: 0, offset: 0 },
	{ transform: 'translateY(-40%)', opacity: 1, offset: 0.15 },
	{ transform: 'translateY(60%)', opacity: 1, offset: 0.85 },
	{ transform: 'translateY(100%)', opacity: 0, offset: 1 }
];

let wipeEl = null;
let wipeVisible = false;
let token = 0;
let pendingEnter = false;
const activeAnims = new Set();
let lastContent = [];
let observer = null;
let pendingEffect = false;
let effectRaf = 0;
// 记录已被过渡动画隐藏的元素（替代 DOM data-page-hidden 属性，避免触发属性变更观察器）
const hiddenElements = new WeakSet();

function canAnimate(el) {
	return !prefersReducedMotion() && !!el && typeof el.animate === 'function';
}

function toList(content) {
	if (!content) return [];
	return Array.isArray(content) ? content.filter(Boolean) : [content];
}

function ensureWipe() {
	if (wipeEl && wipeEl.isConnected) return wipeEl;
	wipeEl = document.createElement('div');
	wipeEl.className = 'nav-wipe';
	wipeEl.setAttribute('aria-hidden', 'true');
	document.body.appendChild(wipeEl);
	return wipeEl;
}

function track(anim) {
	// 保留到过渡结束时由 cancelAnims() 统一取消，避免 fill: forwards 的动画残留最终样式
	activeAnims.add(anim);
	return anim;
}

function cancelAnims() {
	for (const a of [...activeAnims]) {
		try {
			a.cancel();
		} catch {}
	}
	activeAnims.clear();
}

function hideWipeNow() {
	const w = ensureWipe();
	w.style.transform = 'translateY(-100%)';
	w.style.opacity = '0';
	w.style.visibility = 'hidden';
	wipeVisible = false;
}

function showWipeTop() {
	const w = ensureWipe();
	w.style.transform = 'translateY(0)';
	w.style.opacity = '1';
	w.style.visibility = 'visible';
	wipeVisible = true;
}

function clearContentState(el) {
	if (!el) return;
	hiddenElements.delete(el);
	el.style.opacity = '';
	el.style.visibility = '';
	el.style.transform = '';
	el.style.pointerEvents = '';
	el.style.clipPath = '';
}

// 3D 模式下卡片带旋转 / 透视，只做透明度淡入淡出，避免与 3D 变换冲突
function is3d() {
	return document.body.classList.contains('is-3d');
}

function framesFor(kind) {
	if (is3d()) {
		return kind === 'leave' ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }];
	}
	if (kind === 'leave') {
		return [
			{ opacity: 1, transform: 'translateY(0) scale(1)' },
			{ opacity: 0, transform: 'translateY(-10px) scale(0.992)' }
		];
	}
	return [
		{ opacity: 0, transform: 'translateY(14px) scale(0.992)' },
		{ opacity: 1, transform: 'translateY(0) scale(1)' }
	];
}

// 当前可见的页面内容卡片（中间列 + 文章目录）
function visibleTargets() {
	const targets = [];
	const page = document.getElementById('article-page');
	const home = document.getElementById('home-list-card');
	const toc = document.getElementById('page-toc');
	if (page && !page.hidden) targets.push(page);
	else if (home && !home.hidden) targets.push(home);
	if (toc && !toc.hidden && page && !page.hidden) targets.push(toc);
	return targets;
}

// 离开当前页面：返回 Promise，动画结束后扫描线停在屏幕内、内容隐藏
export function leavePage(content) {
	const w = ensureWipe();
	const my = ++token;
	cancelAnims();
	const els = toList(content);
	lastContent = els.length ? els : lastContent;
	pendingEnter = true;

	const reduced = !canAnimate(els[0]);
	if (reduced) {
		for (const el of els) {
			hiddenElements.add(el);
			el.style.opacity = '0';
			el.style.visibility = 'hidden';
		}
		showWipeTop();
		return Promise.resolve();
	}

	const tasks = [];

	// 扫描线：从屏幕上方滑入（若已经覆盖屏幕则保持不动）
	if (!wipeVisible) {
		w.style.visibility = 'visible';
		w.style.opacity = '1';
		w.style.transform = 'translateY(-100%)';
		const wipeAnim = track(
			w.animate([{ transform: 'translateY(-100%)' }, { transform: 'translateY(0)' }], {
				duration: DUR_LEAVE,
				easing: EASE_IN,
				fill: 'forwards'
			})
		);
		wipeVisible = true;
		tasks.push(wipeAnim.finished.catch(() => {}));
	}

	// 当前内容：淡出并略微上移
	for (const el of els) {
		if (hiddenElements.has(el)) continue;
		el.style.pointerEvents = 'none';
		el.style.opacity = '1';
		el.style.visibility = 'visible';
		if (!is3d()) el.style.transform = 'none';
		const anim = track(
			el.animate(framesFor('leave'), { duration: DUR_LEAVE, easing: EASE_IN, fill: 'forwards' })
		);
		tasks.push(anim.finished.catch(() => {}));
	}

	return Promise.all(tasks).then(() => {
		if (my !== token) return;
		cancelAnims();
		showWipeTop();
		for (const el of els) {
			hiddenElements.add(el);
			el.style.opacity = '0';
			el.style.visibility = 'hidden';
			el.style.pointerEvents = '';
		}
	});
}

// 进入新页面：内容自下方淡入，扫描线向下滑出并隐藏
function enterPage(content) {
	const w = ensureWipe();
	const my = ++token;
	cancelAnims();
	pendingEnter = false;
	const els = toList(content);
	lastContent = els.length ? els : lastContent;

	const reduced = !canAnimate(els[0]);
	if (reduced) {
		for (const el of els) clearContentState(el);
		if (wipeVisible) hideWipeNow();
		return Promise.resolve();
	}

	const tasks = [];

	for (const el of els) {
		clearContentState(el);
		hiddenElements.add(el);
		el.style.opacity = '0';
		el.style.visibility = 'visible';
		if (!is3d()) el.style.transform = 'translateY(14px) scale(0.992)';
		const anim = track(
			el.animate(framesFor('enter'), { duration: DUR_ENTER, easing: EASE_SAO_OUT, fill: 'forwards' })
		);
		tasks.push(anim.finished.catch(() => {}));
	}

	let wipeAnim = null;
	if (wipeVisible) {
		w.style.transform = 'translateY(0)';
		w.style.opacity = '1';
		w.style.visibility = 'visible';
		wipeAnim = track(
			w.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(100%)' }], {
				duration: DUR_WIPE_OUT,
				easing: EASE_OUT,
				fill: 'forwards'
			})
		);
		tasks.push(wipeAnim.finished.catch(() => {}));
	}

	return Promise.all(tasks).then(() => {
		if (my !== token) return;
		cancelAnims();
		for (const el of els) clearContentState(el);
		if (wipeAnim) hideWipeNow();
	});
}

// 内容就地变化（分类 / 标签切换等）：扫描线从上到下扫过 + 内容淡入
function playSweep() {
	const w = ensureWipe();
	const my = ++token;
	cancelAnims();
	pendingEnter = false;
	const els = visibleTargets();
	if (!els.length) {
		hideWipeNow();
		return Promise.resolve();
	}

	if (!canAnimate(els[0])) {
		for (const el of els) clearContentState(el);
		hideWipeNow();
		return Promise.resolve();
	}

	const tasks = [];
	for (const el of els) {
		clearContentState(el);
		hiddenElements.add(el);
		el.style.opacity = '1';
		el.style.visibility = 'visible';
		// 内容用 clip-path 跟随扫描线从上到下逐步显现（擦除式揭示）
		const anim = track(
			el.animate(
				[
					{ clipPath: 'inset(0 0 100% 0)' },
					{ clipPath: 'inset(0 0 0% 0)' }
				],
				{ duration: DUR_SWEEP, easing: EASE_OUT, fill: 'forwards' }
			)
		);
		tasks.push(anim.finished.catch(() => {}));
	}

	w.style.visibility = 'visible';
	w.style.opacity = '1';
	w.style.transform = 'translateY(-100%)';
	wipeVisible = true;
	const wipeAnim = track(
		w.animate(SWEEP_FRAMES, { duration: DUR_SWEEP, easing: EASE_OUT, fill: 'forwards' })
	);
	tasks.push(wipeAnim.finished.catch(() => {}));

	return Promise.all(tasks).then(() => {
		if (my !== token) return;
		cancelAnims();
		for (const el of els) {
			clearContentState(el);
			el.style.clipPath = '';
		}
		hideWipeNow();
	});
}

// 清理某个元素上残留的过渡样式（例如隐藏后又被替换掉的卡片）
export function resetElement(el) {
	if (!el) return;
	clearContentState(el);
}

// 首屏进入：扫描线先覆盖屏幕，再播放进入动画
export function introEnter(content) {
	showWipeTop();
	return enterPage(content);
}

// 中止过渡（例如 fetch 失败准备整页跳转时）：清理残留样式
export function cancelTransition() {
	token++;
	cancelAnims();
	pendingEnter = false;
	pendingEffect = false;
	if (effectRaf) {
		try {
			cancelAnimationFrame(effectRaf);
		} catch {}
		effectRaf = 0;
	}
	hideWipeNow();
	for (const el of lastContent) clearContentState(el);
	lastContent = [];
}

/* ---------------- 页面变化监测：内容一变就播放特效 ---------------- */
function isRelevantRecord(record) {
	const target = record.target.nodeType === 1 ? record.target : record.target.parentElement;
	if (!target) return false;
	// 代码复制按钮的文案 / class 变化不是页面内容切换，不触发刷新动画
	if (target.closest && target.closest('.code-copy-btn')) return false;
	// 3D 卡片拖动会在卡片内追加 .vr-probes / .vr-frame-corner 辅助节点，它们不是页面内容变化
	if (target.closest && target.closest('.vr-probes, .vr-frame-corner')) return false;
	if (record.type === 'childList') {
		const nodes = [...record.addedNodes, ...record.removedNodes].filter((n) => n.nodeType === 1);
		if (nodes.length && nodes.every((n) => n.matches('.vr-probes, .vr-frame-corner'))) return false;
	}
	// 目录逐级折叠 / 展开只切换 .toc-children 的 hidden 属性，不是页面内容切换，不触发刷新动画
	if (
		record.type === 'attributes' &&
		record.attributeName === 'hidden' &&
		target.closest &&
		target.closest('#page-toc .toc-children')
	) {
		return false;
	}
	if (target.closest && target.closest('#home-list-card, #article-page, #page-toc')) return true;
	if (target.id === 'cards-grid') {
		for (const n of [...record.addedNodes, ...record.removedNodes]) {
			if (n.nodeType !== 1) continue;
			if (n.id === 'page-toc' || n.id === 'article-page' || n.id === 'home-list-card') return true;
		}
	}
	return false;
}

function runEffect() {
	if (pendingEnter) {
		const targets = visibleTargets();
		if (targets.length) enterPage(targets);
		else {
			pendingEnter = false;
			hideWipeNow();
		}
	} else {
		playSweep();
	}
}

function queueEffect() {
	if (pendingEffect) return;
	pendingEffect = true;
	const run = () => {
		effectRaf = 0;
		pendingEffect = false;
		runEffect();
	};
	if (typeof requestAnimationFrame === 'function') effectRaf = requestAnimationFrame(run);
	else setTimeout(run, 16);
}

// 安装页面变化监测（全局只需调用一次）
export function watchPageChanges() {
	if (observer) return;
	const grid = document.getElementById('cards-grid');
	if (!grid || typeof MutationObserver === 'undefined') return;
	observer = new MutationObserver((records) => {
		if (!records.some(isRelevantRecord)) return;
		queueEffect();
	});
	observer.observe(grid, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeFilter: ['hidden']
	});
}
