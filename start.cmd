@echo off
title Share - File Hosting
echo.
echo  ==============================
echo    Share - File Hosting Server
echo  ==============================
echo.

echo [1/3] Installing dependencies...
cd server
call npm install --silent
cd ..
cd client
call npm install --silent
cd ..

echo.
echo [2/3] Starting backend server...
start "Share Server" cmd /k "cd server && node server.js"

echo [3/3] Starting frontend dev server...
timeout /t 2 >nul
start "Share Client" cmd /k "cd client && npm start"

echo.
echo  ================================
echo   Both servers are starting!
echo   Backend:  http://localhost:3001
echo   Frontend: http://localhost:81
echo  ================================
echo.
pause
