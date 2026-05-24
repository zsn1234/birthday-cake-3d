# -*- mode: python ; coding: utf-8 -*-
# PyInstaller 规格：打成单个 exe，内嵌整个网站资源
import os

ROOT = os.path.abspath(os.path.join(SPECPATH, ".."))

EXCLUDES_DIRS = {".git", "__pycache__", "tools", "dist", "build", ".cursor"}
EXCLUDES_EXT = {".zip", ".pyc", ".spec"}


def collect_datas():
    out = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in EXCLUDES_DIRS]
        for name in filenames:
            if name.endswith(tuple(EXCLUDES_EXT)):
                continue
            if name in ("launcher.ps1", "打包发送.ps1"):
                continue
            src = os.path.join(dirpath, name)
            rel = os.path.relpath(src, ROOT)
            dest_dir = os.path.dirname(rel)
            out.append((src, dest_dir if dest_dir else "."))
    return out


a = Analysis(
    [os.path.join(ROOT, "tools", "launcher.py")],
    pathex=[ROOT],
    binaries=[],
    datas=collect_datas(),
    hiddenimports=[],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
)

pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name="生日快乐蛋糕",
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=True,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)
