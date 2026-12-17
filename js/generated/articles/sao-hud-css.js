// AUTO-GENERATED ARTICLE BODY — 由 scripts/build_blog.py 自动生成
// article: sao-hud-css · build: 2026-12-17 17:52:10
export const ARTICLE_BODY = {
  "id": "sao-hud-css",
  "html": "<p>刀剑神域里的游戏界面有一种很特别的质感：青蓝色的半透明面板、斜切的边角、细细的描边，以及在关键动作时恰到好处的过场动画。</p>\n<h2 id=\"sec-1\">斜切面板</h2>\n<p>最简单的方式是用 <code>clip-path</code> 切出斜角：</p>\n<pre><code class=\"language-css\">.panel {\n  clip-path: polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 16px 100%, 0 calc(100% - 16px));\n}\n</code></pre>\n<p>配合一个外层 1px 的渐变底色，就能做出细描边的效果。</p>\n<h2 id=\"sec-2\">半透明与模糊</h2>\n<p>玻璃质感的公式大致是：</p>\n<ol>\n<li>半透明的深蓝底色（<code>rgba(9, 24, 47, .7)</code> 左右）；</li>\n<li><code>backdrop-filter: blur(16px) saturate(1.35)</code>；</li>\n<li>极细的浅色内高光与外侧阴影。</li>\n</ol>\n<h3 id=\"sec-3\">可读性是第一位的</h3>\n<p>半透明意味着背景会透出来。如果背景颜色变化很大，文字就会忽明忽暗。解决方法是让面板底色足够深，同时避免把扫描线、反光之类的装饰盖在文字上方。</p>\n<h2 id=\"sec-4\">动效的分寸</h2>\n<ul>\n<li>悬浮面板只做极轻微的整像素抖动，避免文字反复重采样变虚；</li>\n<li>按钮悬停用亮度与 1–2px 位移，而不是大幅缩放；</li>\n<li>重要过场（比如传送）可以夸张一点，其余时间保持安静。</li>\n</ul>\n<h2 id=\"sec-5\">小结</h2>\n<p>游戏界面好看的核心不是堆特效，而是让每一处设计都服务于「沉浸感」：信息清楚、层级分明、动作有反馈。</p>",
  "toc": [
    {
      "id": "sec-1",
      "text": "斜切面板",
      "level": 2
    },
    {
      "id": "sec-2",
      "text": "半透明与模糊",
      "level": 2
    },
    {
      "id": "sec-3",
      "text": "可读性是第一位的",
      "level": 3
    },
    {
      "id": "sec-4",
      "text": "动效的分寸",
      "level": 2
    },
    {
      "id": "sec-5",
      "text": "小结",
      "level": 2
    }
  ]
};
