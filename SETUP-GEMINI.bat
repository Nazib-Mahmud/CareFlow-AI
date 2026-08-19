@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0"
echo ========================================
echo CareFlow AI - Gemini Assistant Setup
echo ========================================
echo.
if not exist ".env" (
  copy /Y ".env.example" ".env" >nul
  echo Created .env from .env.example
)
echo.
echo IMPORTANT:
echo 1. Sign in to Google AI Studio with YOUR Google account.
echo 2. Open API Keys and choose Create API key.
echo 3. Copy the key. Never share it publicly or commit it to GitHub.
echo.
set /p "GKEY=Paste your Gemini API key here: "
if "%GKEY%"=="" (
  echo No key entered. Nothing changed.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -Command "$p='.env'; $c=Get-Content $p -Raw; if($c -match '(?m)^GEMINI_API_KEY=.*$'){ $c=[regex]::Replace($c,'(?m)^GEMINI_API_KEY=.*$','GEMINI_API_KEY=%GKEY%') } else { $c += \"`r`nGEMINI_API_KEY=%GKEY%`r`n\" }; if($c -match '(?m)^GEMINI_MODEL=.*$'){ $c=[regex]::Replace($c,'(?m)^GEMINI_MODEL=.*$','GEMINI_MODEL=gemini-3.5-flash-lite') } else { $c += \"GEMINI_MODEL=gemini-3.5-flash-lite`r`n\" }; Set-Content $p $c -NoNewline"
if errorlevel 1 (
  echo Failed to update .env
  pause
  exit /b 1
)
echo.
echo Key saved locally in .env.
echo Testing Gemini connection...
node scripts\test-gemini.js
if errorlevel 1 (
  echo.
  echo Gemini test failed. Check the key, internet connection, or API quota.
  echo CareFlow will still run with its local grounded assistant fallback.
  pause
  exit /b 1
)
echo.
echo GEMINI SETUP COMPLETE.
echo Restart RUN-CAREFLOW.bat if the server was already running.
pause
