@echo off
setlocal
cd /d "%~dp0"
title RAKIB'S EDUCATION - Local Preview

echo.
echo ==============================================
echo   RAKIB'S EDUCATION - LOCAL PREVIEW
echo ==============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed.
  echo Install Node.js 22 LTS from https://nodejs.org/
  echo Then double-click this file again.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm was not found. Reinstall Node.js 22 LTS.
  pause
  exit /b 1
)

node -e "const v=process.versions.node.split('.').map(Number); if (!(v[0]>22 || (v[0]===22 && v[1]>=12) || (v[0]===20 && v[1]>=19))) process.exit(1)"
if errorlevel 1 (
  echo [ERROR] This project needs Node.js 22.12+ or 20.19+.
  echo Install Node.js 22 LTS, then run this file again.
  pause
  exit /b 1
)

if not exist ".env" (
  echo [NOTICE] .env file was not found.
  if exist ".env.example" (
    copy ".env.example" ".env" >nul
    echo Created .env from .env.example.
    echo Add your Supabase public URL and publishable key to .env
    echo before expecting login, exam data and results to work.
  )
)

if not exist "node_modules" (
  echo Installing project packages for the first time...
  call npm install
  if errorlevel 1 (
    echo [ERROR] Package installation failed.
    pause
    exit /b 1
  )
)

echo.
echo Starting local website...
echo Keep this window open while using the preview.
echo Website address: http://localhost:5173
echo Press Ctrl+C in this window to stop the server.
echo.
start "" cmd /c "timeout /t 5 /nobreak >nul ^& start http://localhost:5173"
call npm run dev -- --host 127.0.0.1
