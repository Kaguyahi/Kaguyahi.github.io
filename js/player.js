// 弹出卡片歌单播放器 —— 播放器写法参考 BladeArt 的 PlaylistPlayer（js/playlist.js）
// 特性：单例 <audio> 支持暂停后从原位置续播；上一首/下一首；点击进度条跳转；音量调节；
//       播放中均衡器动画；某首不可用或超时自动跳过；支持自定义 url 或网易云 id。
//       关闭弹窗只卸载界面，不停止播放；再次打开弹窗会同步当前播放状态。
import { playlistConfig } from './data.js?v=5d84644b';
import { ROOT_URL, escHtml, clamp } from './utils.js?v=5d84644b';

const OUTER_URL = (id) => `https://music.163.com/song/media/outer/url?id=${encodeURIComponent(id)}.mp3`;
const LOAD_TIMEOUT_MS = 10000;

function trackSrc(track) {
	const custom = typeof track.url === 'string' ? track.url.trim() : '';
	if (custom) {
		if (/^https?:\/\//i.test(custom)) return custom;
		return new URL(custom, ROOT_URL).href;
	}
	const id = track.id == null ? '' : String(track.id).trim();
	return id ? OUTER_URL(id) : '';
}

const pad2 = (n) => String(n).padStart(2, '0');
const fmtTime = (sec) => {
	const s = Number.isFinite(sec) && sec > 0 ? Math.floor(sec) : 0;
	return `${Math.floor(s / 60)}:${pad2(s % 60)}`;
};

// 播放器控制图标（沿用 BladeArt 的简洁线条 SVG 风格）
const P_ICONS = {
	music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17.6V6.2l10-2.2v11.4"/><ellipse cx="6.4" cy="17.8" rx="2.6" ry="2.2"/><ellipse cx="16.4" cy="15.6" rx="2.6" ry="2.2"/></svg>',
	play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8.4 5.6 18.6 12 8.4 18.4z"/></svg>',
	pause: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.6 5.4v13.2M15.4 5.4v13.2"/></svg>',
	prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 5.4v13.2M18.2 5.6 8.8 12l9.4 6.4z"/></svg>',
	next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 5.4v13.2M5.8 5.6 15.2 12l-9.4 6.4z"/></svg>'
};

let sharedAudio = null; // 全局共用一个 Audio，关闭弹窗后继续播放，再次打开可续控
const sharedState = {
	index: 0,
	loadedIndex: -1,
	wantPlaying: false,
	playing: false,
	loading: false
};
let loadTimer = 0;
let failCount = 0;
let failureGuard = false;
let ui = null; // 当前挂载的弹窗 UI 元素集合；弹窗关闭时为 null（音频仍继续）

function tracks() {
	return (playlistConfig && playlistConfig.tracks) || [];
}

const clearLoadTimer = () => {
	if (loadTimer) { clearTimeout(loadTimer); loadTimer = 0; }
};
const armLoadTimer = () => {
	clearLoadTimer();
	loadTimer = setTimeout(() => {
		loadTimer = 0;
		if (sharedState.wantPlaying && sharedState.loading && sharedAudio.readyState < 2) onTrackError();
	}, LOAD_TIMEOUT_MS);
};

function updateProgress(forceTime) {
	if (!ui || !sharedAudio) return;
	const list = tracks();
	const meta = list[sharedState.index] || { duration: 0 };
	const dur = Number.isFinite(sharedAudio.duration) && sharedAudio.duration > 0 ? sharedAudio.duration : meta.duration || 0;
	const cur = typeof forceTime === 'number' ? forceTime : Number.isFinite(sharedAudio.currentTime) ? sharedAudio.currentTime : 0;
	const pct = dur > 0 ? clamp(cur / dur, 0, 1) * 100 : 0;
	if (ui.fill) ui.fill.style.width = `${pct.toFixed(2)}%`;
	if (ui.cur) ui.cur.textContent = fmtTime(cur);
	if (ui.dur) ui.dur.textContent = fmtTime(dur);
	if (ui.bar) ui.bar.setAttribute('aria-valuenow', String(Math.round(pct)));
}

function syncUI() {
	if (!ui) return;
	const st = sharedState;
	const list = tracks();
	const active = !!st.wantPlaying;
	const t = list[st.index];
	if (ui.toggle) {
		ui.toggle.innerHTML = active ? P_ICONS.pause : P_ICONS.play;
		ui.toggle.classList.toggle('is-playing', active);
		ui.toggle.classList.toggle('is-loading', active && st.loading);
		const label = active ? '暂停歌单' : '播放歌单';
		ui.toggle.title = label;
		ui.toggle.setAttribute('aria-label', label);
	}
	if (t && ui.nowTitle) ui.nowTitle.textContent = t.title;
	if (t && ui.nowArtist) ui.nowArtist.textContent = t.artist || '';
	if (ui.list) {
		ui.list.querySelectorAll('.pl-track').forEach((b, i) => {
			const isCur = i === st.index;
			b.classList.toggle('is-active', isCur);
			b.classList.toggle('is-playing', isCur && st.playing);
			b.setAttribute('aria-pressed', isCur ? 'true' : 'false');
		});
	}
}

function attemptPlay() {
	if (!sharedState.wantPlaying || !sharedAudio) return;
	let p;
	try { p = sharedAudio.play(); } catch { onPlayRejected({ name: 'UnknownError' }); return; }
	if (p && typeof p.then === 'function') {
		p.then(() => {}, (err) => onPlayRejected(err));
	}
}

function onPlayRejected(err) {
	if (!sharedState.wantPlaying) return;
	const name = err && err.name;
	if (name === 'AbortError') return;
	if (name === 'NotAllowedError') {
		// 浏览器拦截自动播放：等待用户手动点击播放键
		sharedState.wantPlaying = false;
		sharedState.loading = false;
		sharedState.playing = false;
		clearLoadTimer();
		syncUI();
		return;
	}
	onTrackError();
}

function onTrackError() {
	if (failureGuard) return;
	clearLoadTimer();
	sharedState.playing = false;
	sharedState.loading = false;
	const list = tracks();
	if (!sharedState.wantPlaying || !list.length) { syncUI(); return; }
	failureGuard = true;
	failCount++;
	if (failCount >= list.length) {
		sharedState.wantPlaying = false;
		failCount = 0;
		syncUI();
		return;
	}
	const fails = failCount;
	loadIndex(sharedState.index + 1, true);
	failCount = fails;
}

function loadIndex(i, autoplay) {
	const list = tracks();
	if (!list.length || !sharedAudio) return;
	clearLoadTimer();
	const n = list.length;
	sharedState.index = ((i % n) + n) % n;
	sharedState.loadedIndex = sharedState.index;
	sharedState.playing = false;
	sharedState.loading = !!autoplay;
	sharedState.wantPlaying = !!autoplay;
	failCount = 0;
	failureGuard = false;
	try { sharedAudio.pause(); } catch {}
	const src = trackSrc(list[sharedState.index]);
	if (src) sharedAudio.src = src;
	else try { sharedAudio.removeAttribute('src'); sharedAudio.load(); } catch {}
	syncUI();
	updateProgress(0);
	if (!src) { queueMicrotask(onTrackError); return; }
	if (autoplay) {
		try { sharedAudio.load(); } catch {}
		armLoadTimer();
		attemptPlay();
	}
}

function resume() {
	const list = tracks();
	if (sharedState.wantPlaying || !list.length || !sharedAudio) return;
	if (sharedState.loadedIndex === sharedState.index && sharedAudio.src && !sharedAudio.error) {
		sharedState.wantPlaying = true;
		sharedState.loading = true;
		failureGuard = false;
		if (sharedAudio.ended) try { sharedAudio.currentTime = 0; } catch {}
		if (sharedAudio.readyState < 2) armLoadTimer();
		syncUI();
		attemptPlay();
	} else {
		loadIndex(sharedState.index, true);
	}
}

function pause() {
	sharedState.wantPlaying = false;
	sharedState.loading = false;
	sharedState.playing = false;
	clearLoadTimer();
	try { if (sharedAudio && !sharedAudio.paused) sharedAudio.pause(); } catch {}
	syncUI();
}

function toggle() { if (sharedState.wantPlaying) pause(); else resume(); }

/* 音频核心事件：只绑定一次，弹窗关闭后仍负责自动切歌与状态更新 */
function ensureAudio() {
	if (sharedAudio) return sharedAudio;
	sharedAudio = new Audio();
	sharedAudio.preload = 'none';
	sharedAudio.volume = 0.3;
	const audio = sharedAudio;

	audio.addEventListener('playing', () => {
		sharedState.playing = true;
		sharedState.loading = false;
		sharedState.wantPlaying = true;
		failCount = 0;
		failureGuard = false;
		clearLoadTimer();
		syncUI();
	});
	audio.addEventListener('pause', () => {
		if (audio.ended) return;
		sharedState.playing = false;
		if (!sharedState.wantPlaying) sharedState.loading = false;
		syncUI();
	});
	audio.addEventListener('waiting', () => {
		if (!sharedState.wantPlaying) return;
		sharedState.loading = true;
		syncUI();
	});
	audio.addEventListener('ended', () => {
		if (!sharedState.wantPlaying) return;
		sharedState.playing = false;
		sharedState.loading = true;
		loadIndex(sharedState.index + 1, true);
	});
	audio.addEventListener('loadedmetadata', () => { clearLoadTimer(); updateProgress(); });
	audio.addEventListener('durationchange', () => updateProgress());
	audio.addEventListener('timeupdate', () => {
		if (sharedState.loadedIndex === sharedState.index) updateProgress();
	});
	audio.addEventListener('error', () => onTrackError());
	return sharedAudio;
}

export function renderPlayerPanelHtml() {
	const cfg = playlistConfig || { tracks: [] };
	const list = cfg.tracks || [];
	const coverHtml = cfg.cover
		? `<div class="pl-cover"><img src="${escHtml(cfg.cover)}" alt="歌单封面" loading="lazy" referrerpolicy="no-referrer" /><span class="pl-cover-fallback">${P_ICONS.music}</span></div>`
		: `<div class="pl-cover is-error"><span class="pl-cover-fallback">${P_ICONS.music}</span></div>`;

	return `<div class="pl-card">
		<div class="pl-now">
			${coverHtml}
			<div class="pl-info">
				<h4 id="plNowTitle">-</h4>
				<p id="plNowArtist">-</p>
				<div class="pl-progress">
					<span id="plCur">0:00</span>
					<div class="pl-bar" id="plBar" role="slider" aria-label="播放进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" title="点击跳转进度"><i id="plBarFill"></i></div>
					<span id="plDur">0:00</span>
				</div>
				<div class="pl-controls">
					<button type="button" class="pl-btn" id="plPrev" title="上一首" aria-label="上一首">${P_ICONS.prev}</button>
					<button type="button" class="pl-btn pl-main-btn" id="plToggle" title="播放歌单" aria-label="播放歌单">${P_ICONS.play}</button>
					<button type="button" class="pl-btn" id="plNext" title="下一首" aria-label="下一首">${P_ICONS.next}</button>
					<div class="pl-volume">
						<span class="pl-vol-label">音量</span>
						<input type="range" class="pl-vol-bar" id="plVolBar" min="0" max="100" step="1" value="30" aria-label="音量" aria-valuetext="30%" />
						<span class="pl-vol-val" id="plVolVal">30%</span>
					</div>
				</div>
			</div>
		</div>
		<div class="pl-list-head"><span>歌单曲目</span><em>TRACKLIST · ${list.length}</em></div>
		<ul class="pl-tracks" id="plTracks">${list
			.map(
				(t, i) => `<li>
				<button type="button" class="pl-track" data-track="${i}" aria-pressed="false" title="播放 / 暂停 · ${escHtml(t.title)}">
					<span class="pl-num">${pad2(i + 1)}</span>
					<span class="pl-meta"><b>${escHtml(t.title)}</b><small>${escHtml(t.artist)}</small></span>
					<span class="pl-dur">${fmtTime(t.duration)}</span>
					<span class="pl-eq" aria-hidden="true"><i></i><i></i><i></i></span>
				</button>
			</li>`
			)
			.join('')}</ul>
	</div>`;
}

export function mountPlayerPanel(container) {
	const list = tracks();
	if (!container || !list.length) return () => {};
	const audio = ensureAudio();
	const st = sharedState;

	ui = {
		list: container.querySelector('#plTracks'),
		toggle: container.querySelector('#plToggle'),
		prev: container.querySelector('#plPrev'),
		next: container.querySelector('#plNext'),
		nowTitle: container.querySelector('#plNowTitle'),
		nowArtist: container.querySelector('#plNowArtist'),
		cur: container.querySelector('#plCur'),
		dur: container.querySelector('#plDur'),
		bar: container.querySelector('#plBar'),
		fill: container.querySelector('#plBarFill'),
		volBar: container.querySelector('#plVolBar'),
		volVal: container.querySelector('#plVolVal')
	};

	const onPrev = () => loadIndex(st.index - 1, true);
	const onNext = () => loadIndex(st.index + 1, true);
	ui.prev?.addEventListener('click', onPrev);
	ui.next?.addEventListener('click', onNext);
	ui.toggle?.addEventListener('click', toggle);

	const onListClick = (e) => {
		const btn = e.target.closest && e.target.closest('[data-track]');
		if (!btn) return;
		const i = Number(btn.dataset.track);
		if (!Number.isInteger(i) || i < 0 || i >= list.length) return;
		if (i === st.index && st.loadedIndex === i) toggle();
		else loadIndex(i, true);
	};
	ui.list?.addEventListener('click', onListClick);

	const onBarClick = (e) => {
		if (st.loadedIndex !== st.index || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
		const r = ui.bar.getBoundingClientRect();
		const ratio = clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
		try { audio.currentTime = ratio * audio.duration; } catch {}
		updateProgress();
	};
	ui.bar?.addEventListener('click', onBarClick);

	const onVolInput = () => {
		const pct = Math.round(clamp(Number(ui.volBar.value), 0, 100));
		audio.volume = pct / 100;
		ui.volBar.style.setProperty('--vol', `${pct}%`);
		ui.volBar.setAttribute('aria-valuetext', `${pct}%`);
		if (ui.volVal) ui.volVal.textContent = `${pct}%`;
	};
	ui.volBar?.addEventListener('input', onVolInput);

	// Initialize UI state for existing shared audio
	const volPct = Math.round(audio.volume * 100);
	if (ui.volBar) { ui.volBar.value = String(volPct); ui.volBar.style.setProperty('--vol', `${volPct}%`); }
	if (ui.volVal) ui.volVal.textContent = `${volPct}%`;

	syncUI();
	updateProgress();

	const mounted = ui;
	const cleanup = () => {
		// 关闭弹窗：只卸载界面与按钮监听，不暂停音频，音乐继续播放
		mounted.prev?.removeEventListener('click', onPrev);
		mounted.next?.removeEventListener('click', onNext);
		mounted.toggle?.removeEventListener('click', toggle);
		mounted.list?.removeEventListener('click', onListClick);
		mounted.bar?.removeEventListener('click', onBarClick);
		mounted.volBar?.removeEventListener('input', onVolInput);
		if (ui === mounted) ui = null;
	};

	return cleanup;
}
