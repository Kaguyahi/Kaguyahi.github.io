#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Markdown 博客构建脚本
=====================
读取 content/posts/**/*.md（按类别分文件夹存放，带 YAML Front Matter），
将其转换为 js/generated/articles.js（轻量索引，启动时加载）以及
    js/generated/articles/<id>.js（单篇正文，进入阅读页时按需加载）。

文章目录约定（分类由所在文件夹决定）：
    content/posts/技术笔记/*.md
    content/posts/生活随笔/*.md
    content/posts/读书观影/*.md
    content/posts/人工智能/*.md

用法：
    pip install -r requirements.txt
    python scripts/build_blog.py

GitHub Actions 会在每次 push 时自动执行本脚本并发布站点（见 .github/workflows/deploy.yml）。
"""
from __future__ import annotations

import hashlib
import html as html_lib
import json
import math
import os
import re
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
POSTS_DIR = ROOT / "content" / "posts"
GENERATED_DIR = ROOT / "js" / "generated"
INDEX_FILE = GENERATED_DIR / "articles.js"
BODY_DIR = GENERATED_DIR / "articles"

try:
    import markdown  # type: ignore
except ImportError:  # pragma: no cover
    print("[build] 缺少依赖 markdown，请先执行：pip install -r requirements.txt", file=sys.stderr)
    sys.exit(1)

CATEGORIES = ["技术笔记", "生活随笔", "读书观影", "人工智能"]
DEFAULT_ICONS = {
    "技术笔记": "sword",
    "生活随笔": "home",
    "读书观影": "book",
    "人工智能": "anvil",
}
KNOWN_TAGS = {
    "Three.js", "前端", "CSS", "Markdown",
    "漏洞", "OWASP", "安全", "AI", "LLM", "大模型",
    "建站", "随笔", "传送门", "指南",
    "生活", "读书", "科幻",
}

FRONT_MATTER_RE = re.compile(r"\A---\s*\r?\n(.*?)\r?\n---\s*(?:\r?\n|\Z)", re.S)
HEADING_RE = re.compile(r"<h([234])([^>]*)>(.*?)</h\1>", re.S | re.I)
TAG_RE = re.compile(r"<[^>]+>")


# ------------------------------------------------------------
#  Front Matter（轻量 YAML 子集，无第三方依赖）
# ------------------------------------------------------------
def parse_scalar(raw: str):
    v = raw.strip()
    if not v:
        return ""
    if (v[0] == v[-1]) and v[0] in ("'", '"') and len(v) >= 2:
        if v[0] == '"':
            try:
                return json.loads(v)
            except Exception:
                return v[1:-1]
        return v[1:-1].replace("''", "'")
    low = v.lower()
    if low in ("true", "yes", "on"):
        return True
    if low in ("false", "no", "off"):
        return False
    if v.startswith("[") and v.endswith("]"):
        inner = v[1:-1].strip()
        if not inner:
            return []
        return [parse_scalar(x) for x in split_inline_list(inner)]
    return v


def split_inline_list(text: str):
    items, buf, quote = [], [], None
    for ch in text:
        if quote:
            buf.append(ch)
            if ch == quote:
                quote = None
        elif ch in ("'", '"'):
            quote = ch
            buf.append(ch)
        elif ch in (",", "，"):
            items.append("".join(buf))
            buf = []
        else:
            buf.append(ch)
    if buf:
        items.append("".join(buf))
    return [x.strip() for x in items if x.strip()]


def parse_front_matter(text: str):
    meta, body = {}, text
    m = FRONT_MATTER_RE.match(text.replace("\ufeff", ""))
    if not m:
        return meta, body
    raw = m.group(1)
    body = text[m.end():]
    lines = raw.splitlines()
    i = 0
    while i < len(lines):
        line = lines[i]
        if not line.strip() or line.lstrip().startswith("#"):
            i += 1
            continue
        if ":" not in line:
            i += 1
            continue
        key, val = line.split(":", 1)
        key = key.strip()
        val = val.strip()
        if val == "":
            # 可能是 YAML 列表（- item）
            items = []
            j = i + 1
            while j < len(lines) and re.match(r"^\s*-\s+", lines[j]):
                items.append(parse_scalar(re.sub(r"^\s*-\s+", "", lines[j])))
                j += 1
            if items:
                meta[key] = items
                i = j
                continue
            meta[key] = ""
        else:
            meta[key] = parse_scalar(val)
        i += 1
    return meta, body


# ------------------------------------------------------------
#  Markdown -> HTML + 章节目录
# ------------------------------------------------------------
def plain_text(html: str) -> str:
    txt = TAG_RE.sub("", html)
    txt = html_lib.unescape(txt)
    return re.sub(r"\s+", " ", txt).strip()


def convert_markdown(body: str, slug: str, title: str):
    md = markdown.Markdown(
        extensions=["extra", "sane_lists"],
        output_format="html5",
    )
    raw_html = md.convert(body)
    toc = []
    counter = {"n": 0}

    def repl(m):
        level = int(m.group(1))
        inner = m.group(3).strip()
        counter["n"] += 1
        hid = f"sec-{counter['n']}"
        toc.append({"id": hid, "text": plain_text(inner), "level": level})
        return f'<h{level} id="{hid}">{inner}</h{level}>'

    html = HEADING_RE.sub(repl, raw_html)
    # 图片懒加载
    html = html.replace("<img ", '<img loading="lazy" ')
    if not toc:
        # 没有 h2/h3/h4 时，仍保证右侧目录有内容（作为单节）
        toc = [{"id": f"sec-{slug}", "text": title, "level": 2}]
    return html, toc


def estimate_read(text: str) -> int:
    cjk = len(re.findall(r"[\u4e00-\u9fff]", text))
    words = len(re.findall(r"[A-Za-z0-9]+", text))
    minutes = math.ceil((cjk + words * 1.4) / 320)
    return max(1, minutes)


def auto_excerpt(text: str, limit: int = 78) -> str:
    clean = re.sub(r"\s+", "", text)
    if len(clean) <= limit:
        return clean
    return clean[:limit].rstrip("，。；、,. ") + "…"


def parse_date(raw, fallback: datetime) -> str:
    if isinstance(raw, str) and raw.strip():
        s = raw.strip()
        m = re.match(r"(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})", s)
        if m:
            return f"{int(m.group(1)):04d}-{int(m.group(2)):02d}-{int(m.group(3)):02d}"
    return fallback.strftime("%Y-%m-%d")


def load_post(path: Path):
    text = path.read_text(encoding="utf-8")
    meta, body = parse_front_matter(text)
    if meta.get("draft") is True:
        return None
    rel = path.relative_to(POSTS_DIR)
    # 分类优先取所在文件夹名（content/posts/<分类>/xxx.md）；根目录下的文章才回退到 Front Matter
    folder_cat = rel.parts[0] if len(rel.parts) > 1 and rel.parts[0] in CATEGORIES else None
    fm_cat = str(meta.get("category") or "").strip()
    if folder_cat:
        if fm_cat and fm_cat != folder_cat:
            print(f"[warn] {rel.as_posix()}: Front Matter 分类「{fm_cat}」与所在文件夹「{folder_cat}」不一致，已按文件夹归类")
        category = folder_cat
    else:
        category = fm_cat or "技术笔记"
        if category not in CATEGORIES:
            print(f"[warn] {rel.as_posix()}: 未知分类「{category}」，已归入「技术笔记」")
            category = "技术笔记"
    slug = str(meta.get("slug") or path.stem).strip()
    slug = re.sub(r"[^a-zA-Z0-9\-_]+", "-", slug).strip("-").lower() or path.stem.lower()
    title = str(meta.get("title") or slug).strip()
    date = parse_date(meta.get("date"), datetime.fromtimestamp(path.stat().st_mtime))
    tags = meta.get("tags") or []
    if isinstance(tags, str):
        tags = [t.strip() for t in re.split(r"[,，]", tags) if t.strip()]
    tags = [str(t).strip() for t in tags if str(t).strip()]
    for t in tags:
        if t not in KNOWN_TAGS:
            print(f"[warn] {rel.as_posix()}: 标签「{t}」未在 js/pages-data.js 的 TAG_GROUPS 中登记，可在那里补充")
    html, toc = convert_markdown(body, slug, title)
    text_plain = plain_text(html)
    excerpt = str(meta.get("excerpt") or "").strip() or auto_excerpt(text_plain)
    try:
        read = int(meta.get("read")) if meta.get("read") not in (None, "") else estimate_read(text_plain)
    except Exception:
        read = estimate_read(text_plain)
    icon = str(meta.get("icon") or DEFAULT_ICONS.get(category, "book")).strip()
    featured = bool(meta.get("featured"))
    return {
        "id": slug,
        "title": title,
        "date": date,
        "category": category,
        "tags": tags,
        "excerpt": excerpt,
        "read": read,
        "icon": icon,
        "featured": featured,
        "html": html,
        "toc": toc,
        "_source": rel.as_posix(),
    }


def main():
    if not POSTS_DIR.exists():
        print(f"[build] 未找到文章目录：{POSTS_DIR}")
        sys.exit(1)
    files = []
    for p in sorted(POSTS_DIR.rglob("*.md")) + sorted(POSTS_DIR.rglob("*.markdown")):
        rel = p.relative_to(POSTS_DIR)
        if any(part.startswith(".") or part.startswith("_") for part in rel.parts):
            continue
        files.append(p)
    articles = []
    seen = {}
    for f in files:
        post = load_post(f)
        if not post:
            print(f"[skip] {post['_source'] if post else f.name} (draft)")
            continue
        pid = post["id"]
        if pid in seen:
            print(f"[warn] {f.name}: 文章 id 与 {seen[pid]} 重复（{pid}），将追加后缀")
            n = 2
            while f"{pid}-{n}" in seen:
                n += 1
            pid = f"{pid}-{n}"
            post["id"] = pid
        seen[pid] = f.name
        articles.append(post)
    # 按日期倒序（新文章在前）
    articles.sort(key=lambda a: (a["date"], a["_source"]), reverse=True)
    # 只允许一篇文章置顶推荐
    first_featured = True
    for a in articles:
        if a["featured"] and first_featured:
            first_featured = False
        else:
            a["featured"] = False
        a.pop("_source", None)

    # ---- split output: lightweight index + one lazy-loaded body per article ----
    GENERATED_DIR.mkdir(parents=True, exist_ok=True)
    BODY_DIR.mkdir(parents=True, exist_ok=True)
    built_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    metadata = []
    wanted_files = set()
    for a in articles:
        body_payload = {"id": a["id"], "html": a["html"], "toc": a["toc"]}
        body_json = json.dumps(body_payload, ensure_ascii=False, indent=2)
        rev = hashlib.sha1(body_json.encode("utf-8")).hexdigest()[:12]
        body_file = BODY_DIR / f"{a['id']}.js"
        body_js = (
            "// AUTO-GENERATED ARTICLE BODY — 由 scripts/build_blog.py 自动生成\n"
            f"// article: {a['id']} · build: {built_at}\n"
            "export const ARTICLE_BODY = "
            + body_json
            + ";\n"
        )
        body_file.write_text(body_js, encoding="utf-8")
        wanted_files.add(body_file.name)
        meta_item = {k: v for k, v in a.items() if k not in ("html", "toc")}
        meta_item["rev"] = rev
        metadata.append(meta_item)

    # remove stale body files for deleted / renamed articles
    for old in BODY_DIR.glob("*.js"):
        if old.name not in wanted_files:
            old.unlink()

    index_js = (
        "// ============================================================\n"
        "//  AUTO-GENERATED FILE — 由 scripts/build_blog.py 自动生成，请勿手动编辑\n"
        "//  轻量索引：仅元数据；正文位于 js/generated/articles/<id>.js，按需加载\n"
        f"//  构建时间：{built_at}\n"
        "// ============================================================\n"
        "export const ARTICLES = "
        + json.dumps(metadata, ensure_ascii=False, indent=2)
        + ";\n\n"
        + "export const ARTICLES_BUILD_META = "
        + json.dumps({"builtAt": built_at, "count": len(metadata)}, ensure_ascii=False)
        + ";\n"
    )
    INDEX_FILE.write_text(index_js, encoding="utf-8")
    body_bytes = sum((BODY_DIR / f"{a['id']}.js").stat().st_size for a in articles)
    print(f"[build] 已生成 {INDEX_FILE.relative_to(ROOT)}（索引 {len(metadata)} 篇，{INDEX_FILE.stat().st_size} 字节）")
    print(f"[build] 已生成 {BODY_DIR.relative_to(ROOT)}/（{len(metadata)} 个正文文件，共 {body_bytes} 字节，按阅读页按需加载）")
    for a in articles:
        flag = " [置顶]" if a.get("featured") else ""
        print(f"  - {a['date']}  {a['title']}  ({a['category']} · {a['read']} 分钟 · {len(a['toc'])} 节){flag}")


if __name__ == "__main__":
    main()
