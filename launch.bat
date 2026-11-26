@echo off
title Paper Import LC Costing System
echo ========================================================
echo   Starting Paper Import LC Costing Software
echo   Storage Folder: D:\AI
echo ========================================================

:: Check if Local Sync Service is already running on port 5050
netstat -ano | findstr ":5050" | findstr "LISTENING" >nul
if %errorlevel% neq 0 (
    echo Starting Local Drive Sync Service in background...
    start /min powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0local_sync_server.ps1"
    timeout /t 1 /nobreak >nul
) else (
    echo Local Sync Service is already running on port 5050.
)

echo Opening in default web browser...
start http://127.0.0.1:5050/index.html
exit
