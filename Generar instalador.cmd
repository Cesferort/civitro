@echo off
setlocal
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo Hace falta Node.js 20 o superior: https://nodejs.org
  pause
  exit /b 1
)

if not exist node_modules (
  echo Instalando dependencias...
  call npm ci
  if errorlevel 1 goto error
)

echo Generando instalador...
call npm run dist
if errorlevel 1 goto error

echo.
echo Listo. El instalador esta en la carpeta dist.
start "" "%~dp0dist"
pause
exit /b 0

:error
echo.
echo Algo ha fallado. Revisa los mensajes de arriba.
pause
exit /b 1
