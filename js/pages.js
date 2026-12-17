import {
  PAGE_META, ARTICLE_CATEGORIES, ARTICLES, ABOUT, TAG_GROUPS, TAG_DESC,
  FRIEND_GROUPS, FRIENDS, FRIEND_APPLY,
  getCategoryMeta, getTagMeta, getAllTags, formatDateCN,
  loadArticleBody, peekArticleBody,
} from './pages-data.js';
import { icon } from './ui.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = (n) => String(n).padStart(2, '0');

export const PAGE_IDS = Object.keys(PAGE_META);

// 路由解析：
//   "" / "#/" / "#/home"        -> "home"
//   "#/articles"                -> "articles"
//   "#/articles/<article-id>"   -> "article:<article-id>"
//   其他                        -> null
export function parseRoute(hash) {
  const raw = (hash || '').replace(/^#\/?/, '').replace(/\/+$/, '').trim();
  if (!raw || raw.toLowerCase() === 'home') return 'home';
  const parts = raw.split('/');
  const head = parts[0].toLowerCase();
  if (head === 'articles' && parts.length > 1) {
    let id = parts.slice(1).join('/');
    try { id = decodeURIComponent(id); } catch (e) { /* keep raw */ }
    return id ? 'article:' + id : 'articles';
  }
  if (parts.length === 1 && PAGE_IDS.includes(head)) return head;
  return null;
}

const ABOUT_SECTIONS = [
  { id: 'about-profile', label: '个人档案', en: 'PROFILE', icon: 'sword' },
  { id: 'about-skills', label: '技能栈', en: 'SKILLS', icon: 'diamond' },
  { id: 'about-journey', label: '旅人历程', en: 'JOURNEY', icon: 'clock' },
  { id: 'about-contact', label: '联系与站点', en: 'CONTACT', icon: 'book' },
];

export class PagesUI {
  constructor(cb = {}) {
    this.cb = cb;
    this.overlay = document.getElementById('pageOverlay');
    this.el = {
      left: document.getElementById('pageLeft'),
      center: document.getElementById('pageCenter'),
      right: document.getElementById('pageRight'),
      leftEn: document.getElementById('leftEn'),
      leftTitle: document.getElementById('leftTitle'),
      centerEn: document.getElementById('centerEn'),
      centerTitle: document.getElementById('centerTitle'),
      centerMeta: document.getElementById('centerMeta'),
      rightEn: document.getElementById('rightEn'),
      rightTitle: document.getElementById('rightTitle'),
      leftFoot: document.getElementById('leftFoot'),
      rightFoot: document.getElementById('rightFoot'),
      crumbTitle: document.getElementById('pageCrumbTitle'),
      crumbEn: document.getElementById('pageCrumbEn'),
      clock: document.getElementById('pageClock'),
      pageBack: document.getElementById('pageBack'),
    };
    this.current = null;
    this.stage = this.overlay.querySelector('.page-stage');
    this.noRightPages = new Set(['articles', 'about', 'tags', 'links']);
    this._spyRaf = 0;
    this.articleCat = '全部';
    this.currentArticleId = null;
    this.readerArticle = null;
    this.readerState = 'idle';
    this.readerError = null;
    this._readerToken = 0;
    this.listCategoryBeforeRead = '全部';
    this.pendingArticleCat = null;
    this.archiveYear = 'all';
    this.tagGroup = 'all';
    this.selectedTag = '';
    this.friendGroup = 'all';
    this.aboutActive = 'about-profile';

    this.el.pageBack.addEventListener('click', () => { this.cb.onSfx && this.cb.onSfx('click'); this.cb.onClose && this.cb.onClose(); });
    this.overlay.addEventListener('click', (e) => this._onClick(e));
    // 悬停音效节流：鼠标快速滑过多个按钮时不会连续创建音频节点造成卡顿
    this._lastHoverSfx = 0;
    this.overlay.addEventListener('pointerover', (e) => {
      const b = e.target.closest && e.target.closest('button');
      if (!b || b.contains(e.relatedTarget)) return;
      const now = performance.now();
      if (now - this._lastHoverSfx < 90) return;
      this._lastHoverSfx = now;
      this.cb.onSfx && this.cb.onSfx('hover');
    });
    this._tickClock();
    setInterval(() => this._tickClock(), 1000);
  }

  _tickClock() {
    const d = new Date();
    if (this.el.clock) this.el.clock.textContent = `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  }

  // ============================================================
  //  Open / close
  // ============================================================
  open(id) {
    const meta = PAGE_META[id];
    if (!meta) return false;
    this.current = id;
    this.currentArticleId = null;
    if (id === 'articles') {
      this.articleCat = this.pendingArticleCat || '全部';
      this.pendingArticleCat = null;
    }
    if (id === 'archive') this.archiveYear = 'all';
    if (id === 'tags') {
      this.tagGroup = 'all';
      this.selectedTag = (getAllTags()[0] || {}).name || '';
    }
    if (id === 'links') this.friendGroup = 'all';
    if (id === 'about') this.aboutActive = 'about-profile';

    const ov = this.overlay;
    ov.style.setProperty('--pc', meta.color);
    ov.dataset.page = id;
    this.stage.classList.toggle('no-right', this.noRightPages.has(id));
    this.el.crumbTitle.textContent = meta.title;
    this.el.crumbEn.textContent = meta.en;
    this._render();
    this._scrollTopAll();
    ov.classList.remove('is-open');
    ov.classList.remove('hidden');
    // force a style flush so the panel entrance transition always starts immediately
    void ov.offsetWidth;
    ov.classList.add('is-open');
    this._tickClock();
    return true;
  }

  hasArticle(id) {
    return ARTICLES.some((a) => a.id === id);
  }
  findArticle(id) {
    return ARTICLES.find((a) => a.id === id) || null;
  }
  // 三级页面：文章阅读（左分类 / 中正文 / 右章节目录 三列）
  // 正文按需加载：先打开阅读页骨架，再异步 import 当前文章正文。
  openArticle(id) {
    const article = this.findArticle(id);
    if (!article) return false;
    const cc = getCategoryMeta(article.category);
    this.current = 'reading';
    this.currentArticleId = id;
    const token = ++this._readerToken;
    const cached = peekArticleBody(id);
    this.readerArticle = cached ? { ...article, ...cached } : null;
    this.readerState = cached ? 'ready' : 'loading';
    this.readerError = null;
    const ov = this.overlay;
    ov.style.setProperty('--pc', cc.color);
    ov.dataset.page = 'reading';
    this.stage.classList.remove('no-right');
    this.el.crumbTitle.textContent = '文章阅读';
    this.el.crumbEn.textContent = 'READING';
    this._render();
    this._scrollTopAll();
    ov.classList.remove('is-open');
    ov.classList.remove('hidden');
    void ov.offsetWidth;
    ov.classList.add('is-open');
    this._tickClock();
    if (!cached) this._fetchArticle(article, token);
    return true;
  }

  async _fetchArticle(meta, token) {
    try {
      const body = await loadArticleBody(meta.id);
      if (token !== this._readerToken || this.current !== 'reading' || this.currentArticleId !== meta.id) return;
      this.readerArticle = { ...meta, ...body };
      this.readerState = 'ready';
      this.readerError = null;
      this._render();
      this._scrollTopAll();
    } catch (err) {
      if (token !== this._readerToken || this.current !== 'reading' || this.currentArticleId !== meta.id) return;
      this.readerState = 'error';
      this.readerError = err;
      this._render();
      if (this.cb.onToast) this.cb.onToast('文章正文加载失败，请检查网络后重试', 'warn');
    }
  }

  close() {
    this.current = null;
    this.currentArticleId = null;
    this.readerArticle = null;
    this.readerState = 'idle';
    this.readerError = null;
    this._readerToken++;
    this._spyRaf = 0;
    this.el.center.onscroll = null;
    this.overlay.classList.remove('is-open');
    this.overlay.classList.add('hidden');
  }

  _scrollTopAll() {
    this.el.left.scrollTop = 0;
    this.el.center.scrollTop = 0;
    this.el.right.scrollTop = 0;
  }
  _setHead(l, c, r) {
    this.el.leftEn.textContent = l.en; this.el.leftTitle.textContent = l.title;
    this.el.centerEn.textContent = c.en; this.el.centerTitle.textContent = c.title;
    this.el.centerMeta.innerHTML = c.meta || '';
    this.el.rightEn.textContent = r.en; this.el.rightTitle.textContent = r.title;
  }
  _setFoot(l, r) { this.el.leftFoot.innerHTML = l || ''; this.el.rightFoot.innerHTML = r || ''; }
  _render(opts = {}) {
    if (!this.current) return;
    const keep = opts.keepScroll ? this.el.center.scrollTop : null;
    this._spyRaf = 0;
    this.el.center.onscroll = null;
    switch (this.current) {
      case 'articles': this._renderArticles(); break;
      case 'archive': this._renderArchive(); break;
      case 'about': this._renderAbout(); break;
      case 'tags': this._renderTags(opts); break;
      case 'links': this._renderLinks(); break;
      case 'reading': this._renderReader(); break;
    }
    if (keep !== null) this.el.center.scrollTop = keep;
    if (this._spyRun) this._spyRun();
  }
  // ============================================================
  //  Helpers
  // ============================================================
  _metaHtml(a) {
    const cc = getCategoryMeta(a.category);
    return `<span class="meta-date">${formatDateCN(a.date)}</span>` +
      `<span class="chip" style="--cc:${cc.color}"><i></i>${esc(a.category)}</span>` +
      `<span class="meta-read">${a.read} 分钟阅读</span>` +
      `<span class="ac-tags">${a.tags.map((t) => `<span class="tag-mini">#${esc(t)}</span>`).join('')}</span>`;
  }
  _contentDelta(target) {
    const c = this.el.center;
    // 把视口像素差值换算为滚动容器内部的布局像素（兼容任何外层缩放）
    const zoom = c.offsetWidth > 0 ? c.getBoundingClientRect().width / c.offsetWidth : 1;
    return (target.getBoundingClientRect().top - c.getBoundingClientRect().top) / (zoom || 1);
  }
  _scrollCenterTo(id, flash = true) {
    const target = document.getElementById(id);
    if (!target) return;
    const c = this.el.center;
    const delta = this._contentDelta(target);
    c.scrollTo({ top: Math.max(0, c.scrollTop + delta - 14), behavior: 'smooth' });
    if (flash) {
      target.classList.remove('is-flash');
      void target.offsetWidth;
      target.classList.add('is-flash');
      setTimeout(() => target.classList.remove('is-flash'), 1500);
    }
  }
  _setTocActive(tocId) {
    this.el.right.querySelectorAll('[data-toc]').forEach((b) => b.classList.toggle('is-active', b.dataset.toc === tocId));
    this.el.left.querySelectorAll('[data-left-toc]').forEach((b) => b.classList.toggle('is-active', b.dataset.leftToc === tocId));
  }
  _bindSpy(sectionSel, key, onActive, leftKey = null) {
    const c = this.el.center;
    const run = () => {
      const items = [...c.querySelectorAll(sectionSel)];
      if (!items.length) return;
      const cTop = c.getBoundingClientRect().top;
      let active = items[0].dataset[key];
      for (const it of items) {
        if (it.getBoundingClientRect().top - cTop <= 100) active = it.dataset[key]; else break;
      }
      onActive(active);
    };
    this._spyRun = run;
    c.onscroll = () => {
      if (this._spyRaf) return;
      this._spyRaf = requestAnimationFrame(() => { this._spyRaf = 0; if (this.current) run(); });
    };
    run();
  }

  // ============================================================
  //  Page: 文章
  // ============================================================
  _articleCatsHtml(activeCat, action) {
    const cats = ARTICLE_CATEGORIES.map((c) => ({ ...c, count: ARTICLES.filter((a) => a.category === c.name).length }));
    const item = (name, en, ic, count, color) => `<li><button class="side-item ${activeCat === name ? 'is-active' : ''}" data-action="${action}" data-cat="${esc(name)}" style="--gc:${color || 'var(--pc)'}">
        <span class="si-icon">${icon(ic)}</span>
        <span class="si-text"><b>${esc(name)}</b><small>${esc(en)}</small></span>
        <span class="si-count">${count}</span>
      </button></li>`;
    return `<ul class="side-list">
        ${item('全部', 'ALL POSTS', 'book', ARTICLES.length, '#eaf7ff')}
        ${cats.map((c) => item(c.name, c.en, c.icon, c.count, c.color)).join('')}
      </ul>`;
  }
  _articleStatsHtml() {
    const allRead = ARTICLES.reduce((s, a) => s + a.read, 0);
    const allTags = getAllTags();
    return `<div class="side-stats">
        <div class="stat-box"><b>${ARTICLES.length}</b><span>全部文章</span></div>
        <div class="stat-box"><b>${ARTICLE_CATEGORIES.length}</b><span>文章分类</span></div>
        <div class="stat-box"><b>${allRead}</b><span>累计分钟</span></div>
        <div class="stat-box"><b>${allTags.length}</b><span>使用标签</span></div>
      </div>`;
  }
  _renderArticles() {
    const cat = this.articleCat;
    const list = cat === '全部' ? ARTICLES : ARTICLES.filter((a) => a.category === cat);
    const meta = getCategoryMeta(cat);
    const totalRead = list.reduce((s, a) => s + a.read, 0);

    this._setHead(
      { en: 'CATEGORIES', title: '文章分类' },
      { en: cat === '全部' ? 'ALL POSTS' : meta.en, title: cat === '全部' ? '全部文章' : cat, meta: `<b>${list.length}</b> 篇 · 约 ${totalRead} 分钟` },
      { en: 'CONTENTS', title: '文章目录' },
    );
    this._setFoot(`分类筛选 · ${list.length}/${ARTICLES.length}`, '');

    // left（与阅读页共用同一套分类结构）
    this.el.left.innerHTML = `
      <div class="side-intro">按分类浏览全部文章。点击左栏分类筛选中间的内容，点击任意文章即可进入阅读模式。</div>
      ${this._articleCatsHtml(cat, 'article-cat')}
      ${this._articleStatsHtml()}
      <div class="side-note"><b>TIP // 阅读提示</b>点击任意文章卡片（或右侧 › 按钮）进入文章阅读页，页面会展开左侧分类、中间正文与右侧章节目录。</div>`;

    // center
    let html = '';
    if (cat === '全部') {
      const f = ARTICLES.find((a) => a.featured) || ARTICLES[0];
      const fc = getCategoryMeta(f.category);
      html += `<article class="art-feature" id="art-${esc(f.id)}" data-action="open-article" data-id="${esc(f.id)}" style="--cc:${fc.color}">
        <div class="af-flag"><i>◆</i> FEATURED · 置顶推荐</div>
        <div class="af-body">
          <div class="af-text">
            <h2>${esc(f.title)}</h2>
            <p>${esc(f.excerpt)}</p>
            <div class="ac-meta">${this._metaHtml(f)}</div>
            <button class="article-open" data-action="open-article" data-id="${esc(f.id)}">阅读全文 <span>›</span></button>
          </div>
          <div class="af-cover"><span class="af-cover-icon">${icon(f.icon || 'book')}</span><small>AINCRAD<br/>ARCHIVE</small></div>
        </div>
      </article>`;
    }
    html += `<div class="list-head"><span>${cat === '全部' ? '全部文章' : esc(cat)}</span><em>${list.length} ENTRIES</em><i></i></div>`;
    list.forEach((a, i) => {
      const cc = getCategoryMeta(a.category);
      html += `<article class="art-card" id="art-${esc(a.id)}" data-action="open-article" data-id="${esc(a.id)}" style="--cc:${cc.color}">
        <div class="ac-num">${pad2(i + 1)}</div>
        <div class="ac-main">
          <h4>${esc(a.title)}</h4>
          <p>${esc(a.excerpt)}</p>
          <div class="ac-meta">${this._metaHtml(a)}</div>
        </div>
        <button class="article-open slim" data-action="open-article" data-id="${esc(a.id)}" aria-label="阅读全文">${icon('chevron')}</button>
      </article>`;
    });
    this.el.center.innerHTML = html;
  }

  // ============================================================
  //  Page: 文章阅读（三级页面）
  // ============================================================
  _renderReader() {
    const meta = this.findArticle(this.currentArticleId);
    if (!meta) return;
    const cc = getCategoryMeta(meta.category);
    const idx = ARTICLES.indexOf(meta);
    const older = ARTICLES[idx + 1] || null;
    const newer = ARTICLES[idx - 1] || null;
    const state = this.readerState;
    const article = this.readerArticle;
    const toc = (article && article.toc) || [];
    const stateLabel = state === 'loading' ? ' · 加载中' : state === 'error' ? ' · 加载失败' : '';

    this._setHead(
      { en: 'CATEGORIES', title: '文章分类' },
      { en: 'READING', title: '文章阅读', meta: `${formatDateCN(meta.date)} · ${meta.read} 分钟${stateLabel}` },
      { en: 'CHAPTERS', title: '章节目录' },
    );
    this._setFoot(`阅读模式 · ${meta.category}`, state === 'ready' ? `共 ${toc.length} 节` : state === 'loading' ? '正在载入正文…' : '加载失败');

    // left：与二级文章列表页完全一致的分类栏；点击分类回到对应列表
    this.el.left.innerHTML = `
      <div class="side-intro">文章分类与列表页一致。点击任意分类即可返回文章列表，并只查看该分类下的文章。</div>
      ${this._articleCatsHtml(meta.category, 'reader-cat')}
      ${this._articleStatsHtml()}
      <div class="side-note"><b>READING // 阅读模式</b>当前正在阅读：<b style="display:inline;color:var(--pc)">${esc(meta.title)}</b>。按 ESC 可随时返回城镇地图。</div>`;

    if (state !== 'ready' || !article) {
      const error = state === 'error';
      const body = error
        ? `<div class="reader-load-error">
            <b>文章正文暂时无法加载</b>
            <p>可能是网络波动，或构建文件暂时不可用。请重试，或返回文章列表。</p>
            <div class="reader-actions">
              <button class="article-open reader-retry-btn" data-action="reader-retry">重新加载</button>
              <button class="article-open reader-back-btn" data-action="reader-back">← 返回文章列表</button>
            </div>
          </div>`
        : `<div class="reader-loading">
            <span class="reader-spinner" aria-hidden="true"></span>
            <b>正在加载文章正文</b>
            <small>ARTICLE BODY · LOADING</small>
          </div>
          <div class="reader-actions">
            <button class="article-open reader-back-btn" data-action="reader-back">← 返回文章列表</button>
          </div>`;
      this.el.center.innerHTML = `
        <article class="reader" id="article-${esc(meta.id)}" style="--cc:${cc.color}">
          <h1 class="reader-title">${esc(meta.title)}</h1>
          <div class="reader-meta">
            <span class="meta-date">${formatDateCN(meta.date)}</span>
            <span class="chip" style="--cc:${cc.color}"><i></i>${esc(meta.category)}</span>
            <span class="meta-read">${meta.read} 分钟阅读</span>
            <span class="meta-read">${error ? '正文加载失败' : '正文加载中'}</span>
          </div>
          ${body}
        </article>`;
      this.el.right.innerHTML = `
        <div class="toc-intro"><span>本文目录</span><em>CHAPTERS · ${error ? '—' : '…'}</em></div>
        <div class="empty-hint">${error ? '正文加载失败，暂无法生成目录' : '正文加载完成后自动生成章节目录'}</div>`;
      this._spyRun = null;
      return;
    }

    // center：文章正文（Markdown 已构建为 HTML）
    const tagsHtml = article.tags && article.tags.length
      ? `<div class="reader-tags"><span class="rt-label">TAGS</span>${article.tags.map((t) => `<span class="tag-mini">#${esc(t)}</span>`).join('')}</div>`
      : '';
    const navHtml = (older || newer)
      ? `<div class="reader-nav">
          ${older ? `<button class="reader-nav-btn prev" data-action="reader-open" data-id="${esc(older.id)}"><small>← 上一篇 · OLDER</small><b>${esc(older.title)}</b></button>` : '<span></span>'}
          ${newer ? `<button class="reader-nav-btn next" data-action="reader-open" data-id="${esc(newer.id)}"><small>NEXT · NEWER →</small><b>${esc(newer.title)}</b></button>` : '<span></span>'}
        </div>`
      : '';
    this.el.center.innerHTML = `
      <article class="reader" id="article-${esc(article.id)}" style="--cc:${cc.color}">
        <h1 class="reader-title">${esc(article.title)}</h1>
        <div class="reader-meta">
          <span class="meta-date">${formatDateCN(article.date)}</span>
          <span class="chip" style="--cc:${cc.color}"><i></i>${esc(article.category)}</span>
          <span class="meta-read">${article.read} 分钟阅读</span>
          <span class="meta-read">${toc.length} 个章节</span>
        </div>
        <div class="md-body">${article.html}</div>
        ${tagsHtml}
        ${navHtml}
        <div class="reader-actions">
          <button class="article-open reader-back-btn" data-action="reader-back">← 返回文章列表</button>
        </div>
      </article>`;
    // 外部链接在新标签页打开；页内锚点（脚注等）由 _onClick 拦截，不改变 hash 路由
    this.el.center.querySelectorAll('.md-body a[href]').forEach((a) => {
      const href = a.getAttribute('href') || '';
      if (/^https?:/i.test(href)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    });

    // right：由正文 h2 / h3 / h4 自动生成的章节目录 + 阅读进度
    const tocHtml = toc.map((h, i) => `<button class="toc-item toc-l${h.level} ${i === 0 ? 'is-active' : ''}" data-action="reader-scroll" data-target="${esc(h.id)}" data-toc="${esc(h.id)}">
        <span class="ti-num">${pad2(i + 1)}</span>
        <span class="ti-text"><b>${esc(h.text)}</b><small>${h.level === 2 ? 'SECTION' : h.level === 3 ? 'SUBSECTION' : 'DETAIL'}</small></span>
      </button>`).join('');
    this.el.right.innerHTML = `
      <div class="reader-progress">
        <div class="rp-top"><span>阅读进度</span><em id="readerPct">0%</em></div>
        <div class="rp-bar"><i id="readerBar"></i></div>
      </div>
      <div class="toc-intro"><span>本文目录</span><em>CHAPTERS · ${toc.length}</em></div>
      <div class="toc-list reader-toc">${tocHtml || '<div class="empty-hint">本文没有分级标题</div>'}</div>
      <div class="side-note"><b>ARTICLE // 本文信息</b>${formatDateCN(article.date)} 发布 · ${esc(article.category)} · 约 ${article.read} 分钟。点击章节可跳转，滚动正文时目录会自动高亮当前章节。</div>`;

    this._bindReaderSpy(article, toc);
  }
  _bindReaderSpy(article, toc) {
    const c = this.el.center;
    const headings = [...c.querySelectorAll('.md-body h2[id], .md-body h3[id], .md-body h4[id]')];
    const tocBtns = [...this.el.right.querySelectorAll('.reader-toc .toc-item')];
    const run = () => {
      if (this.current !== 'reading') return;
      const max = Math.max(1, c.scrollHeight - c.clientHeight);
      const pct = Math.round(Math.min(1, Math.max(0, c.scrollTop / max)) * 100);
      const bar = document.getElementById('readerBar');
      const pctEl = document.getElementById('readerPct');
      if (bar) bar.style.width = pct + '%';
      if (pctEl) pctEl.textContent = pct + '%';
      this.el.rightFoot.innerHTML = `<span>共 ${toc.length} 节</span><span>阅读进度 ${pct}%</span>`;
      const cTop = c.getBoundingClientRect().top;
      let activeId = headings[0] ? headings[0].id : '';
      for (const h of headings) { if (h.getBoundingClientRect().top - cTop <= 110) activeId = h.id; else break; }
      if (headings.length && c.scrollTop > 4 && c.scrollTop + c.clientHeight >= c.scrollHeight - 8) activeId = headings[headings.length - 1].id;
      tocBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.target === activeId));
      const act = this.el.right.querySelector('.reader-toc .toc-item.is-active');
      if (act && tocBtns.length) {
        const pr = this.el.right; const ar = act.getBoundingClientRect(); const rr = pr.getBoundingClientRect();
        if (ar.top < rr.top + 34 || ar.bottom > rr.bottom - 34) act.scrollIntoView({ block: 'nearest' });
      }
    };
    this._spyRun = run;
    c.onscroll = () => {
      if (this._spyRaf) return;
      this._spyRaf = requestAnimationFrame(() => { this._spyRaf = 0; if (this.current === 'reading') run(); });
    };
    run();
  }

  // ============================================================
  //  Page: 归档
  // ============================================================
  _renderArchive() {
    const sorted = [...ARTICLES].sort((a, b) => b.date.localeCompare(a.date));
    const years = [...new Set(sorted.map((a) => a.date.slice(0, 4)))];
    const year = this.archiveYear;
    const list = year === 'all' ? sorted : sorted.filter((a) => a.date.startsWith(year));
    const monthMap = new Map();
    for (const a of list) {
      const ym = a.date.slice(0, 7);
      if (!monthMap.has(ym)) monthMap.set(ym, []);
      monthMap.get(ym).push(a);
    }
    const months = [...monthMap.entries()];
    const allMonths = new Set(ARTICLES.map((a) => a.date.slice(0, 7))).size;

    this._setHead(
      { en: 'YEARS', title: '年份筛选' },
      { en: 'ARCHIVE TIMELINE', title: year === 'all' ? '全部归档' : `${year} 年归档`, meta: `<b>${list.length}</b> 篇 · ${months.length} 个月份` },
      { en: 'CONTENTS', title: '归档目录' },
    );
    this._setFoot(`编年跨度 · ${years.length} 年`, `按月份索引 · ${months.length} 条`);

    // left
    const yearBtn = (val, label, en, count, ic) => {
      const active = year === val;
      return `<li><button class="side-item ${active ? 'is-active' : ''}" data-action="archive-year" data-year="${val}">
        <span class="si-icon">${icon(ic)}</span>
        <span class="si-text"><b>${esc(label)}</b><small>${esc(en)}</small></span>
        <span class="si-count">${count}</span>
      </button></li>`;
    };
    this.el.left.innerHTML = `
      <div class="side-intro">时钟塔按时间顺序收录全部文章。选择左栏年份，回看属于那一段旅途的记录。</div>
      <ul class="side-list">
        ${yearBtn('all', '全部年份', 'ALL YEARS', ARTICLES.length, 'clock')}
        ${years.map((y) => yearBtn(y, `${y} 年`, `YEAR ${y}`, sorted.filter((a) => a.date.startsWith(y)).length, 'diamond')).join('')}
      </ul>
      <div class="side-stats">
        <div class="stat-box"><b>${ARTICLES.length}</b><span>归档文章</span></div>
        <div class="stat-box"><b>${allMonths}</b><span>覆盖月份</span></div>
        <div class="stat-box"><b>${sorted[sorted.length - 1].date.slice(0, 7).replace('-', '.')}</b><span>最早记录</span></div>
        <div class="stat-box"><b>${sorted[0].date.slice(0, 7).replace('-', '.')}</b><span>最新记录</span></div>
      </div>
      <div class="side-note"><b>CHRONO // 编年说明</b>归档按发布时间自动生成，右侧目录可跳转到对应月份，点击文章右侧箭头可查看详情。</div>`;

    // center
    let html = '';
    if (year === 'all') {
      const span = `${sorted[sorted.length - 1].date.slice(0, 7).replace('-', '.')} → ${sorted[0].date.slice(0, 7).replace('-', '.')}`;
      html += `<div class="arc-summary"><span class="as-label">时间跨度</span><b>${span}</b><span class="as-sep">◆</span><span class="as-label">共收录</span><b>${list.length} 篇</b></div>`;
    } else {
      html += `<div class="arc-summary"><span class="as-label">当前年份</span><b>${year}</b><span class="as-sep">◆</span><span class="as-label">共收录</span><b>${list.length} 篇</b></div>`;
    }
    for (const [ym, items] of months) {
      const [yy, mm] = ym.split('-');
      html += `<div class="arc-month" id="arc-${ym}" data-arc-month="${ym}">
        <div class="arc-month-head"><b><i>◆</i> ${yy} 年 ${Number(mm)} 月</b><span>${items.length} 篇记录</span></div>
        ${items.map((a) => {
          const cc = getCategoryMeta(a.category);
          return `<div class="arc-item" id="arc-${esc(a.id)}" data-action="open-article" data-id="${esc(a.id)}" style="--cc:${cc.color}">
            <div class="ai-day">${a.date.slice(8, 10)}<small>${Number(mm)} 月</small></div>
            <div class="ai-body">
              <h4>${esc(a.title)}</h4>
              <div class="ac-meta">
                <span class="chip" style="--cc:${cc.color}"><i></i>${esc(a.category)}</span>
                <span class="meta-read">${a.read} 分钟阅读</span>
                ${a.tags.map((t) => `<span class="tag-mini">#${esc(t)}</span>`).join('')}
              </div>
            </div>
            <button class="article-open slim" data-action="open-article" data-id="${esc(a.id)}" aria-label="查看文章">${icon('chevron')}</button>
          </div>`;
        }).join('')}
      </div>`;
    }
    this.el.center.innerHTML = html;

    // right
    this.el.right.innerHTML = `
      <div class="toc-intro"><span>月份目录</span><em>INDEX · ${months.length}</em></div>
      <div class="toc-list">
        ${months.map(([ym, items], i) => {
          const [yy, mm] = ym.split('-');
          const first = items[items.length - 1].date.slice(8, 10), last = items[0].date.slice(8, 10);
          return `<button class="toc-item" data-action="scroll" data-target="arc-${ym}" data-toc="arc-${ym}">
            <span class="ti-num">${pad2(i + 1)}</span>
            <span class="ti-text"><b>${yy} 年 ${Number(mm)} 月</b><small>${items.length} 篇 · ${first} — ${last} 日</small></span>
          </button>`;
        }).join('')}
      </div>
      <div class="side-note"><b>INDEX // 月份索引</b>点击目录跳转到对应月份；中间时间线会随滚动自动高亮右侧当前月份。</div>`;

    const c = this.el.center;
    const run = () => {
      const items = [...c.querySelectorAll('[data-arc-month]')];
      if (!items.length) return;
      const cTop = c.getBoundingClientRect().top;
      let active = items[0].dataset.arcMonth;
      for (const it of items) { if (it.getBoundingClientRect().top - cTop <= 90) active = it.dataset.arcMonth; else break; }
      if (c.scrollTop + c.clientHeight >= c.scrollHeight - 10) active = items[items.length - 1].dataset.arcMonth;
      this._setTocActive('arc-' + active);
    };
    this._spyRun = run;
    c.onscroll = () => {
      if (this._spyRaf) return;
      this._spyRaf = requestAnimationFrame(() => { this._spyRaf = 0; if (this.current === 'archive') run(); });
    };
    run();
  }

  // ============================================================
  //  Page: 关于
  // ============================================================
  _renderAbout() {
    const meta = PAGE_META.about;
    this._setHead(
      { en: 'SECTIONS', title: '档案类别' },
      { en: 'ABOUT ME', title: '关于 · 黑衣剑士', meta: `Lv.<b>${ABOUT.level}</b> · 起始之镇` },
      { en: 'ON THIS PAGE', title: '页面目录' },
    );
    this._setFoot(`旅人档案 · ${ABOUT.level} 级`, '最后更新 · 2026.12');

    // left
    this.el.left.innerHTML = `
      <div class="side-intro">这里是关于我的一切。左侧切换档案类别，中间展示完整内容；滚动时会自动高亮当前所在的小节。</div>
      <ul class="side-list">
        ${ABOUT_SECTIONS.map((s) => `<li><button class="side-item ${s.id === this.aboutActive ? 'is-active' : ''}" data-action="about-cat" data-section="${s.id}">
          <span class="si-icon">${icon(s.icon)}</span>
          <span class="si-text"><b>${s.label}</b><small>${s.en}</small></span>
          <span class="si-count">${icon('chevron', 'si-arrow')}</span>
        </button></li>`).join('')}
      </ul>
      <div class="about-side-card">
        <div class="asc-crest">${icon(ABOUT.emblem)}</div>
        <div><b>${esc(ABOUT.name)}</b><small>${esc(ABOUT.en)} · Lv.${ABOUT.level}</small></div>
      </div>
      <div class="side-stats">
        <div class="stat-box"><b>${ABOUT.level}</b><span>当前等级</span></div>
        <div class="stat-box"><b>${ABOUT.skills.length}</b><span>已点技能</span></div>
        <div class="stat-box"><b>${ABOUT.timeline.length}</b><span>旅途节点</span></div>
        <div class="stat-box"><b>1</b><span>所属楼层</span></div>
      </div>
      <div class="side-note"><b>MOTTO // 旅人守则</b>保持好奇，持续记录，按时睡觉。遇到打不开的门，就先从窗户看看风景。</div>`;

    // center
    const skillsHtml = ABOUT.skills.map((s, i) => `
      <div class="skill-row" id="about-skill-${i}">
        <div class="sk-top"><b>${esc(s.name)}</b><em>${s.level}%</em></div>
        <div class="sk-bar"><div class="sk-fill" style="width:${s.level}%"></div></div>
        <p class="sk-note">${esc(s.note)}</p>
      </div>`).join('');
    const journeyHtml = ABOUT.timeline.map((t) => `
      <div class="jy-item" id="about-year-${esc(t.year)}">
        <span class="jy-dot"></span>
        <span class="jy-year">${esc(t.year)}</span>
        <div class="jy-body"><h4>${esc(t.title)}</h4><p>${esc(t.desc)}</p></div>
      </div>`).join('');
    const contactsHtml = ABOUT.contacts.map((c, i) => `
      <button class="contact-card" data-action="contact" data-idx="${i}" style="--cc:${meta.color}">
        <span class="cc-icon">${icon(c.icon)}</span>
        <b>${esc(c.label)}</b>
        <small>${esc(c.value)}</small>
      </button>`).join('');
    this.el.center.innerHTML = `
      <section class="about-sec" id="about-profile" data-spy-section="about-profile">
        <div class="about-hero">
          <div class="ah-emblem"><span>${icon(ABOUT.emblem)}</span><i>Lv.${ABOUT.level}</i></div>
          <div class="ah-info">
            <div class="ah-name"><h2>${esc(ABOUT.name)}</h2><em>${esc(ABOUT.en)}</em></div>
            <div class="ah-role">${esc(ABOUT.role)}</div>
            <div class="ah-chips"><span class="status-chip online"><i></i>${esc(ABOUT.status)}</span><span class="plain-chip">${esc(ABOUT.guild)}</span></div>
          </div>
        </div>
        <div class="ah-bio">${ABOUT.bio.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
        <div class="about-facts">
          ${ABOUT.facts.map((f) => `<div class="fact-box"><span>${esc(f.k)}</span><b>${esc(f.v)}</b></div>`).join('')}
        </div>
      </section>
      <section class="about-sec" id="about-skills" data-spy-section="about-skills">
        <div class="sec-title"><h3>技能栈</h3><small>SKILLS &amp; WEAPONS</small><i></i></div>
        <div class="skill-grid">${skillsHtml}</div>
      </section>
      <section class="about-sec" id="about-journey" data-spy-section="about-journey">
        <div class="sec-title"><h3>旅人历程</h3><small>JOURNEY LOG</small><i></i></div>
        <div class="journey-grid">${journeyHtml}</div>
      </section>
      <section class="about-sec" id="about-contact" data-spy-section="about-contact">
        <div class="sec-title"><h3>联系与站点</h3><small>CONTACT &amp; SITE</small><i></i></div>
        <div class="contact-grid">${contactsHtml}</div>
        <div class="site-info">
          ${ABOUT.siteInfo.map((s) => `<div class="si-row"><span>${esc(s.k)}</span><b>${esc(s.v)}</b></div>`).join('')}
        </div>
      </section>`;

    this._syncAboutNav();
    this._bindSpy('[data-spy-section]', 'spySection', (active) => {
      if (active === this.aboutActive) return;
      this.aboutActive = active;
      this._syncAboutNav();
    });
  }
  _syncAboutNav() {
    this.el.left.querySelectorAll('[data-section]').forEach((b) => b.classList.toggle('is-active', b.dataset.section === this.aboutActive));
  }

  // ============================================================
  //  Page: 标签
  // ============================================================
  _renderTags(opts = {}) {
    const allTags = getAllTags();
    const group = this.tagGroup;
    const groups = TAG_GROUPS.map((g) => ({ ...g, count: allTags.filter((t) => t.group === g.id).length }));
    const filtered = group === 'all' ? allTags : allTags.filter((t) => t.group === group);
    if (!filtered.some((t) => t.name === this.selectedTag)) this.selectedTag = filtered[0] ? filtered[0].name : '';
    const sel = filtered.find((t) => t.name === this.selectedTag) || filtered[0];
    const totalMarks = allTags.reduce((s, t) => s + t.count, 0);

    this._setHead(
      { en: 'TAG GROUPS', title: '标签分组' },
      { en: 'TAG CLOUD', title: '标签视图', meta: `<b>${filtered.length}</b> 个标签 · 已选 #${esc(sel ? sel.name : '—')}` },
      { en: 'INDEX', title: '标签目录' },
    );
    this._setFoot(`分组筛选 · ${filtered.length}/${allTags.length}`, '');

    // left
    const groupBtn = (id, name, en, ic, count, color) => {
      const active = group === id;
      return `<li><button class="side-item ${active ? 'is-active' : ''}" data-action="tag-group" data-group="${id}" style="--gc:${color || 'var(--pc)'}">
        <span class="si-icon">${icon(ic)}</span>
        <span class="si-text"><b>${esc(name)}</b><small>${esc(en)}</small></span>
        <span class="si-count">${count}</span>
      </button></li>`;
    };
    this.el.left.innerHTML = `
      <div class="side-intro">标签是锻造工坊里的符文印记，每一枚都对应着一组文章。先选分组，再点击标签查看详情。</div>
      <ul class="side-list">
        ${groupBtn('all', '全部标签', 'ALL TAGS', 'tag', allTags.length, '#eaf7ff')}
        ${groups.map((g) => groupBtn(g.id, g.name, g.en, g.icon, g.count, g.color)).join('')}
      </ul>
      <div class="side-stats">
        <div class="stat-box"><b>${allTags.length}</b><span>唯一标签</span></div>
        <div class="stat-box"><b>${totalMarks}</b><span>标记次数</span></div>
        <div class="stat-box"><b>${groups.length}</b><span>标签分组</span></div>
        <div class="stat-box"><b>${ARTICLES.length}</b><span>关联文章</span></div>
      </div>
      <div class="side-note"><b>HOW // 使用方式</b>标签字号越大，表示被使用的次数越多。点击标签即可把它选中，下方会展示对应的文章与同现标签。</div>`;

    // center
    let cloud = '';
    for (const t of filtered) {
      const size = t.count >= 3 ? 'ts3' : (t.count === 2 ? 'ts2' : 'ts1');
      const active = sel && t.name === sel.name;
      cloud += `<button class="tag-pill ${size} ${active ? 'is-active' : ''}" data-action="tag" data-tag="${esc(t.name)}"
        style="--tc:${t.color}; color:${active ? '#ffffff' : t.color}; background:${t.color}${active ? '52' : '1a'}; border-color:${t.color}${active ? 'dd' : '55'}; box-shadow:${active ? `0 0 18px ${t.color}66` : 'none'}">
        <span>#${esc(t.name)}</span><em>${t.count}</em></button>`;
    }
    let detail = '';
    if (sel) {
      // co-occurring tags
      const related = {};
      for (const a of sel.articles) for (const t of a.tags) if (t !== sel.name) related[t] = (related[t] || 0) + 1;
      const relList = Object.entries(related).sort((a, b) => b[1] - a[1]).slice(0, 6);
      detail = `<div class="tag-detail" id="tag-detail" style="--tc:${sel.color}">
        <div class="td-head">
          <span class="td-hash" style="color:${sel.color}">#</span>
          <h3 style="color:${sel.color}">${esc(sel.name)}</h3>
          <span class="td-count">${sel.count} 篇文章</span>
          <span class="chip" style="--cc:${sel.color}"><i></i>${esc(sel.groupName)}</span>
        </div>
        <p class="td-desc">${esc(sel.desc)}</p>
        <div class="td-list">
          ${sel.articles.map((a) => `<button class="tag-article" data-action="open-article" data-id="${esc(a.id)}">
            <span class="ta-date">${formatDateCN(a.date)}</span>
            <b>${esc(a.title)}</b>
            <span class="ta-meta">${esc(a.category)} · ${a.read} 分钟</span>
            <span class="ta-arrow">${icon('chevron')}</span>
          </button>`).join('')}
        </div>
        ${relList.length ? `<div class="td-related"><span>同现标签</span>${relList.map(([n, c]) => {
          const m = getTagMeta(n);
          return `<button class="tag-mini-btn" data-action="tag" data-tag="${esc(n)}" style="--tc:${m.color}">#${esc(n)}<i>${c}</i></button>`;
        }).join('')}</div>` : ''}
      </div>`;
    }
    this.el.center.innerHTML = `
      <div class="sec-title"><h3>${group === 'all' ? '全部标签' : esc(groups.find((g) => g.id === group).name) + ' · 标签云'}</h3><small>TAG CLOUD</small><i></i></div>
      <div class="tag-cloud">${cloud || '<span class="empty-hint">这个分组下暂时没有标签</span>'}</div>
      ${detail}`;

    if (opts.scrollDetail) {
      requestAnimationFrame(() => this._scrollCenterTo('tag-detail', true));
    }
  }

  // ============================================================
  //  Page: 友链
  // ============================================================
  _renderLinks() {
    const group = this.friendGroup;
    const groups = FRIEND_GROUPS.map((g) => ({ ...g, count: FRIENDS.filter((f) => f.group === g.id).length }));
    const filtered = FRIENDS.map((f, idx) => ({ ...f, idx })).filter((f) => group === 'all' || f.group === group);
    const online = filtered.filter((f) => f.status === 'online').length;
    const allOnline = FRIENDS.filter((f) => f.status === 'online').length;

    this._setHead(
      { en: 'GROUPS', title: '友链分类' },
      { en: 'FRIEND LINKS', title: '旅人航路', meta: `<b>${filtered.length}</b> 位旅人 · ${online} 位在线` },
      { en: 'CONTENTS', title: '友链目录' },
    );
    this._setFoot(`分类筛选 · ${filtered.length}/${FRIENDS.length}`, '');

    // left
    const groupBtn = (id, name, en, ic, count, color) => {
      const active = group === id;
      return `<li><button class="side-item ${active ? 'is-active' : ''}" data-action="friend-group" data-group="${id}" style="--gc:${color || 'var(--pc)'}">
        <span class="si-icon">${icon(ic)}</span>
        <span class="si-text"><b>${esc(name)}</b><small>${esc(en)}</small></span>
        <span class="si-count">${count}</span>
      </button></li>`;
    };
    this.el.left.innerHTML = `
      <div class="side-intro">传送门连接着世界各地的旅人。这里收录朋友的站点，按左栏分类筛选，中间卡片可以直接前往拜访。</div>
      <ul class="side-list">
        ${groupBtn('all', '全部旅人', 'ALL FRIENDS', 'portal', FRIENDS.length, '#eaf7ff')}
        ${groups.map((g) => groupBtn(g.id, g.name, g.en, g.icon, g.count, g.color)).join('')}
      </ul>
      <div class="side-stats">
        <div class="stat-box"><b>${FRIENDS.length}</b><span>同行旅人</span></div>
        <div class="stat-box"><b>${allOnline}</b><span>当前在线</span></div>
        <div class="stat-box"><b>${groups.length}</b><span>友链分类</span></div>
        <div class="stat-box"><b>1</b><span>传送门</span></div>
      </div>
      <div class="side-note"><b>APPLY // 申请友链</b>如果你也在认真记录与创造，欢迎在中间底部查看申请说明，成为这座浮游城的航路之一。</div>`;

    // center
    const cards = filtered.map((f) => {
      const gm = FRIEND_GROUPS.find((g) => g.id === f.group) || { name: '其他', color: f.color };
      const av = String(f.avatar || '').trim();
      const avImg = av ? `<img src="${esc(av)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.parentElement.classList.remove('has-img');this.remove()">` : '';
      return `<article class="friend-card" id="friend-${f.idx}" data-action="friend-visit" data-idx="${f.idx}" style="--fc:${f.color}">
        <div class="fc-top">
          <div class="fc-avatar${av ? ' has-img' : ''}" style="color:${f.color}; border-color:${f.color}66; background:${f.color}1c">${icon(f.glyph || 'portal')}${avImg}</div>
          <div class="fc-name"><h4>${esc(f.name)}</h4><small>${esc(f.en)}</small></div>
          <span class="fc-status ${f.status}"><i></i>${f.status === 'online' ? '在线' : '暂离'}</span>
        </div>
        <p class="fc-desc">${esc(f.desc)}</p>
        <div class="fc-bottom">
          <span class="chip" style="--cc:${gm.color}"><i></i>${esc(gm.name)}</span>
          <button class="fc-visit" data-action="friend-visit" data-idx="${f.idx}">访问 <span>↗</span></button>
        </div>
      </article>`;
    }).join('');
    this.el.center.innerHTML = `
      <div class="sec-title"><h3>${group === 'all' ? '全部旅人' : esc(groups.find((g) => g.id === group).name)}</h3><small>FRIEND LINKS</small><i></i></div>
      <div class="friend-grid">${cards}</div>
      <div class="friend-apply" id="friend-apply">
        <div class="fa-head"><span class="fa-icon">${icon('portal')}</span><div><h3>${esc(FRIEND_APPLY.title)}</h3><small>APPLY FOR FRIEND LINK</small></div></div>
        <p>${esc(FRIEND_APPLY.desc)}</p>
        <ul class="fa-rules">${FRIEND_APPLY.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
        <div class="fa-contact"><span>联系方式</span><b>${esc(FRIEND_APPLY.contact)}</b></div>
      </div>`;
  }

  // ============================================================
  //  Delegated actions
  // ============================================================
  _onClick(e) {
    // 拖选文字后浏览器仍可能触发 click，有文本选区时忽略页面跳转类操作，避免误触
    const sel = window.getSelection && window.getSelection();
    if (sel && !sel.isCollapsed && sel.toString().trim()) return;
    // 正文内链接：脚注 / 页内锚点只滚动内容区，避免改变 hash 路由打断页面
    const anchor = e.target.closest && e.target.closest('.md-body a[href]');
    if (anchor && this.overlay.contains(anchor)) {
      const href = anchor.getAttribute('href') || '';
      if (href.startsWith('#')) {
        e.preventDefault();
        const id = decodeURIComponent(href.slice(1));
        const target = document.getElementById(id);
        if (target) {
          const c = this.el.center;
          const delta = this._contentDelta(target);
          c.scrollTo({ top: Math.max(0, c.scrollTop + delta - 18), behavior: 'smooth' });
          target.classList.remove('is-flash'); void target.offsetWidth; target.classList.add('is-flash');
          setTimeout(() => target.classList.remove('is-flash'), 1600);
        }
        return;
      }
      return;
    }
    const btn = e.target.closest && e.target.closest('[data-action]');
    if (!btn || !this.overlay.contains(btn)) return;
    const act = btn.dataset.action;
    const sound = () => this.cb.onSfx && this.cb.onSfx('click');
    switch (act) {
      case 'open-article': {
        sound();
        const id = btn.dataset.id;
        this.listCategoryBeforeRead = this.current === 'articles' ? this.articleCat : '全部';
        if (this.cb.onOpenArticle) this.cb.onOpenArticle(id);
        else this.openArticle(id);
        break;
      }
      case 'reader-open': {
        sound();
        const id = btn.dataset.id;
        if (this.cb.onOpenArticle) this.cb.onOpenArticle(id);
        else this.openArticle(id);
        break;
      }
      case 'reader-retry': {
        sound();
        const meta = this.findArticle(this.currentArticleId);
        if (!meta || this.readerState === 'loading') break;
        this.readerArticle = null;
        this.readerState = 'loading';
        this.readerError = null;
        const token = ++this._readerToken;
        this._render();
        this._fetchArticle(meta, token);
        break;
      }
      case 'reader-back': {
        sound();
        this.pendingArticleCat = this.listCategoryBeforeRead || '全部';
        if (this.cb.onNavigate) this.cb.onNavigate('articles');
        else this.open('articles');
        break;
      }
      case 'reader-cat': {
        sound();
        this.pendingArticleCat = btn.dataset.cat || '全部';
        if (this.cb.onNavigate) this.cb.onNavigate('articles');
        else this.open('articles');
        break;
      }
      case 'reader-scroll': {
        sound();
        const target = btn.dataset.target;
        this._scrollCenterTo(target, true);
        this.el.right.querySelectorAll('.reader-toc .toc-item').forEach((b) => b.classList.toggle('is-active', b === btn));
        break;
      }
      case 'article-cat': {
        sound();
        if (this.articleCat === btn.dataset.cat) break;
        this.articleCat = btn.dataset.cat;
        this._render();
        this._scrollTopAll();
        break;
      }
      case 'archive-year': {
        sound();
        if (this.archiveYear === btn.dataset.year) break;
        this.archiveYear = btn.dataset.year;
        this._render();
        this._scrollTopAll();
        break;
      }
      case 'about-cat': {
        sound();
        const id = btn.dataset.section;
        this.aboutActive = id;
        this._syncAboutNav();
        this._scrollCenterTo(id, true);
        break;
      }
      case 'contact': {
        sound();
        const c = ABOUT.contacts[Number(btn.dataset.idx)];
        if (!c) break;
        if (c.url && c.url !== '#') window.open(c.url, '_blank', 'noopener,noreferrer');
        else this.cb.onToast && this.cb.onToast(`「${c.label}」链接尚未配置（可在 js/pages-data.js 的 ABOUT.contacts 中修改）`, 'warn');
        break;
      }
      case 'tag-group': {
        sound();
        if (this.tagGroup === btn.dataset.group) break;
        this.tagGroup = btn.dataset.group;
        // selectedTag will be corrected inside _renderTags
        this._render();
        this._scrollTopAll();
        break;
      }
      case 'tag': {
        sound();
        const name = btn.dataset.tag;
        if (!name) break;
        this.selectedTag = name;
        this._render({ keepScroll: true, scrollDetail: true });
        break;
      }
      case 'friend-group': {
        sound();
        if (this.friendGroup === btn.dataset.group) break;
        this.friendGroup = btn.dataset.group;
        this._render();
        this._scrollTopAll();
        break;
      }
      case 'friend-visit': {
        sound();
        const f = FRIENDS[Number(btn.dataset.idx)];
        if (!f) break;
        if (f.url && f.url !== '#') window.open(f.url, '_blank', 'noopener,noreferrer');
        else this.cb.onToast && this.cb.onToast(`「${f.name}」的地址尚未配置（可在 js/pages-data.js 的 FRIENDS 中修改）`, 'warn');
        break;
      }
      case 'scroll': {
        sound();
        const target = btn.dataset.target;
        this._scrollCenterTo(target, true);
        if (btn.dataset.toc) this._setTocActive(btn.dataset.toc);
        if (this.current === 'about') {
          const sec = btn.closest('[data-toc]');
          if (sec) {
            this.aboutActive = sec.dataset.toc;
            this._syncAboutNav();
          } else if (target && target.startsWith('about-')) {
            // sub-item: fall back to closest section spy
            const row = document.getElementById(target);
            const section = row && row.closest('[data-spy-section]');
            if (section) { this.aboutActive = section.dataset.spySection; this._syncAboutNav(); }
          }
        }
        break;
      }
      default: break;
    }
  }
}
