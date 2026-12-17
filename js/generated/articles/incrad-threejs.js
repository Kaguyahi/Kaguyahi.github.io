// AUTO-GENERATED ARTICLE BODY — 由 scripts/build_blog.py 自动生成
// article: incrad-threejs · build: 2026-12-17 17:52:10
export const ARTICLE_BODY = {
  "id": "incrad-threejs",
  "html": "<blockquote>\n<p>想在博客首页放一张「可以走进去的地图」。于是有了这座浮在黄昏里的起始之镇。</p>\n</blockquote>\n<h2 id=\"sec-1\">从一座岛开始</h2>\n<p>场景的骨架其实很朴素：一块半径三十多单位的圆形陆地、一圈向下收拢的岩壁，以及六座围绕中央广场分布的建筑。真正让画面立起来的，是<strong>分层</strong>。</p>\n<ul>\n<li>近景：石板路、喷泉、路灯与随风摆动的角色风衣；</li>\n<li>中景：六座主题建筑与散布的松树、圆冠树、花丛；</li>\n<li>远景：浮空小岛、云海，以及远处若隐若现的多层浮游城。</li>\n</ul>\n<h3 id=\"sec-2\">程序化建模的取舍</h3>\n<p>没有外部模型文件，所有建筑都由基础几何体拼装：<code>BoxGeometry</code> 砌墙，<code>CylinderGeometry</code> 造塔，<code>ConeGeometry</code> 叠出瓦片屋顶，再用 <code>ExtrudeGeometry</code> 切出尖角衣片与拱门。</p>\n<p>这样做的代价是模型精度需要靠细节堆出来；好处则是<strong>任何比例都能在一处代码里统一调整</strong>，而且整个站点不需要加载任何外部美术资源。</p>\n<h2 id=\"sec-3\">让光有情绪</h2>\n<p>场景选择了偏暖的黄昏光：</p>\n<ol>\n<li>用 <code>HemisphereLight</code> 提供偏冷的天光与偏暖的地面反射；</li>\n<li>用一盏带阴影的 <code>DirectionalLight</code> 打出长影；</li>\n<li>在窗户、水晶、传送门上使用高自发光材质，交给 <code>UnrealBloomPass</code> 收尾。</li>\n</ol>\n<h3 id=\"sec-4\">控制泛光的边界</h3>\n<p>泛光很容易把画面洗成一片白。经验是：<strong>阈值拉高、强度压低</strong>，让发光只出现在真正需要强调的地方。</p>\n<h2 id=\"sec-5\">性能上的小技巧</h2>\n<ul>\n<li>把同材质的静态网格合并，绘制调用从三千多降到一千左右；</li>\n<li>粒子（萤火、香烟、火星）全部用着色器驱动，CPU 每帧只更新一个时间值；</li>\n<li>地图标签、HUD、小地图都是普通 DOM / Canvas，避免在 3D 里画字。</li>\n</ul>\n<h2 id=\"sec-6\">下一步</h2>\n<p>这座镇子还会继续长下去。等下一层浮游城有空位了，也许该给锻造工坊再加一台会转的水车。</p>",
  "toc": [
    {
      "id": "sec-1",
      "text": "从一座岛开始",
      "level": 2
    },
    {
      "id": "sec-2",
      "text": "程序化建模的取舍",
      "level": 3
    },
    {
      "id": "sec-3",
      "text": "让光有情绪",
      "level": 2
    },
    {
      "id": "sec-4",
      "text": "控制泛光的边界",
      "level": 3
    },
    {
      "id": "sec-5",
      "text": "性能上的小技巧",
      "level": 2
    },
    {
      "id": "sec-6",
      "text": "下一步",
      "level": 2
    }
  ]
};
