# PyInstaller 打包共用逻辑
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

EXCLUDES_DIRS = {".git", "__pycache__", "tools", "dist", "build", ".cursor"}
EXCLUDES_EXT = {".zip", ".pyc", ".spec", ".exe"}

# 各好友独立包：不打包另一位的页面与海报（减小体积）
FRIEND_EXCLUDES = {
    "friend1": {
        "friend2.html",
        "assets/poster-xinxia.png",
        "index.html",
    },
    "friend2": {
        "friend1.html",
        "assets/poster-sailor.png",
        "index.html",
    },
}


def collect_datas(friend_key=None):
    skip_rel = set()
    if friend_key and friend_key in FRIEND_EXCLUDES:
        skip_rel = FRIEND_EXCLUDES[friend_key]

    out = []
    marker = os.path.join(ROOT, "tools", "embedded", friend_key, ".start-page")
    if friend_key and os.path.isfile(marker):
        out.append((marker, "."))

    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in EXCLUDES_DIRS]
        rel_dir = os.path.relpath(dirpath, ROOT)
        if rel_dir != "." and rel_dir.split(os.sep)[0] in EXCLUDES_DIRS:
            continue

        for name in filenames:
            if name.endswith(tuple(EXCLUDES_EXT)):
                continue
            if name in ("launcher.ps1", "打包发送.ps1", "spec_util.py"):
                continue
            if name.endswith(".exe"):
                continue

            src = os.path.join(dirpath, name)
            rel = os.path.relpath(src, ROOT).replace("\\", "/")
            if rel in skip_rel:
                continue
            if rel.startswith("tools/"):
                continue

            dest_dir = os.path.dirname(rel)
            out.append((src, dest_dir if dest_dir else "."))
    return out
