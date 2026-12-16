import { LINKS, MODULES, MENU_ORDER, WORLD, moduleById } from './config.js';
import { TAU } from './utils.js';

export const ICONS = {
  castle: '<path d="M4 21V10h3V7h3v3h4V7h3v3h3v11M2.5 21h19M10 21v-5h4v5M8.4 12.4h1.4M14.2 12.4h1.4"/>',
  clock: '<circle cx="12" cy="12" r="8.2"/><path d="M12 7.4v5l3.2 2M12 2.2v1.6M12 20.2v1.6M2.2 12h1.6M20.2 12h1.6"/>',
  home: '<path d="M3 11.4 12 4l9 7.4M5.6 9.8V20h12.8V9.8M9.6 20v-5.6h4.8V20M8 8.2l1.5-2M16 8.2l-1.5-2"/>',
  portal: '<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="4.4"/><path d="M12 3.6v3.2M12 17.2v3.2M3.6 12h3.2M17.2 12h3.2M12 9.4a2.6 2.6 0 0 1 2.6 2.6"/>',
  anvil: '<path d="M3.4 8.6h12.4c2 0 3.4 1 3.4 2.2 0 1.1-1.6 1.7-3 1.7h-1.7l1 4.1h3.1v2.8H5.2v-2.8h3.2l1-4.1H3.4zM14.6 2.2l6.4 6.4M15 2.4l3.8 3.8-2.6 2.6-3.8-3.8z"/>',
  tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.3"/>',
  book: '<path d="M12 6.4C9.6 4.8 6.2 4.4 3.2 5.4v13c3-1 6.4-.6 8.8 1 2.4-1.6 5.8-2 8.8-1v-13c-3-1-6.4-.6-8.8 1zM12 6.4v13M5.8 9.2c1.4-.2 2.7 0 4 .5M5.8 12.4c1.4-.2 2.7 0 4 .5M14.2 9.7c1.3-.5 2.6-.7 4-.5M14.2 12.9c1.3-.5 2.6-.7 4-.5"/>',
  volume: '<path d="M4 9.2v5.6h3.8L13 18.4V5.6L7.8 9.2H4zM16.2 9.2a4 4 0 0 1 0 5.6M18.8 6.6a7.8 7.8 0 0 1 0 10.8"/>',
  mute: '<path d="M4 9.2v5.6h3.8L13 18.4V5.6L7.8 9.2H4zM16.4 9.4l5 5.2M21.4 9.4l-5 5.2"/>',
  fullscreen: '<path d="M4.2 9V4.2H9M15 4.2h4.8V9M19.8 15v4.8H15M9 19.8H4.2V15"/>',
  zoomIn: '<circle cx="10.8" cy="10.8" r="6.6"/><path d="M10.8 8v5.6M8 10.8h5.6M15.7 15.7l4.7 4.7"/>',
  zoomOut: '<circle cx="10.8" cy="10.8" r="6.6"/><path d="M8 10.8h5.6M15.7 15.7l4.7 4.7"/>',
  target: '<circle cx="12" cy="12" r="6.2"/><circle cx="12" cy="12" r="1.9"/><path d="M12 2.6v3M12 18.4v3M2.6 12h3M18.4 12h3"/>',
  sword: '<path d="M5 19l2.4-2.4M4 20l2-2M7.5 16.5l9.8-11.8L20 4l-.7 2.7L7.5 16.5zM6 14.6l3.4 3.4M4.6 18.2l1.2 1.2"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  diamond: '<path d="M12 2.5 21.5 12 12 21.5 2.5 12z"/>',
  check: '<path d="M4.5 12.5l5 5 10-11"/>',
};

export function icon(name, cls = '') {
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.diamond}</svg>`;
}

const MAP = { size: 380, c: 190, scale: 142 / 31.6 };
const hasTextSelection = () => {
  const sel = window.getSelection && window.getSelection();
  return !!(sel && !sel.isCollapsed && sel.toString().trim());
};
const shadeHex = (hex, f) => {
  let h = String(hex || '#0b7fa0').replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16) || 0;
  return `rgb(${Math.round(((n >> 16) & 255) * f)}, ${Math.round(((n >> 8) & 255) * f)}, ${Math.round((n & 255) * f)})`;
};
export const SEARCH_ENGINES = {
  bing: { label: 'Bing', tag: 'BING', url: 'https://www.bing.com/search?q=' },
  google: { label: 'Google', tag: 'GOOGLE', url: 'https://www.google.com/search?q=' },
  yandex: { label: 'Yandex', tag: 'YANDEX', url: 'https://yandex.com/search/?text=' },
};

export class GameUI {
  constructor(cb) {
    this.cb = cb;
    this.modules = MODULES;
    this.byId = Object.fromEntries(MODULES.map((m) => [m.id, m]));
    this.pos = Object.fromEntries(MODULES.map((m) => {
      const a = (m.angle * Math.PI) / 180;
      return [m.id, { x: Math.cos(a) * m.radius, z: Math.sin(a) * m.radius, a }];
    }));
    this.nearbyId = null;
    this.hoverId = null;
    this.menuOpen = false;
    this.teleportOpen = false;
    this.searchEngine = 'bing';
    this.theme = 'dark';
    this._buildCompass();
    this._buildLabels();
    this._buildMenu();
    this._bind();
    this._buildMapStatic();
    this._clockTimer = setInterval(() => this._tickClock(), 1000);
    this._tickClock();
  }

  // ---------------- bindings ----------------
  _bind() {
    const $ = (id) => document.getElementById(id);
    $('linkStartBtn').addEventListener('click', () => this.cb.onStart && this.cb.onStart());
    $('btnSound').innerHTML = icon('volume');
    $('btnFull').innerHTML = icon('fullscreen');
    $('btnZoomIn').innerHTML = icon('zoomIn');
    $('btnZoomOut').innerHTML = icon('zoomOut');
    $('btnResetView').innerHTML = icon('target');
    $('btnSound').addEventListener('click', () => this.cb.onToggleSound && this.cb.onToggleSound());
    $('btnFull').addEventListener('click', () => this.cb.onFullscreen && this.cb.onFullscreen());
    $('btnZoomIn').addEventListener('click', () => this.cb.onZoomIn && this.cb.onZoomIn());
    $('btnZoomOut').addEventListener('click', () => this.cb.onZoomOut && this.cb.onZoomOut());
    $('btnResetView').addEventListener('click', () => this.cb.onResetView && this.cb.onResetView());
    $('btnMenu').addEventListener('click', () => this.openMenu());
    $('menuClose').addEventListener('click', () => this.closeMenu());
    $('tpBack').addEventListener('click', () => this.cb.onTeleportBack && this.cb.onTeleportBack());
    $('menuOverlay').addEventListener('click', (e) => { if (e.target.id === 'menuOverlay' || e.target.classList.contains('menu-backdrop')) this.closeMenu(); });
    const mm = $('minimap');
    mm.addEventListener('click', (e) => {
      const r = mm.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * MAP.size;
      const py = ((e.clientY - r.top) / r.height) * MAP.size;
      const wx = (px - MAP.c) / MAP.scale;
      const wz = (py - MAP.c) / MAP.scale;
      if (Math.hypot(wx, wz) < 30.5 && this.cb.onMinimapClick) this.cb.onMinimapClick(wx, wz);
    });
    this._bindSearch();
    this._bindSettings();
  }

  // ---------------- theme / settings ----------------
  _bindSettings() {
    let saved = null;
    try { saved = localStorage.getItem('aincrad:theme'); } catch (e) { /* ignore */ }
    const initial = (document.documentElement.dataset.theme === 'light' || saved === 'light') ? 'light' : 'dark';
    document.querySelectorAll('.theme-option').forEach((b) => {
      b.addEventListener('click', () => {
        if (hasTextSelection()) return;
        this.setTheme(b.dataset.themeOption);
      });
    });
    this.setTheme(initial, false);
  }
  setTheme(theme, persist = true) {
    const t = theme === 'light' ? 'light' : 'dark';
    const changed = this.theme !== t;
    this.theme = t;
    document.documentElement.dataset.theme = t;
    if (persist) {
      try { localStorage.setItem('aincrad:theme', t); } catch (e) { /* ignore */ }
    }
    document.querySelectorAll('.theme-option').forEach((b) => {
      const on = b.dataset.themeOption === t;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    if (changed && this._mapCanvas) this._buildMapStatic();
    if (changed && this.cb.onThemeChange) this.cb.onThemeChange(t);
  }

  // ---------------- chat search ----------------
  _bindSearch() {
    const $ = (id) => document.getElementById(id);
    this._searchPanel = $('hudLog');
    this._searchInput = $('searchInput');
    this._engineBtn = $('engineBtn');
    this._engineMenu = $('engineMenu');
    this._engineLabel = $('engineLabel');
    const input = this._searchInput;
    const btn = this._engineBtn;
    const menu = this._engineMenu;
    const panel = this._searchPanel;
    const sendBtn = $('sendBtn');
    let saved = 'bing';
    try {
      const v = localStorage.getItem('aincrad:engine');
      if (v && SEARCH_ENGINES[v]) saved = v;
    } catch (e) { /* ignore */ }
    this.searchEngine = saved;
    this._applySearchEngine(false);
    this._setSearchPlaceholder();
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = menu.classList.contains('hidden');
      if (open) {
        menu.classList.remove('hidden');
        btn.setAttribute('aria-expanded', 'true');
      } else {
        this._closeEngineMenu();
      }
    });
    menu.querySelectorAll('.engine-opt').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        this.searchEngine = b.dataset.engine;
        this._applySearchEngine(true);
      });
    });
    input.addEventListener('focus', () => {
      this._setSearchPlaceholder();
      panel.classList.add('is-typing');
      if (this.cb.onSearchFocus) this.cb.onSearchFocus();
    });
    input.addEventListener('blur', () => {
      this._setSearchPlaceholder();
      panel.classList.remove('is-typing');
      this._closeEngineMenu();
    });
    input.addEventListener('input', () => input.classList.remove('is-shake'));
    const submitSearch = () => {
      const q = input.value.trim();
      if (!q) {
        input.classList.remove('is-shake');
        void input.offsetWidth;
        input.classList.add('is-shake');
        input.focus();
        return;
      }
      const eng = SEARCH_ENGINES[this.searchEngine] || SEARCH_ENGINES.bing;
      const url = eng.url + encodeURIComponent(q);
      if (this.cb.onSearch) this.cb.onSearch(url, q, this.searchEngine);
      else window.location.href = url;
    };
    if (sendBtn) {
      sendBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        submitSearch();
      });
    }
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        submitSearch();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        input.blur();
      }
    });
    document.addEventListener('pointerdown', (e) => {
      if (!panel.contains(e.target)) {
        this._closeEngineMenu();
        if (document.activeElement === input) input.blur();
      } else if (!btn.contains(e.target) && !menu.contains(e.target)) {
        this._closeEngineMenu();
      }
    });
  }
  _closeEngineMenu() {
    if (this._engineMenu) this._engineMenu.classList.add('hidden');
    if (this._engineBtn) this._engineBtn.setAttribute('aria-expanded', 'false');
  }
  _applySearchEngine(focus = false) {
    const key = SEARCH_ENGINES[this.searchEngine] ? this.searchEngine : 'bing';
    const eng = SEARCH_ENGINES[key];
    this.searchEngine = key;
    if (!this._engineBtn) return;
    this._engineBtn.dataset.engine = key;
    this._engineLabel.textContent = eng.tag;
    this._engineBtn.title = `搜索引擎：${eng.label}（点击切换）`;
    this._engineMenu.querySelectorAll('.engine-opt').forEach((b) => {
      const on = b.dataset.engine === key;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    try { localStorage.setItem('aincrad:engine', key); } catch (e) { /* ignore */ }
    if (focus) {
      this._closeEngineMenu();
      this._searchInput.focus();
    }
  }
  _setSearchPlaceholder() {
    if (!this._searchInput) return;
    this._searchInput.placeholder = document.activeElement === this._searchInput ? '输入关键词，再按 Enter 搜索…' : '按 Enter 聚焦搜索…';
  }
  focusSearch() {
    if (!this._searchInput) return;
    this._closeEngineMenu();
    this._searchInput.focus();
    if (this._searchInput.value) this._searchInput.select();
  }
  blurSearch() {
    if (this._searchInput && document.activeElement === this._searchInput) this._searchInput.blur();
    this._closeEngineMenu();
  }
  isSearchFocused() {
    return !!this._searchInput && document.activeElement === this._searchInput;
  }

  // ---------------- compass ----------------
  _buildCompass() {
    const strip = document.getElementById('compassStrip');
    const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
    let html = '';
    for (let j = 0; j < 72; j++) {
      const deg = -360 + j * 15;
      const norm = ((deg % 360) + 360) % 360;
      const label = names[norm];
      if (label) {
        const cls = norm === 0 ? 'major north' : (norm % 90 === 0 ? 'major' : 'major');
        html += `<span class="${cls}" style="width:28px;flex:0 0 28px">${label}<i></i></span>`;
      } else {
        html += `<span style="width:28px;flex:0 0 28px"><i style="height:5px;opacity:.6"></i></span>`;
      }
    }
    strip.innerHTML = html;
    this._compassLast = null;
  }
  updateCompass(headingDeg) {
    const h = ((headingDeg % 360) + 360) % 360;
    if (this._compassLast !== null && Math.abs(h - this._compassLast) < 0.2) return;
    this._compassLast = h;
    const x = (24 + h / 15) * 28;
    document.getElementById('compassStrip').style.transform = `translateX(${(165 - x).toFixed(1)}px)`;
  }

  // ---------------- world labels ----------------
  _buildLabels() {
    const wrap = document.getElementById('worldLabels');
    this.labels = {};
    for (const mod of MODULES) {
      const el = document.createElement('button');
      el.className = 'world-label';
      el.dataset.id = mod.id;
      el.style.setProperty('--c', mod.color);
      el.setAttribute('aria-label', `${mod.title} · ${mod.building}`);
      el.innerHTML = `<div class="wl-inner"><div class="wl-pin">${icon(mod.icon)}</div><div class="wl-plate"><span class="wl-index">${mod.index}</span><div class="wl-text"><div class="wl-title">${mod.title}<small>${mod.building}</small></div><div class="wl-en">${mod.en}</div></div></div></div>`;
      el.addEventListener('click', (e) => { e.stopPropagation(); this.cb.onLabelClick && this.cb.onLabelClick(mod.id); });
      el.addEventListener('pointerenter', () => { this.cb.onLabelHover && this.cb.onLabelHover(mod.id, true); });
      el.addEventListener('pointerleave', () => { this.cb.onLabelHover && this.cb.onLabelHover(mod.id, false); });
      wrap.appendChild(el);
      this.labels[mod.id] = el;
    }
  }
  updateLabel(id, x, y, visible, near, far) {
    const el = this.labels[id];
    if (!el) return;
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    el.classList.toggle('is-visible', visible);
    el.classList.toggle('is-near', near);
    el.classList.toggle('is-far', !!far && !near);
  }
  setLabelHover(id, on) {
    if (id && this.labels[id]) this.labels[id].classList.toggle('is-hover', on);
  }

  // ---------------- menu ----------------
  _switchMenuTab(tab) {
    const tabs = document.querySelectorAll('.side-tabs li');
    tabs.forEach((t) => t.classList.toggle('active', t.dataset.tab === tab));
    const grid = document.getElementById('menuGrid');
    const panel = document.getElementById('playlistPanel');
    const settingsPanel = document.getElementById('settingsPanel');
    const head = document.querySelector('.menu-main-head');
    const isPlaylist = tab === 'playlist';
    const isSettings = tab === 'settings';
    grid.style.display = (isPlaylist || isSettings) ? 'none' : '';
    head.style.display = isPlaylist ? 'none' : '';
    panel.classList.toggle('hidden', !isPlaylist);
    settingsPanel.classList.toggle('hidden', !isSettings);
    if (isPlaylist) {
      // 懒加载：首次切到歌单时才插入 src，避免打开/刷新页面即请求并播放
      const frame = panel.querySelector('#playlistFrame');
      if (frame && !frame.src && frame.dataset.src) frame.src = frame.dataset.src;
      const h3 = head.querySelector('h3');
      h3.innerHTML = '歌单 <small>NOW PLAYING</small>';
      head.querySelector('span').textContent = '网易云音乐 · 外链播放器';
    } else if (isSettings) {
      const h3 = head.querySelector('h3');
      h3.innerHTML = '系统设置 <small>SETTINGS</small>';
      head.querySelector('span').textContent = '外观与偏好';
    } else {
      const h3 = head.querySelector('h3');
      h3.innerHTML = '快速传送 <small>SELECT DESTINATION</small>';
      head.querySelector('span').textContent = `${MENU_ORDER.filter((id) => LINKS[id]).length} / ${MENU_ORDER.length} 传送门已链接`;
    }
  }
  _buildMenu() {
    const grid = document.getElementById('menuGrid');
    const linkedCount = MENU_ORDER.filter((id) => LINKS[id]).length;
    document.getElementById('menuLinkState').textContent = `${linkedCount} / ${MENU_ORDER.length} 传送门已链接`;
    grid.innerHTML = '';
    for (const id of MENU_ORDER) {
      const mod = this.byId[id];
      const linked = !!LINKS[id];
      const btn = document.createElement('button');
      btn.className = 'menu-card';
      btn.dataset.id = id;
      btn.style.setProperty('--c', mod.color);
      btn.innerHTML = `
        <div class="mc-icon">${icon(mod.icon)}</div>
        <div class="mc-body">
          <div class="mc-top"><span class="mc-index">${mod.index}</span><span class="mc-title">${mod.title}</span><span class="mc-building">${mod.building}</span></div>
          <div class="mc-en">${mod.en}</div>
          <div class="mc-desc">${mod.desc}</div>
        </div>
        <div class="mc-right">
          <span class="mc-state ${linked ? 'is-linked' : ''}"><i></i>${linked ? '已链接' : '待配置'}</span>
          <span class="mc-go">›</span>
        </div>`;
      btn.addEventListener('click', () => {
        if (hasTextSelection()) return;
        this.cb.onMenuSelect && this.cb.onMenuSelect(id);
      });
      grid.appendChild(btn);
    }
    // 绑定左侧菜单标签页切换
    document.querySelectorAll('.side-tabs li').forEach((li) => {
      li.addEventListener('click', () => {
        if (hasTextSelection()) return;
        const tab = li.dataset.tab;
        if (!tab) return;
        this._switchMenuTab(tab);
      });
    });
  }
  openMenu() {
    if (this.teleportOpen) return;
    this.menuOpen = true;
    document.body.classList.add('is-menu');
    document.getElementById('menuOverlay').classList.remove('hidden');
    this._tickClock();
    if (this.cb.onMenuOpen) this.cb.onMenuOpen();
  }
  closeMenu(fromCb = false) {
    if (!this.menuOpen) return;
    this.menuOpen = false;
    document.body.classList.remove('is-menu');
    document.getElementById('menuOverlay').classList.add('hidden');
    if (!fromCb && this.cb.onMenuClose) this.cb.onMenuClose();
    else if (fromCb && this.cb.onMenuClose) this.cb.onMenuClose();
  }
  toggleMenu() { this.menuOpen ? this.closeMenu() : this.openMenu(); }
  _tickClock() {
    const d = new Date();
    const el = document.getElementById('menuClock');
    if (el) el.textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
  }
  updateLinkStates() {
    const linkedCount = MENU_ORDER.filter((id) => LINKS[id]).length;
    document.getElementById('menuLinkState').textContent = `${linkedCount} / ${MENU_ORDER.length} 传送门已链接`;
    document.querySelectorAll('.menu-card').forEach((card) => {
      const linked = !!LINKS[card.dataset.id];
      const st = card.querySelector('.mc-state');
      st.classList.toggle('is-linked', linked);
      st.innerHTML = `<i></i>${linked ? '已链接' : '待配置'}`;
    });
  }

  // ---------------- HUD ----------------
  showHud() {
    document.getElementById('hud').classList.remove('is-hidden');
    document.body.classList.add('is-playing');
  }
  setSoundUI(muted) {
    const b = document.getElementById('btnSound');
    b.innerHTML = icon(muted ? 'mute' : 'volume');
    b.classList.toggle('is-off', muted);
  }
  setNearby(inter) {
    const id = inter ? inter.id : null;
    if (id === this.nearbyId) return;
    this.nearbyId = id;
    const p = document.getElementById('hudPrompt');
    for (const mid in this.labels) this.labels[mid].classList.toggle('is-near', mid === id);
    if (!inter) { p.classList.remove('show'); return; }
    const mod = inter.mod;
    p.style.setProperty('--c', mod.color);
    document.getElementById('promptIcon').innerHTML = icon(mod.icon);
    document.getElementById('promptLabel').textContent = `${mod.verb} · ${mod.building}　→　${mod.title}`;
    p.classList.add('show');
  }
  setHover(id) {
    if (id === this.hoverId) return;
    if (this.hoverId) this.labels[this.hoverId]?.classList.remove('is-hover');
    this.hoverId = id;
    if (id) this.labels[id]?.classList.add('is-hover');
  }
  updateCoords(x, z) {
    const el = document.getElementById('coords');
    const sx = Math.round(x).toString().padStart(3, '0');
    const sz = Math.round(z).toString().padStart(3, '0');
    el.textContent = `X ${sx} · Z ${sz}`;
  }
  setMapHint(text) {
    const el = document.getElementById('mapHint');
    if (el && el.textContent !== text) el.textContent = text;
  }
  pushLog(text, type = '') {
    const wrap = document.getElementById('chatBody');
    if (!wrap) return;
    const line = document.createElement('div');
    line.className = 'log-line ' + type;
    line.innerHTML = `<b>SYS //</b><span>${text}</span>`;
    wrap.appendChild(line);
    while (wrap.children.length > 40) wrap.removeChild(wrap.firstChild);
    wrap.scrollTop = wrap.scrollHeight;
  }
  toast(text, type = '') {
    const stack = document.getElementById('toastStack');
    const t = document.createElement('div');
    t.className = 'toast ' + type;
    t.textContent = text;
    stack.appendChild(t);
    setTimeout(() => { t.classList.add('out'); }, 2400);
    setTimeout(() => { t.remove(); }, 2850);
    while (stack.children.length > 3) stack.removeChild(stack.firstChild);
  }

  // ---------------- start screen ----------------
  setStartLoading(on) {
    const s = document.getElementById('startScreen');
    s.classList.toggle('is-loading', on);
    document.getElementById('linkStartBtn').disabled = on;
  }
  setStartProgress(pct, text, step = 0) {
    const p = Math.round(Math.max(0, Math.min(100, pct)));
    document.getElementById('slFill').style.width = p + '%';
    document.getElementById('slPct').textContent = p + '%';
    if (text) document.getElementById('slLog').textContent = text;
    document.querySelectorAll('.sl-steps i').forEach((el, i) => el.classList.toggle('on', i <= step));
  }
  hideStart() {
    const s = document.getElementById('startScreen');
    s.classList.add('is-out');
    setTimeout(() => { s.style.display = 'none'; }, 1400);
  }
  hideStartImmediate() {
    const s = document.getElementById('startScreen');
    s.classList.add('is-out');
    s.style.display = 'none';
  }

  // ---------------- teleport ----------------
  showTeleport(mod) {
    this.teleportOpen = true;
    const ov = document.getElementById('teleportOverlay');
    ov.classList.remove('hidden', 'is-unlinked');
    ov.style.setProperty('--tp-c', mod.color);
    document.getElementById('tpIcon').innerHTML = icon(mod.icon);
    document.getElementById('tpTitle').textContent = mod.building;
    document.getElementById('tpSub').textContent = `正在连接 · ${mod.title} / ${mod.en}`;
    document.getElementById('tpStatus').textContent = '建立精神链接中…';
    const bar = document.getElementById('tpBarFill');
    bar.style.width = '0%';
  }
  setTeleportProgress(pct, text) {
    document.getElementById('tpBarFill').style.width = Math.round(pct * 100) + '%';
    if (text) document.getElementById('tpStatus').textContent = text;
  }
  setTeleportUnlinked(mod) {
    const ov = document.getElementById('teleportOverlay');
    ov.classList.add('is-unlinked');
    document.getElementById('tpBarFill').style.width = '100%';
    document.getElementById('tpStatus').textContent = '传送中断 · 目标航路尚未登记';
    document.getElementById('tpResultTitle').textContent = `「${mod.title}」传送门尚未配置链接`;
    document.getElementById('tpResultDesc').innerHTML = `请在 <code>js/config.js</code> 的 <code>LINKS.${mod.id}</code> 中填入「${mod.title}」模块的跳转地址（站内页面如 <code>#/${mod.id === 'home' ? '' : mod.id}</code>，或完整外部链接），保存后即可传送至该模块。`;
  }
  setTeleportLinked(mod) {
    const ov = document.getElementById('teleportOverlay');
    ov.classList.remove('is-unlinked');
    document.getElementById('tpBarFill').style.width = '100%';
    document.getElementById('tpStatus').textContent = `传送完成 · 正在抵达「${mod.title}」`;
  }
  hideTeleport() {
    this.teleportOpen = false;
    document.getElementById('teleportOverlay').classList.add('hidden');
  }

  // ---------------- minimap ----------------
  _buildMapStatic() {
    const light = this.theme === 'light';
    const P = light ? {
      bg0: '#ffffff', bg1: '#edf5fc', bg2: '#d9e9f5',
      grid: 'rgba(24,96,128,0.12)',
      land0: 'rgba(206,230,206,0.9)', land1: 'rgba(178,214,198,0.88)', land2: 'rgba(152,198,186,0.78)',
      landStroke: 'rgba(44,120,130,0.5)', landOuter: 'rgba(168,126,48,0.24)',
      grassPrefix: 'rgba(64,128,86', grassA0: 0.05, grassA1: 0.11,
      stream: 'rgba(50,156,196,0.6)', pond: 'rgba(80,178,214,0.74)', pondStroke: 'rgba(30,120,160,0.55)',
      path: 'rgba(122,102,74,0.32)', plaza: 'rgba(202,182,150,0.42)', plazaStroke: 'rgba(156,108,38,0.55)',
      road: 'rgba(122,102,74,0.28)', roadLine: 'rgba(44,72,92,0.42)', spoke: 'rgba(122,102,74,0.24)',
      crystalFill: '#0b86ad', crystalGlow: 'rgba(11,134,173,0.65)',
      diamondFill: 'rgba(255,255,255,0.92)', sakura: 'rgba(214,112,146,0.78)',
      tick: 'rgba(24,104,136,0.42)', shadowBlur: 4,
    } : {
      bg0: '#0c2238', bg1: '#081627', bg2: '#040c18',
      grid: 'rgba(111,227,255,0.08)',
      land0: 'rgba(64,104,86,0.85)', land1: 'rgba(40,76,74,0.82)', land2: 'rgba(24,50,58,0.5)',
      landStroke: 'rgba(140,220,230,0.4)', landOuter: 'rgba(232,196,122,0.18)',
      grassPrefix: 'rgba(160,220,180', grassA0: 0.05, grassA1: 0.13,
      stream: 'rgba(100,215,245,0.55)', pond: 'rgba(56,168,210,0.75)', pondStroke: 'rgba(160,235,255,0.55)',
      path: 'rgba(236,224,200,0.3)', plaza: 'rgba(212,196,168,0.3)', plazaStroke: 'rgba(232,196,122,0.5)',
      road: 'rgba(236,224,200,0.26)', roadLine: 'rgba(12,24,38,0.55)', spoke: 'rgba(236,224,200,0.2)',
      crystalFill: 'rgba(111,227,255,0.9)', crystalGlow: '#6fe3ff',
      diamondFill: 'rgba(6,16,30,0.9)', sakura: 'rgba(255,170,200,0.75)',
      tick: 'rgba(111,227,255,0.4)', shadowBlur: 8,
    };
    const c = document.createElement('canvas');
    c.width = MAP.size; c.height = MAP.size;
    const x = c.getContext('2d');
    const C = MAP.c, S = MAP.scale;
    // background
    const bg = x.createRadialGradient(C, C, 20, C, C, 190);
    bg.addColorStop(0, P.bg0); bg.addColorStop(0.7, P.bg1); bg.addColorStop(1, P.bg2);
    x.fillStyle = bg; x.beginPath(); x.arc(C, C, 190, 0, TAU); x.fill();
    // circular clip for map content
    x.save();
    x.beginPath(); x.arc(C, C, 180, 0, TAU); x.clip();
    // grid rings
    x.strokeStyle = P.grid; x.lineWidth = 1;
    for (const r of [60, 105, 150]) { x.beginPath(); x.arc(C, C, r, 0, TAU); x.stroke(); }
    x.beginPath(); x.moveTo(C, 4); x.lineTo(C, 376); x.moveTo(4, C); x.lineTo(376, C); x.stroke();
    // island landmass
    const R = 31.6 * S;
    const land = x.createRadialGradient(C - 20, C - 25, 10, C, C, R + 8);
    land.addColorStop(0, P.land0); land.addColorStop(0.72, P.land1); land.addColorStop(1, P.land2);
    x.fillStyle = land; x.beginPath(); x.arc(C, C, R, 0, TAU); x.fill();
    x.strokeStyle = P.landStroke; x.lineWidth = 2; x.stroke();
    x.strokeStyle = P.landOuter; x.lineWidth = 5; x.beginPath(); x.arc(C, C, R + 4, 0, TAU); x.stroke();
    // subtle grass dots
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 90; i++) {
      const a = rnd() * TAU, rr = Math.sqrt(rnd()) * (R - 12);
      x.fillStyle = `${P.grassPrefix},${(P.grassA0 + rnd() * (P.grassA1 - P.grassA0)).toFixed(3)})`;
      x.beginPath(); x.arc(C + Math.cos(a) * rr, C + Math.sin(a) * rr, 1.2 + rnd() * 1.6, 0, TAU); x.fill();
    }
    // stream and pond
    const px = (v) => C + v[0] * S, py = (v) => C + v[1] * S;
    x.strokeStyle = P.stream; x.lineWidth = 5; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath();
    [[3.9, 24.6], [5.9, 25.9], [8.1, 26.55], [10.3, 26.95], [12.3, 27.3], [14.2, 27.68], [15.6, 28.35]].forEach((q, i) => i ? x.lineTo(px(q), py(q)) : x.moveTo(px(q), py(q)));
    x.stroke();
    x.fillStyle = P.pond;
    x.beginPath(); x.ellipse(px([0, 24.05]), py([0, 24.05]), 4.5 * S, 2.55 * S, 0, 0, TAU); x.fill();
    x.strokeStyle = P.pondStroke; x.lineWidth = 1.3; x.stroke();
    // garden path
    x.strokeStyle = P.path; x.lineWidth = 2 * S; x.beginPath(); x.moveTo(px([0, 12.8]), py([0, 12.8])); x.lineTo(px([0, 20.6]), py([0, 20.6])); x.stroke();
    // plaza
    x.fillStyle = P.plaza; x.beginPath(); x.arc(C, C, 6.6 * S, 0, TAU); x.fill();
    x.strokeStyle = P.plazaStroke; x.lineWidth = 1.5; x.stroke();
    // ring road
    x.strokeStyle = P.road; x.lineWidth = 2.6 * S; x.beginPath(); x.arc(C, C, 11.6 * S, 0, TAU); x.stroke();
    x.strokeStyle = P.roadLine; x.lineWidth = 1; x.beginPath(); x.arc(C, C, (11.6 - 1.3) * S, 0, TAU); x.stroke(); x.beginPath(); x.arc(C, C, (11.6 + 1.3) * S, 0, TAU); x.stroke();
    // spokes
    x.strokeStyle = P.spoke; x.lineWidth = 2.1 * S;
    for (const m of MODULES) {
      const a = (m.angle * Math.PI) / 180;
      x.beginPath();
      x.moveTo(C + Math.cos(a) * 6.6 * S, C + Math.sin(a) * 6.6 * S);
      x.lineTo(C + Math.cos(a) * 13.6 * S, C + Math.sin(a) * 13.6 * S);
      x.stroke();
    }
    // central crystal
    x.save(); x.translate(C, C); x.rotate(Math.PI / 4);
    x.fillStyle = P.crystalFill; x.shadowColor = P.crystalGlow; x.shadowBlur = P.shadowBlur + 2; x.fillRect(-4.5, -4.5, 9, 9);
    x.restore();
    // buildings static diamonds
    for (const m of MODULES) {
      const p = this.pos[m.id];
      const bx = C + p.x * S, by = C + p.z * S;
      const mc = light ? shadeHex(m.color, 0.56) : m.color;
      x.save(); x.translate(bx, by); x.rotate(Math.PI / 4);
      x.fillStyle = P.diamondFill;
      x.fillRect(-8.5, -8.5, 17, 17);
      x.strokeStyle = mc; x.lineWidth = 2.6;
      x.shadowColor = light ? 'rgba(10,70,95,0.22)' : m.color; x.shadowBlur = P.shadowBlur;
      x.strokeRect(-8.5, -8.5, 17, 17);
      x.restore();
      x.save(); x.translate(bx, by);
      x.fillStyle = light ? shadeHex(m.color, 0.5) : m.color; x.font = '700 12px Rajdhani, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(m.index, 0, 1);
      x.restore();
    }
    // sakura hints
    x.fillStyle = P.sakura;
    for (const [sx, sz] of [[-5.9, 21.5], [5.7, 22.2], [-4.2, 27.3]]) {
      x.beginPath(); x.arc(px([sx, sz]), py([sx, sz]), 3.6, 0, TAU); x.fill();
    }
    // tick ring outside
    x.strokeStyle = P.tick;
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * TAU;
      const r0 = 174, r1 = i % 6 === 0 ? 184 : 179;
      x.lineWidth = i % 6 === 0 ? 1.6 : 1;
      x.beginPath(); x.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0); x.lineTo(C + Math.cos(a) * r1, C + Math.sin(a) * r1); x.stroke();
    }
    x.restore();
    this._mapStatic = c;
    this._mapCanvas = document.getElementById('minimap');
    this._mapCtx = this._mapCanvas.getContext('2d');
  }
  drawMinimap(state) {
    const x = this._mapCtx;
    if (!x) return;
    const light = this.theme === 'light';
    const C = MAP.c, S = MAP.scale;
    x.clearRect(0, 0, MAP.size, MAP.size);
    x.drawImage(this._mapStatic, 0, 0);
    // nearby pulse & view indicator
    x.save();
    x.beginPath(); x.arc(C, C, 182, 0, TAU); x.clip();
    const hl = state.nearbyId || state.hoverId;
    if (hl) {
      const p = this.pos[hl];
      const bx = C + p.x * S, by = C + p.z * S;
      const pr = 15 + Math.sin(state.t * 4.5) * 3.5;
      const hc = light ? shadeHex(this.byId[hl].color, 0.58) : this.byId[hl].color;
      x.strokeStyle = hc; x.lineWidth = 2; x.globalAlpha = 0.9;
      x.beginPath(); x.arc(bx, by, pr, 0, TAU); x.stroke();
      x.globalAlpha = 1;
      // line from player to building
      const ppx = C + state.x * S, ppy = C + state.z * S;
      x.strokeStyle = hc; x.globalAlpha = 0.35; x.lineWidth = 1.5; x.setLineDash([4, 5]);
      x.beginPath(); x.moveTo(ppx, ppy); x.lineTo(bx, by); x.stroke(); x.setLineDash([]);
      x.globalAlpha = 1;
    }
    // player marker
    const ppx = C + state.x * S, ppy = C + state.z * S;
    // pulsing ring
    x.strokeStyle = light ? 'rgba(12,110,142,0.65)' : 'rgba(111,227,255,0.65)'; x.lineWidth = 1.8;
    x.beginPath(); x.arc(ppx, ppy, 10 + Math.sin(state.t * 3.2) * 2.5, 0, TAU); x.stroke();
    const ang = Math.atan2(Math.cos(state.yaw), Math.sin(state.yaw)); // canvas angle for direction (sin yaw, cos yaw)
    x.save();
    x.translate(ppx, ppy); x.rotate(ang);
    x.shadowColor = light ? 'rgba(10,90,120,0.3)' : '#7fe9ff'; x.shadowBlur = 12;
    x.fillStyle = light ? '#0d5e7a' : '#eafcff';
    x.beginPath(); x.moveTo(11, 0); x.lineTo(-6, -6.5); x.lineTo(-2.5, 0); x.lineTo(-6, 6.5); x.closePath(); x.fill();
    x.strokeStyle = light ? '#ffffff' : '#2b9fd0'; x.lineWidth = 1.4; x.stroke();
    x.restore();
    x.restore();
  }
}
