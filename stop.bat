@echo off

echo Stopping DJGL System...
echo.

taskkill /f /im node.exe >nul 2>nul

echo All services stopped.
echo.
pause
