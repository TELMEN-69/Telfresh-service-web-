$ErrorActionPreference = "Stop"
$base = "http://localhost:3001/api"

# login
$bodyObj = @{ email = "admin2@telfresh.com"; password = "Admin123!" }
$bodyJson = $bodyObj | ConvertTo-Json -Compress
$loginResp = Invoke-RestMethod -Method Post -Uri ($base + "/auth/login") -ContentType "application/json" -Body $bodyJson
$token = $loginResp.data.token
$user = $loginResp.data.user

Write-Output ("login.user.role=" + $user.role)
Write-Output ("token_prefix=" + $token.Substring(0,12))

# verify-role required admin
$requiredRole = "admin"
$headers = @{ Authorization = ("Bearer " + $token) }

$verifyUri = $base + "/auth/verify-role?requiredRole=" + [uri]::EscapeDataString($requiredRole)
$verifyResp = Invoke-RestMethod -Method Get -Uri $verifyUri -Headers $headers

Write-Output ("verify.success=" + $verifyResp.success)
Write-Output ("verify.data=" + ($verifyResp.data | ConvertTo-Json -Compress))
