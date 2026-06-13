$ErrorActionPreference = 'Stop'
$base = 'http://localhost:3001'

Write-Output '--- Logging in as admin ---'
$loginBody = @{ email = 'admin@telfresh.com'; password = 'Admin123!' } | ConvertTo-Json -Compress
$login = Invoke-RestMethod -Method Post -Uri "$base/api/auth/login" -ContentType 'application/json' -Body $loginBody
$token = $login.data.token
if (-not $token) { throw 'Login response missing token' }

$authHeader = 'Authorization: Bearer ' + $token
$bodyFile = 'tmp/location_body_curl.json'

Write-Output '--- Calling POST /api/locations via curl.exe (raw output) ---'
# curl.exe will print raw body even on non-2xx. We also print HTTP status via -w.
$response = curl.exe -sS -X POST "$base/api/locations" `
  -H $authHeader `
  -H 'Content-Type: application/json' `
  --data-binary "@$bodyFile" `
  -w "`nHTTP_STATUS=%{http_code}"

Write-Output '--- RAW_RESPONSE ---'
Write-Output $response
