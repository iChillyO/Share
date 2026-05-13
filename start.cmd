@echo off
echo Building Frontend...
cd filehost-client
call npm run build
if %errorlevel% neq 0 (
    echo Frontend build failed!
    exit /b %errorlevel%
)
cd ..
echo Starting Unified Server...
cd filehost-server
node server.js
