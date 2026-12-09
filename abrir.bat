@echo off
cd /d "%~dp0"
start "" /min python tools\servidor_editor.py
start "" http://127.0.0.1:8765/index.html
python tools\servidor_juego.py
