---
title: 测试文章：从 Markdown 到艾恩葛朗特
date: 2026-12-15
category: 技术笔记
tags: [Markdown, 建站, 指南]
excerpt: 这是一篇用于验收三级阅读页的测试文章：标题、代码块、表格、引用、图片与右侧章节目录都在这里，顺便看看 Markdown 是如何自动变成网页的。
icon: book
featured: true
---

> 欢迎来到三级阅读页。这是一篇用于验收 Markdown 渲染效果的测试文章：从标题层级、代码块、表格、引用到图片与章节目录，都可以在这里看到实际效果。

## 这篇文章能测试什么

三级阅读页仍然是三列悬浮曲面屏：

- **左侧**：文章分类，与二级文章列表页完全一致，点击任意分类即可回到对应列表。
- **中间**：Markdown 渲染后的正文内容，支持标题、段落、列表、表格、代码块、引用与图片。
- **右侧**：根据正文 `h2 / h3 / h4` 自动生成的章节目录，滚动时会自动高亮当前章节。

### 为什么用 Markdown 写作

Markdown 让写作回到内容本身。你只需要在 `content/posts/` 里新增一个 `.md` 文件，推送到 GitHub，剩下的交给自动构建脚本。

![艾恩葛朗特测试横幅](assets/images/markdown-test-banner.svg)

*图：测试文章横幅（放在 `assets/images/` 下，Markdown 中直接用相对路径引用）。*

## Front Matter 速查

每篇文章顶部用 `---` 包裹一段元信息：

| 字段 | 是否必填 | 说明 |
| --- | --- | --- |
| `title` | 是 | 文章标题 |
| `date` | 是 | 发布日期，格式 `YYYY-MM-DD`，用于排序与归档 |
| `category` | 是 | 分类：技术笔记 / 生活随笔 / 游戏手记 / 读书观影 / 设计美学 |
| `tags` | 否 | 标签列表，例如 `[Markdown, 建站]` |
| `excerpt` | 否 | 列表页摘要，不填会自动截取正文开头 |
| `featured` | 否 | 设为 `true` 时在文章列表顶部作为推荐展示 |
| `draft` | 否 | 设为 `true` 时不发布 |

## 代码块与行内代码

正文里的行内代码会渲染成 `code` 标签，例如 `python scripts/build_blog.py`。

```js
// 在 content/posts 中新增 .md 文件后，推送到 main 分支
// GitHub Actions 会自动构建并发布到 GitHub Pages
export function greet(name) {
  return `欢迎回到起始之镇，${name}！`;
}
```

```python
# 本地预览：安装依赖 → 构建文章 → 启动静态服务器
# pip install -r requirements.txt
# python scripts/build_blog.py
# python -m http.server 8000
```

## 列表与强调

### 无序列表

- 支持 **加粗** 与 *斜体* 等常见强调
- 支持嵌套列表：
  - 第一层：写 Markdown
  - 第二层：推送到 GitHub
- 支持脚注[^1]

### 有序列表

1. 打开 `content/posts/` 目录
2. 新建一个 `.md` 文件并写好 Front Matter
3. 运行构建脚本或直接推送到 GitHub
4. 打开二级 / 三级页面查看效果

## 引用与提示

> 好的工具应该在背后默默工作，让写作只关乎表达。
>
> 这篇测试文章本身也是用 Markdown 写成的，你正在看到的就是它构建后的样子。

## 常见问题

### 图片放在哪里

把图片放到 `assets/images/`，在 Markdown 里写 `assets/images/xxx.png` 即可。

### 章节目录怎么来的

构建脚本会自动扫描正文中的 `##`、`###`、`####` 标题，生成锚点与右侧章节目录，无需手动维护。

### 怎么回到文章列表

点击左栏的任意分类，或正文上方的「返回文章列表」，也可以直接按 `ESC` 返回城镇地图。

## 小结

如果这篇测试文章在阅读页里显示正常，那么「Markdown 写作 → 自动构建 → 静态发布」的流程就已经打通了。接下来只需要把 `content/posts/` 里的示例文章替换成你自己的内容。

[^1]: 这是脚注示例：脚注链接会在阅读页内部平滑跳转，不会打断页面路由。
