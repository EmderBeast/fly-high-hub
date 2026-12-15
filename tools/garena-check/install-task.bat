@echo off
rem Garena-Pruefung: richtet die Windows-Aufgaben ein.
rem  - sonntags 10:30 ganzer Pruefung (Instanz WCYgarch, Relay nur passiv, nichts kaufen, kein Match)
rem  - taeglich 10:00 und 17:00 nur Versionspruefung; ganzer Lauf nur nach einem Garena-Update
rem Der Code liegt im Klon D:\HFH\mg-auto\fly-high-hub, den die Match-Guess-Laeufe aktuell halten.
setlocal
set "REPO=D:\HFH\mg-auto\fly-high-hub"
if not exist "%REPO%\.git" (
  echo Erst tools\matchguess\pc\install-task.bat ausfuehren (legt den Klon an). & pause & exit /b 1
)
set "BOTPY=%USERPROFILE%\Downloads\HFH-Bot\HFH-Bot\.venv\Scripts\pythonw.exe"
if not exist "%BOTPY%" (echo HFH-Bot-Python nicht gefunden: %BOTPY% & pause & exit /b 1)
set "SCRIPT=%REPO%\tools\garena-check\garena_check.py"
schtasks /Create /F /SC WEEKLY /D SUN /ST 10:30 /TN "HFH Garena-Pruefung Woche" /TR "\"%BOTPY%\" \"%SCRIPT%\"" >nul && echo Aufgabe sonntags 10:30 eingerichtet
schtasks /Create /F /SC DAILY /ST 10:00 /TN "HFH Garena-Pruefung Update 1000" /TR "\"%BOTPY%\" \"%SCRIPT%\" --if-update" >nul && echo Aufgabe taeglich 10:00 eingerichtet
schtasks /Create /F /SC DAILY /ST 17:00 /TN "HFH Garena-Pruefung Update 1700" /TR "\"%BOTPY%\" \"%SCRIPT%\" --if-update" >nul && echo Aufgabe taeglich 17:00 eingerichtet
echo.
echo Test jetzt sofort:  "%BOTPY:pythonw=python%" "%SCRIPT%"
echo Bericht: D:\HFH\game-capture-setup\captures\garena_check\
pause
