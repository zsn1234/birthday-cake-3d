# 发布到 GitHub

## 第一次上传

在项目根目录执行（把 `YOUR_USERNAME` 换成你的 GitHub 用户名）：

```bash
git init
git add .
git commit -m "feat: interactive 3D birthday cake (sailor & sporty themes)"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/birthday-cake-3d.git
git push -u origin main
```

或在 GitHub 网页新建空仓库 `birthday-cake-3d` 后，按页面提示推送。

## 用 GitHub CLI（已安装 gh 时）

```bash
gh auth login
gh repo create birthday-cake-3d --public --source=. --remote=origin --push
```

## 开启在线演示（GitHub Pages）

1. 仓库 **Settings** → **Pages**
2. **Build and deployment** → Source 选 **GitHub Actions**
3. 推送代码后，Actions 会自动部署
4. 访问：`https://YOUR_USERNAME.github.io/birthday-cake-3d/`

在线版需通过上述网址打开；吹蜡烛麦克风在 HTTPS 下可用。

## 发布 Release（可选）

打包好 exe 后：

```bash
gh release create v1.0.0 dist/BirthdayCake-Sailor.exe dist/BirthdayCake-Sporty.exe --title "v1.0.0" --notes "Windows 独立程序"
```

exe 不提交到 git，只在 Release 附件分发。
