// 文章正文交互：底部同分类「上一篇 / 下一篇」链接渲染（已无顶部标题栏与字号调节）
import { articles } from './posts-data.js?v=5d84644b';
import { ROOT_URL } from './utils.js?v=5d84644b';

/** 确保右列 #page-toc 容器存在（供首屏文章页与软导航共用） */
export function ensureTocContainer() {
	let toc = document.getElementById('page-toc');
	if (!toc) {
		toc = document.createElement('aside');
		toc.id = 'page-toc';
		toc.className = 'article-toc page-toc';
		toc.setAttribute('aria-label', '本文目录');
		const grid = document.getElementById('cards-grid');
		if (grid) grid.appendChild(toc);
	}
	return toc;
}

/**
 * @param {{ page?: Element, toc?: Element }} options
 * @returns {() => void} 清理函数
 */
export function initArticleView({ page, toc } = {}) {
	if (!page) return () => {};
	const content = page.querySelector('.blog-content');

	const cleanupSiblings = renderSiblings(page);
	const cleanupToc = initToc({ page, toc, content });
	const cleanupCodeCopy = initCodeCopyButtons(content);
	return () => {
		cleanupSiblings();
		cleanupToc();
		cleanupCodeCopy();
	};
}

/* ---------------- 代码块复制按钮 ---------------- */
function initCodeCopyButtons(content) {
	if (!content) return () => {};
	const pres = [...content.querySelectorAll('pre')];
	const cleanups = [];
	for (const pre of pres) {
		if (pre.querySelector('.code-copy-btn')) continue;
		const code = pre.querySelector('code') || pre;
		const btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'code-copy-btn';
		btn.textContent = '复制';
		btn.title = '复制代码';
		btn.setAttribute('aria-label', '复制代码');
		pre.appendChild(btn);

		let timer = 0;
		const onClick = async (e) => {
			e.preventDefault();
			e.stopPropagation();
			const text = code.innerText ?? code.textContent ?? '';
			try {
				if (navigator.clipboard?.writeText) {
					await navigator.clipboard.writeText(text);
				} else {
					const ta = document.createElement('textarea');
					ta.value = text;
					ta.style.position = 'fixed';
					ta.style.opacity = '0';
					document.body.appendChild(ta);
					ta.select();
					document.execCommand('copy');
					ta.remove();
				}
				btn.textContent = '已复制';
				btn.classList.add('copied');
				clearTimeout(timer);
				timer = setTimeout(() => {
					btn.textContent = '复制';
					btn.classList.remove('copied');
				}, 1600);
			} catch {
				btn.textContent = '复制失败';
				clearTimeout(timer);
				timer = setTimeout(() => (btn.textContent = '复制'), 1600);
			}
		};
		btn.addEventListener('click', onClick);
		cleanups.push(() => {
			clearTimeout(timer);
			btn.removeEventListener('click', onClick);
			btn.remove();
		});
	}
	return () => {
		for (const fn of cleanups) fn();
	};
}
/* ---------------- 同分类上一篇 / 下一篇 ---------------- */
function renderSiblings(page) {
	const bar = page.querySelector('.article-bottom');
	if (!bar) return () => {};

	// 当前文章：优先按 URL 文件名匹配 slug（如 /articles/hello-sao.html -> hello-sao），
	// 没有匹配时按正文第一个标题文字兜底匹配
	const fileSlug = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
	const slugIdx = articles.findIndex((a) => fileSlug && a.slug === fileSlug);
	const idx = slugIdx !== -1
		? slugIdx
		: articles.findIndex((a) => a.href.includes(location.pathname.split('/').pop() || '___none___'));

	// 清理旧的链接（防止重复注入）
	bar.querySelectorAll('.sibling-link').forEach((el) => el.remove());
	if (idx === -1) {
		bar.hidden = true;
		return () => { bar.hidden = false; };
	}

	const current = articles[idx];
	const peers = articles.filter((a) => a.category === current.category);
	const pos = peers.findIndex((a) => a.slug === current.slug);
	const prev = pos > 0 ? peers[pos - 1] : null;
	const next = pos >= 0 && pos < peers.length - 1 ? peers[pos + 1] : null;

	const makeLink = (item, dir, label) => {
		const a = document.createElement('a');
		a.className = `sibling-link ${dir}`;
		a.href = new URL(item.href, ROOT_URL).href;
		a.title = `${label}${item.title}`;
		const lab = document.createElement('span');
		lab.className = 'sibling-label';
		lab.textContent = label;
		const t = document.createElement('span');
		t.className = 'sibling-title';
		t.textContent = item.title;
		a.append(lab, t);
		return a;
	};

	if (prev) {
		bar.insertBefore(makeLink(prev, 'prev', '上一篇：'), bar.firstChild);
	}
	if (next) {
		bar.appendChild(makeLink(next, 'next', '下一篇：'));
	}
	// 没有任何上下篇链接时不显示底部空栏与分隔线
	bar.hidden = !prev && !next;

	return () => {
		bar.querySelectorAll('.sibling-link').forEach((el) => el.remove());
		bar.hidden = false;
	};
}

function initToc({ page, toc, content }) {
	if (!toc || !content) return () => {};
	// 目录最多显示到三级标题：h2（一级）→ h3（二级）→ h4（三级），h5 及以下不进入目录
	const headings = [...content.querySelectorAll('h2, h3, h4')];
	if (!headings.length) {
		toc.innerHTML = `
			<div class="sao-window">
				<div class="window-header">
					<span class="window-title">本文目录</span>
				</div>
				<div class="window-body"><p class="toc-empty">本文暂无小标题</p></div>
			</div>`;
		return () => {};
	}

	headings.forEach((h, i) => {
		if (!h.id) h.id = `heading-${i + 1}`;
	});

	// 构造目录树：h2 为根级，h3 归入最近 h2 下，h4 归入最近 h3 下
	const levelOf = (tag) => (tag === 'H3' ? 2 : tag === 'H4' ? 3 : 1);
	const roots = [];
	const stack = []; // { level, node }
	for (const h of headings) {
		const level = levelOf(h.tagName);
		const node = { id: h.id, text: h.textContent.trim(), level, children: [] };
		while (stack.length && stack[stack.length - 1].level >= level) stack.pop();
		if (stack.length) stack[stack.length - 1].node.children.push(node);
		else roots.push(node);
		stack.push({ level, node });
	}

	const COLLAPSED_KEY = 'sao-toc-collapsed-nodes-v1';
	let collapsedIds = new Set();
	try {
		const raw = localStorage.getItem(COLLAPSED_KEY);
		if (raw) {
			const arr = JSON.parse(raw);
			if (Array.isArray(arr)) collapsedIds = new Set(arr.map(String));
		}
	} catch {}
	const persistCollapsed = () => {
		try {
			localStorage.setItem(COLLAPSED_KEY, JSON.stringify([...collapsedIds]));
		} catch {}
	};

	const renderNode = (node) => {
		const hasChildren = node.children.length > 0;
		const collapsed = hasChildren && collapsedIds.has(node.id);
		const cls = node.level === 2 ? ' level-3' : node.level === 3 ? ' level-4' : '';
		const arrow = hasChildren
			? `<button type="button" class="toc-caret${collapsed ? ' is-collapsed' : ''}" data-toc-id="${node.id}" aria-expanded="${collapsed ? 'false' : 'true'}" aria-label="${collapsed ? '展开子目录' : '折叠子目录'}" title="${collapsed ? '展开子目录' : '折叠子目录'}"><span class="toc-caret-icon" aria-hidden="true"></span></button>`
			: '<span class="toc-caret-spacer" aria-hidden="true"></span>';
		const childrenHtml = hasChildren
			? `<div class="toc-children"${collapsed ? ' hidden' : ''}>${node.children.map(renderNode).join('')}</div>`
			: '';
		return `<div class="toc-item toc-level-${node.level}${hasChildren ? ' has-children' : ''}${collapsed ? ' is-collapsed' : ''}" data-toc-id="${node.id}">
			<div class="toc-row">
				${arrow}
				<a class="toc-link${cls}" href="#${node.id}">${node.text}</a>
			</div>
			${childrenHtml}
		</div>`;
	};

	toc.innerHTML = `
		<div class="sao-window">
			<div class="window-header">
				<span class="window-title">本文目录</span>
			</div>
			<div class="window-body toc-body">
				<nav class="toc-list" aria-label="本文目录">
					${roots.map(renderNode).join('')}
				</nav>
			</div>
		</div>
	`;

	const links = [...toc.querySelectorAll('.toc-link')];
	const setActive = (id) => {
		for (const a of links) a.classList.toggle('active', a.getAttribute('href') === `#${id}`);
	};
	const onScroll = () => {
		let currentId = headings[0].id;
		for (const h of headings) {
			if (h.getBoundingClientRect().top <= 140) currentId = h.id;
		}
		setActive(currentId);
	};

	// 监听所有可能的滚动容器（3D 下是 .article-page，桌面 2D 是 .article-layout）
	const scrollers = new Set([window]);
	for (let el = content.parentElement; el && el !== document.body; el = el.parentElement) {
		const oy = getComputedStyle(el).overflowY;
		if (oy === 'auto' || oy === 'scroll') scrollers.add(el);
	}
	for (const s of scrollers) s.addEventListener('scroll', onScroll, { passive: true });
	onScroll();

	// 点击折叠箭头：收起 / 展开该标题下的子级目录
	const onCaretClick = (e) => {
		const caret = e.target.closest?.('.toc-caret');
		if (!caret) return;
		e.preventDefault();
		e.stopPropagation();
		const id = caret.dataset.tocId;
		const item = caret.closest('.toc-item');
		const children = item?.querySelector(':scope > .toc-children');
		if (!item || !children) return;
		const willCollapse = !children.hidden;
		children.hidden = willCollapse;
		item.classList.toggle('is-collapsed', willCollapse);
		caret.classList.toggle('is-collapsed', willCollapse);
		caret.setAttribute('aria-expanded', willCollapse ? 'false' : 'true');
		const label = willCollapse ? '展开子目录' : '折叠子目录';
		caret.setAttribute('aria-label', label);
		caret.title = label;
		if (willCollapse) collapsedIds.add(id);
		else collapsedIds.delete(id);
		persistCollapsed();
	};
	toc.addEventListener('click', onCaretClick);

	const onLinkClick = (e) => {
		const a = e.target.closest?.('.toc-link');
		if (!a) return;
		const id = a.getAttribute('href')?.slice(1);
		const target = id && document.getElementById(id);
		if (!target) return;
		e.preventDefault();
		let scroller = null;
		for (let el = target.parentElement; el && el !== document.body; el = el.parentElement) {
			const oy = getComputedStyle(el).overflowY;
			if (oy === 'auto' || oy === 'scroll') {
				scroller = el;
				break;
			}
		}
		if (scroller) {
			const top = scroller.scrollTop + target.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 64;
			scroller.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
		} else {
			target.scrollIntoView({ behavior: 'smooth', block: 'start' });
		}
		try {
			// 使用当前文档 URL 解析锚点，避免受 <base href="../"> 影响跳到站点根目录
			history.replaceState(history.state, '', new URL(`#${id}`, location.href).href);
		} catch {}
		setActive(id);
	};
	toc.addEventListener('click', onLinkClick);

	return () => {
		for (const s of scrollers) s.removeEventListener('scroll', onScroll);
		toc.removeEventListener('click', onLinkClick);
		toc.removeEventListener('click', onCaretClick);
	};
}
