@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if %ERRORLEVEL% EQU 0 (
  py -3 "%~dp0launcher\koali_launcher.py" --console
  exit /b
)
where python >nul 2>nul
if %ERRORLEVEL% EQU 0 (
  python "%~dp0launcher\koali_launcher.py" --console
  exit /b
)
where uv >nul 2>nul
if %ERRORLEVEL% EQU 0 (
  uv run --python 3.13 --no-project python "%~dp0launcher\koali_launcher.py" --console
  exit /b
)
echo [Koali] Python unavailable. Install Python 3 before launching.
exit /b 1
