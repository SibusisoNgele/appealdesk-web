param(
    [int]$Port = 8000,
    [switch]$Open
)

$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$DevServerPy = Join-Path $RootDir "dev-server.py"

function Find-PythonExe {
    # 1. Check standard user install directories first (avoids WindowsApps Store stub)
    $candidates = Get-ChildItem -Path "$env:LOCALAPPDATA\Programs\Python\Python*\python.exe" -ErrorAction SilentlyContinue |
        Sort-Object FullName -Descending
    foreach ($cand in $candidates) {
        if (Test-Path $cand.FullName) { return $cand.FullName }
    }

    # 2. Check PATH (skipping WindowsApps stub)
    $cmd = Get-Command python -ErrorAction SilentlyContinue
    if ($cmd -and $cmd.Source -notlike "*WindowsApps*") {
        return $cmd.Source
    }

    return $null
}

$pythonExe = Find-PythonExe
if ($pythonExe -and (Test-Path $DevServerPy)) {
    $argsList = @($DevServerPy, "--port", "$Port")
    if ($Open) { $argsList += "--open" }
    & $pythonExe @argsList
    exit $LASTEXITCODE
}

# Pure PowerShell (.NET HttpListener) fallback if Python is unavailable
$prefix = "http://localhost:$Port/"
$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add($prefix)
try { $listener.Prefixes.Add("http://127.0.0.1:$Port/") } catch {}
$listener.Start()

$mimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".webmanifest" = "application/manifest+json; charset=utf-8"
    ".png"  = "image/png"
    ".jpg"  = "image/jpeg"
    ".jpeg" = "image/jpeg"
    ".svg"  = "image/svg+xml"
    ".ico"  = "image/x-icon"
    ".txt"  = "text/plain; charset=utf-8"
}

Write-Host ""
Write-Host "  Local development server running at: $prefix" -ForegroundColor Cyan
Write-Host "  Serving directory: $RootDir"
Write-Host "  Press Ctrl+C to stop."
Write-Host ""

if ($Open) {
    Start-Process $prefix
}

try {
    while ($listener.IsListening) {
        $ctx = $listener.GetContext()
        if ($ctx.Request.Url.Host -eq "127.0.0.1") {
            $ctx.Response.StatusCode = 302
            $ctx.Response.RedirectLocation = "http://localhost:$Port$($ctx.Request.Url.PathAndQuery)"
            $ctx.Response.Close()
            continue
        }
        $reqPath = $ctx.Request.Url.AbsolutePath
        if ($reqPath -eq "/") { $reqPath = "/index.html" }

        $relPath = $reqPath.TrimStart("/").Replace("/", [System.IO.Path]::DirectorySeparatorChar)
        $fullPath = [System.IO.Path]::GetFullPath((Join-Path $RootDir $relPath))

        if (-not $fullPath.StartsWith($RootDir, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $fullPath -PathType Leaf)) {
            $ctx.Response.StatusCode = 404
            $bytes = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
            $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
            $ctx.Response.Close()
            continue
        }

        $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
        $ctx.Response.ContentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
        $ctx.Response.Headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        $ctx.Response.Headers["Referrer-Policy"] = "no-referrer-when-downgrade"
        $ctx.Response.Headers["Cross-Origin-Opener-Policy"] = "same-origin-allow-popups"
        $bytes = [System.IO.File]::ReadAllBytes($fullPath)
        $ctx.Response.ContentLength64 = $bytes.Length
        $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
        $ctx.Response.Close()
    }
} finally {
    $listener.Stop()
    $listener.Close()
}
