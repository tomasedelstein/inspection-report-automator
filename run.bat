@echo off
title Servidor de Informes LOTBA
echo ==========================================================
echo       INICIANDO GENERADOR DE INFORMES DE INFLUENCERS
echo ==========================================================
echo.
echo 1. Iniciando aplicacion Flask...
echo 2. Abriendo interfaz en el navegador web...
echo.

:: Open default browser in background
start "" "http://localhost:5000"

:: Run Flask app
python app.py

if %ERRORLEVEL% neq 0 (
    echo.
    echo [ERROR] Hubo un problema al iniciar la aplicacion.
    echo Asegurate de no tener otro proceso ocupando el puerto 5000.
    echo.
    pause
)
