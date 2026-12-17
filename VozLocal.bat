@echo off
title VozLocal - Estudio MP3 Local
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js no esta instalado. Descargalo desde https://nodejs.org e intentalo de nuevo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Instalando dependencias por primera vez...
  call npm install
  if errorlevel 1 (
    echo Error al instalar dependencias.
    pause
    exit /b 1
  )
)

if not exist "dist" (
  echo Compilando VozLocal por primera vez...
  call npm run build
  if errorlevel 1 (
    echo Error al compilar la aplicacion.
    pause
    exit /b 1
  )
)

echo Iniciando VozLocal en http://localhost:3000 ...
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:3000"
set NODE_ENV=production
call npx tsx server.ts
pause
