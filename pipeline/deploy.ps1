# Asks Render to update one shop with the commit that was just tested.
$ErrorActionPreference = 'Stop'
if ($env:HOOK -notmatch '^https://api\.render\.com/deploy/') { throw 'The saved address is not a Render deploy hook.' }
$join = if ($env:HOOK.Contains('?')) { '&' } else { '?' }
try { Invoke-RestMethod -Method Post -TimeoutSec 60 ($env:HOOK + $join + 'ref=' + $env:GIT_COMMIT) | Out-Null } catch { throw 'Render did not accept the update.' }
Write-Host 'Render is updating the shop. This takes a few minutes.'
