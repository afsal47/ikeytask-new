@echo off
REM Batch file to kill process on port 8080 (or specified port)
REM Usage: kill-port-windows.bat [port]

set PORT=%1
if "%PORT%"=="" set PORT=8080

echo 🔍 Looking for process on port %PORT%...

for /f "tokens=5" %%a in ('netstat -ano ^| findstr :%PORT%') do (
    echo 🛑 Killing process PID: %%a
    taskkill /PID %%a /F >nul 2>&1
)

timeout /t 1 /nobreak >nul

netstat -ano | findstr :%PORT% >nul
if errorlevel 1 (
    echo ✅ Port %PORT% is now free
) else (
    echo ⚠️  Port %PORT% may still be in use. Try running as Administrator.
)

pause
