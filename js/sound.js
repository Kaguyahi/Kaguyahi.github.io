// SAO 音效模块（音效源：blog.nagi.fun 的 MenuTick / BackSound）
// 预加载 Audio 实例池复用（避免 cloneNode 重新联网缓冲），点击时立即发声且绝不延迟跳转。
import { clamp01 } from './utils.js?v=5d84644b';

const asset = (name) => new URL(`../assets/sounds/${name}`, import.meta.url).href;

const KEY_ENABLED = 'sao-sound-enabled';
const KEY_VOLUME = 'sao-sound-volume';

const SOUNDS = {
	click: { url: asset('MenuTick.mp3'), volume: 0.64 },
	back: { url: asset('BackSound.mp3'), volume: 0.64 },
	// Link Start 开场音效（与原站一致：linkstart 用 EnterMenu.mp3，intro 用 link_start_sao.mp3 作 BGM）
	linkstart: { url: asset('EnterMenu.mp3'), volume: 0.75 },
	intro: { url: asset('link_start_sao.mp3'), volume: 0.5 }
};

const noop = () => {};

class SoundManager {
	constructor() {
		this.pools = new Map();
		this.enabled = true;
		this.masterVolume = 0.7;
		try {
			const e = localStorage.getItem(KEY_ENABLED);
			if (e !== null) this.enabled = e === 'true';
			const v = parseFloat(localStorage.getItem(KEY_VOLUME) ?? '');
			if (!Number.isNaN(v)) this.masterVolume = clamp01(v);
		} catch {}
		this.introAudio = null;
		this.preload();
	}

	preload() {
		for (const [key, cfg] of Object.entries(SOUNDS)) {
			const list = [];
			for (let i = 0; i < 3; i++) {
				const a = new Audio();
				a.src = cfg.url;
				a.preload = 'auto';
				a.volume = clamp01(cfg.volume * this.masterVolume);
				a.load();
				list.push(a);
			}
			this.pools.set(key, { list, cursor: 0 });
		}
	}

	play(type) {
		if (!this.enabled) return;
		const cfg = SOUNDS[type];
		const pool = this.pools.get(type);
		if (!cfg || !pool) return;

		// 优先挑空闲且已缓冲的实例，立即从头播放（同步调用，不阻塞任何跳转）
		let a = pool.list.find((item) => (item.paused || item.ended) && item.readyState >= 2);
		if (!a) {
			a = pool.list[pool.cursor % pool.list.length];
			pool.cursor = (pool.cursor + 1) % pool.list.length;
		}
		a.volume = clamp01(cfg.volume * this.masterVolume);
		try {
			a.pause();
			a.currentTime = 0;
		} catch {}
		a.play().catch(noop);
	}

	// 播放 / 停止 Link Start 开场 BGM（intro）
	playIntroBGM() {
		if (!this.enabled) return;
		const cfg = SOUNDS.intro;
		if (!cfg) return;
		this.stopIntroBGM();
		const a = new Audio(cfg.url);
		a.volume = clamp01(cfg.volume * this.masterVolume);
		a.play().catch(noop);
		this.introAudio = a;
	}

	stopIntroBGM() {
		if (this.introAudio) {
			try {
				this.introAudio.pause();
				this.introAudio.currentTime = 0;
			} catch {}
			this.introAudio = null;
		}
	}
}

export const sound = new SoundManager();

/**
 * 全局音效（事件委托）：
 * - MenuTick：按钮点击、文章条目、目录链接、上一篇/下一篇等点击时立即播放
 * - BackSound：关闭弹窗按钮 / 点击遮罩 / 弹窗打开时按 Esc 键
 * 所有链接均保持浏览器或软导航原本的即时跳转，不做任何延迟拦截。
 */
export function initButtonSounds() {
	document.addEventListener(
		'click',
		(e) => {
			const el = e.target;
			if (!el || el.nodeType !== 1) return;

			if (el.closest('.modal-backdrop')) {
				sound.play('back');
				return;
			}

			const target = el.closest(
				'button:not(:disabled), .slot-btn, a.article-item, .toc-link, .sibling-link'
			);
			if (!target || target.dataset.silent === '1') return;
			sound.play('click');
		},
		{ capture: true }
	);

	// 标签球会持续旋转：pointerdown 落在标签上，但 pointerup / click 时标签已转走，
	// click 事件的 target 会变成共同祖先导致常规委托漏掉。
	// 按与 tagsphere.js 相同的「点击而非拖拽（位移 < 6px）」判定补播音效。
	let tagDown = null;
	document.addEventListener(
		'pointerdown',
		(e) => {
			const el = e.target;
			const tag = el && el.nodeType === 1 ? el.closest('.tagsphere-tag') : null;
			tagDown = tag ? { x: e.clientX, y: e.clientY } : null;
		},
		{ capture: true }
	);
	document.addEventListener(
		'pointerup',
		(e) => {
			if (tagDown && Math.hypot(e.clientX - tagDown.x, e.clientY - tagDown.y) < 6) {
				sound.play('click');
			}
			tagDown = null;
		},
		{ capture: true }
	);
	document.addEventListener('pointercancel', () => { tagDown = null; }, { capture: true });

	document.addEventListener(
		'keydown',
		(e) => {
			if (e.key !== 'Escape') return;
			const anyOpen = [...document.querySelectorAll('.modal')].some((m) => !m.hidden);
			if (anyOpen) sound.play('back');
		},
		{ capture: true }
	);
}
