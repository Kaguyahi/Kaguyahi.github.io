// 全站统一外壳软导航：
// 左列（人物卡 + 文章分类卡）与右列（文章标签球）永远保持首页原样，绝不替换、不重建；
// 站内跳转（文章 / 关于我 / 友链 / 收藏）只替换中间列卡片内容，页面不刷新。
import { leavePage, cancelTransition, resetElement } from './transition.js?v=5d84644b';
import { escHtml } from './utils.js?v=5d84644b';

const $ = (sel) => document.querySelector(sel);
// 页面模块按需动态加载：仅在真正打开文章 / 归档 / 收藏页时才下载对应脚本
const loadArticleView = () => import('./article-view.js?v=5d84644b');
const loadRail = () => import('./rail.js?v=5d84644b');
const loadArchive = () => import('./archive.js?v=5d84644b');
const loadPageContent = () => import('./page-content.js?v=5d84644b');

export function initShellNav({ root, onHome } = {}) {
	const homeCard = $('#home-list-card');      // 首页默认中间卡片（全部文章）
	const articlePage = $('#article-page');     // 软导航文章视图（替换中间列）
	const homeTitle = document.title;
	const homeUrl = new URL('index.html', root);
	const rootPath = new URL('.', root).pathname;

	let mode = articlePage && !articlePage.hidden ? 'page' : 'home';
	let cleanupView = null;
	let cleanupRail = null;
	let token = 0;

	const isHomeUrl = (url) =>
		url.origin === location.origin &&
		(url.pathname === homeUrl.pathname || url.pathname === rootPath || url.pathname === '/index.html');

	const isInternalHtml = (url) =>
		url.origin === location.origin &&
		(url.pathname.endsWith('/') || url.pathname.endsWith('.html')) &&
		!url.pathname.includes('/vendor/');

	function showTagSphereColumn() {
		const tagCard = document.querySelector('.card-tagsphere');
		if (tagCard) tagCard.hidden = false;
		const toc = document.getElementById('page-toc');
		if (toc) toc.hidden = true;
	}

	function cleanupDynamic() {
		cleanupView?.();
		cleanupView = null;
		cleanupRail?.();
		cleanupRail = null;
	}

	let initialCleanup = null;

	function resetMiddleToHome() {
		cleanupDynamic();
		initialCleanup?.();
		initialCleanup = null;
		document.body.classList.remove('is-article', 'is-subpage');
		if (articlePage) {
			resetElement(articlePage);
			articlePage.hidden = true;
			articlePage.innerHTML = '';
		}
		if (homeCard) homeCard.hidden = false;
		showTagSphereColumn();
		document.title = homeTitle;
	}

	function showHomeView(url) {
		mode = 'home';
		resetMiddleToHome();
		onHome?.({
			category: url.searchParams.get('category'),
			tag: url.searchParams.get('tag'),
			page: Number(url.searchParams.get('page')) || 1
		});
	}

	// 当前中间列卡片（用于页面切换淡出 / 淡入）
	function middleCard() {
		if (articlePage && !articlePage.hidden) return articlePage;
		if (homeCard && !homeCard.hidden) return homeCard;
		return null;
	}

	// 所有软导航打开的二级内容（文章或普通二级页）统一放入 #article-page 中列卡片，均不生成标题栏
	function openMiddleCard(innerHtml, title, { isArticle = false, pageType = '', mods = {} } = {}) {
		cleanupDynamic();
		initialCleanup?.();
		initialCleanup = null;
		mode = 'page';
		document.body.classList.remove('is-article', 'is-subpage');
		document.body.classList.add(isArticle ? 'is-article' : 'is-subpage');
		if (homeCard) {
			resetElement(homeCard);
			homeCard.hidden = true;
		}

		const shortTitle = String(title || '').replace(/ · SAO Blog$/, '').trim();
		if (articlePage) {
			articlePage.innerHTML = `<article class="sao-window article-window${pageType ? ' subpage-window' : ''}"><div class="window-header"><span class="window-title">${escHtml(shortTitle)}</span></div><div class="window-body${pageType ? ' subpage-window-body' : ''}">${innerHtml}</div></article>`;
			articlePage.hidden = false;
			articlePage.scrollTop = 0;

			if (isArticle) {
				// 文章阅读视图：右列显示「本文目录」卡片（左列不动）
				const av = mods.articleView;
				const tocEl = av ? av.ensureTocContainer() : document.getElementById('page-toc');
				const tagCard = document.querySelector('.card-tagsphere');
				if (tagCard) tagCard.hidden = true;
				if (tocEl) {
					tocEl.hidden = false;
					tocEl.innerHTML = '';
					cleanupView = av ? av.initArticleView({ page: articlePage, toc: tocEl }) : null;
				}
				cleanupRail = mods.rail ? mods.rail.createPageRail(articlePage) : null;
			} else {
				// 普通二级页面（攻略组记录 / 收藏）：左右两列保持首页原样不动
				showTagSphereColumn();
				if (pageType === 'archive') {
					mods.archive?.renderArchive(articlePage.querySelector('#archive-root'));
				} else {
					const grid = articlePage.querySelector('#site-links-grid');
					if (grid && pageType === 'bookmarks') {
						mods.pageContent?.renderSiteCards(grid);
					}
				}
			}
		}
		document.title = title || homeTitle;
	}

	function registerInitialCleanup(fn) {
		initialCleanup = fn;
	}

	async function navigateTo(url, { push = true } = {}) {
		const target = url instanceof URL ? url : new URL(url, location.href);

		if (isHomeUrl(target)) {
			const my = ++token;
			if (push) history.pushState({ shell: true }, '', target.href);
			if (mode !== 'home') {
				const current = middleCard();
				await leavePage(current);
				if (my !== token) return;
				showHomeView(target);
			} else {
				// 首页上再次触发回首页：中止可能还在进行的离开动画，避免它稍后把首页隐藏
				cancelTransition();
				showHomeView(target);
			}
			return;
		}
		if (!isInternalHtml(target)) {
			cancelTransition();
			window.location.href = target.href;
			return;
		}

		const my = ++token;
		// 开始离开动画，与 fetch 并行
		const leaving = leavePage(middleCard());
		let text;
		try {
			const res = await fetch(target.href, { headers: { Accept: 'text/html' } });
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			text = await res.text();
		} catch {
			if (my === token) {
				cancelTransition();
				window.location.href = target.href;
			}
			return;
		}
		if (my !== token) return;

		const doc = new DOMParser().parseFromString(text, 'text/html');
		const title = doc.title || homeTitle;

		const mainBody = doc.querySelector('[data-page-main-body]');
		const articleWin = doc.querySelector('.article-window');
		if (!mainBody && !articleWin) {
			// 非可软导航页面：整页跳转
			cancelTransition();
			window.location.href = target.href;
			return;
		}
		const pageType = doc.body.dataset.pageType || (target.pathname.includes('bookmarks') ? 'bookmarks' : '');
		const isArticle = !mainBody && !!articleWin;

		// 在等待离开动画期间并行加载所需页面模块（首次打开某类页面才下载）
		let mods = {};
		try {
			const tasks = {};
			if (isArticle) {
				tasks.articleView = loadArticleView();
				tasks.rail = loadRail();
			} else if (pageType === 'archive') {
				tasks.archive = loadArchive();
			} else if (pageType === 'bookmarks') {
				tasks.pageContent = loadPageContent();
			}
			const names = Object.keys(tasks);
			if (names.length) {
				const loaded = await Promise.all(names.map((n) => tasks[n]));
				mods = Object.fromEntries(names.map((n, i) => [n, loaded[i]]));
			}
		} catch {
			// 模块加载失败时退回整页跳转，避免停留在半加载状态
			if (my === token) {
				cancelTransition();
				window.location.href = target.href;
			}
			return;
		}
		if (my !== token) return;

		await leaving;
		if (my !== token) return;

		if (push) history.pushState({ shell: true }, '', target.href);

		// 1) 普通二级页面（归档 / 收藏，带 data-page-main-body）优先识别
		if (mainBody) {
			openMiddleCard(mainBody.innerHTML, title, { isArticle: false, pageType, mods });
			return;
		}

		// 2) 文章页：提取 .article-window 的 header + body 注入中间列
		if (articleWin) {
			const bodyEl = articleWin.querySelector('.window-body');
			openMiddleCard(bodyEl ? bodyEl.innerHTML : articleWin.innerHTML, title, { isArticle: true, mods });
			return;
		}
	}

	// 统一拦截站内链接点击
	document.addEventListener('click', (e) => {
		if (e.defaultPrevented) return;
		if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
		const a = e.target.closest?.('a[href]');
		if (!a || a.dataset.silent === '1') return;
		if (a.target && a.target !== '_self') return;
		if (a.hasAttribute('download')) return;
		const raw = a.getAttribute('href');
		if (!raw || raw.startsWith('#') || raw.startsWith('javascript:') || raw.startsWith('mailto:')) return;
		const url = new URL(a.href, location.href);
		if (!isHomeUrl(url) && !isInternalHtml(url)) return;

		e.preventDefault();
		navigateTo(url, { push: true });
	});

	window.addEventListener('popstate', () => {
		navigateTo(new URL(location.href), { push: false });
	});

	window.__shellGo = (href) => {
		const u = new URL(href, location.href);
		navigateTo(u, { push: true });
	};

	return {
		registerInitialCleanup,
		getMode: () => mode,
		showHome() {
			return navigateTo(new URL(homeUrl.href), { push: true });
		},
		syncHomeUrl(category, tag, page) {
			if (mode !== 'home') return;
			const url = new URL(homeUrl.href);
			if (category) url.searchParams.set('category', category);
			if (tag) url.searchParams.set('tag', tag);
			if (page && page > 1) url.searchParams.set('page', String(page));
			if (location.href !== url.href) history.replaceState(history.state, '', url.href);
		}
	};
}
