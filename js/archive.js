// 文章归档（攻略组记录）：写作日历热力图 + 按年份/月份分组的文章列表
import { articles } from './posts-data.js?v=5d84644b';
import { escHtml, categoryName } from './utils.js?v=5d84644b';

const FLOWER_SVG = `<svg class="archive-flower" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="12" cy="6" r="3.2"/><circle cx="17.5" cy="10" r="3.2"/><circle cx="15.4" cy="16.5" r="3.2"/><circle cx="8.6" cy="16.5" r="3.2"/><circle cx="6.5" cy="10" r="3.2"/></g><circle cx="12" cy="12" r="2.4" fill="var(--sao-panel-bg-opaque, #fff)"/></svg>`;
const CHEVRON_SVG = `<svg class="archive-chevron" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function collectArchive() {
	const list = [];
	for (const a of articles || []) {
		const m = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?/.exec(String(a.date || ''));
		if (!m) continue;
		list.push({
			...a,
			year: Number(m[1]),
			month: Number(m[2]),
			day: m[3] ? String(m[3]).padStart(2, '0') : ''
		});
	}
	list.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
	return list;
}

function buildHtml(list) {
	if (!list.length) {
		return '<div class="archive-view"><p class="empty-hint">还没有已发布的文章，写完第一篇后这里会自动生成归档。</p></div>';
	}

	const yearCounts = new Map();
	const monthCounts = new Map();
	const byYearMonth = new Map();
	let minYear = Infinity;
	let maxYear = -Infinity;

	for (const a of list) {
		minYear = Math.min(minYear, a.year);
		maxYear = Math.max(maxYear, a.year);
		yearCounts.set(a.year, (yearCounts.get(a.year) || 0) + 1);
		const key = `${a.year}-${a.month}`;
		monthCounts.set(key, (monthCounts.get(key) || 0) + 1);
		if (!byYearMonth.has(key)) byYearMonth.set(key, []);
		byYearMonth.get(key).push(a);
	}

	const maxMonthCount = Math.max(1, ...monthCounts.values());
	const levelOf = (count) => {
		if (!count) return 0;
		return Math.max(1, Math.min(4, Math.ceil((count / maxMonthCount) * 4)));
	};

	const rangeText = minYear === maxYear ? `${minYear} 年` : `${minYear}–${maxYear} 年`;

	const statsHtml = `<div class="archive-stats">
		<b>${list.length}</b><span>篇文章</span>
		<span class="archive-stats-dot" aria-hidden="true">·</span>
		<span>${rangeText}</span>
	</div>`;

	const monthHeadHtml = `<div class="archive-cal-months" aria-hidden="true"><span></span>${Array.from({ length: 12 }, (_, i) => `<span>${i + 1}</span>`).join('')}</div>`;
	const calRowsHtml = [];
	for (let y = maxYear; y >= minYear; y -= 1) {
		const cells = [];
		for (let m = 1; m <= 12; m += 1) {
			const count = monthCounts.get(`${y}-${m}`) || 0;
			const lv = levelOf(count);
			const label = `${y} 年 ${m} 月 · ${count ? `${count} 篇文章` : '暂无文章'}`;
			const cls = `archive-cell lv${lv}${count ? ' is-clickable' : ''}`;
			cells.push(
				`<button type="button" class="${cls}" data-year="${y}" data-month="${m}" title="${label}" aria-label="${label}"${count ? '' : ' disabled'}></button>`
			);
		}
		calRowsHtml.push(
			`<div class="archive-cal-row">${`<span class="archive-cal-year">${y}</span>`}${cells.join('')}</div>`
		);
	}

	const legendHtml = `<div class="archive-legend" aria-hidden="true"><span>少</span>${[0, 1, 2, 3, 4]
		.map((lv) => `<i class="lv${lv}"></i>`)
		.join('')}<span>多</span></div>`;

	const calendarHtml = `<section class="archive-calendar" aria-label="写作日历">
		<div class="archive-calendar-head">
			<h3>写作日历</h3>
			${legendHtml}
		</div>
		<div class="archive-cal-grid">
			${monthHeadHtml}
			${calRowsHtml.join('')}
		</div>
	</section>`;

	const yearSections = [];
	for (let y = maxYear; y >= minYear; y -= 1) {
		const yearCount = yearCounts.get(y) || 0;
		if (!yearCount) continue;
		const months = [];
		for (let m = 12; m >= 1; m -= 1) {
			const items = byYearMonth.get(`${y}-${m}`);
			if (!items) continue;
			const itemsHtml = items
				.map((a) => {
					const dateText = `${String(a.month).padStart(2, '0')}-${a.day || '01'}`;
					return `<a class="archive-item" href="${escHtml(a.href)}">
						<span class="archive-item-date">${dateText}</span>
						<span class="archive-item-title">${escHtml(a.title)}</span>
						<span class="archive-item-cat">${escHtml(categoryName(a.category))}</span>
					</a>`;
				})
				.join('');
			months.push(`<div class="archive-month" data-year="${y}" data-month="${m}">
				<div class="archive-items">${itemsHtml}</div>
			</div>`);
		}
		yearSections.push(`<section class="archive-year" data-year="${y}">
			<button class="archive-year-head" type="button" aria-expanded="true" aria-controls="archive-year-body-${y}">
				${FLOWER_SVG}
				<span class="archive-year-num">${y}</span>
				<span class="archive-year-line" aria-hidden="true"></span>
				<span class="archive-year-count">${yearCount} 篇文章</span>
				${CHEVRON_SVG}
			</button>
			<div class="archive-year-body" id="archive-year-body-${y}">${months.join('')}</div>
		</section>`);
	}

	return `<div class="archive-view">
		${statsHtml}
		${calendarHtml}
		<div class="archive-list">${yearSections.join('')}</div>
	</div>`;
}

function scrollToMonth(root, year, month) {
	const section = root.querySelector(`.archive-year[data-year="${year}"]`);
	if (!section) return;
	section.classList.remove('is-collapsed');
	section.querySelector('.archive-year-head')?.setAttribute('aria-expanded', 'true');

	const target = section.querySelector(`.archive-month[data-month="${month}"]`);
	if (!target) return;

	const is3d = document.body.classList.contains('is-3d');
	const scroller = is3d
		? root.closest('.article-window') || root.closest('#article-page')
		: root.closest('#article-page');

	if (scroller && typeof scroller.scrollTo === 'function') {
		const cRect = scroller.getBoundingClientRect();
		const tRect = target.getBoundingClientRect();
		const dest = scroller.scrollTop + (tRect.top - cRect.top) - 16;
		scroller.scrollTo({ top: Math.max(0, dest), behavior: 'smooth' });
	} else {
		target.scrollIntoView({ behavior: 'smooth', block: 'center' });
	}

	target.classList.remove('is-flash');
	void target.offsetWidth;
	target.classList.add('is-flash');
}

export function renderArchive(container) {
	if (!container) return;
	const list = collectArchive();
	container.innerHTML = buildHtml(list);

	container.querySelectorAll('.archive-cell.is-clickable').forEach((btn) => {
		btn.addEventListener('click', () => {
			scrollToMonth(container, btn.dataset.year, btn.dataset.month);
		});
	});

	container.querySelectorAll('.archive-year-head').forEach((head) => {
		head.addEventListener('click', () => {
			const section = head.closest('.archive-year');
			if (!section) return;
			const collapsed = section.classList.toggle('is-collapsed');
			head.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
		});
	});
}
