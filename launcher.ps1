# 生日蛋糕本地启动器（自动开浏览器 + 内置网页服务）
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$Root = $PSScriptRoot
if (-not $Root) { $Root = Split-Path -Parent $MyInvocation.MyCommand.Path }
Set-Location -LiteralPath $Root

function Write-Ui([string]$Text, [string]$Color = "White") {
    Write-Host $Text -ForegroundColor $Color
}

function Find-PythonExe {
    $candidates = @()

    if (Get-Command py -ErrorAction SilentlyContinue) {
        try {
            $exe = & py -3 -c "import sys; print(sys.executable)" 2>$null
            if ($exe) { $candidates += $exe.Trim() }
        } catch { }
    }

    foreach ($name in @("python", "python3")) {
        if (Get-Command $name -ErrorAction SilentlyContinue) {
            $candidates += (Get-Command $name).Source
        }
    }

    foreach ($exe in $candidates | Select-Object -Unique) {
        if (-not (Test-Path -LiteralPath $exe)) { continue }
        try {
            $ver = & $exe -c "import sys; print(sys.version_info[0])" 2>$null
            if ($ver -eq "3") { return $exe }
        } catch { }
    }
    return $null
}

function Test-PortOpen([int]$Port) {
    try {
        $client = New-Object System.Net.Sockets.TcpClient
        $client.Connect("127.0.0.1", $Port)
        $client.Close()
        return $true
    } catch {
        return $false
    }
}

function Get-FreePort([int]$Start = 8080, [int]$End = 8095) {
    for ($p = $Start; $p -le $End; $p++) {
        if (-not (Test-PortOpen $p)) { return $p }
    }
    throw "端口 $Start-$End 均被占用，请关闭其他本地网页服务后重试。"
}

function Show-PythonHelp {
    Write-Ui "" 
    Write-Ui "  未检测到 Python 3，无法启动本地服务器。" "Red"
    Write-Ui ""
    Write-Ui "  请先安装 Python（安装时勾选 Add python.exe to PATH）：" "Yellow"
    Write-Ui "  https://www.python.org/downloads/" "Cyan"
    Write-Ui ""
    Write-Ui "  安装完成后，再次双击「启动生日快乐.bat」即可。" "Gray"
    Write-Ui ""
}

Clear-Host
Write-Ui "========================================" "Cyan"
Write-Ui "       🎂 生日快乐 · 本地启动器" "Cyan"
Write-Ui "========================================" "Cyan"
Write-Ui ""

$python = Find-PythonExe
if (-not $python) {
    Show-PythonHelp
    Read-Host "按回车键退出"
    exit 1
}

try {
    $port = Get-FreePort
} catch {
    Write-Ui $_.Exception.Message "Red"
    Read-Host "按回车键退出"
    exit 1
}

$url = "http://127.0.0.1:$port/"

Write-Ui "Python: $python" "DarkGray"
Write-Ui "正在启动网页服务（端口 $port）…" "Yellow"

$server = Start-Process -FilePath $python `
    -ArgumentList @("-m", "http.server", "$port") `
    -WorkingDirectory $Root `
    -WindowStyle Hidden `
    -PassThru

if (-not $server) {
    Write-Ui "启动失败，请重试。" "Red"
    Read-Host "按回车键退出"
    exit 1
}

$ready = $false
for ($i = 0; $i -lt 40; $i++) {
    Start-Sleep -Milliseconds 150
    if (Test-PortOpen $port) {
        $ready = $true
        break
    }
    if ($server.HasExited) {
        Write-Ui "网页服务意外退出，请检查是否缺少文件。" "Red"
        Read-Host "按回车键退出"
        exit 1
    }
}

if (-not $ready) {
    Write-Ui "服务启动超时，请稍后手动打开：$url" "Yellow"
} else {
    Write-Ui "已就绪，正在打开浏览器…" "Green"
    Start-Process $url
}

Write-Ui ""
Write-Ui "  浏览器地址：$url" "Cyan"
Write-Ui "  选「蛋糕一」或「蛋糕二」即可互动。" "White"
Write-Ui ""
Write-Ui "  ※ 不要直接双击 html 文件打开" "Yellow"
Write-Ui "  ※ 关闭本黑色窗口 = 结束派对（网页会打不开）" "Gray"
Write-Ui ""

try {
    Wait-Process -Id $server.Id
} catch {
    # 用户关闭窗口
} finally {
    if (-not $server.HasExited) {
        Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue
    }
}

Write-Ui "已关闭，谢谢游玩～ 🎂" "Green"
