@echo off
setlocal
cd /d "%~dp0"
echo ========================================
echo CareFlow AI - First Time Setup
echo ========================================
where node >nul 2>nul || (echo Node.js is not installed. Install Node.js 20+ first.& pause & exit /b 1)
echo [1/2] Installing dependencies...
call npm install
if errorlevel 1 (echo npm install failed.& pause & exit /b 1)
if not exist ".env" copy /Y ".env.example" ".env" >nul
echo [2/2] Re-training deterministic demo ML models...
call npm run train
if errorlevel 1 (echo Model training failed.& pause & exit /b 1)
echo.
echo SETUP COMPLETE
echo Run RUN-CAREFLOW.bat next for temporary demo-memory mode.
echo For real persistent data, configure PostgreSQL with CONFIGURE-POSTGRES.bat first.
echo Optional: run SETUP-GEMINI.bat once to enable the proper conversational AI Assistant.
pause
