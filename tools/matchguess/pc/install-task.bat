@echo off
rem Match Guess automatisch: richtet die Windows-Aufgaben ein (07:40, 13:10, 19:10 Uhr).
rem Jeder Lauf: Instanz wcygarch einloggen (Relay nur passiv), Match-Guess-Daten hochladen, Prognose rechnet GitHub.
setlocal
set "DIR=D:\HFH\mg-auto"
set "REPO=%DIR%\fly-high-hub"
if not exist "%REPO%\.git" (
  mkdir "%DIR%" 2>nul
  git clone --depth 20 https://github.com/EmderBeast/fly-high-hub.git "%REPO%" || (echo git clone fehlgeschlagen & pause & exit /b 1)
)
for /f "delims=" %%p in ('where python') do (set "PY=%%p" & goto :found)
echo python nicht gefunden & pause & exit /b 1
:found
set "PYW=%PY:python.exe=pythonw.exe%"
if not exist "%PYW%" set "PYW=%PY%"
set "SCRIPT=%REPO%\tools\matchguess\pc\mg_auto.py"
schtasks /Create /F /SC DAILY /ST 07:40 /TN "HFH Match Guess 0740" /TR "\"%PYW%\" \"%SCRIPT%\"" >nul && echo Aufgabe 07:40 eingerichtet
schtasks /Create /F /SC DAILY /ST 13:10 /TN "HFH Match Guess 1310" /TR "\"%PYW%\" \"%SCRIPT%\"" >nul && echo Aufgabe 13:10 eingerichtet
schtasks /Create /F /SC DAILY /ST 19:10 /TN "HFH Match Guess 1910" /TR "\"%PYW%\" \"%SCRIPT%\"" >nul && echo Aufgabe 19:10 eingerichtet
echo.
echo Test jetzt sofort:  "%PY%" "%SCRIPT%"
echo Log: D:\HFH\game-capture-setup\captures\matchguess\auto.log
pause
