$ErrorActionPreference = 'Stop'
$targetPrefix = '16be7bb8'

$adminLogin = Get-Content 'tmp/admin2_login_payload.json' -Raw | ConvertFrom-Json
$body = @{ email=$adminLogin.email; password=$adminLogin.password } | ConvertTo-Json -Compress

$login = Invoke-RestMethod -Method Post -Uri 'http://localhost:3001/api/auth/login' -ContentType 'application/json' -Body $body
$token = $login.data.token
$headers = @{ Authorization = "Bearer $token" }

$res = Invoke-RestMethod -Method Get -Uri 'http://localhost:3001/api/admin/requests' -Headers $headers
$requests = $res.data.requests

$target = $requests | Where-Object { $_.id -like ($targetPrefix + '*') } | Select-Object -First 1
$latestOther = $requests | Where-Object { $_.type -eq 'other' } | Select-Object -First 5

if ($target) {
  "TARGET_FOUND"
  ($target | Select-Object id,userId,type,status,adminReply,createdAt | ConvertTo-Json -Depth 6)
} else {
  "TARGET_NOT_FOUND_PREFIX"
}

"LATEST_OTHER_SAMPLES"
($latestOther | Select-Object id,userId,type,status,message,adminReply,createdAt | ConvertTo-Json -Depth 6)
