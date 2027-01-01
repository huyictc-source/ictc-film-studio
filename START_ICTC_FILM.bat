@echo off
chcp 65001 >nul
title ICTC Film Studio v1.1.0 — Phan mem dung phim chuyen nghiep
cd /d "%~dp0"

if not exist "node_modules" (
  echo [ICTC Film] Dang cai dat thu vien lan dau...
  call npm install
)

echo [ICTC Film] Khoi dong ICTC Film Studio tai http://localhost:5175 ...
start "" "http://localhost:5175"
call npm run dev
pause
