@echo off
setlocal
cd /d "%~dp0"
echo ========================================
echo CareFlow AI - Configure PostgreSQL
echo ========================================
where node >nul 2>nul || (echo Node.js is not installed.& pause & exit /b 1)
node scripts\configure-database.js
if errorlevel 1 (pause & exit /b 1)
echo.
echo Testing the database connection...
call npm run test:db
if errorlevel 1 (
  echo.
  echo The URL was saved, but connection test failed.
  echo Check PostgreSQL service, username, password, host and database name.
  pause
  exit /b 1
)
echo.
echo POSTGRESQL CONFIGURATION COMPLETE
pause
