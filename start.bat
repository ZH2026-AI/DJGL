@echo off
echo ========================================
echo   谦辉短剧管理系统 - 一键启动
echo ========================================
echo.
echo 正在启动后端服务 (端口 3000)...
start "短剧后端-3000" cmd /k "cd /d %~dp0backend && node src/app.js"
echo 正在启动前端服务 (端口 8080)...
start "短剧前端-8080" cmd /k "cd /d %~dp0frontend && npx vite --host"
echo.
echo 后端: http://localhost:3000
echo 前端: http://localhost:8080
echo.
timeout /t 3 /nobreak >nul
start http://localhost:8080
echo 浏览器已打开，可以开始开发了！
pause
