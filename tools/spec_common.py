# PyInstaller 共用：按好友打包，体积更小
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

EXCLUDES_DIRS = {".git", "__pycache__", "tools", "dist", "build", ".cursor", "packs"}
EXCLUDES_EXT = {".zip", ".pyc", ".spec", ".exe"}
EXCLUDES_NAMES = {
    "launcher.ps1",
    "打包发送.ps1",
    "生日快乐蛋糕.exe",
    "生日快乐-响木天音.exe",
    "生日快乐-过劳.exe",
    "BirthdayCake-Sailor.exe",
    "BirthdayCake-Sporty.exe",
    "生成可执行程序.bat",
    "启动生日快乐.bat",
    "启动-响木天音.bat",
    "启动-过劳.bat",
    "START.bat",
}


def collect_datas(extra_exclude_files=None, extra_exclude_globs=None):
    extra_exclude_files = set(extra_exclude_files or [])
    extra_exclude_globs = extra_exclude_globs or []
    out = []

    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in EXCLUDES_DIRS]
        for name in filenames:
            if name.endswith(tuple(EXCLUDES_EXT)):
                continue
            if name in EXCLUDES_NAMES:
                continue
            src = os.path.join(dirpath, name)
            rel = os.path.relpath(src, ROOT).replace("\\", "/")
            if rel in extra_exclude_files:
                continue
            skip = False
            for pattern in extra_exclude_globs:
                if pattern in rel or rel.endswith(pattern):
                    skip = True
                    break
            if skip:
                continue
            dest_dir = os.path.dirname(rel)
            out.append((src, dest_dir if dest_dir else "."))
    return out
