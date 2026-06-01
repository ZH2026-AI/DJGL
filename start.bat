@echo off
cd /d "%~dp0"

echo Starting DJGL System...
echo.

echo [1] Backend port 3000
start "Backend" cmd /k cd /d %CD%\backend ^& D:\node.js\node.exe src\app.js ^& pause

timeout /t 4 /nobreak >nul

echo [2] Frontend port 8080
start "Frontend" cmd /k cd /d %CD%\frontend ^& D:\node.js\node.exe node_modules\vite\bin\vite.js --host --port 8080 ^& pause

echo.
echo Waiting for frontend build...
timeout /t 8 /nobreak >nul

echo [3] Opening browser...
start http://localhost:8080

echo.
echo ============================================
echo   Backend:  http://localhost:3000
echo   Frontend: http://localhost:8080
echo ============================================
echo.
pause
