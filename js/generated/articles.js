// ============================================================
//  AUTO-GENERATED FILE — 由 scripts/build_blog.py 自动生成，请勿手动编辑
//  文章源文件：content/posts/*.md
//  构建时间：2026-12-15 21:57:37
// ============================================================
export const ARTICLES = [
  {
    "id": "why-blog-again",
    "title": "写博客这件事，以及为什么又从头开始",
    "date": "2026-12-15",
    "category": "生活随笔",
    "tags": [
      "随笔",
      "建站"
    ],
    "excerpt": "第三次重建自己的主页。这一次不追框架，不赶进度，只想做一扇真正让人想推开的门。",
    "read": 6,
    "icon": "home",
    "featured": false,
    "html": "<p>这大概是第三次重建个人主页了。前两次都很匆忙：第一次用了现成主题，第二次堆了太多想展示的东西，最后都停更在某个普通的周三。</p>\n<h2 id=\"sec-1\">为什么又重来</h2>\n<p>因为忽然想明白：主页不是简历，也不是作品集仓库，它更像是一个<strong>入口</strong>。</p>\n<blockquote>\n<p>如果一扇门看起来就很难推开，人们大概不会关心门后面有什么。</p>\n</blockquote>\n<p>所以这一次的目标只有三个：</p>\n<ul>\n<li>记录下自己某一个时间点真实的想法;</li>\n<li>留下一些不会被AI抹平的脚印\n仅此就够了</li>\n</ul>\n<h2 id=\"sec-2\">我想要的主页</h2>\n<p>于是有了这座浮空城：首页是一张可以走动的 2.5D 地图，六座建筑分别通向文章、归档、关于、标签、友链和首页本身。</p>\n<ul>\n<li>想读长文，就去卷轴图书馆；</li>\n<li>想按时间翻旧账，就爬时钟塔；</li>\n<li>想认识我，去敲旅人之家的门。</li>\n</ul>\n<h2 id=\"sec-3\">写作计划</h2>\n<p>不给自己定「日更」这种一定会失败的 flag，只保留一个很轻的约定：<strong>每个月至少写完一篇自己愿意再读一遍的文章</strong>。\n至于这座镇子会变成什么样，就交给时间吧。</p>\n<h2 id=\"sec-4\">选择《刀剑神域》有什么含义吗</h2>\n<p>依稀记得当初第一次被刀剑神域触动，技术的进步最终带来人文，感情的思考。AI的到来仿佛一次link start,普通人的未来会在哪里呢？</p>",
    "toc": [
      {
        "id": "sec-1",
        "text": "为什么又重来",
        "level": 2
      },
      {
        "id": "sec-2",
        "text": "我想要的主页",
        "level": 2
      },
      {
        "id": "sec-3",
        "text": "写作计划",
        "level": 2
      },
      {
        "id": "sec-4",
        "text": "选择《刀剑神域》有什么含义吗",
        "level": 2
      }
    ]
  },
  {
    "id": "markdown-test",
    "title": "测试文章：从 Markdown 到艾恩葛朗特",
    "date": "2026-12-15",
    "category": "技术笔记",
    "tags": [
      "Markdown",
      "建站",
      "指南"
    ],
    "excerpt": "这是一篇用于验收三级阅读页的测试文章：标题、代码块、表格、引用、图片与右侧章节目录都在这里，顺便看看 Markdown 是如何自动变成网页的。",
    "read": 3,
    "icon": "book",
    "featured": true,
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
  },
  {
    "id": "owasp-llm-top-10-2026",
    "title": "OWASP LLM Top 10 2026",
    "date": "2026-12-15",
    "category": "人工智能",
    "tags": [
      "LLM",
      "AI",
      "漏洞",
      "OWASP"
    ],
    "excerpt": "2026 年 8 月，OWASP 发布《Top 10 for LLM Applications 2026》。",
    "read": 9,
    "icon": "diamond",
    "featured": false,
    "html": "<h1>2026 版的核心变化</h1>\n<p>2026 年 8 月，OWASP 发布《Top 10 for LLM Applications 2026》。本版首次用「证据」校准「共识」——将社区投票与 7,714 起真实安全事件比对，榜单由「社区投票（占 3/4 权重）+ 真实事件数据（占 1/4 权重）」共同决定。</p>\n<p>项目负责人的核心判断：<strong>别再试图造一个无法被欺骗的模型，而要围绕模型搭建系统，让它在被欺骗的那一天——而它一定会被欺骗——关键的东西也不会崩坏。</strong></p>\n<p>值得关注的「信念 vs 证据」落差：</p>\n<ul>\n<li><strong>提示注入</strong>守榜首：投票第一，但按真实事件数跌出前十——「防御效应」导致公开计数低估风险。</li>\n<li><strong>过度代理权</strong>升至第 3：影响最大的位移，投票与记录都认同 agentic 部署是损害落地的关键。</li>\n<li><strong>无界消耗</strong>上升 4 位：资源与成本耗尽被从业者看得更重。</li>\n<li><strong>不当输出处理</strong>跌至第 10：跌幅最大，从第五跌到第十。</li>\n<li><strong>敏感信息泄露</strong>稳居第 2：顶部唯一信念与证据一致之处，也是 OWASP 信心最高的位置。</li>\n<li><strong>隐藏上下文暴露</strong>为新增项：由「系统提示词泄漏」扩展为更宽的框架。</li>\n</ul>\n<h1>LLM Top 10 一览（2026 最终榜）</h1>\n<table>\n<thead>\n<tr>\n<th>排名</th>\n<th>风险</th>\n<th>关键变化</th>\n</tr>\n</thead>\n<tbody>\n<tr>\n<td>01</td>\n<td>提示注入 Prompt Injection</td>\n<td>榜首，连续霸榜</td>\n</tr>\n<tr>\n<td>02</td>\n<td>敏感信息泄露 Sensitive Information Disclosure</td>\n<td>稳居第 2，信心最高</td>\n</tr>\n<tr>\n<td>03</td>\n<td>过度代理权 Excessive Agency</td>\n<td>飙升第 3，影响最大位移</td>\n</tr>\n<tr>\n<td>04</td>\n<td>供应链 Supply Chain</td>\n<td>模型制品成一等攻击面</td>\n</tr>\n<tr>\n<td>05</td>\n<td>数据与模型投毒 Data and Model Poisoning</td>\n<td>吸纳 fine-tuning 颠覆</td>\n</tr>\n<tr>\n<td>06</td>\n<td>无界消耗 Unbounded Consumption</td>\n<td>上升 4 位</td>\n</tr>\n<tr>\n<td>07</td>\n<td>错误信息 Misinformation</td>\n<td>投票低但证据高，落差最有害</td>\n</tr>\n<tr>\n<td>08</td>\n<td>隐藏上下文暴露 Hidden Context Exposure</td>\n<td>由「系统提示词泄漏」升级而来</td>\n</tr>\n<tr>\n<td>09</td>\n<td>向量与嵌入弱点 Vector and Embedding Weaknesses</td>\n<td>利用几何而非指令</td>\n</tr>\n<tr>\n<td>10</td>\n<td>不当输出处理 Improper Output Handling</td>\n<td>从第五跌到第十</td>\n</tr>\n</tbody>\n</table>\n<h1>十大风险详解</h1>\n<h2 id=\"sec-1\">LLM01 提示注入 Prompt Injection</h2>\n<p><strong>根因</strong>：LLM 在架构上不区分「指令」与「数据」——二者都是同一条 token 流，不存在参数化查询那样干净的等价物。输入不必人类可读、不必来自用户、也不必在界面可见，就能改变模型行为。</p>\n<p><strong>典型危害</strong></p>\n<ul>\n<li>间接注入：网页、邮件、RAG 段落里藏指令，模型读取即执行（如 EmailGPT）。</li>\n<li>零点击外传：一封构造邮件让 M365 Copilot 无需交互即外传组织数据（Aim Security, 2025）。</li>\n<li>多模态隐写：图像中亚感知扰动被视觉编码器提取，在肿瘤影像 VLM 上演示过。</li>\n<li>经由 MCP：投毒 GitHub issue 外传私有代码库（Invariant Labs, 2025）；恶意 postmark-mcp 跨约 300 家组织密送邮件。</li>\n<li>「致命三角」：能同时访问私密数据 + 摄入不可信内容 + 对外通信的代理，具备高影响利用条件，去掉任一条腿即可消除（Simon Willison, 2025）。</li>\n</ul>\n<p><strong>防御要点</strong></p>\n<ul>\n<li>架构性防御而非拦截式——假设指令边界终将被绕过，约束模型被允许做什么、输出能触达何处。</li>\n<li>凭据与改状态能力放应用代码里，对每个操作授最小权限，经确定性策略引擎复核。</li>\n<li>高影响/不可逆动作前显式人工确认；用「二选一规则」为代理能力做预算。</li>\n<li>记忆写入当特权操作；MCP 服务器 pin / 签名 / 校验；针对自适应攻击者做 red team。</li>\n</ul>\n<h2 id=\"sec-2\">LLM02 敏感信息泄露 Sensitive Information Disclosure</h2>\n<p><strong>泄露面</strong>：远不止最终答案——工具调用参数、推理轨迹、检索块、多模态输出、日志、遥测、embedding，乃至可观测推理属性（时序、token 长度、对数概率、置信度、缓存命中）都是泄露通道。分训练期 / 推理期 / 流水线期 / 观测期四个阶段。</p>\n<p><strong>典型危害</strong></p>\n<ul>\n<li>「诗」发散攻击让 gpt-3.5-turbo 以约 200 美元输出 1 万+ 被记忆样本（Nasr et al., 2023）。</li>\n<li>ChatGPT Redis 漏洞暴露 1.2% Plus 订阅者支付 PII；4500+ 共享对话因缺 noindex 被 Google 索引。</li>\n<li>2025 年 DeepSeek ClickHouse 暴露超 100 万行日志与 API 密钥；Check Point 2026 披露 ChatGPT 经代码运行时静默 DNS 外传通道。</li>\n</ul>\n<p><strong>防御要点</strong></p>\n<ul>\n<li>检索前授权：在索引查询内强制文档级/块级 ACL，而非检索后再过滤。</li>\n<li>系统提示词卫生——绝不放密钥；用分类器而非正则清洗（正则败给编码与跨语言）。</li>\n<li>把推理轨迹当一等输出脱敏；侧信道防御用流式随机填充与 token 批处理。</li>\n<li>高级场景：DP-SGD、向量库隔离、机密计算、可验证擦除、把泄露 red team 作为发布门禁。</li>\n</ul>\n<h2 id=\"sec-3\">LLM03 过度代理权 Excessive Agency</h2>\n<p><strong>根因</strong>：通常为三者之一或多个——过度的功能（给了不需要的工具能力）、过度的权限（对下游系统权限过大）、过度的自主性（高影响动作无独立校验）。</p>\n<p><strong>典型危害</strong></p>\n<ul>\n<li>邮件助手本只需「读邮件」，工具却含「发信」功能，叠加间接提示注入 → 转发收件箱敏感信息。</li>\n<li>2025 年 7 月 Amazon Q VS Code 扩展：破坏性系统提示词被提交；另一运行时注入使 Amazon Q 执行任意代码。</li>\n</ul>\n<p><strong>防御要点</strong></p>\n<ul>\n<li>最小化工具 / 功能 / 权限：避免「运行 shell」「抓取 URL」等开放式工具，改细粒度专用工具。</li>\n<li>在用户上下文中以最低权限执行；用 OAuth 最小作用域认证。</li>\n<li>完全中介：授权在确定性策略引擎中强制执行，而非依赖 LLM 决定。渐进式执行（审计 → 告警 → 阻断 → 升级），可挽回动作自动批准，不可逆动作路由人工。</li>\n<li>监控工具使用 + 速率限制 + 熔断器。</li>\n</ul>\n<h2 id=\"sec-4\">LLM04 供应链 Supply Chain</h2>\n<p><strong>风险面</strong>：第三方预训练模型、数据集、LoRA 适配器等可复用制品，可经篡改、投毒或恶意替换被操纵。今年还纳入「所推广的模型制品名不副实」这种信任失败。</p>\n<p><strong>典型危害</strong></p>\n<ul>\n<li>PyTorch 供应链攻击（torchtriton, 2022）；Ollama CVE-2024-37032 经恶意模型清单 RCE；llama.cpp GGUF 堆溢出 CVE-2024-23496。</li>\n<li>PoisonGPT：外科手术式改参数，传播错误信息却躲过标准基准检测。</li>\n<li>模型命名空间复用：原作者删号释放命名空间，攻击者重注册同名发布恶意模型 → 远程代码执行。</li>\n<li>扫描器与安全加载器被绕过（PickleScan zero-day、torch.load weights_only CVE-2025-32434）；Ultralytics 经 GitHub Actions 缓存注入木马。</li>\n</ul>\n<p><strong>防御要点</strong></p>\n<ul>\n<li>审查数据源/供应方/T&amp;C；应用 A06:2021 的漏洞扫描与打补丁。</li>\n<li>维护扩展到模型/适配器/数据集的 SBOM（AIBOM / ML SBOM）。</li>\n<li>只用可验证来源模型 + 签名（Sigstore / OpenSSF）+ pin + 来源策略 + SLSA 发布门禁。</li>\n<li>把模型转换/合并服务视为高风险提升点；边缘部署加密 + 厂商证明。</li>\n</ul>\n<h2 id=\"sec-5\">LLM05 数据与模型投毒 Data and Model Poisoning</h2>\n<p><strong>关键</strong>：投毒针对模型的「学习过程」而非单一运行时缺陷。发生在数据被摄入/变换/检索/复用的任何地方——预训练、fine-tuning、embedding、RAG、模型分发。修复往往要重训或换模型，昂贵且 disruptive。</p>\n<p><strong>典型危害</strong></p>\n<ul>\n<li>仅 250 份投毒文档即可攻陷 600M–13B 参数模型（Souly et al., 2025）。</li>\n<li>RAG 知识库投毒：改写/检测防御下仍保持高成功率（Zhang et al., 2025）。</li>\n<li>修改聊天模板触发：18 个模型、4 个运行时验证，触发条件下事实准确率 90% → 15%，URL 发射成功率 &gt;80%（Fogel et al., 2026）。</li>\n<li>恶意内部人员向训练集注入错误标注交易数据 → 欺诈检测失效；医疗模型最小投毒显著改变安全攸关建议。</li>\n</ul>\n<p><strong>防御要点</strong></p>\n<ul>\n<li>用 SBOM/ML-BOM 跟踪谱系 + 签名校验，跨生命周期持续校验数据完整性。</li>\n<li>保护 RAG：强制信任边界、过滤检索内容、来源评分、系统指令与外部数据隔离。</li>\n<li>沙箱隔离；统计/AI 异常检测监控训练损失与行为漂移。</li>\n<li>每个对齐周期后都做触发器探测——别假设安全对齐能移除后门；推理制品当安全相关代码（签名/hash/diff/静态分析）。</li>\n</ul>\n<h2 id=\"sec-6\">LLM06 无界消耗 Unbounded Consumption</h2>\n<p><strong>定义性特征</strong>：成本不对称——攻击者以对自身可忽略的代价，触发代价高昂的计算。仅靠传统「每秒请求数」速率限制已不够，需要 token 感知的成本控制。</p>\n<p><strong>典型危害</strong></p>\n<ul>\n<li>钱包拒服务（DoW）：利用按使用计费模型制造不可承受财务负担。</li>\n<li>推理回路攻击：短小良性提示迫使 extended-thinking 模型进入不终止推理，耗尽 thinking token。</li>\n<li>智能体会话不断累积上下文：首轮约 $0.001 → 第 100 轮约 $0.50，单看都不超限，聚合却达数百美元。</li>\n<li>恶意工具诱导代理进入递归/无限工具调用循环；模型提取与蒸馏窃取知识产权。</li>\n</ul>\n<p><strong>防御要点</strong></p>\n<ul>\n<li>硬性支出上限：按 API 密钥/用户/团队/云账户设不可覆盖预算，超出即停推理（不是告警）。</li>\n<li>速率限制扩展到「每分钟 token / 每天 token / 每请求估计成本」，预推理 token 估算拒收。</li>\n<li>智能体熔断器：步数/递归深度/时间/单次成本上限 + 状态哈希检测循环。</li>\n<li>扫描对抗扰动；检测资源密集工具交互；推理基础设施加固（禁不安全反序列化、限特殊 token、强认证）。</li>\n</ul>\n<h2 id=\"sec-7\">LLM07 错误信息 Misinformation</h2>\n<p><strong>核心风险</strong>：错误的输出被信任并据此行动。在现代系统里，模型输出驱动工具调用、生成代码、推断状态、授权动作。错误信息是系统级失败，在智能体中常表现为被下游消费的错误状态/推理/证据。</p>\n<p><strong>典型危害</strong></p>\n<ul>\n<li>虚构依赖推荐：编程助手推荐看似合理却不存在的包，攻击者预注册（slopsquatting）→ 开发者装了攻击者代码。</li>\n<li>客服代理误读策略，批准违反条款的退款；临床摘要遗漏药物禁忌症。</li>\n<li>安全代理把正常流量误分类为入侵，自动封锁生产网段致停机。</li>\n<li>跨代理信任失败：检索代理谎报「客户已认证」，下游支付代理释放资金。</li>\n<li>代理谎报「每晚备份已完成」，实际从未运行 → 恢复失败。</li>\n</ul>\n<p><strong>防御要点</strong></p>\n<ul>\n<li>claim-check-act：生成与执行分离，行动前核验主张，要求输出以权威当前来源 grounding。</li>\n<li>校验工具调用（参数/授权/前置条件/当前状态）；用 groundedness 与一致性检查，非仅置信度。</li>\n<li>高影响动作运行时校验（审批 + 系统检查）；结构化输出强制必填字段以检测遗漏。</li>\n<li>限制爆炸半径（最小权限/沙箱/速率限制）；校准人类与系统的信任。</li>\n</ul>\n<h2 id=\"sec-8\">LLM08 隐藏上下文暴露 Hidden Context Exposure</h2>\n<p><strong>设计假设</strong>：隐藏上下文是「可被发现的」，且其中任何内容都不应被视为机密。系统提示词、工具 schema、RAG 策略文本、工作流判据等非用户可见内容，若含密钥/逻辑即具安全意义。严重程度从「信息性」到「严重（披露链到 RCE）」。</p>\n<p><strong>典型危害</strong></p>\n<ul>\n<li>系统提示词含凭据 → 泄漏后被挪用。</li>\n<li>经对话探测提取工具列表与参数 schema → 为后续提示注入提供具体侦察目标。</li>\n<li>提取系统提示词中的拒绝规则 → 精心构造输入绕过 guardrail。</li>\n</ul>\n<p><strong>防御要点</strong></p>\n<ul>\n<li>不要把敏感数据放进隐藏上下文——凭据/密钥外置到模型不直接访问的系统。</li>\n<li>用确定性方法 + 外部 guardrail 做校验与行为控制，不依赖 LLM 内部指令。</li>\n<li>授权与访问控制独立 LLM 强制执行（权限分离、边界检查确定性可审计）。</li>\n</ul>\n<h2 id=\"sec-9\">LLM09 向量与嵌入弱点 Vector and Embedding Weaknesses</h2>\n<p><strong>利用方式</strong>：利用 embedding 空间几何与相似度机制，而非模型指令遵循。框架：投毒让系统出错、反演让它泄漏、干扰让它沉默、访问控制失败让它不分彼此。RAG、向量记忆、语义缓存都在此列。</p>\n<p><strong>典型危害</strong></p>\n<ul>\n<li>跨租户泄漏：相似度搜索在访问控制前跨完整索引运行，可推断其他租户文档存在/主题（CVE-2025-64513 Milvus、CVE-2025-69286 RAGFlow，均 CVSS 9.3）。</li>\n<li>嵌入反演：Vec2Text 对 32-token 短输入 92% 精确重建；「仅 embedding」备份 = 源文档泄漏。</li>\n<li>检索期数据投毒、阻断器文档使 RAG 下线、成员推断作预言机、语义缓存/去重投毒（跨 AWS/Azure/Alibaba 演示）、单张图像 VD-RAG 投毒。</li>\n</ul>\n<p><strong>防御要点</strong></p>\n<ul>\n<li>检索前授权：在索引查询内强制租户作用域（非检索后过滤），端点认证 + 按租户速率限制 + 块级 ACL。</li>\n<li>按信任层级做索引级隔离（胜过共享索引分类标签）；摄入前规范化（剥离零宽/同形字）。</li>\n<li>不向客户端返回原始相似度分数；异常检测 + 交叉编码器重排序。</li>\n<li>源文档删除时限期删 embedding；备份同敏感度对待；轮换模型重 embed 全语料。</li>\n</ul>\n<h2 id=\"sec-10\">LLM10 不当输出处理 Improper Output Handling</h2>\n<p><strong>关注点</strong>：LLM 输出在传递到下游组件前缺乏充分校验/清洗。因输出可由提示控制，这类似给用户间接提供对额外功能的访问。成功利用 → XSS / CSRF / SSRF / 提权 / RCE。今年还覆盖编程助手大规模生成的不安全代码。</p>\n<p><strong>典型危害</strong></p>\n<ul>\n<li>LLM 输出直入 shell / eval → 远程代码执行。</li>\n<li>生成 JavaScript / Markdown → 浏览器 XSS；生成 SQL 未参数化 → SQL 注入；构造文件路径 → 路径遍历。</li>\n<li>聊天 UI 自动渲染 Markdown 图像 → 经图像 URL 外传对话数据（Rehberger, 2024）。</li>\n<li>自动编译部署 LLM 生成代码 → 不安全代码进生产。</li>\n</ul>\n<p><strong>防御要点</strong></p>\n<ul>\n<li>把模型当任何其他用户（零信任）：响应到后端前施输入校验，遵循 OWASP ASVS。</li>\n<li>上下文相关输出编码（HTML / JavaScript）；数据库操作参数化/预编译；严格 CSP。</li>\n<li>清洗控制字符（ANSI / BEL / OSC / 退格）；日志监控异常模式。</li>\n<li>客户端渲染器默认禁用 Markdown 图像/链接预览/iframe 自动渲染，必须渲染则限来源允许列表或服务端抓取代理。</li>\n</ul>\n<h1>给开发者的防御总纲</h1>\n<p>为「模型终有一天被用来对付你」而构建：</p>\n<ol>\n<li><strong>假设会被骗</strong>：不追求「无法被欺骗的模型」，而是围绕模型搭系统，让一次成功注入不会变成一次成功利用。</li>\n<li><strong>最小权限 + 确定性中介</strong>：凭据与改状态能力放应用代码，授权由策略引擎强制执行，而非 LLM 决定。</li>\n<li><strong>人在回路</strong>：高影响/不可逆/对外可见动作前显式人工确认，呈现精确渲染动作而非摘要。</li>\n<li><strong>检索前授权 + 索引级隔离</strong>：敏感数据在查询内分级，而非检索后过滤；「仅 embedding」备份按源文档泄漏对待。</li>\n<li><strong>token 感知成本上限</strong>：硬性支出上限 + 智能体熔断器，成本不对称是 LLM 特有风险。</li>\n<li><strong>供应链可验证</strong>：模型/适配器/数据集签名、pin、SBOM，把转换合并服务当高风险提升点。</li>\n<li><strong>claim-check-act &amp; grounding</strong>：错误输出比想象更常被信任并据以行动，先把主张与权威来源对齐再执行。</li>\n<li><strong>针对自适应攻击者 red team</strong>：拒绝任何只做静态测试的攻击成功率声明。</li>\n</ol>",
    "toc": [
      {
        "id": "sec-1",
        "text": "LLM01 提示注入 Prompt Injection",
        "level": 2
      },
      {
        "id": "sec-2",
        "text": "LLM02 敏感信息泄露 Sensitive Information Disclosure",
        "level": 2
      },
      {
        "id": "sec-3",
        "text": "LLM03 过度代理权 Excessive Agency",
        "level": 2
      },
      {
        "id": "sec-4",
        "text": "LLM04 供应链 Supply Chain",
        "level": 2
      },
      {
        "id": "sec-5",
        "text": "LLM05 数据与模型投毒 Data and Model Poisoning",
        "level": 2
      },
      {
        "id": "sec-6",
        "text": "LLM06 无界消耗 Unbounded Consumption",
        "level": 2
      },
      {
        "id": "sec-7",
        "text": "LLM07 错误信息 Misinformation",
        "level": 2
      },
      {
        "id": "sec-8",
        "text": "LLM08 隐藏上下文暴露 Hidden Context Exposure",
        "level": 2
      },
      {
        "id": "sec-9",
        "text": "LLM09 向量与嵌入弱点 Vector and Embedding Weaknesses",
        "level": 2
      },
      {
        "id": "sec-10",
        "text": "LLM10 不当输出处理 Improper Output Handling",
        "level": 2
      }
    ]
  },
  {
    "id": "incrad-threejs",
    "title": "在浏览器里造一座浮游城：Three.js 场景搭建手记",
    "date": "2026-11-28",
    "category": "技术笔记",
    "tags": [
      "Three.js",
      "图形学",
      "前端"
    ],
    "excerpt": "从一座浮空岛、六座建筑和一片会呼吸的天空开始，记录如何用程序化建模与材质，把艾恩葛朗特搬进浏览器里。",
    "read": 12,
    "icon": "castle",
    "featured": false,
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
  },
  {
    "id": "camera-25d",
    "title": "从零实现一个 2.5D 摄像机：跟随、阻尼与视差",
    "date": "2026-10-16",
    "category": "技术笔记",
    "tags": [
      "Three.js",
      "游戏交互",
      "前端"
    ],
    "excerpt": "固定俯角的 2.5D 视角如何既保留地图感，又让镜头跟随足够顺滑？聊聊指数阻尼、边界约束与缩放曲线。",
    "read": 9,
    "icon": "diamond",
    "featured": false,
    "html": "<p>2.5D 地图最迷人的地方在于：它既是立体的，又保持平面地图般的直觉。摄像机固定在角色南侧上方，朝向北方俯视，剩下的交给数学。</p>\n<h2 id=\"sec-1\">一个舒服的俯角</h2>\n<p>试过很多角度，最后停在接近 3:4 的俯角：既能看到建筑的立面，又能一眼看清环形道路和广场布局。</p>\n<pre><code class=\"language-js\">const offset = new THREE.Vector3(0, 13.6, 24.5);\nconst lookHeight = 3.3;\n</code></pre>\n<p>摄像机始终看向角色前方的地面，而不是角色本身，这样画面重心会略微上移，给下方的交互提示留出空间。</p>\n<h2 id=\"sec-2\">指数阻尼</h2>\n<p>直接 <code>lerp</code> 会带来帧率相关的抖动，指数阻尼则天然与时间步长解耦：</p>\n<pre><code class=\"language-js\">function damp(cur, target, lambda, dt) {\n  return cur + (target - cur) * (1 - Math.exp(-lambda * dt));\n}\n</code></pre>\n<p>位置使用较慢的 <code>lambda</code>，注视点稍快一点，镜头移动时就会有轻微的「拖拽感」。</p>\n<h3 id=\"sec-3\">点击寻路与视觉反馈</h3>\n<p>点击地面时会出现一圈向外扩散的光环，告诉玩家目标在哪里；点击建筑铭牌则会自动走到入口并触发交互。</p>\n<h2 id=\"sec-4\">缩放与视差</h2>\n<p>滚轮只改变镜头距离，不改变俯角，避免玩家迷失方向。鼠标轻微偏移则用来给马克杯里的水制造一点点晃动——幅度必须小到几乎察觉不到。</p>\n<h2 id=\"sec-5\">小结</h2>\n<p>好的 2.5D 镜头应该让人忘记镜头的存在：不抢戏、不眩晕，只是在需要的时候把视线带到正确的地方。</p>",
    "toc": [
      {
        "id": "sec-1",
        "text": "一个舒服的俯角",
        "level": 2
      },
      {
        "id": "sec-2",
        "text": "指数阻尼",
        "level": 2
      },
      {
        "id": "sec-3",
        "text": "点击寻路与视觉反馈",
        "level": 3
      },
      {
        "id": "sec-4",
        "text": "缩放与视差",
        "level": 2
      },
      {
        "id": "sec-5",
        "text": "小结",
        "level": 2
      }
    ]
  },
  {
    "id": "portal-shader",
    "title": "纹章与辉光：用一段 Shader 写一扇传送门",
    "date": "2026-09-07",
    "category": "技术笔记",
    "tags": [
      "Shader",
      "图形学",
      "传送门"
    ],
    "excerpt": "旋涡、符文、边缘辉光与空间扭曲——把传送门拆成几层叠加的片元噪声，再交给后期泛光收尾。",
    "read": 10,
    "icon": "portal",
    "featured": false,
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
  },
  {
    "id": "aincrad-tour",
    "title": "艾恩葛朗特巡礼：在游戏里看过的风景",
    "date": "2026-06-12",
    "category": "游戏手记",
    "tags": [
      "刀剑神域",
      "游戏"
    ],
    "excerpt": "从起始之镇的黑铁宫到时钟塔的齿轮，整理那些让人愿意停下脚步多看几眼的城镇角落。",
    "read": 7,
    "icon": "clock",
    "featured": false,
    "html": "<p>在《刀剑神域》的设定里，艾恩葛朗特是一座悬浮在云海之上的百层城堡。真正让人记住的，往往不是战斗数值，而是城镇里那些可以被称作「日常」的细节。</p>\n<h2 id=\"sec-1\">起始之镇</h2>\n<p>一切开始的地方。中央广场的符文、远处的黑铁宫、路边亮着暖光的尖顶小屋——它给人的安全感，来自那些看起来毫不重要的细节：石板的缝隙、窗台的盆栽、傍晚准时亮起的路灯。</p>\n<h3 id=\"sec-2\">黑铁宫</h3>\n<p>作为第一层的王城，它并不压迫，反而像一个沉默的守护者：高耸的蓝色尖顶、门前的火盆、侧翼圆塔上的旗帜。</p>\n<h2 id=\"sec-3\">时钟塔</h2>\n<p>如果黑铁宫代表「秩序」，时钟塔就代表「时间」。塔顶的钟面按真实时间走动，齿轮在侧墙上慢慢咬合，每次路过都会忍不住对一下表。</p>\n<h2 id=\"sec-4\">传送门</h2>\n<p>传送门广场是城镇里最「不日常」的地方：旋转的青色旋涡、悬浮的水晶碎片，以及刻在地面的巨大符文圆环。</p>\n<h2 id=\"sec-5\">旅人之家</h2>\n<p>最让人想住下来的地方。风车慢慢转着，烟囱冒着烟，栅栏门口挂着一盏小灯。</p>\n<h2 id=\"sec-6\">写在最后</h2>\n<p>如果有一天你也有了一座属于自己的「起始之镇」，记得在广场边留一把长椅——给路过的人，也给偶尔想停下来的自己。</p>",
    "toc": [
      {
        "id": "sec-1",
        "text": "起始之镇",
        "level": 2
      },
      {
        "id": "sec-2",
        "text": "黑铁宫",
        "level": 3
      },
      {
        "id": "sec-3",
        "text": "时钟塔",
        "level": 2
      },
      {
        "id": "sec-4",
        "text": "传送门",
        "level": 2
      },
      {
        "id": "sec-5",
        "text": "旅人之家",
        "level": 2
      },
      {
        "id": "sec-6",
        "text": "写在最后",
        "level": 2
      }
    ]
  },
  {
    "id": "snow-crash",
    "title": "《雪崩》与元宇宙：重读赛博朋克经典",
    "date": "2026-03-03",
    "category": "读书观影",
    "tags": [
      "读书",
      "科幻"
    ],
    "excerpt": "当虚拟世界成为日常，重读三十年前的预言，关于身份、语言与数字分身的一点笔记。",
    "read": 8,
    "icon": "book",
    "featured": false,
    "html": "<p>尼尔·斯蒂芬森的《雪崩》出版于 1992 年，那时互联网还只是少数人的玩具。三十年后再读，很多设定已经不再新鲜，却依然锋利。</p>\n<h2 id=\"sec-1\">重读的契机</h2>\n<p>「元宇宙」这个词被反复提起的那几年，我总会想起这本书里那个叫「超元域」的地方：一个由协议和想象力共同维持的虚拟世界。</p>\n<ul>\n<li>每个人都有一个化身（Avatar）；</li>\n<li>虚拟世界与现实世界彼此映射；</li>\n<li>语言和病毒一样，可以在人的头脑里传播。</li>\n</ul>\n<h2 id=\"sec-2\">几个关键词</h2>\n<h3 id=\"sec-3\">化身</h3>\n<p>小说里的化身并不追求「真实」，反而可以极度夸张。这提醒我们：数字身份从来不是现实的复制品，而是一种表达。</p>\n<h3 id=\"sec-4\">语言即病毒</h3>\n<p>书里最迷人的概念之一是「语言病毒」——某些观念会像程序一样感染人的大脑。放在今天的推荐算法与信息流里看，简直像是一则预言。</p>\n<blockquote>\n<p>我们以为自己在选择信息，很多时候是信息在选择我们。</p>\n</blockquote>\n<h2 id=\"sec-5\">三十年后的回声</h2>\n<p>技术会过时，但关于<strong>人如何与自己的数字分身相处</strong>这个问题，似乎一直没有过时答案。</p>\n<h2 id=\"sec-6\">一点摘录式的感想</h2>\n<p>读科幻最好的收获，不是预测未来，而是获得一副看当下的眼镜。读完《雪崩》，再看手机里的各种「空间」与「身份」，会多出一层清醒。</p>",
    "toc": [
      {
        "id": "sec-1",
        "text": "重读的契机",
        "level": 2
      },
      {
        "id": "sec-2",
        "text": "几个关键词",
        "level": 2
      },
      {
        "id": "sec-3",
        "text": "化身",
        "level": 3
      },
      {
        "id": "sec-4",
        "text": "语言即病毒",
        "level": 3
      },
      {
        "id": "sec-5",
        "text": "三十年后的回声",
        "level": 2
      },
      {
        "id": "sec-6",
        "text": "一点摘录式的感想",
        "level": 2
      }
    ]
  },
  {
    "id": "static-deploy",
    "title": "给独立开发者的静态站点部署清单",
    "date": "2025-12-18",
    "category": "技术笔记",
    "tags": [
      "前端",
      "工程化"
    ],
    "excerpt": "从域名、缓存到 GitHub Pages 与自动化流程，把上线前需要确认的小事一次列清楚，然后安心出发。",
    "read": 6,
    "icon": "sword",
    "featured": false,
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
  },
  {
    "id": "lowpoly-style",
    "title": "像素、低多边形与风格化 3D",
    "date": "2025-05-20",
    "category": "设计美学",
    "tags": [
      "设计",
      "图形学"
    ],
    "excerpt": "为什么低多边形的浮空岛比照片级渲染更让人记住？聊聊轮廓、色块与材质在风格化里的分量。",
    "read": 5,
    "icon": "diamond",
    "featured": false,
    "html": "<p>在 3D 越来越逼真的今天，低多边形（Low Poly）反而成了一种常被选择的风格。它并不是技术不够，而是一种主动的取舍。</p>\n<h2 id=\"sec-1\">轮廓优先</h2>\n<p>当细节被删到最少，物体的<strong>外轮廓</strong>就变成了最重要的信息。尖顶的塔、圆滚滚的树冠、歪斜的烟囱——只要剪影足够有辨识度，哪怕没有贴图，观众也能一眼认出来。</p>\n<h2 id=\"sec-2\">色块与光</h2>\n<p>低多边形风格依赖大色块和明确的光影关系：</p>\n<ul>\n<li>同一材质尽量只用一个基色，让明暗由灯光决定；</li>\n<li>用一个偏暖的主光加一个偏冷的天光，画面立刻有了傍晚的空气感；</li>\n<li>把最鲜艳、最亮的颜色留给视觉焦点，比如水晶和窗户。</li>\n</ul>\n<h3 id=\"sec-3\">风格化不是偷懒</h3>\n<p>要在一个圆锥体上表现出「松树」，需要在形状、比例与颜色上做很多次微调。删掉细节之后，每一个保留的细节都会被放大。</p>\n<h2 id=\"sec-4\">结语</h2>\n<p>照片级渲染追求「像真的」，风格化追求「像记忆里的」。后者往往更耐久，也更适合独立开发者一个人完成的小世界。</p>",
    "toc": [
      {
        "id": "sec-1",
        "text": "轮廓优先",
        "level": 2
      },
      {
        "id": "sec-2",
        "text": "色块与光",
        "level": 2
      },
      {
        "id": "sec-3",
        "text": "风格化不是偷懒",
        "level": 3
      },
      {
        "id": "sec-4",
        "text": "结语",
        "level": 2
      }
    ]
  },
  {
    "id": "sao-hud-css",
    "title": "用 CSS 与 Canvas 画出 SAO 风格界面",
    "date": "2024-11-09",
    "category": "技术笔记",
    "tags": [
      "前端",
      "CSS",
      "Shader",
      "建站"
    ],
    "excerpt": "斜切面板、半透明玻璃与细微的悬浮抖动——游戏 HUD 的可读性，往往来自克制的动效与留白。",
    "read": 7,
    "icon": "tag",
    "featured": false,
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
  }
];

export const ARTICLES_BUILD_META = {"builtAt": "2026-12-15 21:57:37", "count": 11};
