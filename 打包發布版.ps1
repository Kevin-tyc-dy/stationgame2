# 打包發布版：把遊戲需要的檔案複製進「小小站務員-發布版.zip」。
# 用法：在遊戲資料夾開 PowerShell，輸入
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\打包發布版.ps1
# 不會刪除或修改任何專案檔案。舊的發布版 zip 會先移到「開發資料」資料夾。
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
Add-Type -AssemblyName System.IO.Compression.FileSystem

# 一定要有的檔案。teacher.html、teacher.js、teacher.css、station-data.js、teacher-share.js
# 是老師頁與題目分享用的，index.html 也會載入其中兩個，少了遊戲會出錯。
$required = @(
    'index.html', 'teacher.html',
    'three.min.js', 'school.js', 'classroom.js', 'practice.js', 'journal.js', 'lost.js',
    'patrol.js', 'patrol-bank.js', 'wings.js', 'join-game.js', 'qrcode.js',
    'station-data.js', 'teacher-share.js', 'teacher.js', 'voice.js', 'voice-lines.js',
    'school.css', 'classroom.css', 'patrol.css', 'wings.css', 'join-game.css', 'teacher.css',
    'lan_server.py', 'share-game.ps1', '啟動單機版.bat', '啟動教室分享.bat',
    '單機版說明.txt', 'qrcode.LICENSE.txt'
)
# 有就打包，沒有就略過並提醒。
$optional = @('啟動對戰伺服器.bat', 'station-cover.png')
# 開場背景圖：iPad 版改用 station-welcome.jpg，舊版是 station-welcome.png，兩個都有就都放。
$welcome = @(@('station-welcome.jpg', 'station-welcome.png') | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf })

$missing = @($required | Where-Object { -not (Test-Path -LiteralPath $_ -PathType Leaf) })
if ($welcome.Count -eq 0) { $missing += 'station-welcome.jpg' }
if ($missing.Count -gt 0) {
    Write-Host '缺少下列檔案，沒有打包：' -ForegroundColor Red
    $missing | ForEach-Object { Write-Host "  $_" }
    exit 1
}
$found = @($optional | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf })
$skipped = @($optional | Where-Object { -not (Test-Path -LiteralPath $_ -PathType Leaf) })
$files = @($required) + $welcome + $found
# 角色語音音檔：voice 資料夾裡的 .mp3 / .m4a 一起打包（沒有音檔時遊戲會用內建語音）。
$voice = @()
if (Test-Path -LiteralPath 'voice' -PathType Container) {
    $voice = @(Get-ChildItem -LiteralPath 'voice' -File | Where-Object { $_.Extension -in '.mp3', '.m4a' } | ForEach-Object { 'voice\' + $_.Name })
}
$files += $voice

$zipName = '小小站務員-發布版.zip'
$zipPath = Join-Path $PSScriptRoot $zipName
if (Test-Path -LiteralPath $zipPath) {
    $dev = Join-Path $PSScriptRoot '開發資料'
    New-Item -ItemType Directory -Force -Path $dev | Out-Null
    $old = Join-Path $dev ('小小站務員-發布版-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.zip')
    Move-Item -LiteralPath $zipPath -Destination $old
    Write-Host "舊的發布版已移到 $old"
}

# 先複製到暫存資料夾再壓縮，壓縮完只清掉這個暫存資料夾。
$stage = Join-Path ([IO.Path]::GetTempPath()) ('station-release-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $stage | Out-Null
try {
    if ($voice.Count -gt 0) { New-Item -ItemType Directory -Path (Join-Path $stage 'voice') | Out-Null }
    foreach ($f in $files) { Copy-Item -LiteralPath $f -Destination (Join-Path $stage $f) }
    [IO.Compression.ZipFile]::CreateFromDirectory($stage, $zipPath, [IO.Compression.CompressionLevel]::Optimal, $false)
} finally {
    Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue
}

# 打開 zip 核對檔案數量。
$zip = [IO.Compression.ZipFile]::OpenRead($zipPath)
try { $count = $zip.Entries.Count } finally { $zip.Dispose() }
if ($count -ne $files.Count) {
    Write-Host "zip 裡有 $count 個檔案，應該是 $($files.Count) 個，請重新執行。" -ForegroundColor Red
    exit 1
}
Write-Host "已建立 $zipName，共 $count 個檔案。" -ForegroundColor Green
if ($voice.Count -gt 0) { Write-Host "其中角色語音音檔 $($voice.Count) 個。" } else { Write-Host '沒有 voice 資料夾的音檔，遊戲會用內建語音。' -ForegroundColor Yellow }
if ($skipped.Count -gt 0) { Write-Host ('沒有找到，未打包：' + ($skipped -join '、')) -ForegroundColor Yellow }
