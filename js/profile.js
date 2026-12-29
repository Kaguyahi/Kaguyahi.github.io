// 人物卡片（Kaguya）——首页与文章页侧栏共用
// 立绘与 SAO 装备位插槽按钮：支持 网页链接(href) 跳转（另由 openSlotPopup 弹出内置卡片）
// 图标使用 Font Awesome Free 6.7.2 solid 图标的内联 SVG（CC BY 4.0，无需外部字体或 CDN）。
import { ABOUT, friends } from './data.js?v=5d84644b';
import { ROOT_URL, escHtml } from './utils.js?v=5d84644b';

const PROFILE = {
	name: 'Kaguya',
	avatar: new URL('../assets/profile/kaguya.webp', import.meta.url).href,
	// 舞台坐标：viewBox 宽 300 高 340，与 .profile-stage 高度 340px 对应
	stageWidth: 300,
	stageHeight: 340
};

/* ------------------------------------------------------------------
 * 当前插槽用到的图标（FA solid 内联 SVG）
 * ------------------------------------------------------------------ */
const FA_ICONS = {
	"plus": "<svg viewBox=\"0 0 448 512\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M256 80c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 144L48 224c-17.7 0-32 14.3-32 32s14.3 32 32 32l144 0 0 144c0 17.7 14.3 32 32 32s32-14.3 32-32l0-144 144 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-144 0 0-144z\"/></svg>",
	"bookmark": "<svg viewBox=\"0 0 384 512\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M0 48V487.7C0 501.1 10.9 512 24.3 512c5 0 9.9-1.5 14-4.4L192 400 345.7 507.6c4.1 2.9 9 4.4 14 4.4c13.4 0 24.3-10.9 24.3-24.3V48c0-26.5-21.5-48-48-48H48C21.5 0 0 21.5 0 48z\"/></svg>"
};

/* ------------------------------------------------------------------
 * 插槽配置：
 *   href:    'bookmarks.html'  → 点击跳转网页链接（相对站点根目录；站内走外壳软导航）
 *   x / y:   按钮中心在立绘舞台上的百分比位置；ax / ay 为连接线身体端点坐标
 * ------------------------------------------------------------------ */
const PROFILE_SLOTS = [
	{
		id: 'home',
		label: '空置',
		tip: '空置',
		icon: 'plus',
		x: 8.5,
		y: 10,
		ax: 118.7,
		ay: 20.9,
		empty: true,
	},
	{
		id: 'bookmarks',
		label: '收藏',
		tip: '我的网站收藏',
		icon: 'bookmark',
		x: 8.5,
		y: 28,
		ax: 124.0,
		ay: 77.2,
		href: "bookmarks.html",
	},
	{
		id: 'empty-l1',
		label: '空置',
		tip: '空置',
		icon: 'plus',
		x: 8.5,
		y: 49,
		ax: 112.7,
		ay: 172.7,
		empty: true, // 空置：无实际功能
	},
	{
		id: 'empty-l2',
		label: '空置',
		tip: '空置',
		icon: 'plus',
		x: 8.5,
		y: 68,
		ax: 131.3,
		ay: 142.8,
		empty: true, // 空置：无实际功能
	},
	{
		id: 'links',
		label: '空置',
		tip: '空置',
		icon: 'plus',
		x: 8.5,
		y: 88,
		ax: 130.6,
		ay: 291.9,
		empty: true,
	},
	{
		id: 'about-me',
		label: '空置',
		tip: '空置',
		icon: 'plus',
		x: 91.5,
		y: 10,
		ax: 168.4,
		ay: 37.5,
		empty: true,
	},
	{
		id: 'empty-r0',
		label: '空置',
		tip: '空置',
		icon: 'plus',
		x: 91.5,
		y: 28,
		ax: 178.3,
		ay: 85.2,
		empty: true, // 空置：无实际功能
	},
	{
		id: 'empty-r1',
		label: '空置',
		tip: '空置',
		icon: 'plus',
		x: 91.5,
		y: 49,
		ax: 165.7,
		ay: 103.7,
		empty: true, // 空置：无实际功能
	},
	{
		id: 'empty-r2',
		label: '空置',
		tip: '空置',
		icon: 'plus',
		x: 91.5,
		y: 68,
		ax: 175.7,
		ay: 174.0,
		empty: true, // 空置：无实际功能
	},
	{
		id: 'empty-r4',
		label: '空置',
		tip: '空置',
		icon: 'plus',
		x: 91.5,
		y: 88,
		ax: 170.4,
		ay: 294.6,
		empty: true, // 空置：无实际功能
	}
];

/* ---------------- 关于我弹窗内容（无标题栏、无关闭按钮，数据来自 ABOUT） ---------------- */
function renderAboutHtml() {
	const timelineHtml = (ABOUT.timeline || [])
		.map(
			(t) => `<div class="ab-journey-item">
				<span class="ab-journey-dot" aria-hidden="true"></span>
				<span class="ab-journey-year">${escHtml(t.year)}</span>
				<div class="ab-journey-body"><h4>${escHtml(t.title)}</h4><p>${escHtml(t.desc)}</p></div>
			</div>`
		)
		.join('');
	const factsHtml = (ABOUT.facts || [])
		.map((f) => `<div class="ab-fact"><span>${escHtml(f.k)}</span><b>${escHtml(f.v)}</b></div>`)
		.join('');
	const bioHtml = (ABOUT.bio || []).map((p) => `<p>${escHtml(p)}</p>`).join('');

	const avatarHtml = ABOUT.avatar
		? `<div class="ab-avatar"><img src="${escHtml(ABOUT.avatar)}" alt="${escHtml(ABOUT.name)}" loading="lazy" /></div>`
		: '';
	return `<div class="ab-card">
		<div class="ab-hero">
			${avatarHtml}
			<div class="ab-hero-info">
				<div class="ab-name"><h2>${escHtml(ABOUT.name)}</h2><em>${escHtml(ABOUT.en)}</em></div>
				<div class="ab-role">${escHtml(ABOUT.role)}</div>
				<div class="ab-guild">${escHtml(ABOUT.guild)}</div>
			</div>
		</div>
		<div class="ab-bio">${bioHtml}</div>
		<div class="ab-facts">${factsHtml}</div>
		<section class="ab-section">
			<div class="ab-sec-title"><h3>旅人历程</h3><small>JOURNEY</small></div>
			<div class="ab-journey">${timelineHtml}</div>
		</section>
	</div>`;
}

/* ---------------- 渲染人物卡 HTML ---------------- */
export function profileCardHtml() {
	const lines = PROFILE_SLOTS.map((s) => {
		const x1 = ((s.x / 100) * PROFILE.stageWidth).toFixed(1);
		const y1 = ((s.y / 100) * PROFILE.stageHeight).toFixed(1);
		return `<line class="slot-line${s.href ? ' is-link' : ''}" x1="${x1}" y1="${y1}" x2="${s.ax}" y2="${s.ay}"></line>
			<circle class="slot-anchor${s.href ? ' is-link' : ''}" cx="${s.ax}" cy="${s.ay}" r="2.4"></circle>`;
	}).join('');

	const buttons = PROFILE_SLOTS.map((s) => {
		const svg = FA_ICONS[s.icon] || '';
		const cls = s.empty ? 'slot-btn is-empty' : (s.href ? 'slot-btn has-href' : 'slot-btn');
		const silentAttr = s.empty ? ' data-silent="1" data-empty="1" aria-disabled="true"' : '';
		return `<button
			type="button"
			class="${cls}"
			data-slot-id="${s.id}"
			style="left:${s.x}%; top:${s.y}%;"
			title="${s.empty ? '空置' : `${s.label} · ${s.tip || s.label}`}"
			aria-label="${s.label}"${silentAttr}
		>${svg}</button>`;
	}).join('');

	return `<div class="profile-inner sao-window" data-profile-card>
		<button class="profile-header" type="button" title="返回主页">${PROFILE.name}</button>
		<div class="profile-stage">
			<img class="profile-character" src="${PROFILE.avatar}" alt="${PROFILE.name}" draggable="false" />
			<svg class="slot-wires" viewBox="0 0 ${PROFILE.stageWidth} ${PROFILE.stageHeight}" preserveAspectRatio="none" aria-hidden="true">
				${lines}
			</svg>
			${buttons}
		</div>
		<div class="profile-divider" aria-hidden="true">
			<svg width="100%" height="16" viewBox="0 0 240 16" preserveAspectRatio="none">
				<path d="M 0 1 L 22 1 L 30 14 L 38 1 L 240 1" fill="none" stroke="var(--sao-panel-border)" stroke-width="1.5" vector-effect="non-scaling-stroke"></path>
			</svg>
		</div>
		<button class="profile-title" type="button" title="查看攻略组记录 · 文章归档">攻略组记录</button>
	</div>`;
}

/* ---------------- 绑定插槽点击与弹出式卡片 ---------------- */
function closeSlotModal() {
	// 关闭弹窗只隐藏界面并卸载播放器控件，不停止音乐（音乐由单例 <audio> 继续播放）
	if (cleanupPlayer) { cleanupPlayer(); cleanupPlayer = null; }
	const modal = document.getElementById('slot-modal');
	if (modal) modal.hidden = true;
}

function ensureSlotModal() {
	let modal = document.getElementById('slot-modal');
	if (modal) return modal;
	modal = document.createElement('div');
	modal.className = 'modal slot-modal';
	modal.id = 'slot-modal';
	modal.hidden = true;
	modal.innerHTML = `
		<button class="modal-backdrop" type="button" aria-label="关闭弹窗"></button>
		<div class="sao-window modal-window slot-modal-window" role="dialog" aria-modal="true">
			<div class="window-body" id="slot-modal-body"></div>
		</div>`;
	document.body.appendChild(modal);

	modal.querySelector('.modal-backdrop').addEventListener('click', closeSlotModal);
	document.addEventListener('keydown', (e) => {
		if (e.key === 'Escape' && !modal.hidden) closeSlotModal();
	});
	modal.querySelector('#slot-modal-body').addEventListener('click', (e) => {
		const a = e.target.closest('a[href]');
		if (a && (!a.target || a.target === '_self')) closeSlotModal();
	});
	return modal;
}

let cleanupPlayer = null;

async function renderLinksHtml() {
	let siteCardHtml;
	try {
		({ siteCardHtml } = await import('./page-content.js?v=5d84644b'));
	} catch {
		return '<p class="empty-hint">这里还没有内容，稍后再来看看吧。</p>';
	}
	const cards = (friends || []).map(siteCardHtml).join('');
	return `<div class="links-popup"><div class="links-grid">${cards || '<p class="empty-hint">这里还没有内容，稍后再来看看吧。</p>'}</div></div>`;
}

export async function openSlotPopup(popup) {
	if (!popup) return;
	// 清理上一次弹窗挂载的控件（不停止正在播放的音乐）
	if (cleanupPlayer) { cleanupPlayer(); cleanupPlayer = null; }

	const modal = ensureSlotModal();
	modal.querySelector('.slot-modal-window')?.setAttribute('aria-label', popup.title || '详情');
	const body = modal.querySelector('#slot-modal-body');

	if (popup.type === 'player') {
		// 歌单播放器按需动态加载：仅在打开歌单弹窗时才下载 player.js
		try {
			const { renderPlayerPanelHtml, mountPlayerPanel } = await import('./player.js?v=5d84644b');
			body.innerHTML = renderPlayerPanelHtml();
			modal.hidden = false;
			cleanupPlayer = mountPlayerPanel(body);
		} catch {
			closeSlotModal();
		}
		return;
	}
	if (popup.type === 'about') {
		body.innerHTML = renderAboutHtml();
		modal.hidden = false;
		return;
	}
	if (popup.type === 'links') {
		body.innerHTML = await renderLinksHtml();
		modal.hidden = false;
		return;
	}
	// 未知弹窗类型：安全关闭，不展示残留内容
	closeSlotModal();
}

export function initProfileCards(scope = document) {
	const cards = scope.querySelectorAll('[data-profile-card]');
	for (const card of cards) {
		if (card.dataset.profileBound === '1') continue;
		card.dataset.profileBound = '1';
		card.addEventListener('click', (e) => {
			const headerBtn = e.target.closest('.profile-header');
			if (headerBtn && card.contains(headerBtn)) {
				const url = new URL('./', ROOT_URL).href;
				if (typeof window.__shellGo === 'function') window.__shellGo(url);
				else window.location.href = url;
				return;
			}
			const titleBtn = e.target.closest('.profile-title');
			if (titleBtn && card.contains(titleBtn)) {
				const url = new URL('archive.html', ROOT_URL).href;
				if (typeof window.__shellGo === 'function') window.__shellGo(url);
				else window.location.href = url;
				return;
			}
			const btn = e.target.closest('.slot-btn');
			if (btn && card.contains(btn)) {
				const cfg = PROFILE_SLOTS.find((s) => s.id === btn.dataset.slotId);
				if (!cfg || cfg.empty) return; // 空置按钮不执行任何功能
				if (cfg.href) {
					const url = new URL(cfg.href, ROOT_URL).href;
					if (/^https?:\/\//i.test(cfg.href)) {
						window.open(url, '_blank', 'noopener');
					} else if (typeof window.__shellGo === 'function') {
						// 站内链接走外壳软导航：只替换中间列，左右两列保持原样、页面不刷新
						window.__shellGo(url);
					} else {
						window.location.href = url;
					}
				}
				return;
			}
		});
	}
}
