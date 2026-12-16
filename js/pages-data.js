// ============================================================
//  页面与站点静态数据
//  · 文章数据由 scripts/build_blog.py 从 content/posts/*.md 自动生成
//  · 分类、标签分组、关于、友链等内容可直接在这里修改
// ============================================================
import { ARTICLES } from './generated/articles.js';

export { ARTICLES };

export const PAGE_META = {
  articles: {
    title: '文章', en: 'ARTICLES', color: '#b9a4ff', icon: 'book',
    kicker: 'SCRIPTORIUM // 卷轴图书馆', sub: '记录每一次思考与创造',
  },
  archive: {
    title: '归档', en: 'ARCHIVE', color: '#ffd27a', icon: 'clock',
    kicker: 'CHRONO TOWER // 时钟塔', sub: '时间刻度上的每一道足迹',
  },
  about: {
    title: '关于', en: 'ABOUT', color: '#ff9fb8', icon: 'home',
    kicker: "WANDERER'S HOME // 旅人之家", sub: '认识这位黑衣剑士',
  },
  tags: {
    title: '标签', en: 'TAGS', color: '#ff9e5e', icon: 'tag',
    kicker: 'TAG ARCHIVE // 锻造工坊', sub: '按主题标签索引的全部内容',
  },
  links: {
    title: '友链', en: 'FRIENDS', color: '#56f0e0', icon: 'portal',
    kicker: 'TELEPORT GATE // 传送门', sub: '通往其他世界的羁绊与航路',
  },
};

export const ARTICLE_CATEGORIES = [
  { name: '技术笔记', en: 'TECH NOTES', color: '#6fe3ff', icon: 'sword' },
  { name: '生活随笔', en: 'DAILY NOTES', color: '#ffb45a', icon: 'home' },
  { name: '读书观影', en: 'READING', color: '#ff9fb8', icon: 'book' },
  { name: '人工智能', en: 'AI NOTES', color: '#8ee36b', icon: 'anvil' },
];

// ---------------- 关于 ----------------
export const ABOUT = {
  name: '黑衣剑士',
  en: 'KIRITO',
  role: '前端开发 / 图形学爱好者 / 永远的旅人',
  status: '在线 · 起始之镇',
  level: 96,
  guild: '独行玩家 · 月夜黑猫团（旧）',
  emblem: 'sword',
  bio: [
    '你好，欢迎来到我的浮游城。我是这座起始之镇的常驻居民，也是一名喜欢把想法做成可以点击、可以走进去的东西的开发者。',
    '白天写代码，晚上折腾 3D、像素与界面动效。比起追逐热搜，更愿意花时间打磨一篇文章、一座建筑，或者一扇真正好用的传送门。',
    '这里收藏我的文章、标签与旅途。愿每一扇推开的门后，都有值得停留的风景。',
  ],
  facts: [
    { k: '所在地', v: '艾恩葛朗特 · 第 1 层' },
    { k: '职业', v: '网络安全工程师' },
    { k: '常用武器', v: 'TypeScript / Three.js' },
    { k: '隐藏技能', v: '凌晨煮咖喱' },
  ],
  skills: [
    { name: 'JavaScript / TypeScript', level: 92, note: '日常主力，喜欢干净的数据流与克制的抽象' },
    { name: 'Three.js / WebGL', level: 84, note: '程序化建模、着色器与场景氛围，正在精进' },
    { name: 'CSS / 界面动效', level: 88, note: '半透明材质、斜切 HUD 与恰到好处的微动效' },
    { name: 'Node.js / 工程化', level: 76, note: '脚手架、构建与自动部署，够用且可靠' },
    { name: 'UI 设计 / 像素画', level: 65, note: '业余爱好，给每个小项目画一套自己的图标' },
  ],
  timeline: [
    { year: '2026', title: '重建个人主页「艾恩葛朗特」', desc: '用 Three.js 搭建 2.5D 浮空城，把博客的每个模块藏进六座建筑里。' },
    { year: '2025', title: '开始系统记录与写作', desc: '把散落各处的笔记搬回自己的站点，定下每月至少一篇的小目标。' },
    { year: '2023', title: '推开了图形学的大门', desc: '第一次用 Shader 画出会流动的颜色，从此迷上在浏览器里造世界。' },
    { year: '2021', title: '写下第一行代码', desc: '从一个小小的页面开始，慢慢把好奇变成了职业。' },
  ],
  contacts: [
    { label: 'GitHub', value: 'github.com/your-name', icon: 'sword', url: '#' },
    { label: 'Email', value: 'hello@example.com', icon: 'book', url: '#' },
    { label: 'RSS', value: '/feed.xml（待配置）', icon: 'portal', url: '#' },
  ],
  siteInfo: [
    { k: '站点名称', v: '刀剑神域 · 艾恩葛朗特' },
    { k: '当前楼层', v: 'Floor 01 · 起始之镇' },
    { k: '技术栈', v: 'Three.js + 原生 JS，无构建' },
    { k: '建站时间', v: '2026 年冬 · 持续维护中' },
  ],
};

// ---------------- 标签 ----------------
export const TAG_GROUPS = [
  {
    id: 'tech', name: '技术', en: 'TECH', color: '#6fe3ff', icon: 'sword',
    tags: ['Three.js', '前端', 'CSS', 'Markdown', '漏洞', 'OWASP', '安全'],
  },
  {
    id: 'ai', name: '人工智能', en: 'AI', color: '#8ee36b', icon: 'anvil',
    tags: ['AI', 'LLM', '大模型'],
  },
  {
    id: 'create', name: '创作', en: 'CREATE', color: '#b9a4ff', icon: 'book',
    tags: ['建站', '随笔', '传送门', '指南'],
  },
  {
    id: 'life', name: '生活', en: 'LIFE', color: '#ffb45a', icon: 'home',
    tags: ['生活', '读书', '科幻'],
  },
];

export const TAG_DESC = {
  'Three.js': '浏览器里的三维世界与场景搭建',
  '前端': '交互、界面与工程实践',
  'CSS': '布局、动效与界面质感',
  'Markdown': '用纯文本写作，让内容回归表达',
  'AI': '人工智能、机器学习与智能应用',
  'LLM': '大语言模型、提示词与智能体实践',
  '大模型': '大模型技术、应用与安全观察',
  '漏洞': '安全缺陷、攻防与漏洞分析',
  'OWASP': 'Web 应用安全标准与风险清单',
  '安全': '网络安全、防护实践与风险认知',
  '建站': '从零搭建并维护个人主页',
  '随笔': '写给自己的记录与整理',
  '传送门': '场景切换与空间叙事',
  '指南': '从零开始的实践与使用说明',
  '生活': '日常里值得记住的小事',
  '读书': '阅读笔记与摘录',
  '科幻': '赛博朋克与未来想象',
};

// ---------------- 友链 ----------------
export const FRIEND_GROUPS = [
  { id: 'blog', name: '技术博客', en: 'TECH BLOG', color: '#6fe3ff', icon: 'sword' },
  { id: 'design', name: '设计灵感', en: 'DESIGN', color: '#ff9fb8', icon: 'diamond' },
  { id: 'hub', name: '社区工具', en: 'COMMUNITY', color: '#56f0e0', icon: 'portal' },
];

export const FRIENDS = [
  { name: 'Hayrsiane', en: 'Micro World', group: 'blog', avatar: 'https://cdn.imgos.cn/vip/2026/01/04/695a1e9196d1a.png', glyph: 'book', color: '#b9a4ff', status: 'online', url: 'https://www.hayrsiane.com/', desc: '一个藏在日常里的小小世界。' },
  { name: '余弦の博客', en: 'cosine', group: 'blog', avatar: 'https://blog.cosine.ren/img/avatar.webp', glyph: 'clock', color: '#ffd27a', status: 'online', url: 'https://blog.cosine.ren/', desc: '= WA 的一声就哭了 =' },
  { name: '应神上の博客', en: 'KAGUYA', group: 'blog', avatar: 'https://kaguyahi.github.io/astro-kaguya-action/img/avatar.webp', glyph: 'anvil', color: '#ff9e5e', status: 'online', url: 'https://kaguyahi.github.io/astro-kaguya-action/', desc: '探索世界的终极。' },
  { name: '开发者导航', en: 'codernav', group: 'design', avatar: 'https://codernav.com/favicon.png', glyph: 'home', color: '#ff9fb8', status: 'online', url: 'https://codernav.com/', desc: '陌上花开，可缓缓归矣。' },
  { name: '资源网', en: 'heeee', group: 'design', avatar: 'https://heeee.com/wp-content/uploads/2023/12/cropped-logo-270x270.webp', glyph: 'sword', color: '#7fb8ff', status: 'online', url: 'https://heeee.com/', desc: '资源爱好者的网上家园。' },
  { name: '黑客街', en: 'hackjie', group: 'design', avatar: 'https://www.hackjie.com/wp-content/uploads/2020/07/hackjieico.png', glyph: 'portal', color: '#56f0e0', status: 'online', url: 'https://www.hackjie.com/', desc: '黑客零基础入门导航。' },
  { name: 'AI资讯', en: 'AIHOT', group: 'hub', avatar: 'https://cdn.jsdelivr.net/gh/KKKKhazix/AIHOT@main/site/brand/icon-192.png', glyph: 'tag', color: '#ffb45a', status: 'online', url: 'https://aihot.news/', desc: '今日AI热点与大模型动态。' },
  { name: '看番小站', en: 'VIVY', group: 'hub', avatar: 'https://vivyv.com/favicon.png', glyph: 'castle', color: '#6fe3ff', status: 'online', url: 'https://vivyv.com/', desc: '看番小站，没有广告。' },
];

export const FRIEND_APPLY = {
  title: '申请友链',
  desc: '如果你也在认真记录与创造，欢迎成为这座浮游城的航路之一。请先在你的站点添加本站链接，再通过以下方式联系我。',
  rules: [
    '站点可正常访问，内容以原创为主',
    '已在自己的友链页面添加本站',
    '提供站点名称、一句简介与头像/图标地址',
    '接受二次元、技术、设计、生活等任何真诚的内容',
  ],
  contact: 'hello@example.com（示例，请在 pages-data.js 中修改）',
};

// ---------------- 派生工具 ----------------
export function getCategoryMeta(name) {
  return ARTICLE_CATEGORIES.find((c) => c.name === name) || { name, en: '', color: '#6fe3ff', icon: 'diamond' };
}

export function getTagMeta(tag) {
  for (const g of TAG_GROUPS) {
    if (g.tags.includes(tag)) return { group: g.id, groupName: g.name, color: g.color, desc: TAG_DESC[tag] || '一个还没有写简介的标签' };
  }
  return { group: 'other', groupName: '其他', color: '#9fb8cf', desc: TAG_DESC[tag] || '一个还没有写简介的标签' };
}

export function getAllTags() {
  const counts = {};
  for (const a of ARTICLES) for (const t of a.tags) counts[t] = (counts[t] || 0) + 1;
  return Object.keys(counts).map((name) => {
    const meta = getTagMeta(name);
    return { name, count: counts[name], articles: ARTICLES.filter((a) => a.tags.includes(name)), ...meta };
  }).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh'));
}

export function formatDateCN(dateStr) {
  const [y, m, d] = dateStr.split('-');
  return `${y}.${m}.${d}`;
}
