@echo off
chcp 65001 >nul
title TDOCUT Studio — Local NLE Video Editor
cd /d "%~dp0"

if not exist "node_modules" (
  echo [TDOCUT] Dang cai dat thu vien lan dau...
  call npm install
)

echo [TDOCUT] Khoi dong TDOCUT Studio tai http://localhost:5175 ...
start "" "http://localhost:5175"
call npm run dev
pause
