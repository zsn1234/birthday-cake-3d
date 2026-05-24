# 🎂 Birthday Cake 3D · 互动生日蛋糕

中文 | [自定义说明](docs/CUSTOMIZE.md)

在浏览器里旋转、吹蜡烛、吃蛋糕的 **3D 生日祝福** 小项目。内置 **航海风** 与 **运动风** 两套场景，可打包成 **Windows 单文件 exe** 发给朋友（对方无需安装 Python）。

![主题](https://img.shields.io/badge/主题-航海%20%7C%20运动-blue) ![Three.js](https://img.shields.io/badge/Three.js-r160-black) ![License](https://img.shields.io/badge/license-MIT-green)

## ✨ 功能

- 三层可交互 3D 蛋糕（拖动旋转、滚轮缩放）
- 吹蜡烛 → 拔蜡烛 → 吃蛋糕 → 复原
- 可选麦克风吹气（需 localhost / HTTPS）
- 场景主题环境（船与海洋 / 体育场跑道）
- 正面生日海报墙、生日快乐歌播放器
- 可分别打包两个独立 exe，各进各的主题页

## 🚀 快速开始

### 在线预览（开发）

```bash
git clone https://github.com/YOUR_USERNAME/birthday-cake-3d.git
cd birthday-cake-3d
python -m http.server 8080
```

浏览器打开：<http://localhost:8080>

> 不要用 `file://` 直接打开 html，模块脚本会失败。

### Windows：一键 exe（送给朋友）

1. 安装 [Python 3](https://www.python.org/downloads/)（仅**你**打包时需要）
2. 修改 `js/config.js` 里的名字与祝福（见 [CUSTOMIZE.md](docs/CUSTOMIZE.md)）
3. 双击 **`生成可执行程序.bat`**
4. 将 `dist/BirthdayCake-Sailor.exe` 与 `dist/BirthdayCake-Sporty.exe` 发给朋友

朋友 **双击 exe** 即可，无需安装任何东西。

## 📁 结构

```
├── index.html          # 选蛋糕首页（开发预览）
├── friend1.html        # 航海风蛋糕
├── friend2.html        # 运动风蛋糕
├── js/config.js        # 祝福与主题配置
├── assets/             # 海报图片
├── packs/              # 各 exe 启动配置
├── tools/              # 启动器与 PyInstaller 规格
└── vendor/three.min.js # 离线 Three.js
```

## 🎨 两套主题

| 页面 | 风格 | 默认角色（示例） |
|------|------|------------------|
| friend1 | 航海 · 船与海岛 | 小明 |
| friend2 | 运动 · 跑道赛场 | 小红 |

在 `js/config.js` 中改成你朋友的昵称即可。

## 🛠 技术栈

- Three.js（本地 `vendor/three.min.js`，可离线渲染）
- 原生 ES Modules，无构建步骤
- PyInstaller 打包可选

## 📄 许可

[MIT](LICENSE) — 可自由使用、修改与再分发。祝使用愉快，生日快乐 🎉
