$ErrorActionPreference = 'Stop'

$email = 'auto_user_' + ([guid]::NewGuid().ToString().Substring(0,8)) + '@telfresh.com'
$password = 'User123!'

$body = @{
  name = 'Auto User'
  email = $email
  password = $password
} | ConvertTo-Json -Compress

$res = Invoke-RestMethod -Method Post -Uri 'http://localhost:3001/api/auth/register' -ContentType 'application/json' -Body $body

$loginBody = @{
  email = $email
  password = $password
} | ConvertTo-Json -Compress

$loginResp = Invoke-RestMethod -Method Post -Uri 'http://localhost:3001/api/auth/login' -ContentType 'application/json' -Body $loginBody

$userRole = $loginResp.data.user.role
$tokenPrefix = $loginResp.data.token.Substring(0,12)

Write-Output ("EMAIL=" + $email)
Write-Output ("ROLE=" + $userRole)
Write-Output ("TOKEN_PREFIX=" + $tokenPrefix)
