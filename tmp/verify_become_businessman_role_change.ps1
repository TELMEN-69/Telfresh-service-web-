$ErrorActionPreference = 'Stop'

$base = 'http://localhost:3001'

# Create a non-admin user
$email = 'auto_become_user_' + ([guid]::NewGuid().ToString().Substring(0,8)) + '@telfresh.com'
$password = 'User123!'

$registerBody = @{
  name = 'Auto Become User'
  email = $email
  password = $password
} | ConvertTo-Json -Compress

Write-Output ("--- Register user: " + $email)
$null = Invoke-RestMethod -Method Post -Uri ($base + '/api/auth/register') -ContentType 'application/json' -Body $registerBody

# Login as that user
$loginBodyUser = @{ email = $email; password = $password } | ConvertTo-Json -Compress
$userLoginRes = Invoke-RestMethod -Method Post -Uri ($base + '/api/auth/login') -ContentType 'application/json' -Body $loginBodyUser

$userToken = $userLoginRes.data.token
if (-not $userToken) { throw "User login succeeded but token missing" }

$headersUser = @{ Authorization = ("Bearer " + $userToken) }

# Submit become_businessman request
$msg = ("BECOME_BUSINESSMAN_TEST_{0}" -f (Get-Date -Format 'yyyyMMdd_HHmmss'))
$reqBody = @{ type = 'become_businessman'; message = $msg } | ConvertTo-Json -Compress

Write-Output '--- Submit /api/admin-requests (become_businessman) ---'
$postRes = Invoke-RestMethod -Method Post -Uri ($base + '/api/admin-requests') -ContentType 'application/json' -Body $reqBody -Headers $headersUser
$requestId = $postRes.data.request.id
if (-not $requestId) { throw 'POST /api/admin-requests did not return request.id' }

Write-Output ("REQUEST_ID=" + $requestId)

# Approve as admin2
$adminLogin = Get-Content 'tmp/admin2_login_payload.json' -Raw | ConvertFrom-Json
$loginBodyAdmin = @{ email = $adminLogin.email; password = $adminLogin.password } | ConvertTo-Json -Compress
$adminLoginRes = Invoke-RestMethod -Method Post -Uri ($base + '/api/auth/login') -ContentType 'application/json' -Body $loginBodyAdmin

$adminToken = $adminLoginRes.data.token
if (-not $adminToken) { throw 'Admin login succeeded but token missing' }

$headersAdmin = @{ Authorization = ("Bearer " + $adminToken) }

$adminReply = ("APPROVED_TO_BUSINESSMAN_BY_TEST_" + $requestId)

$updateBody = @{
  status = 'approved'
  adminReply = $adminReply
} | ConvertTo-Json -Compress

Write-Output '--- Approve via PUT /api/admin/requests/:id ---'
$null = Invoke-RestMethod -Method Put -Uri ($base + '/api/admin/requests/' + $requestId) -ContentType 'application/json' -Body $updateBody -Headers $headersAdmin

# Login again as user and verify role changed to businessman
Write-Output '--- Re-login as user and verify role=businessman ---'
$userLoginRes2 = Invoke-RestMethod -Method Post -Uri ($base + '/api/auth/login') -ContentType 'application/json' -Body $loginBodyUser
$userRole2 = $userLoginRes2.data.user.role

Write-Output ("USER_ROLE=" + $userRole2)
if ($userRole2 -ne 'businessman') {
  throw ("Expected role to be businessman, got: " + $userRole2)
}

# Optional: check /api/me/admin-requests reflects approval + adminReply
$getMe = Invoke-RestMethod -Method Get -Uri ($base + '/api/me/admin-requests') -Headers $headersUser
$meRequests = $getMe.data.requests

$found = $meRequests | Where-Object { $_.id -eq $requestId } | Select-Object -First 1
if (-not $found) { throw "Request not found in /api/me/admin-requests after approval. id=$requestId" }

Write-Output ("FOUND status=" + $found.status + " adminReply=" + $found.adminReply)

if ($found.status -ne 'approved') { throw "Expected status=approved but got $($found.status)" }
if (-not $found.adminReply -or $found.adminReply -ne $adminReply) {
  throw ("Expected adminReply to match. Got=$($found.adminReply) Expected=$adminReply")
}

Write-Output 'OK'
