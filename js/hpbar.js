// SAO HP 状态条（逐像素移植自 https://blog.nagi.fun 的 HpBar Canvas 组件）
// 仅在 3D 界面显示，位于左上角 .top-controls 面板内，与主题切换和 2D/3D 切换同处一个面板。
// 经验值直接读取构建期（GitHub Actions）预统计好的全站文章字数，打开页面即显示准确等级，无需逐篇请求 HTML。
import { siteStats } from './posts-data.js?v=5d84644b';
import { beijingHour } from './utils.js?v=5d84644b';

const asset = (rel) => new URL(rel, import.meta.url).href;

// 血条（绿色部分）按北京时间（UTC+8）变化：
// 每天 08:00 为 100% 满血，之后线性下降，到 24:00 为 0%，0:00–8:00 保持 0%，
// 次日 08:00 刷新回 100%。下方数字显示全站经验值与等级。
const MAX_HP = 2300;
const HP_FULL_HOUR = 8; // 每天早上 8 点满血

// 经验规则：博客所有已发布文章正文的总字数（不含空白字符）= 总经验值，1 个字 = 1 点经验
// 默认每 10000 点经验升一级，从 LV:1 开始；构建脚本会按 blog.config.yml 中的 exp.per_level 同步写入 expPerLevel
const EXP_PER_LEVEL = Number(siteStats?.expPerLevel) || 10000;

// 返回血条比例 0..1：
//   08:00 → 1（100%），08:00–24:00 线性递减，24:00 → 0，0:00–08:00 恒为 0
function calcHpRatio(date = new Date()) {
	const t = beijingHour(date);
	if (t < HP_FULL_HOUR) return 0;
	return Math.max(0, Math.min(1, 1 - (t - HP_FULL_HOUR) / (24 - HP_FULL_HOUR)));
}

function calcHp(date = new Date()) {
	const ratio = calcHpRatio(date);
	// 血条颜色按北京时间分档：18 点前绿色、22 点前黄色、其余时间红色
	const t = beijingHour(date);
	const tone = t < 18 ? 'green' : t < 22 ? 'yellow' : 'red';
	return { hp: Math.round(MAX_HP * ratio), maxHp: MAX_HP, ratio, tone };
}

function calcExpState(totalExp) {
	const safe = Math.max(0, Math.floor(totalExp || 0));
	return {
		level: Math.floor(safe / EXP_PER_LEVEL) + 1,
		curExp: safe % EXP_PER_LEVEL
	};
}

// 读取构建时统计的全站总经验（不再在浏览器端逐个 fetch 所有文章页面）
function fetchTotalExperience() {
	const total = Number(siteStats?.totalExp);
	return Promise.resolve(Number.isFinite(total) && total >= 0 ? Math.floor(total) : 0);
}

export function initHpBar({ host, name = 'Kaguya' } = {}) {
	if (!host) return null;
	const wrap = document.createElement('div');
	wrap.className = 'hp-bar-widget';
	wrap.setAttribute('aria-label', 'HP 状态条');
	const canvas = document.createElement('canvas');
	wrap.appendChild(canvas);
	host.prepend(wrap);

	const ctx = canvas.getContext('2d', { alpha: true });
	// 与原站 status-bar 一致的缩放系数（secondary = 0.7），逻辑坐标 580×100
	const scale = 0.7;
	let ready = false;
	let addBoxImg = null;
	let totalExp = 0;

	// 统计全站文章字数并更新下方经验值与等级
	fetchTotalExperience().then((total) => {
		totalExp = total;
		draw();
	});

	function resize() {
		const dpr = window.devicePixelRatio || 1;
		canvas.width = 580 * scale * dpr;
		canvas.height = 100 * scale * dpr;
		canvas.style.width = `${580 * scale}px`;
		canvas.style.height = `${100 * scale}px`;
		ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
		draw();
	}

	const loadImg = (src) =>
		new Promise((resolve) => {
			const img = new Image();
			img.onload = () => resolve(img);
			img.onerror = () => resolve(null);
			img.src = src;
		});

	function text(str, x, y, size = 18, fill = '#FFF') {
		ctx.font = `${size}px "ChillRoundF", sans-serif`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.lineJoin = 'round';
		ctx.lineWidth = 2;
		ctx.strokeStyle = 'rgba(30, 36, 44, 0.75)';
		ctx.strokeText(str, x, y);
		ctx.fillStyle = fill;
		ctx.fillText(str, x, y);
	}

	const offset = (a, b) => Math.abs(a - b) * 0.57;

	function barPath(x, y, w, midY, topH, botH) {
		ctx.beginPath();
		ctx.moveTo(x, y);
		ctx.lineTo(x + w, y);
		ctx.lineTo(x + w - offset(y, y + botH), y + botH);
		ctx.lineTo(x + midY, y + botH);
		ctx.lineTo(x + midY - offset(y + botH, y + topH), y + topH);
		ctx.lineTo(x, y + topH);
		ctx.closePath();
	}

	function barOutlinePath(x, y, w, midY, topH, botH, pad) {
		ctx.beginPath();
		ctx.moveTo(x - pad, y - pad);
		ctx.lineTo(x + w + 2 * pad, y - pad);
		// 与 barPath 保持同一形状：左段高（topH）、右段低（botH），斜边向右下收
		ctx.lineTo(x + w + 2 * pad - offset(y - pad, y + botH + pad), y + botH + pad);
		ctx.lineTo(x + midY + pad, y + botH + pad);
		ctx.lineTo(x + midY - offset(y + botH + pad, y + topH + pad) + pad, y + topH + pad);
		ctx.lineTo(x - pad, y + topH + pad);
		ctx.closePath();
	}

	function drawBox(x, y, h, bg) {
		const bx = x - 27 - 3;
		const by = y;
		ctx.beginPath();
		ctx.moveTo(bx, by);
		ctx.lineTo(bx + 27, by);
		ctx.lineTo(bx + 27, by + h);
		ctx.lineTo(bx, by + h);
		ctx.closePath();
		ctx.fillStyle = bg;
		ctx.fill();
		if (addBoxImg) ctx.drawImage(addBoxImg, bx - 19, by + (h - 38) / 2, 38, 38);
	}

	function drawBar(x, y, w, h, hp, maxHp, tone = 'green') {
		const bx = x + w;
		const by = y + (h - 20) / 2;
		const ratio = Math.max(0, Math.min(1, hp / maxHp));
		const grad = ctx.createLinearGradient(bx, by, bx + 367, by + 20);
		if (tone === 'green') {
			grad.addColorStop(0, '#96f117');
			grad.addColorStop(1, '#8dff0a');
		} else if (tone === 'yellow') {
			grad.addColorStop(0, '#f1c40f');
			grad.addColorStop(1, '#f39c12');
		} else {
			grad.addColorStop(0, '#e74c3c');
			grad.addColorStop(1, '#c0392b');
		}

		ctx.save();
		ctx.beginPath();
		barPath(bx, by, 367, 192, 20, 11);
		ctx.clip();
		ctx.fillStyle = grad;
		ctx.fillRect(bx, by, 367 * ratio, 31);
		ctx.restore();

		ctx.save();
		ctx.beginPath();
		barPath(bx, by, 367, 192, 20, 11);
		ctx.clip();
		const shade = ctx.createLinearGradient(bx, by, bx, by + 20);
		shade.addColorStop(0, 'rgba(0, 0, 0, 0.1)');
		shade.addColorStop(0.3, 'rgba(0, 0, 0, 0.09)');
		shade.addColorStop(1, 'rgba(0, 0, 0, 0)');
		ctx.fillStyle = shade;
		ctx.fill();
		ctx.restore();

		const join = ctx.lineJoin;
		ctx.lineJoin = 'round';
		ctx.filter = 'blur(0.8px)';
		barOutlinePath(bx, by, 367, 192, 20, 11, 2.7);
		ctx.lineWidth = 2.7;
		ctx.strokeStyle = 'rgba(255, 255, 255, 0.81)';
		ctx.stroke();
		ctx.filter = 'none';
		barOutlinePath(bx, by, 367, 192, 20, 11, 1.5);
		ctx.lineWidth = 3;
		ctx.strokeStyle = '#FFF';
		ctx.stroke();
		barOutlinePath(bx, by, 367, 192, 20, 11, 1);
		ctx.lineWidth = 2.3;
		ctx.strokeStyle = '#565653';
		ctx.stroke();
		ctx.lineJoin = join;
	}

	function drawStats(x, y, w, h, i, a, curExp, expPerLevel, level) {
		const o = a - 15;
		const s = (o * 2) / 3;
		const u = o / 3;
		const f = x + w + 2;
		const m = y + h + 2;
		const bg = ctx.createLinearGradient(x, 0, x + w + a, 0);
		bg.addColorStop(0, 'rgba(255, 255, 255, 0.40)');
		bg.addColorStop(1, 'rgba(255, 255, 255, 0.06)');

		ctx.beginPath();
		ctx.moveTo(f, m + i);
		ctx.arcTo(f, m, f + i, m, i);
		ctx.lineTo(f + s, m);
		ctx.lineTo(f + s, m + 32);
		ctx.arcTo(f, m + 32, f, m + 32 - i, i);
		ctx.closePath();
		ctx.fillStyle = bg;
		ctx.fill();

		const g = f + s + 2;
		ctx.beginPath();
		ctx.moveTo(g, m);
		ctx.lineTo(g + u - i, m);
		ctx.arcTo(g + u, m, g + u, m + i, i);
		ctx.arcTo(g + u, m + 32, g + u - i, m + 32, i);
		ctx.lineTo(g, m + 32);
		ctx.closePath();
		ctx.fillStyle = bg;
		ctx.fill();

		text(`EXP ${Math.floor(curExp)}/${expPerLevel}`, f + s / 2, m + 16);
		text(`LV${level}`, g + u / 2, m + 16);
	}

	function draw() {
		if (!ready || !ctx) return;
		ctx.clearRect(0, 0, 580, 100);
		const { hp, maxHp, tone } = calcHp();
		const { level, curExp } = calcExpState(totalExp);
		const bg = ctx.createLinearGradient(60, 0, 530, 0);
		bg.addColorStop(0, 'rgba(255, 255, 255, 0.40)');
		bg.addColorStop(0.3, 'rgba(255, 255, 255, 0.40)');
		bg.addColorStop(1, 'rgba(255, 255, 255, 0.06)');

		drawBox(60, 5, 60, bg);
		ctx.beginPath();
		ctx.moveTo(60, 5);
		ctx.lineTo(530, 5);
		ctx.lineTo(505, 50);
		ctx.lineTo(336, 50);
		ctx.arcTo(330, 50, 330, 56, 6);
		ctx.lineTo(330, 65);
		ctx.lineTo(60, 65);
		ctx.closePath();
		ctx.fillStyle = bg;
		ctx.fill();

		// 放在加号框(x=30)与血条(x=134)之间的底板居中位置，圆体字不压血条
		text(name, 82, 38, 17);
		drawBar(60, 5, 74, 60, hp, maxHp, tone);
		drawStats(60, 5, 270, 45, 6, 200, curExp, EXP_PER_LEVEL, level);
	}

	// 直接使用站内已有的寒蝉全圆体（ChillRoundF），加载完成后重绘一次文字以保证字形清晰
	if (document.fonts && document.fonts.ready) {
		document.fonts.ready.then(() => draw());
	}

	loadImg(asset('../assets/hp-bar/add_box.svg')).then((a) => {
		addBoxImg = a;
		ready = true;
		resize();
	});

	// 首次进入浏览器页未激活 AudioContext 前也能正常绘制
	resize();
	const timer = setInterval(() => {
		if (document.body.classList.contains('is-3d')) draw();
	}, 30000);
	// 切换到 3D 时立即重绘一次（避免等待 30 秒定时器）；1 分钟粒度刷新，确保跨整点/跨天状态及时更新
	window.addEventListener('sao:viewchange', (e) => {
		if (e.detail?.view === '3d') draw();
	});
	window.addEventListener('resize', resize);
	window.addEventListener('beforeunload', () => clearInterval(timer), { once: true });
}
