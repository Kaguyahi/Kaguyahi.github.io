// 本文件只维护手动编辑的数据：友链 friends、网站收藏 bookmarks、关于我 ABOUT、歌单 playlistConfig；
// 文章与分类数据由 scripts/build_posts.py 生成到 posts-data.js

// 友链数据：name 站名、url 链接、desc 一句话简介、icon 可选图标地址（留空则用首字头像）
export const friends = [
	{
		name: 'Nagi 的博客',
		url: 'https://blog.nagi.fun',
		desc: 'Nagi-ovo 的机器学习、大语言模型、强化学习与生成模型笔记，SAO 主题博客。',
		icon: 'https://blog.nagi.fun/assets/images/avatar.webp'
	},
	{
		name: 'cosine 的博客',
		url: 'https://blog.cosine.ren',
		desc: 'FE / ACG / 手工 / 深色模式强迫症 / INFP，兴趣广泛、养两只猫的老宅女。',
		icon: 'https://blog.cosine.ren/img/avatar.webp'
	}
];

// 网站收藏数据：name 站名、url 链接、category 分类、icon 可选图标地址（留空或加载失败时用首字）
export const bookmarks = [
	{ name: 'AI资讯', url: 'https://aihot.news/', category: '常用工具', icon: '' },
	{ name: '在线录屏', url: 'https://c.p2hp.com/screenrecord.html', category: '常用工具', icon: '' },
	{ name: '高手工具', url: 'https://c.p2hp.com/', category: '常用工具', icon: '' },
	{ name: 'Json在线', url: 'https://www.sojson.com/', category: '常用工具', icon: '' },
	{ name: '图标制作', url: 'https://zhangyu1818.github.io/appicon-forge/', category: '常用工具', icon: '' },
	{ name: 'PPT模板', url: 'https://www.ypppt.com/', category: '常用工具', icon: '' },
	{ name: '米贝77', url: 'https://www.mibei77.com/', category: '常用工具', icon: '' },
	{ name: 'fa-solid图标', url: 'https://sc.chinaz.com/tubiao/fa-solid', category: '常用工具', icon: '' },
	{ name: '专利检索', url: 'https://pss-system.cponline.cnipa.gov.cn/', category: '常用工具', icon: 'https://pp.myapp.com/ma_icon/0/icon_54271839_1711589981/256' },
	{ name: '搞机工具箱', url: 'https://czjam.github.io/gjgjxweb/', category: '常用工具', icon: 'https://pp.myapp.com/ma_icon/0/icon_54093834_1757233568/256' },
	{ name: 'ModelScope', url: 'https://modelscope.cn/', category: '人工智能', icon: 'https://pp.myapp.com/ma_icon/0/icon_12158749_1796644024/256' },
	{ name: 'ChatGPT', url: 'https://chatgpt.com/', category: '人工智能', icon: 'https://static.pc.yyb.qq.com/wupload2/j4d2OTgE.png?imageMogr2/format/webp' },
	{ name: 'Kimi', url: 'https://www.kimi.com/', category: '人工智能', icon: 'https://pp.myapp.com/ma_icon/0/icon_54358218_1789194012/256' },
	{ name: 'Deepseek', url: 'https://chat.deepseek.com/', category: '人工智能', icon: 'https://pp.myapp.com/ma_icon/0/icon_54449159_1793883746/256' },
	{ name: '豆包', url: 'https://www.doubao.com/chat/', category: '人工智能', icon: 'https://pp.myapp.com/ma_icon/0/icon_54330344_1789481076/256' },
	{ name: 'APKPure', url: 'https://apkpure.com', category: '娱乐应用', icon: 'https://pp.myapp.com/ma_icon/0/icon_54653110_1791442766/256' },
	{ name: '安卓移植游戏', url: 'https://www.kdocs.cn/l/cdSBqDmjDEGz?R=L1MvMg==', category: '娱乐应用', icon: '' },
	{ name: 'GBA模拟器', url: 'https://gba.44670.org/', category: '娱乐应用', icon: 'https://pp.myapp.com/ma_icon/0/icon_54371744_1723117573/256' },
	{ name: 'SOOPLive', url: 'https://www.sooplive.co.kr/', category: '娱乐应用', icon: 'https://res.sooplive.co.kr/images/svg/soop_logo.svg' },
	{ name: '樱花动漫', url: 'https://www.lnry.cn/', category: '娱乐应用', icon: 'https://pics.pejdw.com/icon/v1/041338082nr7li04hxfw.png' },
	{ name: '语雀渗透笔记', url: 'https://www.yuque.com/weiker/xiaodi', category: '黑客攻防', icon: '' },
	{ name: '棱角社区', url: 'https://forum.ywhack.com/center.php', category: '黑客攻防', icon: '' },
	{ name: 'Vulnhub', url: 'https://www.vulnhub.com/', category: '黑客攻防', icon: '' },
	{ name: '微步在线', url: 'https://x.threatbook.com/', category: '攻击溯源', icon: 'https://pp.myapp.com/ma_icon/0/icon_54239795_1783937017/256' },
	{ name: 'IP138', url: 'https://ip138.com/', category: '攻击溯源', icon: 'https://cache.ip138.com/static/image/public/logo_index.png' },
	{ name: 'IP定位', url: 'https://www.hao7188.com/', category: '攻击溯源', icon: 'https://pp.myapp.com/ma_icon/0/icon_54171021_1781071859/256' },
	{ name: '类站搜索', url: 'https://www.similarsites.com/', category: '网址导航', icon: '' },
	{ name: '黑客之门', url: 'https://www.hackerdoor.com/', category: '网址导航', icon: '' },
	{ name: '黑客街', url: 'https://www.hackjie.com/', category: '网址导航', icon: '' },
	{ name: '开发者导航', url: 'https://codernav.com/', category: '网址导航', icon: '' },
	{ name: '一个框', url: 'https://yigekuang.cn/', category: '网址导航', icon: '' },
	{ name: '资源网', url: 'https://heeee.com/', category: '网址导航', icon: 'https://pp.myapp.com/ma_icon/0/icon_54328979_1774328594/256' },
	{ name: '创意狮', url: 'https://chuangzaoshi.com/', category: '网址导航', icon: '' },
	{ name: '文献谷', url: 'http://www.6453.net/', category: '网址导航', icon: '' },
];

// 关于我数据（人物卡「关于」插槽弹窗）
export const ABOUT = {
	name: '黑衣剑士',
	en: 'KAGUYA',
	avatar: 'assets/profile/about-avatar.webp',
	role: '网络安全 / 数码爱好者 / 永远的旅人',
	guild: '独行玩家 · 月夜黑猫团（旧）',
	emblem: 'sword',
	bio: [
		'你好，欢迎来到我的浮游城。我是这座起始之镇的常驻居民，也是一名喜欢把想法做成可以点击、可以走进去的东西的开发者。',
		'白天上班摸鱼，晚上睡大觉.',
		'比起追逐热搜，更愿意花时间打磨一篇文章、一座建筑，或者一扇真正好用的传送门。',
		'这里收藏我的文章、标签与旅途。愿每一扇推开的门后，都有值得停留的风景。'
	],
	facts: [
		{ k: '职业', v: '网络安全工程师' },
		{ k: '常用武器', v: 'CodeX / Deepseek-Harness' },
		{ k: '隐藏技能', v: '零点做夜宵' }
	],
	timeline: [
		{ year: '2025', title: '躺平养老', desc: '混进某国企，躺平养老。' },
		{ year: '2022', title: 'AI元年', desc: 'ChatGPT诞生，弄了个海外手机号注册尝试，惊为天人，这是一个新时代的开始。' },
		{ year: '2020', title: '菜鸟黑客的诞生', desc: '开始自学网络安全、渗透测试，也开始参加HVV。' },
		{ year: '2016', title: '离开象牙塔', desc: '毕业加入一家系统集成公司，MD，入错行了。' }
	]
};

// 歌单播放器数据（沿用 BladeArt 的 js/playlist-data.js）：
// 支持两种音频来源（二选一即可）：
//   1) url：自定义音频直链（https://... 或本地相对路径，如 'assets/music/xxx.mp3'）
//   2) id ：网易云单曲 id，播放时通过网易云外链实时加载
// cover 为歌单封面图片地址（留空则显示音符图标）。
export const playlistConfig = {
	cover: 'https://n.sinaimg.cn/sinacn/w480h360/20171129/edb2-fypceiq5903114.jpg',
	tracks: [
		{ id: 509313518, title: 'longing -Movie Ver.-', artist: '神田沙也加', duration: 188 },
		{ id: 29027459, title: 'Overfly', artist: '春奈るな', duration: 268 },
		{ id: 29027453, title: 'crossing field', artist: 'LiSA', duration: 251 },
		{ id: 1465488128, title: '天ノ弱', artist: '顾时笙', duration: 275 },
		{ id: 35283384, title: '生者的赞歌', artist: '桜庭統', duration: 206 },
		{ id: 1415819888, title: '悠久のカタルシス ~赤城 ver.~', artist: '中原麻衣', duration: 258 },
		{ title: 'Resolution', artist: '戸松遥', duration: 290, url: 'https://api.injahow.cn/meting/?type=url&id=1396035400' },
		{ id: 1350160463, title: '勾指起誓', artist: '泠鸢yousa', duration: 184 },
		{ id: 669135, title: 'FRIENDS', artist: '米倉千尋', duration: 255 },
		{ id: 2732266957, title: 'Montagem Nada Tropica（PHONK）', artist: 'X Chamber', duration: 118 }
	]
};
