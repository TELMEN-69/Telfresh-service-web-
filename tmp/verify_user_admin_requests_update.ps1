$ErrorActionPreference = 'Stop'

# Login as admin2 (we'll use it as the "current user" too)
$adminLogin = Get-Content 'tmp/admin2_login_payload.json' -Raw | ConvertFrom-Json
$loginBody = @{ email = $adminLogin.email; password = $adminLogin.password } | ConvertTo-Json -Compress
$loginRes = Invoke-RestMethod -Method Post -Uri 'http://localhost:3001/api/auth/login' -ContentType 'application/json' -Body $loginBody

$token = $loginRes.data.token
if (-not $token) { throw "Login succeeded but token missing" }

$headers = @{ Authorization = ("Bearer " + $token) }

# Submit request
$msg = ("ADMIN_ME_UPDATE_TEST_{0}" -f (Get-Date -Format 'yyyyMMdd_HHmmss'))
$reqBody = @{ type = 'other'; message = $msg } | ConvertTo-Json -Compress

$postRes = Invoke-RestMethod -Method Post -Uri 'http://localhost:3001/api/admin-requests' -ContentType 'application/json' -Body $reqBody -Headers $headers
$newId = $postRes.data.request.id
if (-not $newId) { throw "POST /api/admin-requests did not return request.id" }

# Approve it (admin-only)
$adminReply = "APPROVED_BY_TEST_SCRIPT_$newId"
$updateBody = @{ status = 'approved'; adminReply = $adminReply } | ConvertTo-Json -Compress
$null = Invoke-RestMethod -Method Put -Uri ("http://localhost:3001/api/admin/requests/" + $newId) -ContentType 'application/json' -Body $updateBody -Headers $headers

# Fetch current user's admin requests and validate adminReply shows up
$getMe = Invoke-RestMethod -Method Get -Uri 'http://localhost:3001/api/me/admin-requests' -Headers $headers
$meRequests = $getMe.data.requests

$found = $meRequests | Where-Object { $_.id -eq $newId } | Select-Object -First 1

if (-not $found) {
  throw "Request not found in /api/me/admin-requests after approval. id=$newId"
}

Write-Output ("FOUND id=" + $found.id + " status=" + $found.status + " adminReply=" + $found.adminReply)

if ($found.status -ne 'approved') { throw "Expected status=approved but got $($found.status)" }
if (-not $found.adminReply -or $found.adminReply -ne $adminReply) { throw "Expected adminReply to match. Got=$($found.adminReply) Expected=$adminReply" }

Write-Output "OK"
