param(
    [int]$Port = 8091,
    [string]$BindAddress = "127.0.0.1",
    [switch]$OpenBrowser
)

$ErrorActionPreference = "Stop"
$SiteRoot = Split-Path -Parent $MyInvocation.MyCommand.Definition
Set-Location $SiteRoot

# Find an open port starting from $Port if busy
function Test-PortAvailable([string]$Addr, [int]$TestPort) {
    try {
        $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Parse($Addr), $TestPort)
        $listener.Start()
        $listener.Stop()
        return $true
    } catch {
        return $false
    }
}

while (-not (Test-PortAvailable -Addr $BindAddress -TestPort $Port)) {
    $Port++
}

$Url = "http://${BindAddress}:${Port}/"
Write-Host "=================================================================" -ForegroundColor DarkYellow
Write-Host "  THE FIRST FLAME CODEX — Dark Souls Trilogy Archive Server" -ForegroundColor Yellow
Write-Host "  Root: $SiteRoot" -ForegroundColor Gray
Write-Host "  URL : $Url" -ForegroundColor Cyan
Write-Host "  Press Ctrl+C to stop the server." -ForegroundColor Gray
Write-Host "=================================================================" -ForegroundColor DarkYellow

if ($OpenBrowser) {
    Start-Process $Url
}

# Prefer Python's built-in http.server for fast multi-request static serving
$pyCmd = Get-Command python -ErrorAction SilentlyContinue
if ($pyCmd) {
    & python -m http.server $Port --bind $BindAddress --directory $SiteRoot
    exit $LASTEXITCODE
}

# Pure PowerShell TcpListener fallback (100% zero-dependency, non-admin)
$mimeMap = @{
    ".html" = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".svg"  = "image/svg+xml"
    ".png"  = "image/png"
    ".ico"  = "image/x-icon"
    ".md"   = "text/markdown; charset=utf-8"
}

$http = [System.Net.HttpListener]::new()
$http.Prefixes.Add($Url)
$http.Start()
try {
    while ($http.IsListening) {
        $ctx = $http.GetContext()
        $reqPath = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
        if ([string]::IsNullOrWhiteSpace($reqPath)) { $reqPath = "index.html" }
        $fullPath = Join-Path $SiteRoot ($reqPath -replace '/', '\')
        if ((Test-Path $fullPath -PathType Leaf)) {
            $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
            $ctx.Response.ContentType = if ($mimeMap.ContainsKey($ext)) { $mimeMap[$ext] } else { "application/octet-stream" }
            $bytes = [System.IO.File]::ReadAllBytes($fullPath)
            $ctx.Response.ContentLength64 = $bytes.Length
            $ctx.Response.StatusCode = 200
            $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
        } else {
            $ctx.Response.StatusCode = 404
        }
        $ctx.Response.OutputStream.Close()
    }
} finally {
    $http.Stop()
    $http.Close()
}
