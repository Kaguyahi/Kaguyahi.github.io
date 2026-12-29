// 第三列：透明玻璃球 + 文章标签在球表面滚动
// 纯 DOM + CSS transform 实现，不依赖 WebGL，任何浏览器都能显示。
const PALETTE = ['#f5a623', '#4a90d9', '#4caf7d', '#9b6dff', '#e6689b', '#2bb3b1', '#e05c5c', '#f07b3f'];

function collectTags(articles) {
	const seen = new Set();
	const tags = [];
	for (const a of articles ?? []) {
		for (const t of a.tags ?? []) {
			if (!seen.has(t)) {
				seen.add(t);
				tags.push(t);
			}
		}
	}
	return tags;
}

/**
 * @param {HTMLElement} host 容器元素
 * @param {{ articles?: Array<{tags?: string[]}>, onTagClick?: (tag: string) => void }} [options]
 */
export function initTagSphere(host, options = {}) {
	if (!host) return null;
	const tags = collectTags(options.articles);
	const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

	host.innerHTML = '';
	const ball = document.createElement('div');
	ball.className = 'tagsphere-ball';
	host.appendChild(ball);

	const items = tags.map((text, i) => {
		const el = document.createElement('button');
		el.type = 'button';
		el.className = 'tagsphere-tag';
		el.textContent = text;
		el.dataset.tag = text;
		el.style.background = PALETTE[i % PALETTE.length];
		host.appendChild(el);
		// 斐波那契球面均匀分布
		const n = Math.max(tags.length, 1);
		const y = n === 1 ? 0 : 1 - (i / (n - 1)) * 2;
		const rad = Math.sqrt(Math.max(0, 1 - y * y));
		const theta = i * 2.399963229728653;
		return { el, x: Math.cos(theta) * rad, y, z: Math.sin(theta) * rad };
	});

	let yaw = -0.4;
	let pitch = 0.18;
	let targetYaw = null;
	let targetPitch = null;
	let focused = false;
	let dragging = false;
	let lastX = 0;
	let lastY = 0;
	let velocityX = 0;
	let velocityY = 0;
	let raf = 0;
	let lastTime = performance.now();
	let W = 1;
	let H = 1;

	function resize() {
		const rect = host.getBoundingClientRect();
		W = Math.max(1, rect.width);
		H = Math.max(1, rect.height);
		const size = Math.min(W, H) * 0.78;
		ball.style.width = `${size}px`;
		ball.style.height = `${size}px`;
	}
	resize();
	const ro = new ResizeObserver(resize);
	ro.observe(host);

	let downX = 0;
	let downY = 0;
	let downTag = null;
	let moved = 0;

	const onPointerDown = (e) => {
		dragging = true;
		lastX = e.clientX;
		lastY = e.clientY;
		downX = e.clientX;
		downY = e.clientY;
		moved = 0;
		downTag = e.target.closest?.('.tagsphere-tag') ?? null;
		velocityX = 0;
		velocityY = 0;
		host.setPointerCapture?.(e.pointerId);
	};
	const onPointerMove = (e) => {
		if (!dragging) return;
		velocityX = (e.clientX - lastX) * 0.008;
		velocityY = (e.clientY - lastY) * 0.008;
		lastX = e.clientX;
		lastY = e.clientY;
		// 拖动方向与球面转动方向一致：右拖球面右转（yaw 减小），下拖球面向下（pitch 减小）
		yaw -= velocityX;
		pitch = Math.max(-1.1, Math.min(1.1, pitch - velocityY));
		moved = Math.max(moved, Math.hypot(e.clientX - downX, e.clientY - downY));
	};
	const onPointerUp = () => {
		if (dragging && downTag && moved < 6) options.onTagClick?.(downTag.dataset.tag);
		dragging = false;
		downTag = null;
	};
	host.addEventListener('pointerdown', onPointerDown);
	host.addEventListener('pointermove', onPointerMove);
	host.addEventListener('pointerup', onPointerUp);
	host.addEventListener('pointercancel', onPointerUp);

	function render(now) {
		raf = requestAnimationFrame(render);
		const dt = Math.min(0.05, (now - lastTime) / 1000);
		lastTime = now;
		if (focused && targetYaw !== null && targetPitch !== null) {
			// 把匹配标签平滑转到球的正前方并保持
			const dy = Math.atan2(Math.sin(targetYaw - yaw), Math.cos(targetYaw - yaw));
			yaw += dy * 0.12;
			pitch += (targetPitch - pitch) * 0.12;
			velocityX = 0;
			velocityY = 0;
		} else if (!dragging) {
			if (!reducedMotion) {
				yaw += dt * 0.22;
				pitch += Math.sin(now * 0.00035) * dt * 0.04;
			}
			yaw -= velocityX;
			pitch = Math.max(-1.1, Math.min(1.1, pitch - velocityY));
			velocityX *= 0.92;
			velocityY *= 0.92;
		}

		const R = Math.min(W, H) * 0.39;
		const cyaw = Math.cos(yaw);
		const syaw = Math.sin(yaw);
		const cp = Math.cos(pitch);
		const sp = Math.sin(pitch);
		for (const it of items) {
			const x1 = it.x * cyaw - it.z * syaw;
			const z1 = it.x * syaw + it.z * cyaw;
			const y2 = it.y * cp - z1 * sp;
			const z2 = it.y * sp + z1 * cp;
			const front = Math.max(0, Math.min(1, (z2 + 0.25) / 0.95));
			const eased = front * front * (3 - 2 * front);
			const scale = 0.78 + eased * 0.34;
			const px = x1 * R;
			const py = y2 * R;
			it.el.style.opacity = String(0.08 + eased * 0.92);
			it.el.style.zIndex = String(Math.round(z2 * 100) + 100);
			it.el.style.transform = `translate(-50%, -50%) translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) scale(${scale.toFixed(3)})`;
		}
	}
	raf = requestAnimationFrame(render);

	return {
		setActive(tag) {
			for (const it of items) it.el.classList.toggle('active', it.el.dataset.tag === tag);
		},
		/** 模糊匹配标签（忽略大小写，优先子串，其次按顺序包含字符） */
		findTag(query) {
			const q = String(query ?? '').trim().toLowerCase();
			if (!q) return null;
			const lower = tags.map((t) => t.toLowerCase());
			const direct = lower.findIndex((t) => t.includes(q));
			if (direct !== -1) return tags[direct];
			const fuzzy = lower.findIndex((t) => {
				let i = 0;
				for (const ch of t) {
					if (ch === q[i]) i++;
					if (i === q.length) return true;
				}
				return false;
			});
			return fuzzy === -1 ? null : tags[fuzzy];
		},
		/** 把指定标签转到球的正前方并保持 */
		focusTag(tag) {
			const it = items.find((x) => x.el.dataset.tag === tag);
			if (!it) return false;
			// 使旋转后的点落在 (0, 0, +1)，即球的正前方（正对相机）
			const r = Math.hypot(it.x, it.z);
			targetYaw = Math.atan2(it.x, it.z);
			targetPitch = Math.atan2(it.y, r);
			focused = true;
			velocityX = 0;
			velocityY = 0;
			for (const x of items) x.el.classList.toggle('match', x.el.dataset.tag === tag);
			return true;
		},
		/** 清除搜索聚焦，恢复自动旋转 */
		clearFocus() {
			focused = false;
			targetYaw = null;
			targetPitch = null;
			for (const x of items) x.el.classList.remove('match');
		},
	};
}
