# Local Drive Sync Service for Paper Import LC Costing
# Automatically saves live costing data to D:\AI

Add-Type -AssemblyName System.Web -ErrorAction SilentlyContinue

$Port = 5050
$TargetDir = "D:\AI"
$AgentDir = if ($PSScriptRoot) { $PSScriptRoot } else { "d:\AI Agent" }
$LogFile = Join-Path $AgentDir "server.log"

# Ensure Target Directories exist
if (!(Test-Path $TargetDir)) {
    New-Item -ItemType Directory -Path $TargetDir -Force | Out-Null
}
$HistoryDir = Join-Path $TargetDir "history"
if (!(Test-Path $HistoryDir)) {
    New-Item -ItemType Directory -Path $HistoryDir -Force | Out-Null
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://127.0.0.1:$Port/")

try {
    $listener.Start()
    $msg = "[{0}] Local Sync Server started on http://127.0.0.1:{1}/ (Target: {2})" -f (Get-Date).ToString("s"), $Port, $TargetDir
    Add-Content -Path $LogFile -Value $msg
} catch {
    $err = "[{0}] Failed to start listener on port {1}: {2}" -f (Get-Date).ToString("s"), $Port, $_.Exception.Message
    Add-Content -Path $LogFile -Value $err
    exit 1
}

function Get-CostedCount {
    $files = Get-ChildItem -Path $TargetDir -Filter "LC_*.json" -File -ErrorAction SilentlyContinue
    if ($files) { return $files.Count }
    return 0
}

function Get-ContentType($filePath) {
    $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
    switch ($ext) {
        ".html" { return "text/html; charset=utf-8" }
        ".css"  { return "text/css; charset=utf-8" }
        ".js"   { return "application/javascript; charset=utf-8" }
        ".json" { return "application/json; charset=utf-8" }
        ".png"  { return "image/png" }
        ".jpg"  { return "image/jpeg" }
        ".svg"  { return "image/svg+xml" }
        default { return "application/octet-stream" }
    }
}

while ($true) {
    try {
        $context = $listener.GetContext()
    } catch {
        Start-Sleep -Milliseconds 100
        continue
    }

    try {
        $request = $context.Request
        $response = $context.Response

        # Add CORS Headers for all responses
        $response.Headers.Add("Access-Control-Allow-Origin", "*")
        $response.Headers.Add("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        $response.Headers.Add("Access-Control-Allow-Headers", "Content-Type, X-Requested-With, Accept")

        if ($request.HttpMethod -eq "OPTIONS") {
            $response.StatusCode = 200
            $response.Close()
            continue
        }

        $path = $request.Url.LocalPath

        # API: Status
        if ($path -eq "/api/status") {
            $count = Get-CostedCount
            $ledgerFile = Join-Path $TargetDir "costing_ledger.json"
            $ledger = @()
            if (Test-Path $ledgerFile) {
                try {
                    $ledgerContent = Get-Content -Raw -Path $ledgerFile -Encoding UTF8
                    $ledger = ConvertFrom-Json $ledgerContent
                } catch {}
            }
            $result = @{
                status = "ok"
                drive = $TargetDir
                count = $count
                ledgerCount = $ledger.Count
            }
            $jsonBytes = [System.Text.Encoding]::UTF8.GetBytes((ConvertTo-Json $result))
            $response.ContentType = "application/json; charset=utf-8"
            $response.ContentLength64 = $jsonBytes.Length
            $response.OutputStream.Write($jsonBytes, 0, $jsonBytes.Length)
            $response.Close()
            continue
        }

        # API: List all local LCs
        if ($path -eq "/api/list") {
            $ledgerFile = Join-Path $TargetDir "costing_ledger.json"
            $ledger = @()
            if (Test-Path $ledgerFile) {
                try {
                    $ledgerContent = Get-Content -Raw -Path $ledgerFile -Encoding UTF8
                    $ledger = ConvertFrom-Json $ledgerContent
                } catch {}
            }
            $files = Get-ChildItem -Path $TargetDir -Filter "LC_*.json" -File -ErrorAction SilentlyContinue
            $fileList = @()
            foreach ($f in $files) {
                $fileList += @{
                    name = $f.Name
                    lastModified = $f.LastWriteTime.ToString("yyyy-MM-dd HH:mm:ss")
                    size = $f.Length
                }
            }
            $result = @{
                status = "ok"
                drive = $TargetDir
                count = $files.Count
                files = $fileList
                ledger = $ledger
            }
            $jsonBytes = [System.Text.Encoding]::UTF8.GetBytes((ConvertTo-Json $result -Depth 5))
            $response.ContentType = "application/json; charset=utf-8"
            $response.ContentLength64 = $jsonBytes.Length
            $response.OutputStream.Write($jsonBytes, 0, $jsonBytes.Length)
            $response.Close()
            continue
        }

        # API: Load single LC
        if ($path -eq "/api/load") {
            $query = $request.Url.Query
            $lcNo = ""
            if ($query -match "lcNo=([^&]+)") {
                $rawMatch = $matches[1]
                try {
                    $lcNo = [System.Uri]::UnescapeDataString($rawMatch)
                } catch {
                    $lcNo = $rawMatch
                }
            }
            if ([string]::IsNullOrWhiteSpace($lcNo)) {
                $response.StatusCode = 400
                $response.Close()
                continue
            }
            $targetFile = Join-Path $TargetDir ("LC_" + $lcNo + ".json")
            if (Test-Path $targetFile) {
                $fileBytes = [System.IO.File]::ReadAllBytes($targetFile)
                $response.ContentType = "application/json; charset=utf-8"
                $response.ContentLength64 = $fileBytes.Length
                $response.OutputStream.Write($fileBytes, 0, $fileBytes.Length)
                $response.Close()
            } else {
                $response.StatusCode = 404
                $err = [System.Text.Encoding]::UTF8.GetBytes('{"status":"error","message":"LC file not found in D:\\AI"}')
                $response.ContentType = "application/json; charset=utf-8"
                $response.ContentLength64 = $err.Length
                $response.OutputStream.Write($err, 0, $err.Length)
                $response.Close()
            }
            continue
        }

        # API: Save Local to D:\AI
        if ($path -eq "/api/save-local" -and $request.HttpMethod -eq "POST") {
            $encoding = [System.Text.Encoding]::UTF8
            $reader = New-Object System.IO.StreamReader($request.InputStream, $encoding)
            $body = $reader.ReadToEnd()
            $payload = ConvertFrom-Json $body

            $lcNo = ""
            if ($payload.lcNo) { $lcNo = [string]$payload.lcNo }
            elseif ($payload.appState -and $payload.appState.lcInfo -and $payload.appState.lcInfo.lcNo) {
                $lcNo = [string]$payload.appState.lcInfo.lcNo
            }
            if ([string]::IsNullOrWhiteSpace($lcNo)) { $lcNo = "UNTITLED" }

            $costingSerial = ""
            if ($payload.costingSerial) { $costingSerial = [string]$payload.costingSerial }
            elseif ($payload.appState -and $payload.appState.costingSerial) {
                $costingSerial = [string]$payload.appState.costingSerial
            } else {
                $costingSerial = "SL-001"
            }

            # 1. Save main current file in D:\AI\LC_<lcNo>.json
            $mainFile = Join-Path $TargetDir ("LC_" + $lcNo + ".json")
            [System.IO.File]::WriteAllText($mainFile, $body, [System.Text.Encoding]::UTF8)

            # 2. Save timestamped copy in D:\AI\history\
            $ts = Get-Date -Format "yyyyMMdd_HHmmss"
            $safeSerial = $costingSerial -replace '[\\/:*?"<>|]', '_'
            $historyFile = Join-Path $HistoryDir ("LC_" + $lcNo + "_" + $safeSerial + "_" + $ts + ".json")
            [System.IO.File]::WriteAllText($historyFile, $body, [System.Text.Encoding]::UTF8)

            # 3. Update master ledger D:\AI\costing_ledger.json
            $ledgerFile = Join-Path $TargetDir "costing_ledger.json"
            $ledgerList = [System.Collections.ArrayList]::new()
            if (Test-Path $ledgerFile) {
                try {
                    $existing = Get-Content -Raw -Path $ledgerFile -Encoding UTF8 | ConvertFrom-Json
                    if ($existing -is [System.Array]) {
                        foreach ($item in $existing) { [void]$ledgerList.Add($item) }
                    } elseif ($existing) {
                        [void]$ledgerList.Add($existing)
                    }
                } catch {}
            }

            $entryIndex = -1
            for ($i = 0; $i -lt $ledgerList.Count; $i++) {
                if ($ledgerList[$i].lcNo -eq $lcNo) {
                    $entryIndex = $i
                    break
                }
            }

            $brand = ""
            $totalMt = 0
            $landedCostPerMt = 0
            $totalExpenses = 0

            if ($payload.appState -and $payload.appState.lcInfo) {
                if ($payload.appState.lcInfo.brandTitle) { $brand = [string]$payload.appState.lcInfo.brandTitle }
                if ($payload.appState.lcInfo.totalMt) { $totalMt = [double]$payload.appState.lcInfo.totalMt }
            }
            if ($payload.appState -and $payload.appState.calculated) {
                if ($payload.appState.calculated.baseCostPerMt) { $landedCostPerMt = [double]$payload.appState.calculated.baseCostPerMt }
                if ($payload.appState.calculated.totalExpensesBdt) { $totalExpenses = [double]$payload.appState.calculated.totalExpensesBdt }
            }

            $ledgerRecord = @{
                lcNo = $lcNo
                costingSerial = $costingSerial
                brand = $brand
                totalMt = $totalMt
                landedCostPerMt = $landedCostPerMt
                totalExpenses = $totalExpenses
                lastSaved = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
                fileName = "LC_" + $lcNo + ".json"
            }

            if ($entryIndex -ge 0) {
                $ledgerList[$entryIndex] = $ledgerRecord
            } else {
                [void]$ledgerList.Add($ledgerRecord)
            }

            $updatedLedgerJson = ConvertTo-Json $ledgerList -Depth 5
            [System.IO.File]::WriteAllText($ledgerFile, $updatedLedgerJson, [System.Text.Encoding]::UTF8)

            $totalCount = Get-CostedCount
            $responseObj = @{
                status = "success"
                message = "Saved to D:\AI successfully"
                drivePath = $mainFile
                totalCostedCount = $totalCount
                costingSerial = $costingSerial
                lcNo = $lcNo
                savedTime = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
            }

            $resBytes = [System.Text.Encoding]::UTF8.GetBytes((ConvertTo-Json $responseObj))
            $response.ContentType = "application/json; charset=utf-8"
            $response.ContentLength64 = $resBytes.Length
            $response.OutputStream.Write($resBytes, 0, $resBytes.Length)
            $response.Close()
            continue
        }

        # Serve static files from agent directory
        $relPath = $path.TrimStart("/").Replace("/", "\")
        if ([string]::IsNullOrWhiteSpace($relPath)) { $relPath = "index.html" }
        $fullPath = Join-Path $AgentDir $relPath

        if (Test-Path $fullPath -PathType Leaf) {
            $bytes = [System.IO.File]::ReadAllBytes($fullPath)
            $response.ContentType = Get-ContentType $fullPath
            $response.ContentLength64 = $bytes.Length
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
            $response.Close()
        } else {
            $response.StatusCode = 404
            $err = [System.Text.Encoding]::UTF8.GetBytes("Not Found")
            $response.ContentLength64 = $err.Length
            $response.OutputStream.Write($err, 0, $err.Length)
            $response.Close()
        }
    } catch {
        $logMsg = "[{0}] ERROR on request: {1}`n{2}" -f (Get-Date).ToString("s"), $_.Exception.Message, $_.ScriptStackTrace
        Add-Content -Path $LogFile -Value $logMsg
        try { $response.Close() } catch {}
    }
}
