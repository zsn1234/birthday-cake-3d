# 打成两个 zip，分别发给两位好友
$ErrorActionPreference = "Stop"
$Root = $PSScriptRoot
Set-Location $Root

$date = Get-Date -Format "yyyyMMdd"
$parent = Split-Path $Root -Parent

$packs = @(
    @{
        Exe  = "生日快乐-响木天音.exe"
        Note = "使用说明-响木天音.txt"
        Zip  = "生日快乐-响木天音-$date.zip"
    },
    @{
        Exe  = "生日快乐-过劳.exe"
        Note = "使用说明-过劳.txt"
        Zip  = "生日快乐-过劳-$date.zip"
    }
)

Write-Host ""
$missing = $false
foreach ($p in $packs) {
    if (-not (Test-Path (Join-Path $Root $p.Exe))) {
        Write-Host "缺少 $($p.Exe)" -ForegroundColor Red
        $missing = $true
    }
}
if ($missing) {
    Write-Host ""
    Write-Host "请先双击「生成可执行程序.bat」生成两个 exe。" -ForegroundColor Yellow
    Read-Host "按回车退出"
    exit 1
}

foreach ($p in $packs) {
    $zip = Join-Path $parent $p.Zip
    if (Test-Path $zip) { Remove-Item -LiteralPath $zip -Force }
    $staging = Join-Path $env:TEMP ("bd-send-" + [guid]::NewGuid().ToString("n"))
    New-Item -ItemType Directory -Path $staging | Out-Null
    Copy-Item (Join-Path $Root $p.Exe) $staging
    Copy-Item (Join-Path $Root $p.Note) $staging
    Compress-Archive -Path (Join-Path $staging "*") -DestinationPath $zip -CompressionLevel Optimal
    Remove-Item -LiteralPath $staging -Recurse -Force
    Write-Host "已生成：$zip" -ForegroundColor Green
}

Write-Host ""
Write-Host "请分别发给两位好友，各发对应 zip 即可。" -ForegroundColor Cyan
Write-Host ""
