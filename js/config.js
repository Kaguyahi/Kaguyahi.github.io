// ============================================================
//  站点配置 —— 传送门跳转地址
//  · 默认 "#/xxx" 为站内二级页面（背景仍是主界面地图，不刷新页面）
//  · 改成 "https://..." 等完整地址则跳转到外部链接
//  · 留空 "" 时，交互后会提示「传送门尚未配置链接」
// ============================================================
export const LINKS = {
  home: '#/',           // 首页 → 返回起始之镇地图
  articles: '#/articles', // 文章 → 卷轴图书馆
  archive: '#/archive',   // 归档 → 时钟塔
  tags: '#/tags',         // 标签 → 锻造工坊
  about: '#/about',       // 关于 → 旅人之家
  links: '#/links',       // 友链 → 传送门
};

// 建筑在地图上的布局：angle 为极角（-90° 为正北，0° 为正东，90° 为正南）
export const MODULES = [
  {
    id: 'home', index: '01', title: '首页', building: '黑铁宫', en: 'STARTING HALL',
    desc: '旅途的起点，回到一切开始的地方', action: '进入大厅', verb: '进入',
    color: '#6fe3ff', angle: -90, radius: 18.8, colliderR: 4.8, icon: 'castle',
  },
  {
    id: 'archive', index: '02', title: '归档', building: '时钟塔', en: 'CHRONO TOWER',
    desc: '时间刻度里的全部足迹与编年', action: '登上钟塔', verb: '进入',
    color: '#ffd27a', angle: -35, radius: 18.2, colliderR: 3.4, icon: 'clock',
  },
  {
    id: 'about', index: '03', title: '关于', building: '旅人之家', en: "WANDERER'S HOME",
    desc: '关于这位黑衣剑士的一切', action: '敲门拜访', verb: '拜访',
    color: '#ff9fb8', angle: 8, radius: 18.3, colliderR: 3.7, icon: 'home',
  },
  {
    id: 'links', index: '04', title: '友链', building: '传送门', en: 'TELEPORT GATE',
    desc: '通往其他世界的羁绊与航路', action: '启动传送', verb: '启动',
    color: '#56f0e0', angle: 55, radius: 18.8, colliderR: 1.4, icon: 'portal',
  },
  {
    id: 'tags', index: '05', title: '标签', building: '锻造工坊', en: 'TAG ARCHIVE',
    desc: '按主题标签索引的全部内容', action: '推开工坊', verb: '进入',
    color: '#ff9e5e', angle: 130, radius: 18.2, colliderR: 3.5, icon: 'tag',
  },
  {
    id: 'articles', index: '06', title: '文章', building: '卷轴图书馆', en: 'SCRIPTORIUM',
    desc: '收藏所有随笔、笔记与长文', action: '推开馆门', verb: '进入',
    color: '#b9a4ff', angle: -145, radius: 18.2, colliderR: 3.5, icon: 'book',
  },
];

// 主菜单中的展示顺序
export const MENU_ORDER = ['home', 'articles', 'archive', 'tags', 'about', 'links'];

export const WORLD = {
  playRadius: 27.4,      // 可行走半径
  islandRadius: 31.5,    // 岛屿地形半径
  ringRoadR: 11.6,       // 环形石板路半径
  ringRoadW: 2.6,
  plazaR: 6.6,           // 中央广场半径
  entryRadial: 13.0,     // 建筑交互点所在半径
  startX: -1.6,
  startZ: 4.4,
};

export function moduleById(id) {
  return MODULES.find((m) => m.id === id);
}
