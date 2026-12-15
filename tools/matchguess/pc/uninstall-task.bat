@echo off
for %%t in (0740 1310 1910) do schtasks /Delete /F /TN "HFH Match Guess %%t"
pause
