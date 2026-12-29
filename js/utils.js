// 全站 JS 共用的小工具（路径、HTML 转义、数值夹紧、环境检测、北京时间、分类名）
import { categories } from './posts-data.js?v=5d84644b';

/** 站点根目录 URL（无论从 /index.html 还是 /articles/xxx.html 加载都指向站点根） */
export const ROOT_URL = new URL('../', import.meta.url);

/** HTML 特殊字符转义（& < > " '） */
export function escHtml(s) {
	return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** 将 v 夹紧到 [min, max] */
export function clamp(v, min, max) {
	return Math.max(min, Math.min(max, v));
}

/** 将 v 夹紧到 [0, 1] */
export const clamp01 = (v) => clamp(v, 0, 1);

/** 当前浏览器是否支持 WebGL / WebGL2 */
export function hasWebGL() {
	try {
		const c = document.createElement('canvas');
		return !!(c.getContext('webgl2') || c.getContext('webgl'));
	} catch {
		return false;
	}
}

/** 用户系统是否开启「减少动态效果」 */
export function prefersReducedMotion() {
	try {
		return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	} catch {
		return false;
	}
}

// 北京时间小时（小数，含分钟与秒；hpbar 与 pano 原本都使用小数小时，统一精度不会引起回退）
/** 返回北京时间小时（小数形式，如 8.5 表示 08:30，范围 0–24） */
export function beijingHour(date = new Date()) {
	const parts = new Intl.DateTimeFormat('en-GB', {
		timeZone: 'Asia/Shanghai',
		hour: 'numeric',
		minute: 'numeric',
		second: 'numeric',
		hour12: false
	}).formatToParts(date);
	const get = (t) => parseInt(parts.find((p) => p.type === t)?.value ?? '0', 10) || 0;
	// 部分环境 24:00 会返回 24，归一到 0
	const h = get('hour') % 24;
	return h + get('minute') / 60 + get('second') / 3600;
}

/** 按分类 id 查分类名；找不到时回退显示 id 本身，最后兜底「未分类」 */
export function categoryName(id) {
	return categories.find((c) => c.id === id)?.name || id || '未分类';
}
