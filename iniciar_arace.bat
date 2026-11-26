@echo off
chcp 65001 >nul
title Arace - Inicializador do Sistema (Backend + Frontend)
cd /d "%~dp0"

echo ====================================================================
echo   ARACE - INICIANDO BACKEND E FRONTEND
echo ====================================================================

where python >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    python "%~dp0iniciar_arace.py"
) else (
    py "%~dp0iniciar_arace.py"
)

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [Aviso] O processo foi encerrado com codigo %ERRORLEVEL%.
    pause
)
