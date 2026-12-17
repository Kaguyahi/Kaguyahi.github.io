// AUTO-GENERATED ARTICLE BODY — 由 scripts/build_blog.py 自动生成
// article: owasp-llm-top-10-2026 · build: 2026-12-17 17:52:10
export const ARTICLE_BODY = {
  "id": "owasp-llm-top-10-2026",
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
};
