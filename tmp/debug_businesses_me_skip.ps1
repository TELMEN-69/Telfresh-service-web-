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
$headers = @{ Authorization = ("Bearer " + $token) }

Write-Output 'STEP2: GET /businesses/me'

# Try to avoid throw on non-2xx
try {
  $resp = Invoke-WebRequest -Method Get -Uri ($base + '/businesses/me') -Headers $headers -UseBasicParsing -SkipHttpErrorCheck -ErrorAction SilentlyContinue
  if ($null -eq $resp) {
    Write-Output 'RESP_NULL'
    exit 2
  }
  Write-Output ('STATUS=' + $resp.StatusCode)
  if ($null -ne $resp.Content -and $resp.Content.Trim().Length -gt 0) {
    Write-Output 'BODY_BEGIN'
    Write-Output $resp.Content
    Write-Output 'BODY_END'
  } else {
    Write-Output 'BODY_EMPTY'
  }
} catch {
  Write-Output ('EXCEPTION=' + $_.Exception.Message)
}
