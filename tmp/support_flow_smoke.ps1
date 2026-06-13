$ErrorActionPreference = 'Stop'

$base = 'http://localhost:3001/api'
$stamp = Get-Date -Format 'yyyyMMddHHmmss'
$message = "Support smoke test $stamp"
$replyText = "Admin reply smoke test $stamp"

function Login([string]$email, [string]$password) {
  $body = @{ email = $email; password = $password } | ConvertTo-Json
  return Invoke-RestMethod -Method Post -Uri ($base + '/auth/login') -ContentType 'application/json' -Body $body
}

function AuthHeader([string]$token) {
  return @{ Authorization = "Bearer $token" }
}

$adminLogin = Login 'admin@telfresh.com' 'Admin123!'
$userLogin = Login 'john@example.com' 'password123'

$adminToken = $adminLogin.data.token
$userToken = $userLogin.data.token

Write-Host "ADMIN_LOGIN_OK=$([bool]$adminToken)"
Write-Host "USER_LOGIN_OK=$([bool]$userToken)"

$createdBody = @{
  category = 'technical'
  message = $message
} | ConvertTo-Json

$created = Invoke-RestMethod -Method Post -Uri ($base + '/support/requests') -Headers (AuthHeader $userToken) -ContentType 'application/json' -Body $createdBody
$requestId = $created.data.id

Write-Host "CREATED_REQUEST_ID=$requestId"
Write-Host "CREATED_STATUS=$($created.data.status)"
Write-Host "CREATED_MESSAGE=$($created.data.message)"

$userHistory = Invoke-RestMethod -Method Get -Uri ($base + '/support/my-requests') -Headers (AuthHeader $userToken)
$userCount = @($userHistory.data.requests).Count
$userHasRequest = @($userHistory.data.requests | Where-Object { $_.id -eq $requestId }).Count -gt 0
Write-Host "USER_HISTORY_COUNT=$userCount"
Write-Host "USER_HISTORY_HAS_CREATED_REQUEST=$userHasRequest"

$adminList = Invoke-RestMethod -Method Get -Uri ($base + '/admin/support/requests') -Headers (AuthHeader $adminToken)
$adminCount = @($adminList.data.requests).Count
$adminHasRequest = @($adminList.data.requests | Where-Object { $_.id -eq $requestId }).Count -gt 0
Write-Host "ADMIN_LIST_COUNT=$adminCount"
Write-Host "ADMIN_LIST_HAS_CREATED_REQUEST=$adminHasRequest"

$permissionStatus = 'none'
try {
  Invoke-RestMethod -Method Get -Uri ($base + '/admin/support/requests') -Headers (AuthHeader $userToken) | Out-Null
  $permissionStatus = 'unexpected-success'
} catch {
  if ($_.Exception.Response -and $_.Exception.Response.StatusCode) {
    $permissionStatus = $_.Exception.Response.StatusCode.value__
  } else {
    $permissionStatus = 'error'
  }
}
Write-Host "USER_ADMIN_ENDPOINT_STATUS=$permissionStatus"

$replyBody = @{
  reply = $replyText
  status = 'answered'
} | ConvertTo-Json

$reply = Invoke-RestMethod -Method Patch -Uri ($base + "/admin/support/requests/$requestId/reply") -Headers (AuthHeader $adminToken) -ContentType 'application/json' -Body $replyBody
Write-Host "REPLY_STATUS=$($reply.data.status)"
Write-Host "REPLY_TEXT=$($reply.data.adminReply)"

$userAfter = Invoke-RestMethod -Method Get -Uri ($base + '/support/my-requests') -Headers (AuthHeader $userToken)
$updated = @($userAfter.data.requests | Where-Object { $_.id -eq $requestId }) | Select-Object -First 1
Write-Host "USER_AFTER_STATUS=$($updated.status)"
Write-Host "USER_AFTER_REPLY=$($updated.adminReply)"
Write-Host "USER_AFTER_ISREADBYUSER=$($updated.isReadByUser)"

$notifications = Invoke-RestMethod -Method Get -Uri ($base + '/notifications/me') -Headers (AuthHeader $userToken)
$notificationCount = @($notifications.data.notifications).Count
$notificationUnread = $notifications.data.unreadCount
$hasSupportAnswerNotification = @($notifications.data.notifications | Where-Object { $_.type -eq 'support_request_answered' -and $_.link -eq '/help' }).Count -gt 0
Write-Host "USER_NOTIFICATIONS_COUNT=$notificationCount"
Write-Host "USER_UNREAD_NOTIFICATIONS=$notificationUnread"
Write-Host "USER_HAS_SUPPORT_ANSWER_NOTIFICATION=$hasSupportAnswerNotification"

$adminNotifications = Invoke-RestMethod -Method Get -Uri ($base + '/notifications/me') -Headers (AuthHeader $adminToken)
$adminSupportNotif = @($adminNotifications.data.notifications | Where-Object { $_.type -eq 'support_request_created' -and $_.link -eq '/admin/support' }).Count -gt 0
Write-Host "ADMIN_HAS_SUPPORT_CREATE_NOTIFICATION=$adminSupportNotif"
