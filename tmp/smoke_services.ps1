$ErrorActionPreference = "Stop"

$loginBody = @{
  email = "admin@telfresh.com"
  password = "Admin123!"
} | ConvertTo-Json

$login = Invoke-RestMethod -Method Post -Uri "http://localhost:3001/api/auth/login" -ContentType "application/json" -Body $loginBody
$token = $login.data.token

$serviceBody = @{
  name = "Test Service"
  price = 1000
  duration = 60
  categoryId = "not-a-uuid"
  locationId = "not-a-uuid"
  description = "desc"
} | ConvertTo-Json

try {
  $res = Invoke-WebRequest `
    -Method Post `
    -Uri "http://localhost:3001/api/services" `
    -ContentType "application/json" `
    -Headers @{ Authorization = ("Bearer " + $token) } `
    -Body $serviceBody `
    -ErrorAction Stop

  Write-Output ("STATUS=" + $res.StatusCode)
  Write-Output $res.Content
}
catch {
  $resp = $_.Exception.Response
  if ($null -eq $resp) {
    Write-Output "STATUS=unknown"
    Write-Output $_.Exception.Message
    exit 0
  }

  $status = $resp.StatusCode.value__
  Write-Output ("STATUS=" + $status)

  $stream = $resp.GetResponseStream()
  if ($null -eq $stream) {
    Write-Output "No response stream available."
    exit 0
  }

  $reader = New-Object System.IO.StreamReader($stream)
  $content = $reader.ReadToEnd()
  Write-Output $content
}
