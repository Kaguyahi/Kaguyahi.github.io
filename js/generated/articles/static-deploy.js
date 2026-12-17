// AUTO-GENERATED ARTICLE BODY — 由 scripts/build_blog.py 自动生成
// article: static-deploy · build: 2026-12-17 17:52:10
export const ARTICLE_BODY = {
  "id": "static-deploy",
  "html": "<p>静态站点最大的好处是：它几乎不会「挂」。但也正因为简单，很多细节容易被忽略。下面是一份我每次上线前都会过一遍的清单。</p>\n<h2 id=\"sec-1\">上线前检查清单</h2>\n<ul>\n<li>所有资源都使用相对路径，确保部署在子路径下也能正常加载；</li>\n<li>没有硬编码的 <code>localhost</code> 或绝对根路径；</li>\n<li>字体、脚本、样式均已本地化，或确认使用稳定的 CDN；</li>\n<li>页面在窄屏下不会出现横向滚动条；</li>\n<li>控制台没有 404 与报错。</li>\n</ul>\n<h2 id=\"sec-2\">GitHub Pages 的两种姿势</h2>\n<h3 id=\"sec-3\">方式一：直接部署分支</h3>\n<p>把构建产物提交到仓库，在仓库的 <code>Settings → Pages</code> 中选择 <code>Deploy from a branch</code> 并指定 <code>main</code> 分支根目录。</p>\n<h3 id=\"sec-4\">方式二：GitHub Actions（推荐）</h3>\n<p>让 Action 在每次推送时自动执行构建脚本并发布，写作流程变成：<strong>写 Markdown → git push → 等待一两分钟 → 上线</strong>。</p>\n<pre><code class=\"language-yaml\">on:\n  push:\n    branches: [main]\npermissions:\n  pages: write\n  id-token: write\n</code></pre>\n<h2 id=\"sec-5\">缓存与自定义域名</h2>\n<ul>\n<li>静态资源可以放心设置较长缓存，HTML 本身最好不要强缓存；</li>\n<li>绑定自定义域名后，记得在仓库的 Pages 设置里填写，并按提示配置 DNS。</li>\n</ul>\n<h2 id=\"sec-6\">发布后的三分钟</h2>\n<p>上线后别急着关终端，打开无痕窗口完整走一遍：首页加载、进入文章、切换页面、返回首页、刷新带 hash 的深层链接。</p>\n<h2 id=\"sec-7\">小结</h2>\n<p>部署不是终点，而是下一次写作的起点。把流程做得足够无痛，才能把注意力留给内容本身。</p>",
  "toc": [
    {
      "id": "sec-1",
      "text": "上线前检查清单",
      "level": 2
    },
    {
      "id": "sec-2",
      "text": "GitHub Pages 的两种姿势",
      "level": 2
    },
    {
      "id": "sec-3",
      "text": "方式一：直接部署分支",
      "level": 3
    },
    {
      "id": "sec-4",
      "text": "方式二：GitHub Actions（推荐）",
      "level": 3
    },
    {
      "id": "sec-5",
      "text": "缓存与自定义域名",
      "level": 2
    },
    {
      "id": "sec-6",
      "text": "发布后的三分钟",
      "level": 2
    },
    {
      "id": "sec-7",
      "text": "小结",
      "level": 2
    }
  ]
};
