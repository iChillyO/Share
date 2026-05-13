@echo off
echo.
echo  === Share - File Hosting ===
echo.

echo [1/2] Building frontend...
cd client
call npm install
call npm run build
if %errorlevel% neq 0 (
    echo Frontend build failed!
    exit /b %errorlevel%
)
cd ..

echo.
echo [2/2] Starting server...
cd server
call npm install
node server.js
