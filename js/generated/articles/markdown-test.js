// AUTO-GENERATED ARTICLE BODY — 由 scripts/build_blog.py 自动生成
// article: markdown-test · build: 2026-12-17 17:52:10
export const ARTICLE_BODY = {
  "id": "markdown-test",
  "html": "<blockquote>\n<p>欢迎来到三级阅读页。这是一篇用于验收 Markdown 渲染效果的测试文章：从标题层级、代码块、表格、引用到图片与章节目录，都可以在这里看到实际效果。</p>\n</blockquote>\n<h2 id=\"sec-1\">这篇文章能测试什么</h2>\n<p>三级阅读页仍然是三列悬浮曲面屏：</p>\n<ul>\n<li><strong>左侧</strong>：文章分类，与二级文章列表页完全一致，点击任意分类即可回到对应列表。</li>\n<li><strong>中间</strong>：Markdown 渲染后的正文内容，支持标题、段落、列表、表格、代码块、引用与图片。</li>\n<li><strong>右侧</strong>：根据正文 <code>h2 / h3 / h4</code> 自动生成的章节目录，滚动时会自动高亮当前章节。</li>\n</ul>\n<h3 id=\"sec-2\">为什么用 Markdown 写作</h3>\n<p>Markdown 让写作回到内容本身。你只需要在 <code>content/posts/</code> 里新增一个 <code>.md</code> 文件，推送到 GitHub，剩下的交给自动构建脚本。</p>\n<p><img loading=\"lazy\" alt=\"艾恩葛朗特测试横幅\" src=\"assets/images/markdown-test-banner.svg\"></p>\n<p><em>图：测试文章横幅（放在 <code>assets/images/</code> 下，Markdown 中直接用相对路径引用）。</em></p>\n<h2 id=\"sec-3\">Front Matter 速查</h2>\n<p>每篇文章顶部用 <code>---</code> 包裹一段元信息：</p>\n<table>\n<thead>\n<tr>\n<th>字段</th>\n<th>是否必填</th>\n<th>说明</th>\n</tr>\n</thead>\n<tbody>\n<tr>\n<td><code>title</code></td>\n<td>是</td>\n<td>文章标题</td>\n</tr>\n<tr>\n<td><code>date</code></td>\n<td>是</td>\n<td>发布日期，格式 <code>YYYY-MM-DD</code>，用于排序与归档</td>\n</tr>\n<tr>\n<td><code>category</code></td>\n<td>是</td>\n<td>分类：技术笔记 / 生活随笔 / 游戏手记 / 读书观影 / 设计美学</td>\n</tr>\n<tr>\n<td><code>tags</code></td>\n<td>否</td>\n<td>标签列表，例如 <code>[Markdown, 建站]</code></td>\n</tr>\n<tr>\n<td><code>excerpt</code></td>\n<td>否</td>\n<td>列表页摘要，不填会自动截取正文开头</td>\n</tr>\n<tr>\n<td><code>featured</code></td>\n<td>否</td>\n<td>设为 <code>true</code> 时在文章列表顶部作为推荐展示</td>\n</tr>\n<tr>\n<td><code>draft</code></td>\n<td>否</td>\n<td>设为 <code>true</code> 时不发布</td>\n</tr>\n</tbody>\n</table>\n<h2 id=\"sec-4\">代码块与行内代码</h2>\n<p>正文里的行内代码会渲染成 <code>code</code> 标签，例如 <code>python scripts/build_blog.py</code>。</p>\n<pre><code class=\"language-js\">// 在 content/posts 中新增 .md 文件后，推送到 main 分支\n// GitHub Actions 会自动构建并发布到 GitHub Pages\nexport function greet(name) {\n  return `欢迎回到起始之镇，${name}！`;\n}\n</code></pre>\n<pre><code class=\"language-python\"># 本地预览：安装依赖 → 构建文章 → 启动静态服务器\n# pip install -r requirements.txt\n# python scripts/build_blog.py\n# python -m http.server 8000\n</code></pre>\n<h2 id=\"sec-5\">列表与强调</h2>\n<h3 id=\"sec-6\">无序列表</h3>\n<ul>\n<li>支持 <strong>加粗</strong> 与 <em>斜体</em> 等常见强调</li>\n<li>支持嵌套列表：</li>\n<li>第一层：写 Markdown</li>\n<li>第二层：推送到 GitHub</li>\n<li>支持脚注<sup id=\"fnref:1\"><a class=\"footnote-ref\" href=\"#fn:1\">1</a></sup></li>\n</ul>\n<h3 id=\"sec-7\">有序列表</h3>\n<ol>\n<li>打开 <code>content/posts/</code> 目录</li>\n<li>新建一个 <code>.md</code> 文件并写好 Front Matter</li>\n<li>运行构建脚本或直接推送到 GitHub</li>\n<li>打开二级 / 三级页面查看效果</li>\n</ol>\n<h2 id=\"sec-8\">引用与提示</h2>\n<blockquote>\n<p>好的工具应该在背后默默工作，让写作只关乎表达。</p>\n<p>这篇测试文章本身也是用 Markdown 写成的，你正在看到的就是它构建后的样子。</p>\n</blockquote>\n<h2 id=\"sec-9\">常见问题</h2>\n<h3 id=\"sec-10\">图片放在哪里</h3>\n<p>把图片放到 <code>assets/images/</code>，在 Markdown 里写 <code>assets/images/xxx.png</code> 即可。</p>\n<h3 id=\"sec-11\">章节目录怎么来的</h3>\n<p>构建脚本会自动扫描正文中的 <code>##</code>、<code>###</code>、<code>####</code> 标题，生成锚点与右侧章节目录，无需手动维护。</p>\n<h3 id=\"sec-12\">怎么回到文章列表</h3>\n<p>点击左栏的任意分类，或正文上方的「返回文章列表」，也可以直接按 <code>ESC</code> 返回城镇地图。</p>\n<h2 id=\"sec-13\">小结</h2>\n<p>如果这篇测试文章在阅读页里显示正常，那么「Markdown 写作 → 自动构建 → 静态发布」的流程就已经打通了。接下来只需要把 <code>content/posts/</code> 里的示例文章替换成你自己的内容。</p>\n<div class=\"footnote\">\n<hr>\n<ol>\n<li id=\"fn:1\">\n<p>这是脚注示例：脚注链接会在阅读页内部平滑跳转，不会打断页面路由。&#160;<a class=\"footnote-backref\" href=\"#fnref:1\" title=\"Jump back to footnote 1 in the text\">&#8617;</a></p>\n</li>\n</ol>\n</div>",
  "toc": [
    {
      "id": "sec-1",
      "text": "这篇文章能测试什么",
      "level": 2
    },
    {
      "id": "sec-2",
      "text": "为什么用 Markdown 写作",
      "level": 3
    },
    {
      "id": "sec-3",
      "text": "Front Matter 速查",
      "level": 2
    },
    {
      "id": "sec-4",
      "text": "代码块与行内代码",
      "level": 2
    },
    {
      "id": "sec-5",
      "text": "列表与强调",
      "level": 2
    },
    {
      "id": "sec-6",
      "text": "无序列表",
      "level": 3
    },
    {
      "id": "sec-7",
      "text": "有序列表",
      "level": 3
    },
    {
      "id": "sec-8",
      "text": "引用与提示",
      "level": 2
    },
    {
      "id": "sec-9",
      "text": "常见问题",
      "level": 2
    },
    {
      "id": "sec-10",
      "text": "图片放在哪里",
      "level": 3
    },
    {
      "id": "sec-11",
      "text": "章节目录怎么来的",
      "level": 3
    },
    {
      "id": "sec-12",
      "text": "怎么回到文章列表",
      "level": 3
    },
    {
      "id": "sec-13",
      "text": "小结",
      "level": 2
    }
  ]
};
