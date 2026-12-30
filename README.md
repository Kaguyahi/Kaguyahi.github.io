# SAO Blog

以《刀剑神域》系统界面为灵感的个人博客，纯 **HTML + CSS + 原生 ES Module + 本地 Three.js**，无 Node 构建步骤；用 Markdown 写作，由 GitHub Actions 自动转成静态 HTML 并发布到 GitHub Pages。

---

## 博客架构

### 目录结构

```
.
├── index.html              首页（三列统一外壳，也是所有二级页面的 HTML 模板）
├── archive.html            归档页「攻略组记录」（由 index.html 自动生成）
├── bookmarks.html          网站收藏（由 index.html 自动生成；友链在右下角 dock / 弹窗中打开）
├── articles/               由 Markdown 自动生成的文章 HTML（articles/<slug>.html）
├── posts/                  ★ 写作目录，按分类分文件夹存放 .md 原稿
│   ├── tech/               「技术笔记」分类
│   │   ├── hello-sao.md
│   │   ├── three-panorama.md
│   │   └── images/         文章配图（可与 .md 放在同级目录）
│   ├── life/               「生活随记」分类
│   │   └── 2026-review.md
│   └── _drafts/            以下划线开头的文件夹不发布，可放草稿
├── css/style.css           SAO 主题样式（琥珀色 token、窗口、三列网格、文章排版、3D 视图）
├── js/
│   ├── posts-data.js       ★ 自动生成：分类、文章列表、全站字数与 LV 等级（勿手改）
│   ├── data.js             手动维护：友链 friends、收藏 bookmarks、关于我 ABOUT、歌单 playlistConfig
│   ├── utils.js            公共工具函数（HTML 转义、数值夹紧、WebGL 检测、北京时间等）
│   ├── app.js              全站启动：分类筛选、标签球、HP 条、滚轮转发
│   ├── nav.js              软导航：只替换中间列，左右两列不重建
│   ├── article-view.js     文章底部「上一篇 / 下一篇」与右侧「本文目录」
│   ├── profile.js          左列人物卡与 10 个插槽按钮
│   ├── hpbar.js            3D 左上角 HP 状态条（经验值来自 posts-data.js）
│   ├── tagsphere.js        右列标签球（拖拽、点击筛选、搜索聚焦）
│   ├── player.js           歌单播放器
│   ├── sound.js            菜单点击 / 返回音效
│   ├── page-content.js     友链 / 收藏卡片渲染
│   ├── vr.js               2D / 3D 切换与视角控制
│   ├── pano.js             Three.js 360° 全景天空（按时段切换）
│   ├── rail.js             文章页右侧自定义滑轨
│   └── linkstart.js        Link Start 开场 / 3D 切换隧道动画（按需动态加载）
├── scripts/build_posts.py  ★ 构建脚本：MD → 文章 HTML、子页面模板生成、图片处理、字数经验统计、dist 打包
├── blog.config.yml         全局配置：站点名 / 域名、分类映射、经验规则、阅读速度
├── requirements.txt        构建脚本的 Python 依赖（Markdown、PyYAML、Pillow、fonttools、brotli）
├── .github/workflows/
│   └── publish-posts.yml   GitHub Actions：push 后自动构建并发布到 Pages
├── assets/                 字体、立绘、音效、全景图、HP 条素材、文章配图
├── vendor/                 本地 Three.js 共享精简版（three.min.js，全景与隧道共用的单份打包）
└── .nojekyll               禁止 GitHub Pages 运行 Jekyll
```

### 页面与交互

- **关于我 / 友链 / 歌单**：点击右下角 dock 的对应圆形按钮，弹出个人档案、友链或歌单播放器弹窗（点击遮罩或按 Esc 关闭）；个人档案内容来自 `js/data.js` 的 `ABOUT`。
- **统一三列外壳**：所有页面（首页、文章页、归档、收藏）共享同一套左列（Kaguya 人物卡 + 文章分类卡）、右列（文章标签球卡片）。`archive.html` 与 `bookmarks.html` 由构建脚本按 `index.html` 模板自动生成，只需手维护 `index.html`。
- **软导航**：站内跳转由 `js/nav.js` 通过 `history.pushState` 完成，只替换中间列内容，左右两列 DOM 与 3D 视角均不重建；浏览器前进 / 后退正常工作。
- **文章阅读页**：右列显示「本文目录」（随正文滚动高亮、点击跳转章节），底部有「← 返回首页」及同分类「上一篇 / 下一篇」。
- **视图模式**：右上角 `2D | 3D` 切换；3D 模式为 360° 全景天空，左上角显示 HP 条与经验 / `LV` 等级，右下角圆形按钮可回正视角。
- **音效**：按钮点击与返回播放本地音效；无明暗主题切换，全站固定白天浅色主题。

### 自动发布链路

```
posts/<分类>/*.md
        │  git push 到 main / master
        ▼
GitHub Actions (.github/workflows/publish-posts.yml)
        │  运行 python3 scripts/build_posts.py --dist
        ├─► articles/<slug>.html（复用 index.html 三列外壳）
        ├─► 正文图片直接引用 posts/ 下原图路径，.md 互链转 .html
        ├─► js/posts-data.js（文章列表、分类、标签、总字数、curExp / LV）
        ├─► 刷新 ?v= 缓存版本号、可选生成 feed.xml / sitemap.xml / robots.txt
        └─► 打包干净 dist/（不含 posts/ 原稿与草稿）→ deploy-pages 上线
```

- **字数与等级**：构建时统计所有已发布文章正文的非空白字符数（包含中英文、数字，不计空格换行；1 字 = 1 经验），写入 `js/posts-data.js`。每 `10000` 经验升 1 级，从 `LV: 1` 开始（可在 `blog.config.yml` 修改 `exp.per_level`）。前端 HP 条直接读取预统计值，打开网页立即显示，无需逐篇请求 HTML。
- **草稿保护**：`draft: true` 或 `posts/_drafts/` 下的文章不发布、不计经验；部署时只上传 `dist/`，公网无法下载 `.md` 原稿。
- **子路径兼容**：生成页使用 `<base>` 指向站点根，支持 `https://用户名.github.io/` 与 `https://用户名.github.io/仓库名/` 两种地址。

---

## 使用说明

> **标签无需手工维护**：右列标签球、标签搜索与标签筛选都直接读取 `js/posts-data.js` 中每篇文章的 `tags`。只要在 Markdown 的 Front Matter 里增删 `tags`，push 后 workflow 会自动识别变化、重建文章页与标签球，并在 Actions Summary 的「本次变更」里列出新增/移除的标签。

### 如何增加文章

1. 在对应分类文件夹下新建 `.md` 文件，例如 `posts/tech/my-first-post.md`。
   **文件名即网址**：`my-first-post.md` → `articles/my-first-post.html`。
2. 按下方「文章格式」写好 Front Matter 与正文；图片可放在 `.md` 同目录或 `images/` 子目录，用相对路径引用（如 `![说明](./images/demo.png)`），构建时会直接引用原图路径（部署时复制进 `dist/`，不再生成 `assets/posts/` 副本）。
   - 文件名会作为网址 slug（`my-new-post.md` → `articles/my-new-post.html`）；文件名冲突时可用 Front Matter 的 `slug` 覆盖。
   - 不想发布某篇草稿：在文章头部写 `draft: true`，或把文件放进 `posts/_drafts/`。草稿推送到 GitHub 备份也不会出现在网页上。
   - 分类文件夹名就是分类 id，可在 `blog.config.yml` 的 `categories` 中配置中文名与排序；也可以直接在 `posts/` 下新建文件夹作为新分类。
3. 本地预览：

```bash
python3 -m pip install -r requirements.txt   # 首次安装依赖
python3 scripts/build_posts.py               # 生成 HTML 与经验数据
python3 -m http.server 4180                  # 打开 http://127.0.0.1:4180/
```

只校验不写文件：`python3 scripts/build_posts.py --check`（检查 Front Matter、重复 slug、图片是否存在）。

### 如何删除文章

直接删除 `posts/<分类>/` 下对应的 `.md` 文件，然后 `git add -A && git commit && git push` 即可。workflow 会自动：

- 删除 `articles/<slug>.html`（只清理脚本生成过的页面，不会误删手写 HTML）；
- 从首页列表、分类计数、标签球、HP 经验总字数与 LV 等级、RSS / sitemap 中同步移除；
- 若其他文章里有指向它的 `.md` 链接，会在 Actions 日志中给出 `[WARN]` 提示。

**临时下架而非永久删除**：把 Front Matter 的 `draft` 改为 `true`，或把 `.md` 移入 `posts/_drafts/`，效果同上但保留原稿。

### 如何增加分类

两种方式任选：

- **直接建文件夹**：在 `posts/` 下新建一个文件夹，如 `posts/anime/`，把 `.md` 放进去即可。未声明的分类会直接用文件夹名作为显示名，并在 Actions 运行日志里给出一条提示。
- **配置中文名与顺序（推荐）**：在 `blog.config.yml` 的 `categories` 下加一行映射，例如：

```yaml
categories:
  tech:
    name: 技术笔记
    order: 1
  life:
    name: 生活随记
    order: 2
  anime:
    name: 动画随笔
    order: 3
```

`name` 是左列「文章分类」卡片和文章元信息里显示的文字，`order` 控制分类卡片顺序（数字越小越靠前）。修改后 push 即生效。

### 如何删除 / 改名分类

- **删除分类**：把 `posts/<分类>/` 文件夹和里面的 `.md` 一起删掉（或移入 `posts/_drafts/`），同时从 `blog.config.yml` 的 `categories` 中移除对应条目，再 push。该分类下文章生成的 HTML、配图、首页分类卡片、分类计数及标签球都会同步清理；若 `blog.config.yml` 里仍留着已空分类，左列会继续显示这个 0 篇的分类卡片。
- **分类改名**：只改 `blog.config.yml` 中该分类的 `name`（例如 `技术笔记` → `技术随记`），文件夹名保持不变即可；push 后首页分类卡、文章元信息里的分类标签会一起更新，文章链接不受影响。若连文件夹名也改了，需同步改 `categories` 的 key，并记得更新其他文章里指向该文件夹的相对 `.md` 链接；旧 slug 的 HTML 会被自动清理（若你希望网址不变，可在 Front Matter 里用 `slug` 固定原文件名）。

### 如何增删标签

不需要改任何代码或数据文件，只需编辑文章 Front Matter 的 `tags`：

```yaml
tags: [SAO, 设计, 随笔]   # 增加或删掉某个标签，保存后 push
```

push 后 workflow 自动完成：
1. 重新统计全部已发布文章的标签集合，更新 `js/posts-data.js` 与 `?v=` 缓存版本号；
2. 右列标签球自动出现新标签 / 移除无人再用的旧标签，标签搜索（`findTag`）、点击筛选（`?tag=`）、文章页的标签 chips、RSS `<category>` 全部同步；
3. 在 Actions 运行页面的 Summary 中列出「文章标签调整」「新增标签（已同步标签球）」「移除标签（已从标签球移除）」。

> 只有某标签在所有已发布文章中都不再出现时，它才会从标签球中消失；把文章设为 `draft: true` 或删除文章，同样会自动回收其独占标签。

### 文章格式

Markdown 文件顶部用两行 `---` 包住 Front Matter：

```markdown
---
title: 我的第一篇文章
date: 2026-12-27
tags: [SAO, 学习]
cover: assets/covers/your-cover.webp
summary: 一句话摘要，不写会自动截取正文开头
draft: false
---

正文从这里开始，使用标准 Markdown 语法。

## 第一个小标题

`##` 和 `###` 会自动生成右侧「本文目录」并支持点击跳转。

![图片说明](./images/demo.png)

[链接到另一篇文章](../life/2026-review.md)
```

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `title` | 否 | 文章标题；不写则取正文第一个 `# 一级标题`，再没有则用文件名 |
| `date` | 否 | 发布日期 `YYYY-MM-DD`；不写则用当天日期；首页按日期从新到旧排序 |
| `tags` | 否 | 标签列表 `[标签1, 标签2]`，自动进入右侧标签球 |
| `summary` | 否 | 一句话摘要，显示在首页文章卡与阅读页顶部；不写自动截取正文开头 |
| `cover` | 否 | 文章封面图（首页文章列表左侧 2:1 缩略图 + 阅读页顶部原图）；写 `assets/covers/xxx.webp` 或直接写文件名（默认在 `assets/covers/` 下查找） |
| `draft` | 否 | `true` 则不发布（不上首页、不计经验、不传公网） |
| `slug` | 否 | 自定义网址文件名（默认取文件主名；仅限英文、数字、`-`、`_`，全站不能重复），用于避免不同分类下同名文件冲突 |
| `author` | 否 | 作者名，默认取 `blog.config.yml` 的 `site.author` |
| `category` | 否 | 手动覆盖分类显示名（仍归属所在文件夹的分类） |

支持的 Markdown 语法：标题、加粗 / 斜体、列表与任务列表（`- [ ]` / `- [x]`）、引用、行内代码与围栏代码块、表格、图片、链接。文章之间用相对路径链接 `.md` 文件即可，构建时会自动转成 `.html` 链接；外部 `http(s)` 链接会自动以新标签页打开。

### 其他可配置项

- **`blog.config.yml` → `site.url`**：填写站点真实地址（如 `https://kaguya.github.io/sao-blog`）后，会自动生成 `sitemap.xml`、`feed.xml`（RSS）与 `robots.txt`。
- **`js/data.js`**：手动维护友链 `friends`、网站收藏 `bookmarks`、歌单 `playlistConfig`，构建脚本不会覆盖。
- **文章封面**：把封面图放进 `assets/covers/`（支持 png / jpg / jpeg / webp），在文章 Front Matter 里写 `cover: assets/covers/xxx.webp`。构建时会自动为 `assets/covers/` 下所有图片生成 2:1、30KB 以下的 WebP 缩略图到 `assets/covers/thumbs/`：首页文章列表使用缩略图，阅读页顶部使用原图。
- **字体子集化**：全量字体备份在 `assets/fonts/full/`（仅存档，CSS 不引用、不上传到 Pages）；网页实际加载的是 `assets/fonts/ChillRoundF-{Regular,Bold}.woff2` 子集。每次构建会自动扫描全站页面、脚本、配置与 Markdown 的用字（外加可打印 ASCII 与常用符号），字符集变化时才重新生成子集，并自动给 CSS 里的字体地址追加内容哈希 `?v=`；想单独手动执行可运行 `python3 scripts/subset_fonts.py`（`--check` 只检查、`--force` 强制重生成）。生成物均已加入 `.gitignore`，仅构建时进入 `dist/`，不提交仓库。
- **`js/profile.js`**：修改 `PROFILE` 可更换人物名与立绘（`assets/profile/kaguya.webp`）；`PROFILE_SLOTS` 配置两侧 10 个插槽按钮，支持 `href` 站内/站外跳转，设 `empty: true` 则为空置占位。
- **GitHub Pages 首次设置**：仓库 **Settings → Pages → Build and deployment → Source** 选择 **`GitHub Actions`**（不要选 `Deploy from a branch`，否则 Actions 生成的新页面不会上线）。构建产物只在 Actions 中生成并部署，不会提交回仓库。

---

## 推送命令

日常写完文章后，在本地项目目录执行：

```bash
git add posts/
git commit -m "新文章：我的第一篇文章"
git push
```

如果同时改了分类配置、样式或脚本，把对应文件一起加入即可：

```bash
git add posts/ blog.config.yml js/data.js css/style.css
git commit -m "新增分类并更新文章"
git push
```

推送到 `main`（或 `master`）后，GitHub Actions 会自动构建并发布；可在仓库 **Actions** 页面查看构建日志，运行摘要（Summary）里会列出本次收录文章、总字数、`curExp / 10000` 与当前 `LV` 等级。
