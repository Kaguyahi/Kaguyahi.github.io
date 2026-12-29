import { categories, articles } from './posts-data.js?v=5d84644b';
import { initVR } from './vr.js?v=5d84644b';
import { initTagSphere } from './tagsphere.js?v=5d84644b';
import { initShellNav } from './nav.js?v=5d84644b';
import { profileCardHtml, initProfileCards } from './profile.js?v=5d84644b';
import { initButtonSounds } from './sound.js?v=5d84644b';
import { initHpBar } from './hpbar.js?v=5d84644b';
import { introEnter, watchPageChanges } from './transition.js?v=5d84644b';
import { initDock } from './dock.js?v=5d84644b';
import { ROOT_URL, categoryName } from './utils.js?v=5d84644b';

const $ = (sel) => document.querySelector(sel);
const pageKind = document.body.dataset.pageKind || (location.pathname.includes('/articles/') ? 'article' : 'home');

// 设置 <base href="站点根目录">，保证 pushState 修改路径后，页面内所有相对链接仍相对于根目录解析
(function ensureBase() {
	const existing = document.querySelector('head > base');
	if (existing) existing.href = ROOT_URL.href;
	else {
		const b = document.createElement('base');
		b.href = ROOT_URL.href;
		document.head.insertBefore(b, document.head.firstChild);
	}
})();

const state = {
	activeCategory: null,
	activeTag: null
};

let tagSphere = null;
let nav = null;
let cleanupInitialView = null;

// 读取初始 URL 上的 ?category= / ?tag=
try {
	const params = new URLSearchParams(location.search);
	const initialCat = params.get('category');
	const initialTag = params.get('tag');
	if (initialCat && categories.some((c) => c.id === initialCat)) state.activeCategory = initialCat;
	else if (initialTag) state.activeTag = initialTag;
} catch {}

/* ---------------- 筛选与文章列表 ---------------- */
function applyFilters({ category = null, tag = null } = {}) {
	state.activeCategory = category && categories.some((c) => c.id === category) ? category : null;
	state.activeTag = state.activeCategory ? null : tag || null;
	tagSphere?.setActive(state.activeTag);
	renderCategories();
	renderArticles();
}

function syncHomeUrl() {
	nav?.syncHomeUrl(state.activeCategory, state.activeTag);
}

function renderCategories() {
	const grid = $('#category-grid');
	if (!grid) return;
	grid.innerHTML = '';
	for (const cat of categories) {
		const count = articles.filter((a) => a.category === cat.id).length;
		const btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'category-card' + (state.activeCategory === cat.id ? ' active' : '');
		btn.dataset.category = cat.id;
		btn.setAttribute('aria-pressed', state.activeCategory === cat.id ? 'true' : 'false');
		btn.innerHTML = `
			<span class="category-name">${cat.name}</span>
			<span class="category-count">${count} 篇</span>
			<span class="category-arrow" aria-hidden="true">→</span>
		`;
		btn.addEventListener('click', async () => {
			const next = state.activeCategory === cat.id ? null : cat.id;
			// 若当前在中间显示的是文章或其他二级页面，切回首页文章列表再筛选
			const showHomeThenFilter = nav && nav.getMode() !== 'home';
			if (showHomeThenFilter) await nav.showHome();
			applyFilters({ category: next });
			syncHomeUrl();
		});
		grid.appendChild(btn);
	}
}

function renderArticles() {
	const list = $('#article-list');
	const winTitle = $('#list-window-title');
	if (!list) return;

	const cat = state.activeCategory;
	const tag = state.activeTag;
	let filtered = articles;
	if (cat) filtered = filtered.filter((a) => a.category === cat);
	if (tag) filtered = filtered.filter((a) => (a.tags ?? []).includes(tag));
	if (winTitle) winTitle.textContent = tag ? `# ${tag}` : cat ? categoryName(cat) : '全部文章';

	list.innerHTML = '';
	if (!filtered.length) {
		const p = document.createElement('p');
		p.className = 'empty-hint';
		p.textContent = tag ? '没有包含这个标签的文章。' : '这个分类下还没有文章。';
		list.appendChild(p);
		return;
	}
	for (const a of filtered) {
		const link = document.createElement('a');
		link.className = 'article-item';
		link.href = a.href; // <base> 已指向站点根目录，相对路径自动正确解析
		const cover = a.cover
			? `<span class="article-item-cover"><img src="${a.cover}" alt="" loading="lazy" /></span>`
			: '';
		const tags = (a.tags ?? []).length
			? `<div class="article-item-tags">${a.tags.map((t) => `<span class="article-item-tag">${t}</span>`).join('')}</div>`
			: '';
		link.innerHTML = `
			${cover}
			<div class="article-item-body">
				<h3 class="article-item-title">${a.title}</h3>
				<div class="article-item-meta">
					<span class="cat">${categoryName(a.category)}</span>
					<span>${a.date}</span>
					<span>${a.read}</span>
				</div>
				<p class="article-item-summary">${a.summary}</p>
				${tags}
			</div>
		`;
		list.appendChild(link);
	}
}

/* ---------------- 关于弹窗 ---------------- */
function renderProfile() {
	const host = $('#home-profile');
	if (host) {
		host.innerHTML = profileCardHtml();
		initProfileCards(host);
	}
}

/* ---------------- 标签搜索 ---------------- */
function initTagSearch() {
	const tagSearch = $('#tag-search');
	tagSearch?.addEventListener('input', () => {
		const q = tagSearch.value.trim();
		if (!q) { tagSphere?.clearFocus(); return; }
		const hit = tagSphere?.findTag(q);
		if (hit) tagSphere?.focusTag(hit);
		else tagSphere?.clearFocus();
	});
	tagSearch?.addEventListener('keydown', (e) => {
		if (e.key !== 'Enter') return;
		const hit = tagSphere?.findTag(tagSearch.value.trim());
		if (!hit) return;
		e.preventDefault();
		tagSphere?.focusTag(hit);
		if (state.activeTag !== hit) {
			applyFilters({ tag: hit });
			syncHomeUrl();
		}
	});
}

/* ---------------- 启动（全站所有页面共用同一外壳） ---------------- */
// 首次访问本站：播放 Link Start 开场动画（仅一次，用 localStorage 记录）
const LS_FIRST_KEY = 'sao-linkstart-seen-v1';
let firstVisit = false;
try {
	firstVisit = !localStorage.getItem(LS_FIRST_KEY);
	if (firstVisit) localStorage.setItem(LS_FIRST_KEY, '1');
} catch {}

// Link Start 按需动态加载：避免非首次访客提前下载 Three.js 与开场动画代码
function playLinkStartLazy(opts) {
	import('./linkstart.js?v=5d84644b').then((m) => m.playLinkStart(opts)).catch(() => {});
}
if (firstVisit) playLinkStartLazy({ force: false });

initButtonSounds();
initHpBar({ host: document.querySelector('.top-controls') });

renderProfile();

tagSphere = initTagSphere($('#tagsphere'), {
	articles,
	onTagClick: async (tag) => {
		const next = state.activeTag === tag ? null : tag;
		// 点标签球时若正在看二级页面，回到首页列表并筛选该标签
		if (nav && nav.getMode() !== 'home') await nav.showHome();
		applyFilters({ tag: next });
		syncHomeUrl();
	}
});
tagSphere?.setActive(state.activeTag);
initTagSearch();

renderCategories();
// 非首页直开时 #home-list-card 初始为隐藏，不必预先构建文章列表；回到首页时由 onHome 重新渲染
if (pageKind === 'home') renderArticles();
const vr = initVR({ stage: $('#cards-grid'), panoCanvas: $('#pano') });

// 桌面 2D：阅读页/二级页面统一由 #article-page 整体滚动（标题栏随卡片一起上滚，不单独滚动内层）
// 鼠标停在左列、右列或中间区域滚轮时，都驱动同一个外层滚动容器；左右两列自身不滚动、位置不动。
window.addEventListener(
	'wheel',
	(e) => {
		if (window.innerWidth < 861 || document.body.classList.contains('is-3d')) return;
		const el = e.target;
		if (!el || el.nodeType !== 1) return;
		if (el.closest('.modal, .vr-dock')) return;

		const articleScroller = document.querySelector('#article-page:not([hidden])');
		if (articleScroller) {
			// 若鼠标悬停在目录列表内部且目录列表自身可滚动，允许目录内部滚动；否则统一滚动整张阅读卡片
			const tocBody = el.closest('#page-toc .window-body');
			if (tocBody && tocBody.scrollHeight > tocBody.clientHeight) return;
			e.preventDefault();
			articleScroller.scrollTop += e.deltaY;
			return;
		}

		// 首页列表卡：左右列滚轮时带动首页中间列表滚动
		const onSide = el.closest('.cards-left, .card-tagsphere');
		const homeCard = document.querySelector('#home-list-card:not([hidden])');
		if (onSide && homeCard) {
			e.preventDefault();
			homeCard.scrollTop += e.deltaY;
		}
	},
	{ capture: true, passive: false }
);

// 全站软导航：只替换中间列，左右两列（人物卡/分类卡/标签球）从不重建或改变
nav = initShellNav({
	root: ROOT_URL.href,
	onHome: ({ category, tag }) => {
		applyFilters({ category: category || null, tag: tag || null });
	}
});

initDock({ onRecenter: () => vr?.resetView() });

// 若直接通过 URL 打开二级页面（文章页 / 归档 / 收藏），初始化页面本身的交互（上一篇下一篇、目录、友链卡片等）。
// 这些页面模块按需动态加载；等首屏初始化完成后再挂载监听，避免动态插入的目录/内容多触发一次扫描线动画。
async function initInitialPageView() {
	if (pageKind === 'article') {
		document.body.classList.add('is-article');
		const ap = $('#article-page');
		const initialArticle = ap?.querySelector('.article-window');
		try {
			const m = await import('./article-view.js?v=5d84644b');
			// 动态加载完成前页面可能已被软导航替换：仅当仍是原来的文章节点时才初始化
			if (!ap || !initialArticle || ap.hidden || ap.querySelector('.article-window') !== initialArticle) return;
			// 在右列插入「本文目录」卡片容器，并隐藏标签球（退出文章视图时由 nav.js 恢复标签球）
			const tocContainer = m.ensureTocContainer();
			if (tocContainer) {
				tocContainer.hidden = false;
				const tagCard = document.querySelector('.card-tagsphere');
				if (tagCard) tagCard.hidden = true;
			}
			cleanupInitialView = m.initArticleView({ page: ap, toc: tocContainer || null });
			// 当从文章页软导航到其他页时清理初始文章视图绑定
			nav.registerInitialCleanup?.(cleanupInitialView);
		} catch {}
	} else if (pageKind === 'subpage') {
		document.body.classList.add('is-subpage');
		const t = document.body.dataset.pageType || '';
		if (t === 'archive') {
			try {
				const m = await import('./archive.js?v=5d84644b');
				const root = document.getElementById('archive-root');
				if (root && root.isConnected) m.renderArchive(root);
			} catch {}
		} else if (t === 'bookmarks') {
			try {
				const m = await import('./page-content.js?v=5d84644b');
				const grid = document.querySelector('#site-links-grid');
				if (grid && grid.isConnected) m.renderSiteCards(grid, 'bookmarks');
			} catch {}
		}
	}
}

// 首屏进入：扫描线从屏幕上方滑出，内容淡入；结束后再挂载页面变化监测。
// 3D 首屏由 index.html 的 is-3d-html 在首次绘制前切为暗底并跳过入场扫描，避免反复闪动。
if (document.documentElement.classList.contains('is-3d-html')) {
	initInitialPageView().finally(() => {
		document.documentElement.classList.remove('is-3d-html');
		watchPageChanges();
	});
} else {
	introEnter(document.querySelector('.page')).finally(() => {
		initInitialPageView().finally(() => watchPageChanges());
	});
}
