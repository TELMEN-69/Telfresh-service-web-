$ErrorActionPreference = 'Stop'
$loginUser = Invoke-RestMethod -Method Post -Uri 'http://localhost:3001/api/auth/login' -ContentType 'application/json' -Body '{"email":"john@example.com","password":"password123"}'
$userToken = $loginUser.data.token

$myRequests = Invoke-RestMethod -Method Get -Uri 'http://localhost:3001/api/support/my-requests' -Headers @{ Authorization = "Bearer $userToken" }
$existing = $myRequests.data.requests | Where-Object { $_.requestType -eq 'business_upgrade' -and $_.status -eq 'pending' } | Select-Object -First 1

if (-not $existing) {
  $businessBody = @{
    businessName = 'Tel Fresh Salon'
    businessCategory = 'Spa'
    suggestedCategory = ''
    phone = '+97699112233'
    businessEmail = 'info@telfresh.com'
    address = 'UB'
    description = 'Desc desc desc'
    message = 'Business upgrade request'
  } | ConvertTo-Json -Compress

  $userResp = Invoke-RestMethod -Method Post -Uri 'http://localhost:3001/api/support/requests/business-upgrade' -Headers @{ Authorization = "Bearer $userToken" } -ContentType 'application/json' -Body $businessBody
  Write-Output ("USER_STATUS={0};ID={1};REQTYPE={2};STATUS={3}" -f $userResp.success, $userResp.data.id, $userResp.data.requestType, $userResp.data.status)
  $requestId = $userResp.data.id
} else {
  Write-Output ("USER_STATUS=true;ID={0};REQTYPE={1};STATUS={2}" -f $existing.id, $existing.requestType, $existing.status)
  $requestId = $existing.id
}

$loginAdmin = Invoke-RestMethod -Method Post -Uri 'http://localhost:3001/api/auth/login' -ContentType 'application/json' -Body '{"email":"admin@telfresh.com","password":"Admin123!"}'
$adminToken = $loginAdmin.data.token

$adminList = Invoke-RestMethod -Method Get -Uri 'http://localhost:3001/api/admin/support/requests' -Headers @{ Authorization = "Bearer $adminToken" }
Write-Output ("ADMIN_COUNT={0}" -f $adminList.data.requests.Count)

$found = $adminList.data.requests | Where-Object { $_.id -eq $requestId } | Select-Object -First 1
if ($found) {
  Write-Output ("ADMIN_FOUND={0};STATUS={1};BUSINESS={2}" -f $found.id, $found.status, $found.businessName)

  if ($found.status -ne 'approved') {
    $approve = Invoke-RestMethod -Method Patch -Uri ("http://localhost:3001/api/admin/support/requests/{0}/approve" -f $found.id) -Headers @{ Authorization = "Bearer $adminToken" } -ContentType 'application/json' -Body '{"reason":"Approved"}'
    Write-Output ("APPROVED_STATUS={0};REQUEST_STATUS={1}" -f $approve.success, $approve.data.request.status)
  } else {
    Write-Output 'APPROVED_STATUS=true;REQUEST_STATUS=approved'
  }

  $refreshed = Invoke-RestMethod -Method Get -Uri 'http://localhost:3001/api/auth/refresh-session' -Headers @{ Authorization = "Bearer $userToken" }
  Write-Output ("REFRESH_ROLE={0};NEW_TOKEN={1}" -f $refreshed.data.user.role, $refreshed.data.token)
} else {
  Write-Output 'ADMIN_FOUND=NO'
}
