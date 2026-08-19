@echo off
setlocal
cd /d "%~dp0"
echo ========================================
echo CareFlow AI - PostgreSQL Connection Test
echo ========================================
call npm run test:db
pause
