@echo off
echo 正在停止前后端服务...
taskkill /FI "WINDOWTITLE eq 短剧后端-3000*" /T /F 2>nul
taskkill /FI "WINDOWTITLE eq 短剧前端-8080*" /T /F 2>nul
echo 已停止所有服务
pause
