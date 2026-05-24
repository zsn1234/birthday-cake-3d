# 自定义指南

## 1. 改祝福对象与蛋糕文字

编辑 `js/config.js`（可从 `js/config.example.js` 复制）：

| 字段 | 说明 |
|------|------|
| `wish` | 页面标题、浏览器标签 |
| `cakeSubtitle` | 蛋糕立牌副标题 |
| `cakeMessage` | 蛋糕主文案（默认「生日快乐」） |
| `emoji` | 标题前图标 |
| `posterUrl` | 场景正面大海报图片路径 |

## 2. 替换海报图

将图片放到 `assets/`，建议 PNG，约 1024×640：

- 航海主题：`assets/poster-sailor.png`
- 运动主题：`assets/poster-sporty.png`

## 3. 改 HTML 页面标题（可选）

`friend1.html` / `friend2.html` 里的 `<title>` 与 `#pageTitle` 会在运行时由 `config.js` 覆盖一部分，建议与 `config.js` 保持一致。

## 4. 打包成独立 exe

编辑 `packs/friend1/birthday-app.json` 与 `packs/friend2/birthday-app.json`：

```json
{
  "startPage": "friend1.html",
  "standalone": true,
  "exeTitle": "祝某某生日快乐",
  "friendName": "某某",
  "emoji": "⚓"
}
```

然后运行 `生成可执行程序.bat`，得到：

- `dist/BirthdayCake-Sailor.exe`
- `dist/BirthdayCake-Sporty.exe`

## 5. 只做一个蛋糕

删除或忽略另一套 `friend2` / `packs/friend2`，只保留一个 spec 打包即可。

## 6. 在线部署（GitHub Pages）

仓库 Settings → Pages → Source 选 **GitHub Actions** 或上传 `docs/` 静态站。  
注意：需通过 **http(s)** 访问，不能直接 `file://` 打开；Pages 域名即可。

麦克风吹蜡烛功能需 **HTTPS 或 localhost**。
