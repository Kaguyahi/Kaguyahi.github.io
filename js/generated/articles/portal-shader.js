// AUTO-GENERATED ARTICLE BODY — 由 scripts/build_blog.py 自动生成
// article: portal-shader · build: 2026-12-17 17:52:10
export const ARTICLE_BODY = {
  "id": "portal-shader",
  "html": "<p>六座建筑里，传送门是最适合用着色器偷懒的地方：不需要复杂模型，只要一片会转的圆，就能让人相信它通向另一个世界。</p>\n<h2 id=\"sec-1\">拆开一扇传送门</h2>\n<p>它由四层组成：</p>\n<ul>\n<li><strong>底座符文</strong>：贴在地面上的旋转圆环；</li>\n<li><strong>旋涡表面</strong>：由极坐标噪声组成的圆盘；</li>\n<li><strong>符文内环</strong>：两圈反向旋转的细环；</li>\n<li><strong>后期辉光</strong>：让高亮区域自然溢出到周围。</li>\n</ul>\n<h3 id=\"sec-2\">旋涡的核心</h3>\n<p>把 UV 映射到 [-1, 1]，用极坐标角度和半径叠加正弦扰动：</p>\n<pre><code class=\"language-glsl\">float swirl = 0.5 + 0.5 * sin(a * 3.0 + r * 9.0\n            - uTime * 2.2 + sin(r * 5.0 - uTime) * 1.1);\n</code></pre>\n<p>再混入一层频率更高的旋涡，用 <code>smoothstep</code> 做出从深蓝到青白的高光层次，中心最亮，边缘压暗。</p>\n<h2 id=\"sec-3\">与泛光的配合</h2>\n<p>发光材质如果直接拉满，很容易过曝。我把旋涡中心的颜色故意压到略高于 1，让泛光去补完最后那一点光晕。</p>\n<h3 id=\"sec-4\">会呼吸的节奏</h3>\n<p>所有圆环与悬浮碎片都共享同一个时间变量，但各自有不同频率：有的快、有的慢，看起来就像真的漂浮在某种能量场里。</p>\n<h2 id=\"sec-5\">小结</h2>\n<p>着色器不是越复杂越好。几层简单的正弦波，加上一点点克制的亮度控制，已经足够让人想按 <code>E</code> 走进去看看。</p>",
  "toc": [
    {
      "id": "sec-1",
      "text": "拆开一扇传送门",
      "level": 2
    },
    {
      "id": "sec-2",
      "text": "旋涡的核心",
      "level": 3
    },
    {
      "id": "sec-3",
      "text": "与泛光的配合",
      "level": 2
    },
    {
      "id": "sec-4",
      "text": "会呼吸的节奏",
      "level": 3
    },
    {
      "id": "sec-5",
      "text": "小结",
      "level": 2
    }
  ]
};
