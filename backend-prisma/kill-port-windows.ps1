# PowerShell script to kill process on a specific port
# Usage: .\kill-port-windows.ps1 [port]

param(
    [int]$Port = 8080
)

Write-Host "🔍 Looking for process on port $Port..." -ForegroundColor Yellow

$connection = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue

if ($connection) {
    $processId = $connection.OwningProcess
    $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
    
    if ($process) {
        Write-Host "📦 Found process: $($process.ProcessName) (PID: $processId)" -ForegroundColor Cyan
        Write-Host "🛑 Killing process..." -ForegroundColor Yellow
        
        Stop-Process -Id $processId -Force
        Start-Sleep -Seconds 1
        
        # Verify it's killed
        $verify = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue
        if (-not $verify) {
            Write-Host "✅ Successfully killed process on port $Port" -ForegroundColor Green
        } else {
            Write-Host "⚠️  Process may still be running. Try running as Administrator." -ForegroundColor Red
        }
    } else {
        Write-Host "❌ Could not find process details" -ForegroundColor Red
    }
} else {
    Write-Host "✅ No process found on port $Port" -ForegroundColor Green
}
