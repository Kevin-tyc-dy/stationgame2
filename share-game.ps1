# 沒有 Python 的教室電腦使用 Windows 內建的網路元件。
# 僅提供清單內的遊戲檔，按 Ctrl+C 或關閉分享視窗即停止。
param([switch]$LocalOnly)
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)

function Select-StationNetwork {
    $items = @(
        foreach ($card in [Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces()) {
            if ($card.OperationalStatus -ne "Up") { continue }
            $properties = $card.GetIPProperties()
            foreach ($record in $properties.UnicastAddresses) {
                $ip = $record.Address.IPAddressToString
                if ($ip -match '^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)') {
                    [pscustomobject]@{IP=$ip; Name=$card.Name; HasGateway=$properties.GatewayAddresses.Count -gt 0}
                }
            }
        }
    )
    if (!$items.Count) { throw "請先連上教室 Wi-Fi 或校內有線網路，再啟動教室分享。" }
    $items = @($items | Sort-Object HasGateway -Descending)
    if ($items.Count -eq 1) { return $items[0].IP }
    Write-Host "請選擇學生可以連到的教室網路。"
    for ($n=0; $n -lt $items.Count; $n++) {
        Write-Host ("  {0}   {1}   {2}" -f ($n+1),$items[$n].Name,$items[$n].IP)
    }
    do {
        $number = Read-Host "輸入編號，按 Enter 選第一個網路"
        if (!$number) { $number = "1" }
    } until ($number -match '^[1-9][0-9]?$' -and [int]$number -le $items.Count)
    return $items[([int]$number-1)].IP
}

function New-StationResponse([string]$type, [byte[]]$body, [string]$status="200 OK") {
    $header = "HTTP/1.1 $status`r`nConnection: close`r`nContent-Type: $type`r`nContent-Length: $($body.Length)`r`nCache-Control: no-cache`r`nX-Content-Type-Options: nosniff`r`n`r`n"
    $prefix = [Text.Encoding]::ASCII.GetBytes($header)
    $packet = [byte[]]::new($prefix.Length + $body.Length)
    $prefix.CopyTo($packet,0)
    $body.CopyTo($packet,$prefix.Length)
    return ,$packet
}

# 預先讀入固定檔案，網址不參與檔案路徑的組合。
$assets = @{
    'text/html; charset=utf-8' = @('index.html','teacher.html')
    'text/css; charset=utf-8' = @('classroom.css','school.css','patrol.css','wings.css','join-game.css','teacher.css')
    'application/javascript; charset=utf-8' = @(
        'classroom.js','school.js','practice.js','journal.js','lost.js','patrol.js',
        'patrol-bank.js','wings.js','three.min.js','qrcode.js','join-game.js',
        'station-data.js','teacher-share.js','teacher.js','voice.js','voice-lines.js'
    )
    'image/jpeg' = @('station-welcome.jpg')
}
$files = @{}
foreach ($type in $assets.Keys) {
    foreach ($name in $assets[$type]) {
        $path = Join-Path $PSScriptRoot $name
        if (!(Test-Path -LiteralPath $path -PathType Leaf)) { throw "請完整解壓縮遊戲資料夾，缺少 $name" }
        $files["/$name"] = New-StationResponse $type ([IO.File]::ReadAllBytes($path))
    }
}
# 角色語音音檔（voice 資料夾，可有可無）：只收「數字、英文小寫、減號」組成的 .mp3 / .m4a 檔名。
$voiceDir = Join-Path $PSScriptRoot 'voice'
if (Test-Path -LiteralPath $voiceDir -PathType Container) {
    foreach ($item in Get-ChildItem -LiteralPath $voiceDir -File) {
        if ($item.Name -cmatch '^[0-9a-z-]{1,40}\.(mp3|m4a)$') {
            $type = if ($item.Extension -eq '.m4a') { 'audio/mp4' } else { 'audio/mpeg' }
            $files["/voice/$($item.Name)"] = New-StationResponse $type ([IO.File]::ReadAllBytes($item.FullName))
        }
    }
}
$files["/"] = $files["/index.html"]
$files["/api/health"] = New-StationResponse "application/json" ([Text.Encoding]::ASCII.GetBytes('{"ok":true,"lanBattle":false}'))
$missing = New-StationResponse "text/plain" ([Text.Encoding]::ASCII.GetBytes("Not Found")) "404 Not Found"
$address = if ($LocalOnly) { "127.0.0.1" } else { Select-StationNetwork }
$port = if ($env:PORT) { [int]$env:PORT } else { 8765 }
if ($port -lt 1 -or $port -gt 65535) { throw "PORT 必須為 1 到 65535。" }
$limit = [Math]::Min(65535, $port + 10)
while ($true) {
    $server = [Net.Sockets.TcpListener]::new([ipaddress]::Parse($address),$port)
    try {
        $server.ExclusiveAddressUse = $true
        $server.Start(192)
        break
    } catch {
        $server.Stop()
        if ($port -eq $limit) { throw }
        $port++
    }
}
$clients = [Collections.ArrayList]::new()
try {
    $url = "http://${address}:$port/"
    Write-Host "小小站務員　教室分享"
    Write-Host "遊戲首頁  $url"
    Write-Host "請讓學生連上教室網路，點首頁「掃碼遊玩」放大 QR Code。"
    Write-Host "本視窗需保持開啟。按 Ctrl+C 或關閉視窗停止分享。"
    if (!$LocalOnly) {
        try { Start-Process -FilePath $url }
        catch { Write-Host "請在瀏覽器開啟上方網址。" }
    }
    # 避免一臺尚未送出請求的裝置阻塞其他學生的下載。
    while ($true) {
        while ($clients.Count -lt 192 -and $server.Pending()) {
            $client = $server.AcceptTcpClient()
            $stream = $client.GetStream()
            $buffer = [byte[]]::new(16384)
            $null = $clients.Add(@{
                Client=$client; Stream=$stream; Buffer=$buffer; Size=0; Writing=$false
                Deadline=[DateTime]::UtcNow.AddSeconds(10)
                Task=$stream.ReadAsync($buffer,0,$buffer.Length)
            })
        }
        for ($i=$clients.Count-1; $i -ge 0; $i--) {
            $c = $clients[$i]
            try {
                if ($c.Deadline -gt [DateTime]::UtcNow) {
                    if (!$c.Task.IsCompleted) { continue }
                    if (!$c.Writing -and $c.Task.Result -gt 0) {
                        $c.Size += $c.Task.Result
                        $head = [Text.Encoding]::ASCII.GetString($c.Buffer,0,$c.Size)
                        if (!$head.Contains("`r`n`r`n") -and $c.Size -lt $c.Buffer.Length) {
                            $c.Task = $c.Stream.ReadAsync($c.Buffer,$c.Size,$c.Buffer.Length-$c.Size)
                            continue
                        }
                        $reply = $missing
                        if ($head -cmatch '^GET (/[^? ]*)(?:\?[^ ]*)? HTTP/1\.[01]\r\n' -and $files.ContainsKey($Matches[1])) {
                            $reply = $files[$Matches[1]]
                        }
                        $c.Writing = $true
                        $c.Deadline = [DateTime]::UtcNow.AddSeconds(45)
                        $c.Task = $c.Stream.WriteAsync($reply,0,$reply.Length)
                        continue
                    }
                }
            } catch [System.IO.IOException] {}
            $c.Client.Close()
            $clients.RemoveAt($i)
        }
        Start-Sleep -Milliseconds 12
    }
} finally {
    $server.Stop()
    foreach ($c in $clients) { $c.Client.Close() }
}

