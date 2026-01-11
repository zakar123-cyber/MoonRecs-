@echo off
cd /d "%~dp0"
echo Starting Backend...
start "MoonRecs Backend" node server/server.js
echo Starting Frontend...
npm run start:frontend
pause
