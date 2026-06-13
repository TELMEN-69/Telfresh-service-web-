$ErrorActionPreference = 'Stop'
$base = 'http://localhost:3001'

Write-Output '--- Logging in as admin ---'
$loginBody = @{ email = 'admin@telfresh.com'; password = 'Admin123!' } | ConvertTo-Json -Compress
$login = Invoke-RestMethod -Method Post -Uri "$base/api/auth/login" -ContentType 'application/json' -Body $loginBody
$token = $login.data.token
if (-not $token) { throw 'Login response missing token' }

$headers = @{
  Authorization = "Bearer $token"
}

Write-Output '--- Calling POST /api/locations (via curl.exe to capture body) ---'
$bodyObj = @{
  name = 'Curl Test Biz 3'
  address = '100 Main St'
  city = 'Ulaanbaatar'
  latitude = $null
  longitude = $null
  employeesCount = 4
  googleMapsUrl = 'https://www.google.com/maps?q=test'
}
$bodyJson = $bodyObj | ConvertTo-Json -Compress
Write-Output ("REQUEST_BODY=" + $bodyJson)

$authHeader = 'Authorization: Bearer ' + $token
$contentType = 'Content-Type: application/json'

# curl.exe returns body even on non-2xx; we print raw output.
$response = & curl.exe -sS -X POST "$base/api/locations" -H $authHeader -H $contentType --data $bodyJson
Write-Output '--- RAW_RESPONSE ---'
Write-Output $response
