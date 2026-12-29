// 右下角悬浮快捷 dock：5 个圆形按钮（其中「地图」为暂未开放占位）
import { openSlotPopup } from './profile.js?v=5d84644b';

const ICONS = {
	about: `<svg viewBox="0 0 448 512" aria-hidden="true" focusable="false"><path fill="currentColor" d="M224 256A128 128 0 1 0 224 0a128 128 0 1 0 0 256zm-45.7 48C79.8 304 0 383.8 0 482.3C0 498.7 13.3 512 29.7 512l388.6 0c16.4 0 29.7-13.3 29.7-29.7C448 383.8 368.2 304 269.7 304l-91.4 0z"/></svg>`,
	links: `<svg viewBox="0 0 640 512" aria-hidden="true" focusable="false"><path fill="currentColor" d="M579.8 267.7c56.5-56.5 56.5-148 0-204.5c-50-50-128.8-56.5-186.3-15.4l-1.6 1.1c-14.4 10.3-17.7 30.3-7.4 44.6s30.3 17.7 44.6 7.4l1.6-1.1c32.1-22.9 76-19.3 103.8 8.6c31.5 31.5 31.5 82.5 0 114L422.3 334.8c-31.5 31.5-82.5 31.5-114 0c-27.9-27.9-31.5-71.8-8.6-103.8l1.1-1.6c10.3-14.4 6.9-34.4-7.4-44.6s-34.4-6.9-44.6 7.4l-1.1 1.6C206.5 251.2 213 330 263 380c56.5 56.5 148 56.5 204.5 0L579.8 267.7zM60.2 244.3c-56.5 56.5-56.5 148 0 204.5c50 50 128.8 56.5 186.3 15.4l1.6-1.1c14.4-10.3 17.7-30.3 7.4-44.6s-30.3-17.7-44.6-7.4l-1.6 1.1c-32.1 22.9-76 19.3-103.8-8.6C74 372 74 321 105.5 289.5L217.7 177.2c31.5-31.5 82.5-31.5 114 0c27.9 27.9 31.5 71.8 8.6 103.9l-1.1 1.6c-10.3 14.4-6.9 34.4 7.4 44.6s34.4 6.9 44.6-7.4l1.1-1.6C433.5 260.8 427 182 377 132c-56.5-56.5-148-56.5-204.5 0L60.2 244.3z"/></svg>`,
	music: `<svg viewBox="0 0 512 512" aria-hidden="true" focusable="false"><path fill="currentColor" d="M499.1 6.3c8.1 6 12.9 15.6 12.9 25.7l0 72 0 264c0 44.2-43 80-96 80s-96-35.8-96-80s43-80 96-80c11.2 0 22 1.6 32 4.6L448 147 192 223.8 192 432c0 44.2-43 80-96 80s-96-35.8-96-80s43-80 96-80c11.2 0 22 1.6 32 4.6L128 200l0-72c0-14.1 9.3-26.6 22.8-30.7l320-96c9.7-2.9 20.2-1.1 28.3 5z"/></svg>`,
	map: `<svg viewBox="0 0 384 512" aria-hidden="true" focusable="false"><path fill="currentColor" d="M215.7 499.2C267 435 384 279.4 384 192C384 86 298 0 192 0S0 86 0 192c0 87.4 117 243 168.3 307.2c12.3 15.3 35.1 15.3 47.4 0zM192 128a64 64 0 1 1 0 128 64 64 0 1 1 0-128z"/></svg>`,
	reset: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>`
};

export function initDock({ onRecenter } = {}) {
	if (document.querySelector('.vr-dock')) return null;

	const items = [
		{ id: 'about', label: '关于', icon: ICONS.about, action: () => openSlotPopup({ title: '关于我', type: 'about' }) },
		{ id: 'links', label: '友链', icon: ICONS.links, action: () => openSlotPopup({ title: '友情链接', type: 'links' }) },
		{ id: 'music', label: '歌单', icon: ICONS.music, action: () => openSlotPopup({ title: '我的歌单', type: 'player' }) },
		{ id: 'map', label: '地图', icon: ICONS.map, empty: true },
		{ id: 'reset', label: '回正', tip: '将视角、缩放与卡片位置恢复初始状态（不影响文字大小）', icon: ICONS.reset, action: () => onRecenter?.() }
	];

	const dock = document.createElement('nav');
	dock.className = 'vr-dock';
	dock.setAttribute('aria-label', '快捷导航');

	const list = document.createElement('div');
	list.className = 'vr-dock-list';

	items.forEach((item) => {
		const btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'vr-dock-btn' + (item.empty ? ' is-empty' : '');
		btn.dataset.dockId = item.id;
		btn.title = item.empty ? `${item.label} · 暂未开放` : item.tip || item.label;
		btn.setAttribute('aria-label', item.empty ? `${item.label}（暂未开放）` : item.label);
		if (item.empty) btn.setAttribute('aria-disabled', 'true');
		btn.innerHTML = `<span class="vr-dock-icon" aria-hidden="true">${item.icon}</span>`;
		btn.addEventListener('click', (e) => {
			e.preventDefault();
			e.stopPropagation();
			if (item.empty) return;
			item.action?.();
		});
		list.appendChild(btn);
	});
	dock.appendChild(list);
	document.body.appendChild(dock);
}
