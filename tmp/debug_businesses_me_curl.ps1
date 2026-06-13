param()

$base = 'http://localhost:3001/api'
$cred = @{ email = 'admin2@telfresh.com'; password = 'Admin123!' }

Write-Output 'STEP1: login'
$login = Invoke-RestMethod -Method Post -Uri ($base + '/auth/login') -ContentType 'application/json' -Body ($cred | ConvertTo-Json -Depth 5)

$token = $null
if ($null -ne $login.data -and $null -ne $login.data.token) { $token = $login.data.token }

if ([string]::IsNullOrWhiteSpace($token)) {
  Write-Output 'NO_TOKEN'
  exit 1
}

Write-Output ('TOKEN_PREFIX=' + $token.Substring(0, [Math]::Min(16, $token.Length)))

Write-Output 'STEP2: curl GET /businesses/me'
$headers = @('-H', ('Authorization: Bearer ' + $token))

# Print headers + body
$curlOutput = & curl.exe -s -i -X GET ($base + '/businesses/me') @headers
Write-Output $curlOutput
