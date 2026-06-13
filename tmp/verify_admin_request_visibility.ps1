$ErrorActionPreference = 'Stop'

# Login as admin2
$adminLogin = Get-Content 'tmp/admin2_login_payload.json' -Raw | ConvertFrom-Json
$loginBody = @{ email = $adminLogin.email; password = $adminLogin.password } | ConvertTo-Json -Compress
$loginRes = Invoke-RestMethod -Method Post -Uri 'http://localhost:3001/api/auth/login' -ContentType 'application/json' -Body $loginBody

$token = $loginRes.data.token
if (-not $token) { throw "Login succeeded but token missing" }

$headers = @{ Authorization = ("Bearer " + $token) }

# Submit a new admin request (user side)
$msg = ("ADMIN_REQUEST_VISIBILITY_{0}_{1}" -f (Get-Date -Format 'yyyyMMdd_HHmmss'), ([guid]::NewGuid().ToString().Substring(0,8)))
$reqBody = @{ type = 'other'; message = $msg } | ConvertTo-Json -Compress

$postRes = Invoke-RestMethod -Method Post -Uri 'http://localhost:3001/api/admin-requests' -ContentType 'application/json' -Body $reqBody -Headers $headers
if (-not $postRes.data.request.id) { throw "POST /api/admin-requests did not return request.id" }

$newId = $postRes.data.request.id

# Fetch admin list
$getRes = Invoke-RestMethod -Method Get -Uri 'http://localhost:3001/api/admin/requests' -Headers $headers
$requests = $getRes.data.requests

Write-Output ("POST_OK id=" + $newId)
Write-Output ("POST_OK message=" + $msg)
Write-Output ("ADMIN_LIST_COUNT=" + ($requests | Measure-Object).Count)

$found = $requests | Where-Object { $_.id -eq $newId -or $_.message -eq $msg } | Select-Object -First 1

if ($found) {
  Write-Output "FOUND"
  $found | Select-Object id,userId,type,status,adminReply,createdAt,message | ConvertTo-Json -Depth 6
} else {
  Write-Output "NOT_FOUND"
  Write-Output ("newId=" + $newId)
  Write-Output ("message=" + $msg)
  Write-Output "LATEST_5"
  ($requests | Select-Object -First 5) | Select-Object id,userId,type,status,adminReply,createdAt,message | ConvertTo-Json -Depth 6
}
