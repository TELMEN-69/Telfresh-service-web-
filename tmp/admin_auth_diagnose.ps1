param()

$base = 'http://localhost:3001/api'
$cred = @{ email = 'admin@telfresh.com'; password = 'Admin123!' }

Write-Output 'STEP1: login'
$login = Invoke-RestMethod -Method Post -Uri "$base/auth/login" -ContentType 'application/json' -Body ($cred | ConvertTo-Json -Depth 5)
$token = $login.token

if ([string]::IsNullOrWhiteSpace($token)) {
  Write-Output 'NO_TOKEN'
  exit 1
}

Write-Output ('TOKEN_PREFIX=' + $token.Substring(0, [Math]::Min(16, $token.Length)))

$headers = @{ Authorization = "Bearer $token" }

function PrintResp($name, $uri) {
  Write-Output ("---- " + $name + " ----")
  try {
    $resp = Invoke-WebRequest -Method Get -Uri $uri -Headers $headers -SkipHttpErrorCheck
    Write-Output ("STATUS=" + $resp.StatusCode)
    if ($null -ne $resp.Content -and $resp.Content.Trim().Length -gt 0) {
      Write-Output "BODY_BEGIN"
      Write-Output $resp.Content
      Write-Output "BODY_END"
    } else {
      Write-Output "BODY_EMPTY"
    }
    Write-Output ("RESP_HEADERS=" + ($resp.Headers | Out-String))
  } catch {
    Write-Output ("EXCEPTION=" + $_.Exception.Message)
  }
}

PrintResp 'auth_verify_role' "$base/auth/verify-role"
PrintResp 'admin_stats' "$base/admin/stats"
PrintResp 'analytics_dashboard' "$base/analytics/dashboard"
