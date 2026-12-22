# Peak tier list v3, nightly (Windows task, 23:00, WakeToRun): keeps the PC awake and runs tier3peak.js until 8 h. Resumable.
# Stop for one night: create hold.txt next to this file.
param([string]$PotGuide = 'D:\2nd Brain\_claude-temp\sim-master\tools\potguide', [int]$EndHour = 8, [int]$Workers = 16)
if (Test-Path (Join-Path $PSScriptRoot 'hold.txt')) { exit 0 }
if (Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*tier3peak.js*' }) { exit 0 }
Add-Type -Namespace W -Name P -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint f);'
[W.P]::SetThreadExecutionState([uint32]2147483649) | Out-Null
$env:PG = $PotGuide; $env:LIVE = '../../peak'; $env:NIGHT_END = "$EndHour"; $env:WORKERS = "$Workers"
Set-Location $PSScriptRoot
cmd /c "node tier3peak.js all >> night3peak.out 2>&1"
[W.P]::SetThreadExecutionState([uint32]2147483648) | Out-Null
