@echo off
title CYBER RANGE 2099 - Lanzador
echo ===================================================
echo           CYBER RANGE 2099
echo   Campo de Tiro Futurista 3D - Modos Practica y Combate
echo ===================================================
echo.
echo Iniciando servidor local y abriendo juego en tu navegador...
echo.
start "" http://localhost:8080/
python -m http.server 8080
pause
