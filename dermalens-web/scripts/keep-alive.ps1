# Makes one small read from the Supabase database so the free project stays active.
# Run by the Windows scheduled task "DermaLens Supabase keep-alive".
# The database blocks the public key, so this uses the server key from .env.local.
# It is sent only to the Supabase project. Keys and data are never written to the log.
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$logDir = Join-Path $env:LOCALAPPDATA 'DermaLens'
$log = Join-Path $logDir 'keep-alive.log'
New-Item -ItemType Directory -Force $logDir | Out-Null

function Write-Log($text) {
  $lines = @(Get-Content $log -ErrorAction SilentlyContinue | Select-Object -Last 199)
  $lines + "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $text" | Set-Content $log -Encoding utf8
}

try {
  $settings = @{}
  foreach ($line in Get-Content (Join-Path (Split-Path $PSScriptRoot) '.env.local')) {
    if ($line -match '^\s*([A-Z_]+)\s*=\s*(.*?)\s*$') { $settings[$Matches[1]] = $Matches[2].Trim('"', "'") }
  }
  $url = $settings['NEXT_PUBLIC_SUPABASE_URL']
  $key = $settings['SUPABASE_SECRET_KEY']
  if (-not $url -or -not $key) { throw 'Supabase settings missing from .env.local' }
} catch {
  Write-Log "FAILED $($_.Exception.Message)"
  exit 1
}

# Wi-Fi may still be connecting just after sign-in, so try for about five minutes.
for ($try = 1; $try -le 10; $try++) {
  try {
    # Supabase rejects server keys from browser-like user agents, which is PowerShell's default.
    $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 20 -UserAgent 'dermalens-keep-alive' -Headers @{ apikey = $key } `
      -Uri "$($url.TrimEnd('/'))/rest/v1/profiles?select=id&limit=1"
    Write-Log "OK $($r.StatusCode)"
    exit 0
  } catch {
    $problem = $_.Exception.Message
    if ($try -lt 10) { Start-Sleep -Seconds 30 }
  }
}
Write-Log "FAILED $problem"
exit 1
