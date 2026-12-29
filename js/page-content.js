// 友链 / 网站收藏卡片模板渲染（纯函数，无副作用，供独立页面与首页软导航共用）
import { friends, bookmarks } from './data.js?v=5d84644b';
import { escHtml } from './utils.js?v=5d84644b';

export function siteCardHtml(item) {
	const avatar = item.icon
		? `<img src="${escHtml(item.icon)}" alt="" loading="eager" referrerpolicy="no-referrer" />`
		: escHtml((item.name || '?').trim().slice(0, 1).toUpperCase());
	const desc = item.desc || '';
	return `<a class="site-card" href="${escHtml(item.url)}" target="_blank" rel="noopener noreferrer"${desc ? '' : ` title="${escHtml(item.name)}"`}>
		<span class="site-avatar">${avatar}</span>
		<span class="site-info">
			<span class="site-name">${escHtml(item.name)}</span>
			${desc ? `<span class="site-desc">${escHtml(desc)}</span>` : ''}
		</span>
	</a>`;
}

function bookmarkHost(url) {
	try {
		return new URL(url).hostname.replace(/^www\./, '');
	} catch {
		return '';
	}
}

// 收藏卡片（方案 A 横向紧凑卡）：方形应用图标 + 站名/域名（图标加载失败时回退为首字）
function bookmarkCardHtml(item) {
	const name = escHtml(item.name);
	const initial = escHtml((item.name || '?').trim().slice(0, 1).toUpperCase());
	const avatar = item.icon
		? `<img src="${escHtml(item.icon)}" alt="" loading="eager" referrerpolicy="no-referrer" />`
		: initial;
	const host = bookmarkHost(item.url || '');
	return `<a class="site-card" href="${escHtml(item.url || '#')}" target="_blank" rel="noopener noreferrer" title="${name}">
		<span class="site-avatar" data-initial="${initial}">${avatar}</span>
		<span class="site-info">
			<span class="site-name">${name}</span>
			${host ? `<span class="site-host">${escHtml(host)}</span>` : ''}
		</span>
	</a>`;
}

// 网站收藏：分类索引（全部分组展开）+ 每行 4 个横向紧凑卡片
function renderBookmarks(container) {
	const groups = [];
	const byCategory = new Map();
	for (const item of bookmarks) {
		const cat = item.category || '其他';
		if (!byCategory.has(cat)) {
			byCategory.set(cat, []);
			groups.push([cat, byCategory.get(cat)]);
		}
		byCategory.get(cat).push(item);
	}

	container.classList.remove('links-grid');
	container.classList.add('bookmark-groups');
	container.innerHTML = groups
		.map(
			([cat, items]) => `<section class="bookmark-group">
				<div class="bookmark-group-head">
					<h3 class="bookmark-group-title">${escHtml(cat)}</h3>
					<span class="bookmark-group-rule" aria-hidden="true"></span>
					<span class="bookmark-group-count">${String(items.length).padStart(2, '0')}</span>
				</div>
				<div class="bookmark-grid">${items.map(bookmarkCardHtml).join('')}</div>
			</section>`
		)
		.join('');

	// 标题栏右侧统计（独立页与软导航共用同一个窗口外壳）
	const header = container.closest('.article-window')?.querySelector('.window-header');
	if (header) {
		let meta = header.querySelector('.bookmark-meta');
		if (!meta) {
			meta = document.createElement('span');
			meta.className = 'bookmark-meta';
			header.appendChild(meta);
		}
		meta.textContent = `${bookmarks.length} SITES · ${groups.length} GROUPS`;
	}

	// 远程图标加载失败：回退为站名首字，避免破图
	if (!container.dataset.bookmarkIconFallback) {
		container.dataset.bookmarkIconFallback = '1';
		container.addEventListener(
			'error',
			(e) => {
				const img = e.target;
				if (!(img instanceof HTMLImageElement)) return;
				const avatar = img.closest('.site-avatar');
				if (!avatar || !avatar.dataset.initial) return;
				avatar.textContent = avatar.dataset.initial;
			},
			true
		);
	}
}

export function renderSiteCards(container, type) {
	if (!container) return;
	if (type === 'bookmarks') {
		if (bookmarks && bookmarks.length) renderBookmarks(container);
		else {
			container.classList.remove('links-grid');
			container.classList.add('bookmark-groups');
			container.innerHTML = '<p class="empty-hint">这里还没有内容，稍后再来看看吧。</p>';
		}
		return;
	}
	container.classList.remove('bookmark-groups');
	container.classList.add('links-grid');
	container.innerHTML = (friends && friends.length)
		? friends.map(siteCardHtml).join('')
		: '<p class="empty-hint">这里还没有内容，稍后再来看看吧。</p>';
}
