#!/usr/bin/env python3
"""
SAO Blog · Markdown 构建脚本（GitHub Actions 与本地通用）

用法：
    python3 scripts/build_posts.py            # 正常构建
    python3 scripts/build_posts.py --check    # 只校验源文件与草稿/图片路径，不写入文件

功能：
1. 扫描 posts/<类别文件夹>/*.md（忽略以 _ 或 . 开头的目录/文件，及 draft: true 的文章）
2. 将 Markdown 转成带 SAO 外壳的文章 HTML（articles/<slug>.html），并从 index.html 模板生成归档与收藏子页面
3. 复制本地图片到 assets/posts/<slug>/ 并重写引用路径；把 .md 互链自动转为 .html 链接
4. 统计全部已发布文章正文的非空白字符数，计算总经验与 LV 等级，写入 js/posts-data.js
5. 自动清理已删除/改为草稿的文章 HTML；可选生成 RSS (feed.xml) 与 sitemap.xml
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import html
import io
import json
import math
import os
import re
import shutil
import sys
import urllib.parse
from dataclasses import dataclass, field
from pathlib import Path

try:
    import markdown
    import yaml
except ImportError as exc:
    print("缺少依赖，请先运行: python3 -m pip install -r requirements.txt", file=sys.stderr)
    raise SystemExit(2) from exc

ROOT = Path(__file__).resolve().parent.parent
GENERATED_MARK = "<!-- generated-by: scripts/build_posts.py -->"
SCRIPT_DIR = str(Path(__file__).resolve().parent)
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)


# --------------------------------------------------------------------------- #
# 数据结构
# --------------------------------------------------------------------------- #
@dataclass
class Post:
    source: Path
    rel_source: str
    category_id: str
    category_name: str
    category_order: float
    slug: str
    title: str
    date: str
    author: str
    tags: list[str]
    summary: str
    draft: bool
    body_md: str
    href: str
    cover: str = ""
    cover_thumb: str = ""
    html_body: str = ""
    words: int = 0
    read: str = "1 分钟"
    meta_read: str = ""


@dataclass
class BuildContext:
    cfg: dict
    posts: list[Post] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    infos: list[str] = field(default_factory=list)

    def warn(self, msg: str) -> None:
        self.warnings.append(msg)
        print(f"[WARN] {msg}", file=sys.stderr)


# --------------------------------------------------------------------------- #
# Front Matter 解析
# --------------------------------------------------------------------------- #
FM_RE = re.compile(r"\A---[ \t]*\r?\n(.*?)\r?\n---[ \t]*(?:\r?\n|\Z)(.*)\Z", re.S)


def split_front_matter(text: str) -> tuple[dict, str]:
    m = FM_RE.match(text.replace("\r\n", "\n"))
    if not m:
        return {}, text
    raw_meta, body = m.group(1), m.group(2)
    meta = yaml.safe_load(raw_meta)
    if meta is None:
        meta = {}
    if not isinstance(meta, dict):
        raise ValueError("Front Matter 必须是 key: value 的键值对格式")
    return meta, body


def as_bool(val, default: bool = False) -> bool:
    if val is None:
        return default
    if isinstance(val, bool):
        return val
    return str(val).strip().lower() in ("1", "true", "yes", "on", "是")


def as_date_str(val) -> str:
    if val is None or val == "":
        return dt.date.today().isoformat()
    if isinstance(val, (dt.datetime, dt.date)):
        return val.strftime("%Y-%m-%d")
    s = str(val).strip()
    # 兼容 2026/01/02 写法
    s2 = s.replace("/", "-")
    try:
        return dt.date.fromisoformat(s2[:10]).isoformat()
    except ValueError as exc:
        raise ValueError(f"date 格式不正确: {s!r}（应为 YYYY-MM-DD）") from exc


def as_tags(val) -> list[str]:
    if val is None or val == "":
        return []
    if isinstance(val, str):
        parts = re.split(r"[,，]", val)
    elif isinstance(val, list):
        parts = [str(v) for v in val]
    else:
        parts = [str(val)]
    out: list[str] = []
    for p in parts:
        t = p.strip()
        if t and t not in out:
            out.append(t)
    return out


def html_to_plain_text(text: str, *, drop_pre: bool, drop_comments: bool = False, drop_heading_num: bool = False) -> str:
    """移除 HTML 标签并反转义，供摘要提取与字数统计共用。"""
    if drop_comments:
        text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    if drop_heading_num:
        # 忽略自动生成的标题序号（1 / 1.1 / 1.1.1），不计入全站经验字数
        text = re.sub(r'<span class="heading-num">[^<]*</span>', "", text)
    blocks = r"script|style|pre" if drop_pre else r"script|style"
    text = re.sub(rf"<({blocks})\b[^>]*>.*?</\1>", " " if drop_pre else "", text, flags=re.S | re.I)
    return html.unescape(re.sub(r"<[^>]+>", "", text))


def plain_text_from_html(fragment_html: str) -> str:
    txt = html_to_plain_text(fragment_html, drop_pre=True)
    return re.sub(r"\s+", " ", txt).strip()


def count_nonspace_chars(body_html: str) -> int:
    r"""与前端 [...text.replace(/\s+/g, '')].length 口径一致（含代码块文本，忽略空白）。"""
    txt = html_to_plain_text(body_html, drop_pre=False, drop_comments=True, drop_heading_num=True)
    return len(re.sub(r"\s+", "", txt))


# --------------------------------------------------------------------------- #
# Markdown 预处理与渲染
# --------------------------------------------------------------------------- #
def slugify_heading(text: str, sep: str = "-") -> str:
    """生成可读且唯一的标题 id（保留中文、字母、数字）。"""
    s = html.unescape(re.sub(r"<[^>]+>", "", text)).strip().lower()
    s = re.sub(r"[^\w一-鿿]+", sep, s, flags=re.UNICODE).strip(sep)
    return s or "section"


MD_LINK_RE = re.compile(r"(?<!\!)\[([^\]]*)\]\(\s*(<[^>]+>|[^)\s]+)(?:\s+\"[^\"]*\")?\s*\)")


def rewrite_md_links(md_text: str, post: Post, by_source: dict[Path, Post], ctx: BuildContext) -> str:
    """把指向本地 .md 的相对链接转换为生成的网页地址（站内根路径相对地址）。"""

    def repl(m: re.Match) -> str:
        label, raw_target = m.group(1), m.group(2).strip("<>")
        target_no_frag, _, frag = raw_target.partition("#")
        decoded = urllib.parse.unquote(target_no_frag)
        target_path = (post.source.parent / decoded).resolve()
        target_post = by_source.get(target_path)
        if target_post is None:
            if decoded.lower().endswith(".md") and not raw_target.startswith(("http://", "https://")):
                ctx.warn(f"{post.rel_source}: 链接指向的 Markdown 不存在：{raw_target}")
            return m.group(0)
        if target_post.draft:
            ctx.warn(f"{post.rel_source}: 链接 [{label}] 指向草稿文章 {target_post.rel_source}（草稿不会发布，链接将不会生效）")
            return m.group(0)
        href = target_post.href + (f"#{urllib.parse.quote(slugify_heading(frag))}" if frag else "")
        return f"[{label}]({href})"

    return MD_LINK_RE.sub(repl, md_text)


def copy_local_images(html_str: str, post: Post, ctx: BuildContext, cfg: dict, dry_run: bool = False) -> str:
    """把正文里的本地图片复制到 assets/posts/<slug>/，并把 src 改为基于站点根的路径。"""
    assets_root_rel = cfg.get("posts", {}).get("assets_dir", "assets/posts")
    dest_dir = ROOT / assets_root_rel / post.slug
    used_names: set[str] = set()

    def repl(m: re.Match) -> str:
        before_attrs, src_raw, after_attrs = m.group(1), m.group(2), m.group(3)
        src = html.unescape(src_raw.strip())
        if src.startswith(("http://", "https://", "data:", "//")):
            return m.group(0)

        rel_part = urllib.parse.unquote(src.split("#")[0].split("?")[0])
        # 兼容以 / 开头的写法：视为相对于项目根目录
        if rel_part.startswith("/"):
            src_file = (ROOT / rel_part.lstrip("/")).resolve()
        else:
            src_file = (post.source.parent / rel_part).resolve()

        if not src_file.is_file():
            ctx.warn(f"{post.rel_source}: 图片文件不存在：{src}（解析为 {src_file}）")
            return m.group(0)

        base_name = src_file.name
        stem, ext = os.path.splitext(base_name)
        candidate = base_name
        n = 2
        while candidate.lower() in used_names and (dest_dir / candidate).resolve() != src_file:
            # 同名但来源不同文件时自动加序号
            if (dest_dir / candidate).is_file() and (dest_dir / candidate).read_bytes() == src_file.read_bytes():
                break
            candidate = f"{stem}-{n}{ext}"
            n += 1
        used_names.add(candidate.lower())

        dest_file = dest_dir / candidate
        if not dry_run:
            dest_file.parent.mkdir(parents=True, exist_ok=True)
            if not dest_file.exists() or dest_file.read_bytes() != src_file.read_bytes():
                shutil.copy2(src_file, dest_file)

        # 站内根相对路径（配合 <base href="站点根/"> 在 articles/ 与首页软导航下都正确）
        web_src = f"{assets_root_rel}/{urllib.parse.quote(post.slug)}/{urllib.parse.quote(candidate)}"
        return f"<img{before_attrs}src=\"{web_src}\"{after_attrs}"

    out = re.sub(r"<img([^>]*?)\ssrc=\"([^\"]+)\"([^>]*?)\/?>", repl, html_str)

    # 为本地或远程正文图片加上「新标签打开原图」链接（nav.js 对 target=_blank 不拦截，不会影响软导航）
    def wrap_img(img_m: re.Match) -> str:
        tag = img_m.group(0)
        src_m = re.search(r'src="([^"]+)"', tag)
        alt_m = re.search(r'alt="([^"]*)"', tag)
        if not src_m:
            return tag
        src = src_m.group(1)
        alt = alt_m.group(1) if alt_m else ""
        alt_attr = f' title="{html.escape(alt, quote=True)}"' if alt else ""
        return f'<a class="article-img-link" href="{src}" target="_blank" rel="noopener noreferrer"{alt_attr}>{tag}</a>'

    out = re.sub(r"<img\b[^>]*?>", wrap_img, out)

    # 外链自动新窗口打开（站内 .html 链接不加 target，继续走软导航）
    def ext_link(m: re.Match) -> str:
        pre, url, post_attrs = m.group(1), m.group(2), m.group(3)
        if not url.startswith(("http://", "https://")):
            return m.group(0)
        if "target=" in post_attrs or "target=" in pre:
            return m.group(0)
        return f'{pre}href="{url}"{post_attrs} target="_blank" rel="noopener noreferrer"'

    out = re.sub(r"(<a\s+[^>]*?)href=\"([^\"]+)\"([^>]*?)>", ext_link, out)
    return out


def render_markdown(post: Post, by_source: dict[Path, Post], ctx: BuildContext, cfg: dict, dry_run: bool = False) -> str:
    md_body = post.body_md

    # 如果正文以一级标题开头且 front-matter 没写 title，则由一级标题充当文章标题并移除该行避免与窗口标题重复
    m_h1 = re.match(r"\A\s*#\s+([^\n#]+)\s*(?:\n+|\Z)", md_body)
    if m_h1:
        md_body = md_body[m_h1.end():]

    md_body = rewrite_md_links(md_body, post, by_source, ctx)

    md = markdown.Markdown(
        extensions=["fenced_code", "tables", "toc", "sane_lists", "attr_list", "md_in_html"],
        extension_configs={
            "toc": {
                "toc_depth": "2-3",
                "slugify": lambda value, sep: slugify_heading(value, sep),
            }
        },
        output_format="html5",
    )
    body_html = md.convert(md_body)

    # 简单的任务列表样式支持：- [ ] / - [x]
    body_html = re.sub(
        r"<li>\[ \]\s*",
        '<li class="task-item"><span class="task-box" aria-hidden="true"></span> ',
        body_html,
    )
    body_html = re.sub(
        r"<li>\[[xX]\]\s*",
        '<li class="task-item done"><span class="task-box checked" aria-hidden="true"></span> ',
        body_html,
    )

    # 懒加载图片（首屏外的图片滚动到再加载）与 alt 补全
    body_html = re.sub(
        r"<img(?![^>]*\bloading=)([^>]*)>",
        r'<img loading="lazy" decoding="async"\1>',
        body_html,
    )

    body_html = copy_local_images(body_html, post, ctx, cfg, dry_run=dry_run)
    body_html = add_heading_numbers(body_html)
    return body_html


def add_heading_numbers(body_html: str) -> str:
    """给正文 h2/h3/h4 自动加层级序号（1 / 1.1 / 1.1.1），保留原 id 供目录锚点使用。

    编号包裹在 <span class="heading-num"> 中，不计入全站经验字数统计（count_nonspace_chars 会忽略它）。
    """
    counters = [0, 0, 0]  # h2, h3, h4 各自计数器
    heading_re = re.compile(r"<(h[234])(\b[^>]*)>(.*?)</\1>", re.S)

    def repl(m: re.Match) -> str:
        tag, attrs, inner = m.group(1), m.group(2), m.group(3)
        idx = int(tag[1]) - 2  # h2->0, h3->1, h4->2
        counters[idx] += 1
        # 进入下级标题时重置更深层级
        for j in range(idx + 1, len(counters)):
            counters[j] = 0
        num = ".".join(str(counters[k]) for k in range(idx + 1))
        # 去掉标题里手动写的中文序号（一、二、）或阿拉伯序号（1. / 1.1 / 1、），统一由自动编号生成
        cleaned = re.sub(
            r"^\s*(?:[一二三四五六七八九十百]+[、.．]\s*|\d+(?:\.\d+)+[\.、]?\s*|\d+[\.、]\s+)",
            "",
            inner,
            count=1,
        ).lstrip()
        return f'<{tag}{attrs}><span class="heading-num">{num}</span>\u00a0{cleaned}</{tag}>'

    return heading_re.sub(repl, body_html)


# --------------------------------------------------------------------------- #
# 扫描文章
# --------------------------------------------------------------------------- #
def resolve_cover(raw: str, post: Post, ctx: BuildContext, cfg: dict, dry_run: bool = False) -> str:
    """把 Front Matter 的 cover 解析成站点根相对路径。

    支持：
    - 外链 http(s)://... 直接使用
    - assets/covers/xxx.webp（站点根相对）
    - covers/xxx.webp 或直接写文件名 xxx.webp（默认在 assets/covers/ 下查找）
    - 相对当前 .md 文件的路径（站外图片会复制到 assets/posts/<slug>/）
    """
    raw = (raw or "").strip()
    if not raw:
        return ""
    if raw.startswith(("http://", "https://", "data:", "//")):
        return raw

    rel_part = urllib.parse.unquote(raw.split("#")[0].split("?")[0])
    candidates: list[Path] = []
    if rel_part.startswith("/"):
        candidates.append((ROOT / rel_part.lstrip("/")).resolve())
    else:
        candidates.append((post.source.parent / rel_part).resolve())
        candidates.append((ROOT / rel_part).resolve())
        if not rel_part.startswith("assets/"):
            candidates.append((ROOT / "assets" / "covers" / rel_part).resolve())

    src_file = next((c for c in candidates if c.is_file()), None)
    if src_file is None:
        ctx.warn(f"{post.rel_source}: 封面图片不存在：{raw}")
        return ""

    try:
        rel_to_root = src_file.relative_to(ROOT.resolve())
    except ValueError:
        rel_to_root = None
    if rel_to_root is not None:
        # 已在项目内（如 assets/covers/xxx.webp），直接使用站点根相对路径
        return rel_to_root.as_posix()

    # 项目外的图片：复制到 assets/posts/<slug>/ 再引用
    assets_root_rel = cfg.get("posts", {}).get("assets_dir", "assets/posts")
    dest_dir = ROOT / assets_root_rel / post.slug
    dest_file = dest_dir / src_file.name
    if not dry_run:
        dest_dir.mkdir(parents=True, exist_ok=True)
        if not dest_file.exists() or dest_file.read_bytes() != src_file.read_bytes():
            shutil.copy2(src_file, dest_file)
    return f"{assets_root_rel}/{urllib.parse.quote(post.slug)}/{urllib.parse.quote(src_file.name)}"


COVER_DIR_REL = "assets/covers"
COVER_THUMB_DIR_REL = "assets/covers/thumbs"
COVER_THUMB_WIDTH = 600
COVER_THUMB_MAX_BYTES = 30 * 1024
COVER_EXTS = {".png", ".jpg", ".jpeg", ".webp"}


def ensure_cover_thumbnails(dry_run: bool, ctx: BuildContext) -> None:
    """把 assets/covers/ 下的封面原图（png/jpg/jpeg/webp）统一生成 2:1、30KB 以下的 WebP 缩略图。

    缩略图输出到 assets/covers/thumbs/<文件名>.webp；文章列表使用缩略图，正文封面仍用原图。
    已是最新（缩略图比原图新）时跳过，重复构建幂等。
    """
    try:
        from PIL import Image
    except ImportError:
        ctx.warn("未安装 Pillow，已跳过封面缩略图生成（pip install -r requirements.txt）")
        return

    src_dir = ROOT / COVER_DIR_REL
    if not src_dir.is_dir():
        return
    thumb_dir = ROOT / COVER_THUMB_DIR_REL
    if not dry_run:
        thumb_dir.mkdir(parents=True, exist_ok=True)

    sources = [p for p in sorted(src_dir.iterdir()) if p.is_file() and p.suffix.lower() in COVER_EXTS]
    expected: set[str] = set()
    for src in sources:
        thumb = thumb_dir / f"{src.stem}.webp"
        expected.add(thumb.name)
        if not dry_run and thumb.exists() and thumb.stat().st_mtime >= src.stat().st_mtime:
            continue
        try:
            im = Image.open(src)
            im = im.convert("RGB")
        except Exception as exc:
            ctx.warn(f"封面读取失败，已跳过：{src.name}（{exc}）")
            continue

        w, h = im.size
        if w <= 0 or h <= 0:
            continue
        target = 2.0
        if w / h > target:
            nw = int(h * target)
            x = (w - nw) // 2
            im = im.crop((x, 0, x + nw, h))
        else:
            nh = int(w / target)
            y = (h - nh) // 2
            im = im.crop((0, y, w, y + nh))

        tw = min(COVER_THUMB_WIDTH, im.width)
        th = max(1, tw // 2)
        im = im.resize((tw, th), Image.LANCZOS)

        # 逐步降低质量，直到体积 ≤ 30KB
        buf = None
        for q in (85, 80, 75, 70, 65, 60, 55, 50, 45, 40, 35, 30):
            b = io.BytesIO()
            im.save(b, "WEBP", quality=q, method=6)
            if len(b.getvalue()) <= COVER_THUMB_MAX_BYTES:
                buf = b.getvalue()
                break
        if buf is None:
            # 极端情况：再缩小一半
            im = im.resize((max(1, tw // 2), max(1, th // 2)), Image.LANCZOS)
            b = io.BytesIO()
            im.save(b, "WEBP", quality=60, method=6)
            buf = b.getvalue()

        if not dry_run:
            thumb.write_bytes(buf)
        ctx.infos.append(
            f"封面缩略图：{src.name} → {thumb.relative_to(ROOT).as_posix()}（{tw}×{th}，{len(buf)/1024:.1f} KB）"
        )

    # 清理不再有对应原图的旧缩略图
    if not dry_run and thumb_dir.is_dir():
        for old in sorted(thumb_dir.glob("*.webp")):
            if old.name not in expected:
                old.unlink()
                ctx.infos.append(f"已清理过期封面缩略图: {old.relative_to(ROOT).as_posix()}")


def cover_thumb_path(cover_rel: str) -> str:
    """由封面原图的站内相对路径推导缩略图路径（非 assets/covers 下或无缩略图时返回空）。"""
    if not cover_rel or cover_rel.startswith(("http://", "https://", "data:", "//")):
        return ""
    p = Path(cover_rel)
    if p.parent.as_posix() != COVER_DIR_REL:
        return ""
    return f"{COVER_THUMB_DIR_REL}/{p.stem}.webp"


def scan_posts(ctx: BuildContext, cfg: dict, dry_run: bool = False) -> list[Post]:
    posts_dir = ROOT / "posts"
    if not dry_run:
        posts_dir.mkdir(exist_ok=True)
    cat_cfg = cfg.get("categories") or {}
    default_author = str((cfg.get("site") or {}).get("author") or "Kaguya")
    output_dir = cfg.get("posts", {}).get("output_dir", "articles")

    md_files = sorted(posts_dir.rglob("*.md"))
    raw_items: list[tuple[Path, dict, str, str]] = []

    for p in md_files:
        rel = p.relative_to(posts_dir)
        # 忽略：根目录下的 README.md、以 _ 或 . 开头的目录/文件（草稿目录、隐藏目录）
        if len(rel.parts) < 2:
            continue
        if any(part.startswith("_") or part.startswith(".") for part in rel.parts):
            continue
        rel_str = p.relative_to(ROOT).as_posix()
        text = p.read_text(encoding="utf-8")
        try:
            meta, body = split_front_matter(text)
        except ValueError as exc:
            raise SystemExit(f"[ERROR] {rel_str}: {exc}") from exc
        raw_items.append((p, meta, body, rel_str))

    # 先解析出所有 slug 映射，方便文章间 .md 互链转换
    by_source: dict[Path, Post] = {}
    slug_owner: dict[str, str] = {}
    seen_md_link_tmp: list[Post] = []

    for p, meta, body, rel_str in raw_items:
        rel = p.relative_to(posts_dir)
        folder = rel.parts[0]
        c_entry = cat_cfg.get(folder)
        if isinstance(c_entry, dict):
            cat_name = str(c_entry.get("name") or folder)
            cat_order = float(c_entry.get("order", 999))
        elif isinstance(c_entry, str):
            cat_name = c_entry
            cat_order = 999.0
        else:
            cat_name = folder
            cat_order = 999.0
            ctx.warn(f"分类文件夹 {folder!r} 未在 blog.config.yml 的 categories 中声明，已自动使用文件夹名作为分类名。")

        slug = str(meta.get("slug") or p.stem).strip()
        if not slug or slug in (".", "..") or re.search(r'[/\\?#&%<>"\'\s]', slug):
            raise SystemExit(f"[ERROR] {rel_str}: slug 含非法字符或为空白: {slug!r}（请改用英文/中文/数字/-/_ 且不要含空格与特殊符号）")
        if slug in slug_owner:
            raise SystemExit(
                f"[ERROR] 文章 slug 重复: {slug!r}\n  - {slug_owner[slug]}\n  - {rel_str}\n"
                f"请修改其中一个文件名，或在其 Front Matter 中指定不同的 slug。"
            )
        slug_owner[slug] = rel_str

        title = str(meta.get("title") or "").strip()
        if not title:
            m_h1 = re.match(r"\A\s*#\s+([^\n#]+)", body)
            title = m_h1.group(1).strip() if m_h1 else p.stem

        draft = as_bool(meta.get("draft"), False)
        # category 字段可覆盖显示名（此时仍归到当前文件夹分类 id 下，保证筛选一致）
        if meta.get("category"):
            cat_name = str(meta["category"]).strip() or cat_name

        post = Post(
            source=p,
            rel_source=rel_str,
            category_id=folder,
            category_name=cat_name,
            category_order=cat_order,
            slug=slug,
            title=title,
            date=as_date_str(meta.get("date")),
            author=str(meta.get("author") or default_author),
            tags=as_tags(meta.get("tags")),
            summary=str(meta.get("summary") or meta.get("excerpt") or "").strip(),
            draft=draft,
            body_md=body,
            href=f"{output_dir}/{slug}.html",
            meta_read=str(meta.get("read") or "").strip(),
        )
        post.cover = resolve_cover(str(meta.get("cover") or ""), post, ctx, cfg, dry_run=dry_run)
        post.cover_thumb = cover_thumb_path(post.cover)
        by_source[p.resolve()] = post
        if draft:
            ctx.infos.append(f"草稿跳过: {rel_str} (draft: true)")
            continue
        seen_md_link_tmp.append(post)

    # 渲染所有已发布文章
    published: list[Post] = []
    for post in seen_md_link_tmp:
        body_html = render_markdown(post, by_source, ctx, cfg, dry_run=dry_run)
        post.html_body = body_html
        post.words = count_nonspace_chars(body_html)
        cpm = int(cfg.get("posts", {}).get("chars_per_minute", 300)) or 300
        # 优先用文章 front-matter 里手写的 read（数字，单位分钟），否则按字数自动估算
        meta_read = post.meta_read
        if meta_read:
            m_read = re.search(r"\d+(?:\.\d+)?", meta_read)
            post.read = f"{int(float(m_read.group(0))) if m_read else max(1, math.ceil(post.words / cpm))} 分钟"
        else:
            post.read = f"{max(1, math.ceil(post.words / cpm))} 分钟"
        if not post.summary:
            first_p = re.search(r"<p>(.*?)</p>", body_html, re.S)
            snippet = plain_text_from_html(first_p.group(1) if first_p else body_html)
            post.summary = (snippet[:78] + "…") if len(snippet) > 78 else (snippet or post.title)
        published.append(post)

    # 排序：日期从新到旧；同日期按标题排序保证构建稳定
    published.sort(key=lambda x: (x.date, x.title), reverse=True)
    return published


# --------------------------------------------------------------------------- #
# HTML 外壳生成（复用 index.html 的结构，保证三列与左右列完全统一）
# --------------------------------------------------------------------------- #
def find_div_span(text: str, open_tag_start: int) -> tuple[int, int]:
    """从 <div ...> 的起始位置找到配对的 </div> 结束位置，返回 (inner_start, outer_end)。"""
    tag_re = re.compile(r"<(/?)div\b[^>]*>", re.I)
    m0 = tag_re.search(text, open_tag_start)
    if not m0:
        raise RuntimeError("未找到起始 <div>")
    depth = 1
    pos = m0.end()
    inner_start = pos
    for m in tag_re.finditer(text, pos):
        if m.group(1) == "/":
            depth -= 1
            if depth == 0:
                return inner_start, m.end()
        else:
            depth += 1
    raise RuntimeError("index.html 中 <div> 标签未闭合")


def build_article_page_html(post: Post, index_html: str) -> str:
    s = index_html

    # 1) <base href="../"> 必须放在所有相对 CSS/JS/图片链接之前（紧跟 charset meta）：
    #    它把基准目录设为站点根（articles/ 的上一级），因此页面内的 css/...、js/...、assets/... 直接相对于站点根解析，
    #    在 GitHub Pages 项目子路径 /仓库名/ 与根域名下都能一次命中、不会多跳一级；app.js 的 ensureBase() 会原样确认该值。
    if '<base ' not in s:
        s = s.replace('<meta charset="utf-8" />', '<meta charset="utf-8" />\n\t\t<base href="../" />', 1)

    # 3) title / description / body data-page-kind
    s = re.sub(
        r"<title>.*?</title>",
        f"<title>{html.escape(post.title)} · SAO Blog</title>",
        s,
        count=1,
        flags=re.S,
    )
    desc = html.escape(post.summary, quote=True)
    meta_desc = f'<meta name="description" content="{desc}" />'
    if '<meta name="description"' in s:
        s = re.sub(r'<meta name="description"[^>]*>', meta_desc, s, count=1)
    else:
        s = re.sub(r"(</title>)", rf"\1\n\t\t{meta_desc}", s, count=1)
    s = s.replace('<body data-page-kind="home">', '<body data-page-kind="article">', 1)

    # 4) 隐藏首页文章列表，让文章页容器显示，并填充文章卡片
    s = re.sub(
        r'(<section[^>]*id="home-list-card"[^>]*?)(/?)>',
        lambda m: (m.group(1) + (" hidden>" if "hidden" not in m.group(1) else ">")) if not m.group(1).endswith(" ") else m.group(0),
        s,
        count=1,
    )

    m_open = re.search(r'<div class="article-page" id="article-page"[^>]*>', s)
    if not m_open:
        raise SystemExit("[ERROR] index.html 中未找到 #article-page 容器，无法生成文章外壳")
    open_tag = re.sub(r"\s+hidden(?=[\s>])", "", m_open.group(0))
    _, outer_end = find_div_span(s, m_open.start())

    tags_html = ""
    if post.tags:
        tags_html = (
            '\n\n\t\t\t\t\t\t<div class="article-tags">\n'
            + "\n".join(f'\t\t\t\t\t\t\t<span class="tag">{html.escape(t)}</span>' for t in post.tags)
            + "\n\t\t\t\t\t\t</div>"
        )

    cover_html = ""
    if post.cover:
        cover_html = (
            '\n\t\t\t\t\t\t<div class="article-cover">'
            f'<img src="{html.escape(post.cover, quote=True)}" alt="{html.escape(post.title, quote=True)}" loading="lazy" />'
            '</div>'
        )

    body_indent = post.html_body.strip()
    article_inner = f"""
\t\t\t\t\t<article class="sao-window article-window">
\t\t\t\t\t\t<div class="window-header"><span class="window-title">{html.escape(post.title)}</span></div>
\t\t\t\t\t\t<div class="window-body">{cover_html}
\t\t\t\t\t\t<div class="article-meta">
\t\t\t\t\t\t\t<span class="meta-chip"><span class="k">DATE</span>{html.escape(post.date)}</span>
\t\t\t\t\t\t\t<span class="meta-chip"><span class="k">READ</span>{html.escape(post.read)}</span>
\t\t\t\t\t\t\t<span class="meta-chip"><span class="k">BY</span>{html.escape(post.author)}</span>
\t\t\t\t\t\t\t<span class="meta-chip"><span class="cat">{html.escape(post.category_name)}</span></span>
\t\t\t\t\t\t</div>

\t\t\t\t\t\t<div class="article-summary">
\t\t\t\t\t\t\t<span class="summary-label">快速摘要</span>
\t\t\t\t\t\t\t<p>{html.escape(post.summary)}</p>
\t\t\t\t\t\t</div>{tags_html}

\t\t\t\t\t\t<div class="blog-content">
{indent_html_lines(body_indent, 7)}
\t\t\t\t\t\t</div>

\t\t\t\t\t\t<div class="article-bottom"></div>
\t\t\t\t\t</div>
\t\t\t\t\t</article>
\t\t\t\t"""

    s = s[: m_open.start()] + open_tag + article_inner + "</div>" + s[outer_end:]
    return GENERATED_MARK + "\n" + s


# 由 index.html 模板生成、带 data-page-main-body 供软导航提取的二级页面
SUBPAGES = [
    {
        "filename": "archive.html",
        "page_type": "archive",
        "heading": "攻略组记录",
        "title": "攻略组记录 · SAO Blog",
        "body": '\t\t\t\t\t\t\t\t<div id="archive-root"></div>',
    },
    {
        "filename": "bookmarks.html",
        "page_type": "bookmarks",
        "heading": "网站收藏",
        "title": "网站收藏 · SAO Blog",
        "body": '\t\t\t\t\t\t\t\t<div class="bookmark-groups" id="site-links-grid"></div>',
    },
]


def build_subpage_html(spec: dict, index_html: str) -> str:
    """以 index.html 为模板生成二级页面，保持左右列与外壳永远和首页一致。"""
    s = index_html
    s = re.sub(r"<title>.*?</title>", f"<title>{html.escape(spec['title'])}</title>", s, count=1, flags=re.S)
    s = s.replace(
        '<body data-page-kind="home">',
        f'<body data-page-kind="subpage" data-page-type="{spec["page_type"]}">',
        1,
    )
    s = re.sub(
        r'<section class="card card-articles" id="home-list-card" aria-label="全部文章"(?![^>]*\bhidden\b)>',
        '<section class="card card-articles" id="home-list-card" aria-label="全部文章" hidden>',
        s,
        count=1,
    )
    m_open = re.search(r'<div class="article-page" id="article-page"[^>]*>', s)
    if not m_open:
        raise SystemExit("[ERROR] index.html 中未找到 #article-page 容器，无法生成子页面外壳")
    open_tag = re.sub(r"\s+hidden(?=[\s>])", "", m_open.group(0))
    _, outer_end = find_div_span(s, m_open.start())
    inner = f"""
\t\t\t\t\t<article class="sao-window article-window subpage-window">
\t\t\t\t\t\t<div class="window-header"><span class="window-title">{html.escape(spec['heading'])}</span></div>
\t\t\t\t\t\t<div class="window-body subpage-window-body">
\t\t\t\t\t\t\t<div data-page-main-body>
{spec['body']}
\t\t\t\t\t\t\t</div>
\t\t\t\t\t\t</div>
\t\t\t\t\t</article>
\t\t\t\t"""
    s = s[: m_open.start()] + open_tag + inner + "</div>" + s[outer_end:]
    return GENERATED_MARK + "\n" + s


def indent_html_lines(block: str, tabs: int) -> str:
    """给正文 HTML 逐行加缩进；但 <pre> 内的代码行保持原样，避免代码块出现多余缩进。"""
    prefix = "\t" * tabs
    out: list[str] = []
    in_pre = False
    for line in block.splitlines():
        if not in_pre:
            if line.strip():
                out.append(prefix + line)
            else:
                out.append("")
        else:
            # 代码块内部原样保留（不补缩进、不删空格），只保证不是空串
            out.append(line)
        if "<pre" in line and "</pre>" not in line:
            in_pre = True
        elif "</pre>" in line:
            in_pre = False
    return "\n".join(out)


# --------------------------------------------------------------------------- #
# 数据导出 / 清理 / RSS / Sitemap
# --------------------------------------------------------------------------- #
def build_category_list(published: list[Post]) -> list[dict]:
    order_map: dict[str, tuple[float, str]] = {}
    for p in published:
        if p.category_id not in order_map or p.category_order < order_map[p.category_id][0]:
            order_map[p.category_id] = (p.category_order, p.category_name)
    items = sorted(order_map.items(), key=lambda kv: (kv[1][0], kv[0]))
    # 0 篇已发布文章的分类也会保留显示（从 blog.config.yml 预读），方便新分类先上导航
    return [{"id": cid, "name": name} for cid, (_, name) in items]


def write_posts_data_module(published: list[Post], cfg: dict, dry_run: bool) -> dict:
    per_level = int((cfg.get("exp") or {}).get("per_level", 5000)) or 5000
    total_exp = sum(p.words for p in published)
    level = total_exp // per_level + 1
    cur_exp = total_exp % per_level

    # 分类列表：先放入 config 中声明的全部分类（保留顺序），再补充已发布文章中出现的新分类
    cat_cfg = cfg.get("categories") or {}
    cats: list[dict] = []
    seen_cats: set[str] = set()
    declared = []
    for cid, entry in cat_cfg.items():
        if isinstance(entry, dict):
            declared.append((float(entry.get("order", 999)), cid, str(entry.get("name") or cid)))
        else:
            declared.append((999.0, cid, str(entry)))
    declared.sort(key=lambda t: (t[0], t[1]))
    for _, cid, cname in declared:
        cats.append({"id": cid, "name": cname})
        seen_cats.add(cid)

    for item in build_category_list(published):
        if item["id"] not in seen_cats:
            cats.append(item)
            seen_cats.add(item["id"])

    articles_out = []
    for p in published:
        item = {
            "slug": p.slug,
            "title": p.title,
            "category": p.category_id,
            "date": p.date,
            "read": p.read,
            "tags": p.tags,
            "summary": p.summary,
            "href": p.href,
            "words": p.words,
            "author": p.author,
        }
        if p.cover:
            # 文章列表使用 2:1 缩略图；没有缩略图（外链等）时退回原图
            item["cover"] = p.cover_thumb or p.cover
        articles_out.append(item)
    site_stats = {
        "totalExp": total_exp,
        "expPerLevel": per_level,
        "level": level,
        "curExp": cur_exp,
        "articleCount": len(published),
        "updatedAt": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }

    # 注意：日期戳 updatedAt 只在文章字数/数量/配置变化时更新，避免每次构建都产生无意义 diff
    out_path = ROOT / "js" / "posts-data.js"
    if out_path.exists():
        old = out_path.read_text(encoding="utf-8")
        m_old = re.search(r"export const siteStats = (\{.*?\n\});", old, re.S)
        if m_old:
            try:
                old_stats = json.loads(m_old.group(1))
                if (
                    old_stats.get("totalExp") == total_exp
                    and old_stats.get("expPerLevel") == per_level
                    and old_stats.get("contentHash") == _article_list_hash(articles_out, cats)
                ):
                    site_stats["updatedAt"] = old_stats.get("updatedAt", site_stats["updatedAt"])
            except Exception:
                pass
    site_stats["contentHash"] = _article_list_hash(articles_out, cats)

    js = (
        "// 本文件由 scripts/build_posts.py 自动生成（来源：posts/<分类>/*.md），请勿手动编辑。\n"
        "// 如需修改友链、歌单、书签，请编辑 js/data.js 中对应的数组。\n"
        f"export const categories = {json.dumps(cats, ensure_ascii=False, indent=2)};\n\n"
        f"export const articles = {json.dumps(articles_out, ensure_ascii=False, indent=2)};\n\n"
        f"export const siteStats = {json.dumps(site_stats, ensure_ascii=False, indent=2)};\n"
    )
    if not dry_run:
        out_path.parent.mkdir(exist_ok=True)
        out_path.write_text(js, encoding="utf-8")
    return site_stats


def _article_list_hash(articles_out: list[dict], cats: list[dict]) -> str:
    payload = json.dumps({"articles": articles_out, "categories": cats}, ensure_ascii=False, sort_keys=True)
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()[:10]


def read_previous_data() -> tuple[list[dict], list[dict], list[str]]:
    """读取上一次生成的 js/posts-data.js，用于计算文章/分类/标签的增删差异。"""
    out_path = ROOT / "js" / "posts-data.js"
    if not out_path.exists():
        return [], [], []
    old = out_path.read_text(encoding="utf-8")
    m_arts = re.search(r"export const articles = (\[.*?\]);", old, re.S)
    m_cats = re.search(r"export const categories = (\[.*?\]);", old, re.S)
    try:
        arts = json.loads(m_arts.group(1)) if m_arts else []
        cats = json.loads(m_cats.group(1)) if m_cats else []
    except Exception:
        return [], [], []
    old_tags: list[str] = []
    for a in arts:
        for t in a.get("tags") or []:
            if t not in old_tags:
                old_tags.append(t)
    return arts, cats, old_tags


def collect_changes(
    prev_arts: list[dict], prev_cats: list[dict], prev_tags: list[str],
    published: list[Post], cats: list[dict],
) -> dict:
    """计算相对上一次构建的文章、分类与标签变更（新增 / 删除 / 标签调整）。"""
    cur_arts = [
        {"slug": p.slug, "title": p.title, "category": p.category_id,
         "category_name": p.category_name, "tags": list(p.tags), "href": p.href}
        for p in published
    ]
    old_by_slug = {a.get("slug"): a for a in prev_arts}
    new_by_slug = {a["slug"]: a for a in cur_arts}

    added_articles = [a["title"] for s, a in new_by_slug.items() if s not in old_by_slug]
    removed_articles = [a.get("title") or s for s, a in old_by_slug.items() if s not in new_by_slug]
    tag_changed = [
        f"{a['title']}：{','.join(old_by_slug[a['slug']].get('tags') or []) or '无'} → {','.join(a['tags']) or '无'}"
        for s, a in new_by_slug.items()
        if s in old_by_slug and (old_by_slug[s].get("tags") or []) != a["tags"]
    ]

    old_cat_map = {c.get("id"): c.get("name") for c in prev_cats}
    new_cat_map = {c["id"]: c["name"] for c in cats}
    added_cats = [f"{cid}（{name}）" for cid, name in new_cat_map.items() if cid not in old_cat_map]
    removed_cats = [f"{cid}（{old_cat_map[cid]}）" for cid in old_cat_map if cid not in new_cat_map]
    renamed_cats = [
        f"{cid}：{old_cat_map[cid]} → {new_cat_map[cid]}"
        for cid in new_cat_map if cid in old_cat_map and old_cat_map[cid] != new_cat_map[cid]
    ]

    cur_tags: list[str] = []
    for a in cur_arts:
        for t in a["tags"]:
            if t not in cur_tags:
                cur_tags.append(t)
    added_tags = [t for t in cur_tags if t not in prev_tags]
    removed_tags = [t for t in prev_tags if t not in cur_tags]

    return {
        "added_articles": added_articles,
        "removed_articles": removed_articles,
        "tag_changed_articles": tag_changed,
        "added_categories": added_cats,
        "removed_categories": removed_cats,
        "renamed_categories": renamed_cats,
        "added_tags": added_tags,
        "removed_tags": removed_tags,
    }


def write_html_and_cleanup(published: list[Post], cfg: dict, dry_run: bool, ctx: BuildContext) -> None:
    index_path = ROOT / "index.html"
    index_html = index_path.read_text(encoding="utf-8")
    output_dir = ROOT / cfg.get("posts", {}).get("output_dir", "articles")
    if not dry_run:
        output_dir.mkdir(parents=True, exist_ok=True)

    # 从 index.html 模板生成二级页面（archive.html / bookmarks.html），消除多份手写外壳的重复维护
    if not dry_run:
        for spec in SUBPAGES:
            target = ROOT / spec["filename"]
            content = build_subpage_html(spec, index_html)
            if not target.exists() or target.read_text(encoding="utf-8") != content:
                target.write_text(content, encoding="utf-8")
        ctx.infos.append("已由 index.html 模板生成二级页面：" + "、".join(s["filename"] for s in SUBPAGES))

    expected = {p.href for p in published}
    for p in published:
        target = ROOT / p.href
        content = build_article_page_html(p, index_html)
        if dry_run:
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        if target.exists() and target.read_text(encoding="utf-8") == content:
            continue
        target.write_text(content, encoding="utf-8")

    # 清理旧生成 HTML（仅限带有本脚本生成标记的文件，绝不误删用户手写页面）
    if not dry_run:
        for old_html in sorted(output_dir.glob("*.html")):
            rel_href = old_html.relative_to(ROOT).as_posix()
            if rel_href in expected:
                continue
            content = old_html.read_text(encoding="utf-8", errors="ignore")
            if GENERATED_MARK in content:
                old_html.unlink()
                ctx.infos.append(f"已移除未发布/已删除文章的旧页面: {rel_href}")

    # 清理已删除/已转为草稿文章的配图目录（仅限 assets/posts/<slug>/ 下无对应已发布文章的目录）
    if not dry_run:
        assets_root_rel = cfg.get("posts", {}).get("assets_dir", "assets/posts")
        assets_root = ROOT / assets_root_rel
        live_slugs = {p.slug for p in published}
        if assets_root.is_dir():
            for sub in sorted(assets_root.iterdir()):
                if sub.is_dir() and sub.name not in live_slugs:
                    shutil.rmtree(sub)
                    ctx.infos.append(f"已清理孤儿配图目录: {sub.relative_to(ROOT).as_posix()}")


def refresh_cache_version(dry_run: bool) -> str:
    """按全站主要静态资源内容哈希统一刷新所有页面/脚本里的 ?v= 版本号。

    哈希输入：css/style.css（含子集字体内容哈希）、全部 js/*.js（归一化其中的 ?v= 避免自引用循环）、
    vendor/three.min.js。任一文件内容变化都会得到新的 8 位版本号，
    并统一写入 *.html、articles/*.html、js/*.js 中的 ?v=，确保浏览器不会拿到旧缓存。
    """
    h = hashlib.sha256()
    css_path = ROOT / "css" / "style.css"
    if css_path.exists():
        # CSS 原样参与哈希：子集字体 ?v= 变化也会推动全站版本号更新
        h.update(css_path.read_text(encoding="utf-8", errors="ignore").encode("utf-8"))
    for p in sorted((ROOT / "js").glob("*.js")) + [ROOT / "vendor" / "three.min.js"]:
        if p.is_file():
            txt = re.sub(r"\?v=[A-Za-z0-9_-]+", "?v=NORM", p.read_text(encoding="utf-8", errors="ignore"))
            h.update(txt.encode("utf-8"))
    ver = h.hexdigest()[:8]

    if not dry_run:
        targets = list(ROOT.glob("*.html")) + sorted((ROOT / "articles").glob("*.html")) + sorted((ROOT / "js").glob("*.js"))
        for p in targets:
            if not p.is_file():
                continue
            txt = p.read_text(encoding="utf-8")
            new_txt = re.sub(r"\?v=[A-Za-z0-9_-]+", f"?v={ver}", txt)
            if new_txt != txt:
                p.write_text(new_txt, encoding="utf-8")
    return ver


def ensure_font_subsets(dry_run: bool, ctx: BuildContext) -> None:
    """按全站实际用字生成字体子集（全量字体仅备份在 assets/fonts/full/，网页只加载子集）。"""
    try:
        from subset_fonts import run_subset
    except ImportError as exc:  # pragma: no cover - 依赖缺失时降级，不阻断文章构建
        ctx.warnings.append(f"字体子集脚本不可用，已跳过：{exc}")
        return

    res = run_subset(dry_run=dry_run, force=False)
    if res["missing_full"]:
        ctx.infos.append("未找到 assets/fonts/full/ 全量字体备份，已跳过字体子集化（沿用现有子集）")
        return
    if res["skipped"]:
        ctx.infos.append(f"字体子集未变化（字符集 {res['chars']} 个），跳过生成")
    else:
        for f in res["fonts"]:
            ctx.infos.append(f"字体子集已生成：{f['name']} → {f['note']}")

    if not dry_run:
        update_css_font_urls()


def update_css_font_urls() -> None:
    """给 CSS 里的子集字体地址追加内容哈希 ?v=，避免浏览器缓存旧子集。"""
    from subset_fonts import FONT_NAMES, SUBSET_DIR

    css_path = ROOT / "css" / "style.css"
    if not css_path.exists():
        return
    css = css_path.read_text(encoding="utf-8")
    new_css = css
    for name in FONT_NAMES:
        p = SUBSET_DIR / name
        if not p.exists():
            continue
        h = hashlib.sha256(p.read_bytes()).hexdigest()[:8]
        new_css = re.sub(
            rf"(assets/fonts/{re.escape(name)})(\?v=[A-Za-z0-9_-]+)?",
            rf"\g<1>?v={h}",
            new_css,
        )
    if new_css != css:
        css_path.write_text(new_css, encoding="utf-8")


def write_feed_and_sitemap(published: list[Post], cfg: dict, dry_run: bool, ctx: BuildContext) -> None:
    site_cfg = cfg.get("site") or {}
    base_url = str(site_cfg.get("url") or "").strip().rstrip("/")
    if not base_url:
        ctx.infos.append("提示：blog.config.yml 中 site.url 为空，已跳过生成 sitemap.xml 与 feed.xml（填写站点域名后会自动生成）。")
        return

    site_name = str(site_cfg.get("name") or "SAO Blog")
    now_rfc = dt.datetime.now(dt.timezone.utc).strftime("%a, %d %b %Y %H:%M:%S GMT")
    items_xml = []
    for p in published[:20]:
        link = f"{base_url}/{p.href}"
        pub_rfc = f"{p.date}T08:00:00+08:00"
        try:
            pub_dt = dt.datetime.strptime(p.date, "%Y-%m-%d").replace(tzinfo=dt.timezone(dt.timedelta(hours=8)))
            pub_rfc = pub_dt.strftime("%a, %d %b %Y %H:%M:%S %z")
        except ValueError:
            pass
        tags_str = "".join(f"<category>{html.escape(t)}</category>" for t in p.tags)
        items_xml.append(
            "    <item>\n"
            f"      <title>{html.escape(p.title)}</title>\n"
            f"      <link>{html.escape(link)}</link>\n"
            f'      <guid isPermaLink="true">{html.escape(link)}</guid>\n'
            f"      <pubDate>{pub_rfc}</pubDate>\n"
            f"      <description>{html.escape(p.summary)}</description>\n"
            f"{tags_str}\n"
            "    </item>"
        )
    def render_rss(last_build_date: str) -> str:
        return (
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<rss version="2.0">\n'
            "  <channel>\n"
            f"    <title>{html.escape(site_name)}</title>\n"
            f"    <link>{html.escape(base_url)}/</link>\n"
            f"    <description>{html.escape(site_name)} 最新文章</description>\n"
            f"    <lastBuildDate>{last_build_date}</lastBuildDate>\n"
            + "\n".join(items_xml)
            + "\n  </channel>\n</rss>\n"
        )

    rss = render_rss(now_rfc)
    # 文章内容未变化时沿用旧的 lastBuildDate，避免每次构建产生无意义 diff
    feed_path = ROOT / "feed.xml"
    if feed_path.exists():
        old_feed = feed_path.read_text(encoding="utf-8", errors="ignore")
        old_date = re.search(r"<lastBuildDate>([^<]*)</lastBuildDate>", old_feed)
        strip_date = lambda s: re.sub(r"<lastBuildDate>[^<]*</lastBuildDate>", "", s)
        if old_date and strip_date(old_feed) == strip_date(rss):
            rss = render_rss(old_date.group(1))
    urls_xml = [f"  <url><loc>{html.escape(base_url)}/index.html</loc></url>"]
    for p in published:
        urls_xml.append(
            f"  <url><loc>{html.escape(base_url + '/' + p.href)}</loc><lastmod>{p.date}</lastmod></url>"
        )
    sitemap = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(urls_xml)
        + "\n</urlset>\n"
    )
    if not dry_run:
        (ROOT / "feed.xml").write_text(rss, encoding="utf-8")
        (ROOT / "sitemap.xml").write_text(sitemap, encoding="utf-8")
        (ROOT / "robots.txt").write_text(
            f"User-agent: *\nAllow: /\nDisallow: /posts/\n\nSitemap: {base_url}/sitemap.xml\n",
            encoding="utf-8",
        )


# --------------------------------------------------------------------------- #
# 主流程
# --------------------------------------------------------------------------- #
def main() -> int:
    parser = argparse.ArgumentParser(description="SAO Blog Markdown → HTML 构建")
    parser.add_argument("--check", action="store_true", help="只解析和校验，不写入任何文件")
    parser.add_argument(
        "--dist",
        action="store_true",
        help="额外生成干净的发布目录 dist/（只含网页公开文件，不含 posts/ Markdown 原稿与草稿），供 GitHub Pages 上传",
    )
    args = parser.parse_args()

    cfg_path = ROOT / "blog.config.yml"
    cfg = yaml.safe_load(cfg_path.read_text(encoding="utf-8")) if cfg_path.exists() else {}
    cfg = cfg or {}

    # GitHub Pages 从分支部署时默认会跑 Jekyll，会忽略下划线目录并尝试编译 .md；
    # 放置 .nojekyll 让 Pages 原样托管静态文件（我们的文章 HTML 已由 Actions 预先生成）。
    nojekyll = ROOT / ".nojekyll"
    if not args.check and not nojekyll.exists():
        nojekyll.write_text("", encoding="utf-8")

    ctx = BuildContext(cfg=cfg)
    ensure_cover_thumbnails(dry_run=args.check, ctx=ctx)
    print("==> 扫描 posts/ 下的 Markdown 文章…")
    published = scan_posts(ctx, cfg, dry_run=args.check)
    prev_arts, prev_cats, prev_tags = read_previous_data()
    stats = write_posts_data_module(published, cfg, dry_run=args.check)
    if args.check:
        cur_cats = build_category_list(published)
    else:
        cur_data = (ROOT / "js" / "posts-data.js").read_text(encoding="utf-8")
        cur_cats = json.loads(re.search(r"export const categories = (\[.*?\]);", cur_data, re.S).group(1))
    changes = collect_changes(prev_arts, prev_cats, prev_tags, published, cur_cats)
    write_html_and_cleanup(published, cfg, args.check, ctx)
    ensure_font_subsets(dry_run=args.check, ctx=ctx)
    write_feed_and_sitemap(published, cfg, args.check, ctx)
    ver = refresh_cache_version(dry_run=args.check)

    if args.dist and not args.check:
        build_dist_dir(ctx)

    print(f"\n构建完成{'（--check 演练，未写入文件）' if args.check else ''}：")
    print(f"  静态资源缓存版本 ?v={ver}")
    print(f"  已发布文章：{stats['articleCount']} 篇")
    print(f"  全站正文总字数（非空白字符）：{stats['totalExp']} → 经验 {stats['curExp']} / {stats['expPerLevel']}，LV: {stats['level']}")
    for p in published:
        print(f"  - [{p.category_name}] {p.title} ({p.date}, {p.words} 字, {len(p.tags)} 标签) -> {p.href}")
    _print_change_summary(changes)
    for info in ctx.infos:
        print(f"  · {info}")
    if ctx.warnings:
        print(f"\n共有 {len(ctx.warnings)} 条警告（不影响构建，请检查上面 [WARN] 提示）。")

    # GitHub Actions：把构建摘要写入 Job Summary，无需翻日志即可看到字数、等级和警告
    summary_path = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary_path:
        lines = [
            "## 📝 SAO Blog 文章构建报告",
            "",
            "| 指标 | 数值 |",
            "| --- | --- |",
            f"| 已发布文章数 | **{stats['articleCount']}** 篇 |",
            f"| 全站正文总字数 | **{stats['totalExp']}** 字 |",
            f"| HP 经验值 | **{stats['curExp']} / {stats['expPerLevel']}** |",
            f"| 当前等级 | **LV: {stats['level']}** |",
            f"| 静态资源缓存版本 | `?v={ver}` |",
            "",
            "### 本次收录文章",
            "",
        ]
        for p in published:
            lines.append(f"- `{p.category_name}` **{p.title}**（{p.date} · {p.words} 字 · {p.href}）")
        change_lines = _format_change_lines(changes)
        if change_lines:
            lines += ["", "### 🔄 本次变更（文章 / 分类 / 标签）", ""] + change_lines
        if ctx.warnings:
            lines += ["", "### ⚠️ 需要注意的警告", ""]
            for w in ctx.warnings:
                lines.append(f"- {w}")
        with open(summary_path, "a", encoding="utf-8") as f:
            f.write("\n".join(lines) + "\n")
    return 0


def _format_change_lines(changes: dict) -> list[str]:
    items = []
    groups = [
        ("新增文章", changes["added_articles"]),
        ("删除文章", changes["removed_articles"]),
        ("文章标签调整", changes["tag_changed_articles"]),
        ("新增分类", changes["added_categories"]),
        ("删除分类", changes["removed_categories"]),
        ("分类改名", changes["renamed_categories"]),
        ("新增标签（已同步标签球）", changes["added_tags"]),
        ("移除标签（已从标签球移除）", changes["removed_tags"]),
    ]
    for label, vals in groups:
        if vals:
            items.append(f"- **{label}**：" + "、".join(vals))
    return items


def _print_change_summary(changes: dict) -> None:
    lines = _format_change_lines(changes)
    if lines:
        print("  变更检测：")
        for ln in lines:
            print("   " + ln)


def build_dist_dir(ctx: BuildContext) -> None:
    """组装只包含公开站点文件的 dist/ 目录，防止 posts/*.md 草稿与源码被直接 URL 访问。"""
    dist = ROOT / "dist"
    if dist.exists():
        shutil.rmtree(dist)
    dist.mkdir(parents=True)

    # 顶层公开文件（存在的才拷）
    for name in [
        "index.html",
        "archive.html",
        "bookmarks.html",
        "404.html",
        ".nojekyll",
        "feed.xml",
        "sitemap.xml",
        "robots.txt",
    ]:
        src = ROOT / name
        if src.is_file():
            shutil.copy2(src, dist / name)

    # 公开资源目录
    def _dist_ignore(dirpath: str, names: list[str]) -> set[str]:
        ignored = {
            n
            for n in names
            if n in ("__pycache__", ".DS_Store", ".subset-state.json") or n.endswith(".pyc")
        }
        # assets/fonts/full/ 是全量字体备份（仅存档，CSS 不引用），不上传到 Pages 减小部署体积
        p = Path(dirpath)
        if p.name == "fonts" and p.parent.name == "assets":
            ignored.update(n for n in names if n == "full")
        return ignored

    for dirname in ["articles", "css", "js", "vendor", "assets"]:
        src = ROOT / dirname
        if src.is_dir():
            shutil.copytree(src, dist / dirname, ignore=_dist_ignore)

    (dist / ".nojekyll").touch()
    ctx.infos.append(f"已生成发布目录 dist/（不含 posts/ 原稿与草稿，共 {sum(1 for _ in dist.rglob('*') if _.is_file())} 个文件）")


if __name__ == "__main__":
    raise SystemExit(main())
