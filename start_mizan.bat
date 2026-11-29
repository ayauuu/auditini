@echo off
title Mizan RegTech - Lanceur Local
cd /d "C:\Users\abbas\Desktop\mizan"

start "Mizan Python Backend (127.0.0.1:8000)" cmd /k "py server.py"
timeout /t 2 /nobreak >nul

start "Mizan React Dashboard (localhost:5173)" cmd /k "cd mizan-dashboard && npm run dev"
timeout /t 3 /nobreak >nul

start "" "http://localhost:5173"