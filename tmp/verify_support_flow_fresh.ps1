$ErrorActionPreference = 'Stop'
$base = 'http://localhost:3001/api'
$ts = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
$email = "testuser$ts@example.com"
$pw = 'Password123!'
$name = 'Test User'

$regBody = @{ name = $name; email = $email; password = $pw } | ConvertTo-Json -Compress
$reg = Invoke-RestMethod -Method Post -Uri ($base + '/auth/register') -ContentType 'application/json' -Body $regBody
$token = $reg.data.token

$reqBody = @{
  businessName = 'Fresh Test Salon'
  businessCategory = 'Spa'
  suggestedCategory = ''
  phone = '+97699112233'
  businessEmail = 'info@test.example.com'
  address = 'UB'
  description = 'A test business upgrade request'
  message = 'Please upgrade my account to businessman.'
} | ConvertTo-Json -Compress

$resp = Invoke-RestMethod -Method Post -Uri ($base + '/support/requests/business-upgrade') -Headers @{ Authorization = "Bearer $token" } -ContentType 'application/json' -Body $reqBody

Write-Output ("REGISTERED={0}" -f $email)
Write-Output ("REQUEST_SUCCESS={0}" -f $resp.success)
Write-Output ("REQUEST_TYPE={0}" -f $resp.data.requestType)
Write-Output ("REQUEST_STATUS={0}" -f $resp.data.status)
