// 网页最右侧滑轨（桌面 2D）
// 独立文章页与首页软导航（文章打开在首页外壳中）共用。
export function createPageRail(scroller) {
	if (!scroller) return () => {};
	const rail = document.createElement('div');
	rail.className = 'page-rail';
	rail.setAttribute('aria-hidden', 'true');
	rail.innerHTML = '<div class="page-rail-thumb"></div>';
	document.body.appendChild(rail);
	const thumb = rail.firstElementChild;
	let railH = 0;
	let thumbH = 0;

	function update() {
		const isDesktop2D = window.innerWidth >= 861 && !document.body.classList.contains('is-3d');
		if (!isDesktop2D) {
			rail.style.display = 'none';
			return;
		}
		railH = rail.clientHeight;
		const max = scroller.scrollHeight - scroller.clientHeight;
		thumbH = max > 0 ? Math.max(40, Math.round(railH * (scroller.clientHeight / scroller.scrollHeight))) : railH;
		const y = max > 0 ? Math.round((railH - thumbH) * (scroller.scrollTop / max)) : 0;
		thumb.style.height = `${thumbH}px`;
		thumb.style.transform = `translateY(${y}px)`;
		rail.style.display = 'block';
	}
	update();
	scroller.addEventListener('scroll', update, { passive: true });
	window.addEventListener('resize', update);
	// 3D/2D 切换时刷新滑轨显隐
	const viewButtons = [...document.querySelectorAll('.view-switch button')];
	const onViewClick = () => setTimeout(update, 0);
	for (const b of viewButtons) b.addEventListener('click', onViewClick);

	// 拖动滑块滚动文章
	let dragging = false;
	let startY = 0;
	let startScroll = 0;
	rail.addEventListener('pointerdown', (e) => {
		const rect = rail.getBoundingClientRect();
		const max = scroller.scrollHeight - scroller.clientHeight;
		if (e.target === thumb) {
			dragging = true;
			startY = e.clientY;
			startScroll = scroller.scrollTop;
			rail.classList.add('dragging');
			rail.setPointerCapture?.(e.pointerId);
		} else {
			// 点击轨道跳到对应位置
			const ratio = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
			scroller.scrollTo({ top: ratio * max, behavior: 'smooth' });
		}
		e.preventDefault();
	});
	rail.addEventListener('pointermove', (e) => {
		if (!dragging) return;
		const max = scroller.scrollHeight - scroller.clientHeight;
		const dy = e.clientY - startY;
		scroller.scrollTop = startScroll + dy * (max / Math.max(1, railH - thumbH));
	});
	const end = () => {
		dragging = false;
		rail.classList.remove('dragging');
	};
	rail.addEventListener('pointerup', end);
	rail.addEventListener('pointercancel', end);

	return () => {
		rail.remove();
		scroller.removeEventListener('scroll', update);
		window.removeEventListener('resize', update);
		for (const b of viewButtons) b.removeEventListener('click', onViewClick);
	};
}
