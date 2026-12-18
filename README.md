# 刀剑神域 · 艾恩葛朗特 —— 2.5D 个人博客首页

一个可以「走进去」的纯静态博客：首页是一座漂浮在黄昏云海上的 2.5D 起始之镇，六座建筑分别通往博客的各个模块；文章由 Markdown 编写，推送到 GitHub 后自动构建并发布为 GitHub Pages。

- 纯前端、零构建框架：原生 JavaScript + 本地化的 Three.js（无外部 CDN 依赖）
- 游戏化交互：WASD 移动、拖动旋转/滚轮缩放自由视角、点击寻路、按 `E` 与建筑交互、传送动画、SAO 风格 HUD / 小地图 / 主菜单
- 精细场景：程序化真实的针叶林 / 阔叶树 / 樱花树 / 灌木 / 草丛 / 野花 / 睡莲 / 香蒲 / 藤蔓（贴图叶片、实例化 + 顶点着色器风摆）；黑衣剑士为 7 头身精细模型（贴图眼嘴、立体眉、分层发束、剪裁风衣、护肩护腕与手部指节、细分下摆、背负双剑）
- 性能分级：按设备自动选择高 / 低画质（植被密度、泛光、阴影贴图、像素比上限），运行期按帧率自适应升降渲染分辨率；云层合并为单次绘制、阴影约 30Hz 刷新、各刚性部位按材质合批
- 双主题：默认深色（深海蓝底）与浅色（纱幕半透明白底 + 黑字），可在主菜单「系统设置」中切换，选择会自动保存在本机浏览器
- 二级页面：文章、归档、关于、标签、友链，半透明玻璃 + 控制舱曲面屏造型，背景保持实时地图
- 三级页面：文章阅读页（左：文章分类 / 中：Markdown 正文 / 右：自动生成的章节目录 + 阅读进度）
- Markdown 管线：`content/posts/<分类>/*.md` → `python scripts/build_blog.py` → `js/generated/articles.js`（轻量索引）+ `js/generated/articles/<id>.js`（单篇正文，进入阅读页时按需加载）
- GitHub Actions：每次 `git push` 自动构建并发布到 GitHub Pages

---

## 一、目录结构

```text
.
├─ index.html                  # 页面入口（3D 地图 + HUD + 画面覆盖层）
├─ css/style.css               # 全部界面样式
├─ js/
│  ├─ main.js                  # 渲染、操控、交互、路由
│  ├─ config.js                # 建筑与传送门链接配置
│  ├─ pages.js                 # 二级页面 + 三级阅读页渲染与交互
│  ├─ pages-data.js            # 分类 / 标签 / 关于 / 友链等静态数据
│  ├─ generated/articles.js    # 【自动生成】文章索引（元数据，勿手改）
│  ├─ generated/articles/      # 【自动生成】每篇文章正文，阅读时按需加载（勿手改）
│  ├─ character.js / world.js / buildings/ / ...   # 3D 场景与角色
├─ content/posts/              # ★ 你的 Markdown 文章（按分类分文件夹存放）
│  ├─ 技术笔记/*.md
│  ├─ 生活随笔/*.md
│  ├─ 读书观影/*.md
│  └─ 人工智能/*.md
├─ assets/
│  ├─ fonts/                   # 本地字体
│  └─ images/                  # 文章图片等静态资源
├─ scripts/build_blog.py       # Markdown 构建脚本（递归读取各分类文件夹）
├─ requirements.txt            # Python 依赖（Markdown）
├─ .github/workflows/deploy.yml# GitHub Pages 自动发布工作流
├─ vendor/three/               # 本地化的 Three.js
└─ .nojekyll
```

---

## 二、本地预览

需要 Python 3.9+；页面使用了 ES Module，请通过本地服务器访问（不要直接双击 `index.html`）。

```bash
# 1. 安装 Markdown 构建依赖
pip install -r requirements.txt

# 2. 把 content/posts/<分类>/*.md 构建为文章索引 + 单篇正文模块
python scripts/build_blog.py

# 3. 启动静态服务器
python -m http.server 8000
```

浏览器打开 <http://localhost:8000>，点击 **LINK START** 即可进入地图。

---

## 三、写一篇新文章

按文章类别在 `content/posts/` 对应的分类文件夹下新建 `.md` 文件（例如 `content/posts/技术笔记/my-new-post.md`）。分类由**所在文件夹**决定；顶部照常写 Front Matter，下面正常写 Markdown 正文即可。

````markdown
---
title: 我的新文章标题
date: 2026-12-20
category: 技术笔记
tags: [前端, 建站]
excerpt: 一句话摘要（可省略，省略时自动截取正文开头）
icon: book
featured: false
---

## 第一节

正文内容……

### 子小节

- 列表项
- 列表项

```js
console.log('hello, aincrad');
```
````

### Front Matter 字段

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `title` | 是 | 文章标题 |
| `date` | 是 | 发布日期 `YYYY-MM-DD`，决定排序、归档与列表展示 |
| `category` | 否 | 可选，推荐保留：应与所在文件夹一致（`技术笔记` / `生活随笔` / `读书观影` / `人工智能`）；分类以文件夹为准，不一致时构建会给出提示 |
| `tags` | 否 | 行内列表 `[Three.js, 前端]` 或 YAML 多行 `-` 列表 |
| `excerpt` | 否 | 列表页摘要；不填自动截取正文开头约 78 字 |
| `icon` | 否 | 卡片图标：`book` `sword` `clock` `portal` `home` `diamond` `tag` `anvil` `castle` |
| `featured` | 否 | `true` 时在文章列表顶部作为「置顶推荐」展示（全站只取最新的一篇） |
| `read` | 否 | 预计阅读分钟数；不填自动按中文字数估算 |
| `draft` | 否 | `true` 时不构建、不发布 |
| `slug` | 否 | 自定义文章 id（默认取文件名） |

> 构建脚本会递归扫描 `content/posts/` 下的所有 `.md` 文件。若把文章直接放在 `content/posts/` 根目录，则回退使用 Front Matter 里的 `category`（默认「技术笔记」）；若放在分类文件夹里，则始终以文件夹名为准。
>
> 新增**标签**时，请同时到 `js/pages-data.js` 的 `TAG_GROUPS`（决定标签属于哪个分组和颜色）和 `TAG_DESC`（标签简介）中登记，否则该标签只会出现在「全部标签」里，不会归入分组。

### 支持的 Markdown 语法

构建脚本使用 Python-Markdown（`extra` + `sane_lists` 扩展），支持：

- 标题（`#` ~ `######`）：**`##`、`###`、`####` 会自动生成锚点和右侧章节目录**，无需手动维护目录
- 段落、**加粗**、*斜体*、行内代码、分割线
- 无序 / 有序 / 嵌套列表
- 表格、引用块、脚注
- 围栏代码块（```` ```js ```` 等，带语言高亮类名）
- 图片、链接（外部链接自动在新标签页打开；脚注 / 页内锚点只在阅读区内跳转，不会打断路由）

### 图片放在哪里

把图片放进 `assets/images/`，在 Markdown 中直接用相对路径引用：

```markdown
![图片说明](assets/images/my-image.png)
```

仓库已自带 `assets/images/markdown-test-banner.svg` 作为示例。

### 增加 / 删除文章分类

分类由 `content/posts/` 下的**文件夹名**决定，但前端侧边栏和构建脚本各自维护了一份分类清单，因此增删分类时需要同步修改三处：

**新增分类**（以「摄影」为例）：

1. 新建文件夹并放入文章：`content/posts/摄影/*.md`
2. 在 `scripts/build_blog.py` 的 `CATEGORIES` 列表中加入 `"摄影"`（不加会被视为未知分类，文章回退归入「技术笔记」）
3. 在 `js/pages-data.js` 的 `ARTICLE_CATEGORIES` 中新增一项，决定侧边栏名称、英文名、颜色和图标：

   ```js
   { name: '摄影', en: 'PHOTOGRAPHY', color: '#ffd27a', icon: 'diamond' },
   ```

**删除分类**：

1. 删除或移走 `content/posts/<分类名>/` 文件夹
2. 从 `scripts/build_blog.py` 的 `CATEGORIES` 中移除
3. 从 `js/pages-data.js` 的 `ARTICLE_CATEGORIES` 中移除（否则侧边栏会留下一个数量为 0 的空分类）

> 只调整某个分类的展示（英文名、颜色、图标）时，只需修改 `js/pages-data.js`，不必改动文件夹。

### 增加 / 删除文章标签

标签不需要建文件夹，直接写在文章 Front Matter 的 `tags` 字段里即可；标签的计数和列表由前端自动统计，无需手动维护数量。

**新增标签**（以「摄影」为例）：

1. 在文章 Front Matter 中写入：`tags: [摄影, 构图]`
2. 在 `js/pages-data.js` 中登记：
   - 在 `TAG_GROUPS` 的某个分组 `tags` 数组中加入标签名（决定分组与颜色）；若所有分组都未收录，该标签会落入「其他」分组并使用灰色
   - 在 `TAG_DESC` 中补充简介，例如 `'摄影': '光影、构图与快门练习'`
   - 如需全新分组，在 `TAG_GROUPS` 中新增一个包含 `id / name / en / color / icon / tags` 的对象
3. （可选）在 `scripts/build_blog.py` 的 `KNOWN_TAGS` 中登记，可消除构建时「标签未登记」的 warning；不登记也能正常构建

**删除标签**：

- 不再使用时，去掉文章中的标签并重新构建即可，标签会自动从统计中消失
- 需要彻底清理时，同时删除 `js/pages-data.js` 的 `TAG_GROUPS` 中对应标签和 `TAG_DESC` 中的条目

---

## 四、发布到 GitHub Pages（推荐：上传即发布）

> 当前站点仓库为 `Kaguyahi/Kaguyahi.github.io`（用户站点仓库），因此直接发布在根域名 <https://kaguyahi.github.io/>，而不是 `/<仓库名>/` 子路径。

### 推送到 GitHub

```bash
git init
git add .
git commit -m "feat: Aincrad markdown blog"
git branch -M main
git remote add origin https://github.com/<你的用户名>/<你的用户名>.github.io.git
git push -u origin main
```

### 开启 GitHub Pages

打开仓库 **Settings → Pages → Build and deployment**：

- **Source** 选择 **GitHub Actions**（推荐）
- 工作流 `.github/workflows/deploy.yml` 已配置好，无需手动创建

之后每次执行 `git push`（例如新增 / 修改 `content/posts/` 里的 `.md` 文件），GitHub 会自动：

1. 安装 `requirements.txt` 里的 Python 依赖；
2. 运行 `python scripts/build_blog.py`，递归读取 `content/posts/**/*.md`，生成轻量文章索引与按篇拆分的正文模块；
3. 把 `index.html`、`css/`、`js/`、`vendor/`、`assets/` 组装进 `_site/`；
4. 发布到 `https://<你的用户名>.github.io/`（仓库名为 `<你的用户名>.github.io` 时）。

### 备选：不启用 Actions，直接用分支发布

仓库里已经提交了构建产物 `js/generated/articles.js` 与 `js/generated/articles/` 正文模块，因此也可以在 **Settings → Pages** 中选择 **Deploy from a branch → main → /(root)** 直接上线。

这种方式上传新文章后需要先在本地执行 `python scripts/build_blog.py`，再一起提交文章索引与 `js/generated/articles/` 中对应的正文文件。

### 自定义域名（可选）

在 Pages 设置里填写 Custom domain 并按提示配置 DNS 即可；站点内所有路径均为相对路径，部署在根域名、`/<仓库名>/` 子路径或自定义域名下都能正常工作。

---

## 五、站点配置

### 传送门链接：`js/config.js`

```js
export const LINKS = {
  home: '#/',             // 首页 → 返回起始之镇地图
  articles: '#/articles', // 文章 → 卷轴图书馆
  archive: '#/archive',   // 归档 → 时钟塔
  tags: '#/tags',         // 标签 → 锻造工坊
  about: '#/about',       // 关于 → 旅人之家
  links: '#/links',       // 友链 → 传送门
};
```

- `#/...`：站内页面（背景仍是实时地图，不刷新页面）
- `https://...`：改成完整网址即跳转到外部链接
- `''`：留空时交互会提示「传送门尚未配置链接」

### 页面静态内容：`js/pages-data.js`

- `ARTICLE_CATEGORIES`：文章分类（需与 `scripts/build_blog.py` 中的 `CATEGORIES` 保持一致）
- `TAG_GROUPS` / `TAG_DESC`：标签分组与简介
- `ABOUT`：关于页的个人档案、技能、历程、联系方式
- `FRIEND_GROUPS` / `FRIENDS` / `FRIEND_APPLY`：友链数据与申请说明（把 `url: '#'` 换成真实地址后，「访问」按钮即可跳转；可选 `avatar` 字段填写头像图片地址，如 `https://...` 或本地 `assets/images/...`，不填或加载失败时回退为 `glyph` 图标）

### 歌单：`js/playlist-data.js`

- 主菜单「歌单」与 HUD 歌单按钮共用页面内 `<audio>` 播放器：按钮开启时播放 / 从暂停位置继续，关闭时暂停；支持上一首、下一首、点击曲目与点击进度条跳转。
- `PLAYLIST.tracks` 的每一项包含 `title`、`artist`、`duration`（秒）以及音频来源字段（二选一即可）：
  - `url`：自定义音频地址，支持 `https://...` 直链或仓库内相对路径（如 `audio/song.mp3`）；
  - `id`：网易云单曲 `id`，播放时通过 `https://music.163.com/song/media/outer/url?id=<id>.mp3` 实时加载。
- 播放器优先使用 `url`，未提供时按网易云 `id` 加载；自定义外链需允许浏览器直接访问并支持 Range 请求，建议使用 HTTPS。音频文件不在仓库中保存（或自行放入 `audio/` 并控制仓库体积）。
- 更换歌单时修改 `js/playlist-data.js` 中的 `cover` 与 `tracks` 列表即可；面板不再提供原网易云歌单跳转入口与歌单标题栏。
- 环境背景音已移除，仅保留点击、悬停、传送、载入、抵达等交互音效。

### 站内路由

| 地址 | 页面 |
| --- | --- |
| `#/` 或无 hash | 起始之镇地图（首页） |
| `#/articles` | 文章列表（二级页面，无右侧栏：左分类 1/4 + 中内容 1/2） |
| `#/articles/<文章id>` | 文章阅读页（三级页面：左分类 / 中正文 / 右章节目录） |
| `#/archive` | 归档（左年份 / 中时间线 / 右月份目录） |
| `#/tags` | 标签（左分组 + 中标签云与详情） |
| `#/about` | 关于（左档案类别 + 中个人档案） |
| `#/links` | 友链（左分类 + 中友链卡片与申请说明） |

文章 id 默认取文件名（不含 `.md`，与所在分类文件夹无关），所以 `content/posts/技术笔记/markdown-test.md` 的阅读地址是 `#/articles/markdown-test`。支持直接分享 / 刷新该地址（会先经过 LINK START 开场，再打开对应文章）。Art Online」相关名称与设定归原作者与版权方所有。
