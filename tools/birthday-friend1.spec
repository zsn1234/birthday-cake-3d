# -*- mode: python ; coding: utf-8 -*-
import os
import sys

ROOT = os.path.abspath(os.path.join(SPECPATH, ".."))

sys.path.insert(0, os.path.join(ROOT, "tools"))
from spec_common import collect_datas

datas = collect_datas(
    extra_exclude_files={"friend2.html", "index.html", "test.html"},
    extra_exclude_globs=["assets/poster-sporty.png", "assets/poster-xinxia.png"],
)
datas.append((os.path.join(ROOT, "packs", "friend1", "birthday-app.json"), "."))

a = Analysis(
    [os.path.join(ROOT, "tools", "launcher.py")],
    pathex=[ROOT],
    binaries=[],
    datas=datas,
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
    name="BirthdayCake-Sailor",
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
