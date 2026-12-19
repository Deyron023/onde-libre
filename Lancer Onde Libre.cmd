@echo off
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js est necessaire pour lancer la version locale.
  pause
  exit /b 1
)
echo Adresse du jeu dans ton navigateur : http://127.0.0.1:8788/
node serveur-local.cjs
if errorlevel 1 pause
