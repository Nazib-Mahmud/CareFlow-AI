@echo off
cd /d "%~dp0"
echo Starting CareFlow AI...
echo Open http://localhost:5000
echo Patient demo: patient@careflow.ai / demo1234
echo Provider demo: provider@careflow.ai / demo1234
call npm start
pause
