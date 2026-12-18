import { icon } from './ui.js';
import { PLAYLIST } from './playlist-data.js';

// ============================================================
//  页面内歌单播放器
//  · HUD 的歌单按钮与歌单页共用同一个 <audio>，可真正暂停并从原位置继续
//  · 音频仅在第一次点击播放时加载；换曲 / 播完自动切到下一首
//  · 曲目优先使用自定义 url，未提供时按网易云单曲 id 加载
//  · 某首音轨不可用或加载超时会自动跳过；全部不可用时提示并停止
// ============================================================
const OUTER_URL = (id) => `https://music.163.com/song/media/outer/url?id=${encodeURIComponent(id)}.mp3`;
const LOAD_TIMEOUT_MS = 12000;

function trackSrc(track) {
  const custom = typeof track.url === 'string' ? track.url.trim() : '';
  if (custom) return custom;
  const id = track.id == null ? '' : String(track.id).trim();
  return id ? OUTER_URL(id) : '';
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = (n) => String(n).padStart(2, '0');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmtTime = (sec) => {
  const s = Number.isFinite(sec) && sec > 0 ? Math.floor(sec) : 0;
  return `${Math.floor(s / 60)}:${pad2(s % 60)}`;
};

export class PlaylistPlayer {
  constructor(cb = {}) {
    this.cb = cb;
    this.tracks = PLAYLIST.tracks || [];
    this.audio = new Audio();
    this.audio.preload = 'none';
    this.audio.volume = 0.85;

    this.index = 0;
    this.loadedIndex = -1;
    this.wantPlaying = false;
    this.playing = false;
    this.loading = false;

    this._failCount = 0;
    this._loadTimer = 0;
    this._failureGuard = false;

    this.el = {
      list: document.getElementById('plTracks'),
      toggle: document.getElementById('plToggle'),
      prev: document.getElementById('plPrev'),
      next: document.getElementById('plNext'),
      nowTitle: document.getElementById('plNowTitle'),
      nowArtist: document.getElementById('plNowArtist'),
      status: document.getElementById('plNowStatus'),
      cur: document.getElementById('plCur'),
      dur: document.getElementById('plDur'),
      bar: document.getElementById('plBar'),
      fill: document.getElementById('plBarFill'),
      cover: document.getElementById('plCover'),
      coverImg: document.getElementById('plCoverImg'),
      volBar: document.getElementById('plVolBar'),
      volVal: document.getElementById('plVolVal'),
      count: document.getElementById('plCount'),
    };
    this._setupPanel();
    this._bindAudio();
    this._bindPanel();
    this._syncUI();
    this._updateProgress(0);
    this._setVolume(this.audio.volume * 100);
  }

  _setupPanel() {
    const { prev, next, count, cover, coverImg, list } = this.el;
    if (prev) prev.innerHTML = icon('prev');
    if (next) next.innerHTML = icon('next');
    if (count) count.textContent = `TRACKLIST · ${this.tracks.length}`;
    if (cover) {
      const fb = cover.querySelector('.pl-cover-fallback');
      if (fb) fb.innerHTML = icon('music');
    }
    if (coverImg) {
      if (PLAYLIST.cover) {
        coverImg.addEventListener('error', () => cover && cover.classList.add('is-error'));
        coverImg.src = PLAYLIST.cover;
      } else if (cover) {
        cover.classList.add('is-error');
      }
    }
    if (list) {
      list.innerHTML = this.tracks.map((t, i) => `<li>
        <button type="button" class="pl-track" data-track="${i}" aria-pressed="false" title="播放 / 暂停 · ${esc(t.title)}">
          <span class="pl-num">${pad2(i + 1)}</span>
          <span class="pl-meta"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></span>
          <span class="pl-dur">${fmtTime(t.duration)}</span>
          <span class="pl-eq" aria-hidden="true"><i></i><i></i><i></i></span>
        </button>
      </li>`).join('');
    }
  }

  _bindAudio() {
    const a = this.audio;
    a.addEventListener('playing', () => {
      this.playing = true;
      this.loading = false;
      this.wantPlaying = true;
      this._failCount = 0;
      this._failureGuard = false;
      this._clearLoadTimer();
      this._syncUI();
    });
    a.addEventListener('pause', () => {
      if (a.ended) return;
      this.playing = false;
      if (!this.wantPlaying) this.loading = false;
      this._syncUI();
    });
    a.addEventListener('waiting', () => {
      if (!this.wantPlaying) return;
      this.loading = true;
      this._syncUI();
    });
    a.addEventListener('ended', () => {
      if (!this.wantPlaying) return;
      this.playing = false;
      this.loading = true;
      this._loadIndex(this.index + 1, true);
    });
    a.addEventListener('loadedmetadata', () => {
      this._clearLoadTimer();
      this._updateProgress();
    });
    a.addEventListener('durationchange', () => this._updateProgress());
    a.addEventListener('canplay', () => {
      this._clearLoadTimer();
      if (!this.wantPlaying && this.loading) {
        this.loading = false;
        this._syncUI();
      }
    });
    a.addEventListener('timeupdate', () => {
      if (this.loadedIndex === this.index) this._updateProgress();
    });
    a.addEventListener('error', () => this._onTrackError());
  }

  _bindPanel() {
    const { toggle, prev, next, list, bar, volBar } = this.el;
    if (toggle) toggle.addEventListener('click', () => this.toggle());
    if (prev) prev.addEventListener('click', () => this.prev());
    if (next) next.addEventListener('click', () => this.next());
    if (list) {
      list.addEventListener('click', (e) => {
        const btn = e.target.closest && e.target.closest('[data-track]');
        if (!btn) return;
        const i = Number(btn.dataset.track);
        if (!Number.isInteger(i) || i < 0 || i >= this.tracks.length) return;
        if (i === this.index && this.loadedIndex === i) this.toggle();
        else this._loadIndex(i, true);
      });
    }
    if (bar) {
      bar.addEventListener('click', (e) => {
        const a = this.audio;
        if (this.loadedIndex !== this.index || !Number.isFinite(a.duration) || a.duration <= 0) return;
        const r = bar.getBoundingClientRect();
        const ratio = clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
        try { a.currentTime = ratio * a.duration; } catch (err) { /* ignore */ }
        this._updateProgress();
      });
    }
    if (volBar) {
      volBar.addEventListener('input', () => this._setVolume(volBar.value));
    }
  }

  _clearLoadTimer() {
    if (this._loadTimer) {
      clearTimeout(this._loadTimer);
      this._loadTimer = 0;
    }
  }

  _armLoadTimer() {
    this._clearLoadTimer();
    this._loadTimer = setTimeout(() => {
      this._loadTimer = 0;
      if (this.wantPlaying && this.loading && this.audio.readyState < 2) this._onTrackError();
    }, LOAD_TIMEOUT_MS);
  }

  // ---------------- public controls ----------------
  _setVolume(value) {
    const raw = Number(value);
    if (!Number.isFinite(raw)) return;
    const pct = Math.round(clamp(raw, 0, 100));
    this.audio.volume = pct / 100;
    const { volBar, volVal } = this.el;
    if (volBar) {
      volBar.value = String(pct);
      volBar.style.setProperty('--vol', `${pct}%`);
      volBar.setAttribute('aria-valuetext', `${pct}%`);
    }
    if (volVal) volVal.textContent = `${pct}%`;
  }

  toggle() {
    if (this.wantPlaying) this.pause();
    else this.resume();
  }

  resume() {
    if (this.wantPlaying || !this.tracks.length) return;
    if (this.loadedIndex === this.index && this.audio.src && !this.audio.error) {
      // same source already loaded: continue from the paused position
      this.wantPlaying = true;
      this.loading = true;
      this._failureGuard = false;
      if (this.audio.ended) { try { this.audio.currentTime = 0; } catch (e) { /* ignore */ } }
      if (this.audio.readyState < 2) this._armLoadTimer();
      this._syncUI();
      this._attemptPlay();
    } else {
      this._loadIndex(this.index, true);
    }
  }

  pause() {
    this.wantPlaying = false;
    this.loading = false;
    this.playing = false;
    this._clearLoadTimer();
    try { if (!this.audio.paused) this.audio.pause(); } catch (e) { /* ignore */ }
    this._syncUI();
  }

  next() { this._loadIndex(this.index + 1, true); }
  prev() { this._loadIndex(this.index - 1, true); }

  // ---------------- internals ----------------
  _loadIndex(i, autoplay) {
    if (!this.tracks.length) return;
    this._clearLoadTimer();
    const n = this.tracks.length;
    this.index = ((i % n) + n) % n;
    this.loadedIndex = this.index;
    this.playing = false;
    this.loading = !!autoplay;
    this.wantPlaying = !!autoplay;
    this._failCount = 0;
    this._failureGuard = false;
    const a = this.audio;
    try { a.pause(); } catch (e) { /* ignore */ }
    const src = trackSrc(this.tracks[this.index]);
    if (src) {
      a.src = src;
    } else {
      try { a.removeAttribute('src'); a.load(); } catch (e) { /* ignore */ }
    }
    this._syncUI();
    this._updateProgress(0);
    if (!src) {
      queueMicrotask(() => this._onTrackError());
      return;
    }
    if (autoplay) {
      try { a.load(); } catch (e) { /* ignore */ }
      this._armLoadTimer();
      this._attemptPlay();
    }
  }

  _attemptPlay() {
    if (!this.wantPlaying) return;
    let p;
    try { p = this.audio.play(); } catch (err) { this._onPlayRejected(err); return; }
    if (p && typeof p.then === 'function') p.then(() => {}, (err) => this._onPlayRejected(err));
  }

  _onPlayRejected(err) {
    if (!this.wantPlaying) return;
    const name = err && err.name;
    if (name === 'AbortError') return;
    if (name === 'NotAllowedError') {
      this.wantPlaying = false;
      this.loading = false;
      this.playing = false;
      this._clearLoadTimer();
      this._syncUI();
      if (this.cb.onToast) this.cb.onToast('浏览器阻止了自动播放，请再点击一次歌单按钮', 'warn');
      return;
    }
    this._onTrackError();
  }

  _onTrackError() {
    if (this._failureGuard) return;
    this._clearLoadTimer();
    this.playing = false;
    this.loading = false;
    if (!this.wantPlaying || !this.tracks.length) {
      this._syncUI();
      return;
    }
    this._failureGuard = true;
    this._failCount++;
    if (this._failCount >= this.tracks.length) {
      this.wantPlaying = false;
      this._failCount = 0;
      this._syncUI();
      if (this.cb.onToast) this.cb.onToast('歌单暂时无法播放，请稍后重试', 'warn');
      return;
    }
    // auto-skip to the next track, preserving the consecutive-failure counter
    const fails = this._failCount;
    this._loadIndex(this.index + 1, true);
    this._failCount = fails;
  }

  _updateProgress(forceTime) {
    const a = this.audio;
    const meta = this.tracks[this.index] || { duration: 0 };
    const dur = (Number.isFinite(a.duration) && a.duration > 0) ? a.duration : (meta.duration || 0);
    const cur = typeof forceTime === 'number' ? forceTime : (Number.isFinite(a.currentTime) ? a.currentTime : 0);
    const pct = dur > 0 ? clamp(cur / dur, 0, 1) * 100 : 0;
    if (this.el.fill) this.el.fill.style.width = `${pct.toFixed(2)}%`;
    if (this.el.cur) this.el.cur.textContent = fmtTime(cur);
    if (this.el.dur) this.el.dur.textContent = fmtTime(dur);
    if (this.el.bar) this.el.bar.setAttribute('aria-valuenow', String(Math.round(pct)));
  }

  _syncUI() {
    const active = !!this.wantPlaying;
    if (this.cb.onState) this.cb.onState(active, this.loading);

    const { toggle, nowTitle, nowArtist, status, list } = this.el;
    const t = this.tracks[this.index];
    if (toggle) {
      toggle.innerHTML = icon(active ? 'pause' : 'play');
      toggle.classList.toggle('is-playing', active);
      toggle.classList.toggle('is-loading', active && this.loading);
      const label = active ? '暂停歌单' : '播放歌单';
      toggle.title = label;
      toggle.setAttribute('aria-label', label);
    }
    if (nowTitle && t) nowTitle.textContent = t.title;
    if (nowArtist && t) nowArtist.textContent = t.artist;
    if (status) status.textContent = active ? (this.loading ? '正在连接…' : (this.playing ? '正在播放' : '继续播放…')) : '已暂停';
    if (list) {
      list.querySelectorAll('.pl-track').forEach((b, i) => {
        const isCur = i === this.index;
        b.classList.toggle('is-active', isCur);
        b.classList.toggle('is-playing', isCur && this.playing);
        b.setAttribute('aria-pressed', isCur ? 'true' : 'false');
      });
    }
  }
}
