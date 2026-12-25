# Starts the finished container and asks it for two pages.
$ErrorActionPreference = 'Stop'
$box = "taak-start-$($env:BUILD_TAG -replace '[^\w.-]', '-')"
docker run -d --rm --name $box -p 127.0.0.1::3000 $env:IMAGE | Out-Null
if ($LASTEXITCODE) { throw 'The container did not start.' }
try {
    $address = 'http://' + (docker port $box 3000/tcp | Select-Object -First 1)
    $up = $false
    foreach ($i in 1..30) {
        try { if ((Invoke-WebRequest "$address/api/health" -UseBasicParsing -TimeoutSec 3).StatusCode -eq 200) { $up = $true; break } } catch { Start-Sleep 1 }
    }
    if (-not $up) { docker logs $box; throw 'The shop did not answer within 30 seconds.' }
    if ((Invoke-WebRequest "$address/shop" -UseBasicParsing -TimeoutSec 20).Content -notmatch 'Copper kettle') { throw 'The shop page does not show its products.' }
    Write-Host 'The shop starts and shows its products.'
} finally { docker stop $box | Out-Null }
