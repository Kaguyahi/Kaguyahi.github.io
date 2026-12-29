#!/usr/bin/env python3
"""字体子集化：网页只加载子集，全量字体备份保留在 assets/fonts/full/。

用法：
    python3 scripts/subset_fonts.py            # 重新生成子集
    python3 scripts/subset_fonts.py --check    # 只检查，不写入
    python3 scripts/subset_fonts.py --force    # 忽略缓存，强制重新生成

约定：
- 全量原字体放在 assets/fonts/full/ChillRoundF-{Regular,Bold}.woff2（只存档，CSS 不引用）
- 子集输出到 assets/fonts/ChillRoundF-{Regular,Bold}.woff2（CSS 引用）
- 字符集 = 全站页面 / 脚本 / 配置 / Markdown 实际用到的字符
          + 可打印 ASCII
          + 常用符号
- 幂等：字符集没有变化时跳过重新生成；只有变化时才写文件
  （哈希同时计入全量字体文件内容与子集参数版本，替换字体或调整参数也会触发重生成）
"""
from __future__ import annotations

import argparse
import glob
import hashlib
import io
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FONT_DIR = ROOT / "assets" / "fonts"
FULL_DIR = FONT_DIR / "full"
SUBSET_DIR = FONT_DIR
FONT_NAMES = ["ChillRoundF-Regular.woff2", "ChillRoundF-Bold.woff2"]
# 记录上次生成子集所用字符集哈希，避免无意义的重复写入
STATE_FILE = FONT_DIR / ".subset-state.json"
# 子集参数版本：修改 build_subset 中的 subset.Options 时递增，强制刷新缓存
SUBSET_OPTS_VERSION = 1

# 扫描的文本来源（相对项目根目录）
TEXT_GLOBS = [
    "*.html",
    "articles/*.html",
    "js/*.js",
    "css/style.css",
    "blog.config.yml",
    "README.md",
    "posts/**/*.md",
]

# 固定保留的字符
FIXED_CHARS = (
    "".join(chr(c) for c in range(0x20, 0x7F))  # 可打印 ASCII
    + "，。、；：？！“”‘’（）《》【】—…·～「」『』→←↑↓©®™☾☀✕✓×÷±≤≥≠≈°℃％＃＆＊＋－／＝＠＼｜　"
)


def collect_chars() -> str:
    chars = set(FIXED_CHARS)
    for pattern in TEXT_GLOBS:
        for rel in glob.glob(pattern, root_dir=ROOT, recursive=True):
            try:
                chars.update((ROOT / rel).read_text(encoding="utf-8", errors="ignore"))
            except OSError:
                pass
    return "".join(sorted(chars))


def chars_hash(chars: str) -> str:
    """由字符集 + 全量字体文件内容 + 子集参数版本共同计算缓存哈希。"""
    h = hashlib.sha256()
    h.update(f"opts={SUBSET_OPTS_VERSION}\n".encode())
    for name in FONT_NAMES:
        h.update(name.encode() + b":")
        full_path = FULL_DIR / name
        if full_path.is_file():
            h.update(hashlib.sha256(full_path.read_bytes()).hexdigest().encode())
        h.update(b"\n")
    h.update(chars.encode("utf-8"))
    return h.hexdigest()[:16]


def load_state() -> dict:
    try:
        return json.loads(STATE_FILE.read_text(encoding="utf-8"))
    except Exception:
        return {}


def save_state(state: dict) -> None:
    STATE_FILE.write_text(json.dumps(state, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def build_subset(font_name: str, chars: str, dry_run: bool) -> tuple[int, str]:
    """把 full/<font_name> 子集化到 fonts/<font_name>，返回 (字节数, 状态说明)。"""
    from fontTools import subset
    from fontTools.ttLib import TTFont

    full_path = FULL_DIR / font_name
    out_path = SUBSET_DIR / font_name
    if not full_path.exists():
        return 0, f"缺少全量字体 {full_path.relative_to(ROOT).as_posix()}，跳过"

    font = TTFont(full_path)
    cmap = font.getBestCmap()
    available = {chr(c) for c in cmap}
    unicodes = [ord(c) for c in chars if c in available]
    missing = sorted(set(chars) - available)

    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["*"]
    opts.name_IDs = ["*"]
    opts.notdef_outline = True
    opts.recalc_bounds = True
    opts.drop_tables = []

    sub = subset.load_font(full_path, opts)
    subsetter = subset.Subsetter(options=opts)
    subsetter.populate(unicodes=unicodes)
    subsetter.subset(sub)

    buf = io.BytesIO()
    subset.save_font(sub, buf, opts)
    data = buf.getvalue()

    if not dry_run:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        if not out_path.exists() or out_path.read_bytes() != data:
            out_path.write_bytes(data)

    note = f"{len(data) / 1024:.0f} KB（原 {full_path.stat().st_size / 1024:.0f} KB，缺字 {len(missing)} 个）"
    return len(data), note


def run_subset(dry_run: bool = False, force: bool = False) -> dict:
    """生成（或检查）字体子集，返回结构化结果供 build_posts.py 复用。

    返回字段：
      missing_full: 是否缺少 assets/fonts/full/ 全量备份目录
      skipped:      字符集未变化、跳过生成时为 True
      chars:        本次字符集大小
      fonts:        [{name, size, note}]
      total:        子集总字节数
    """
    if not FULL_DIR.is_dir():
        return {"missing_full": True, "skipped": False, "chars": 0, "fonts": [], "total": 0}
    # 任一源字体或目标子集缺失时不使用缓存跳过，避免补回字体后因 hash 相同而不生成
    if any(not (FULL_DIR / name).is_file() for name in FONT_NAMES):
        return {"missing_full": True, "skipped": False, "chars": 0, "fonts": [], "total": 0}

    chars = collect_chars()
    h = chars_hash(chars)
    state = load_state()
    same = state.get("hash") == h
    outputs_ready = all((SUBSET_DIR / name).is_file() and (SUBSET_DIR / name).stat().st_size > 0 for name in FONT_NAMES)

    # --check 与正式构建共用同一份可靠缓存（哈希已含源字体与参数版本，--check 写不写盘不影响子集内容）
    if same and outputs_ready and not force:
        return {"missing_full": False, "skipped": True, "chars": len(chars), "fonts": [], "total": 0}

    fonts = []
    total = 0
    for name in FONT_NAMES:
        size, note = build_subset(name, chars, dry_run=dry_run)
        total += size
        fonts.append({"name": name, "size": size, "note": note})

    if not dry_run:
        state["hash"] = h
        state["chars"] = len(chars)
        save_state(state)

    return {"missing_full": False, "skipped": False, "chars": len(chars), "fonts": fonts, "total": total}


def main() -> int:
    parser = argparse.ArgumentParser(description="生成字体子集（全量字体保留在 assets/fonts/full/）")
    parser.add_argument("--check", action="store_true", help="只检查，不写入文件")
    parser.add_argument("--force", action="store_true", help="忽略字符集缓存，强制重新生成")
    args = parser.parse_args()

    res = run_subset(dry_run=args.check, force=args.force)
    if res["missing_full"]:
        print(f"[WARN] 未找到全量字体目录 {FULL_DIR.relative_to(ROOT).as_posix()}，已跳过字体子集化")
        return 0
    if res["skipped"]:
        print(f"字体子集：字符集未变化（{res['chars']} 字符），跳过生成")
        return 0

    for f in res["fonts"]:
        print(f"字体子集：{f['name']} → {f['note']}")
    print(f"字体子集完成：字符 {res['chars']} 个，子集合计 {res['total'] / 1024:.0f} KB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
