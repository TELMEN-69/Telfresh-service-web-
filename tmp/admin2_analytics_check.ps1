param()

$base = 'http://localhost:3001/api'
$cred = @{ email = 'admin2@telfresh.com'; password = 'Admin123!' }

Write-Output 'STEP1: login'
$login = Invoke-RestMethod -Method Post -Uri "$base/auth/login" -ContentType 'application/json' -Body ($cred | ConvertTo-Json -Depth 5)

$token = $null
if ($null -ne $login.data -and $null -ne $login.data.token) {
  $token = $login.data.token
}

if ([string]::IsNullOrWhiteSpace($token)) {
  Write-Output 'NO_TOKEN'
  exit 1
}

Write-Output ('TOKEN_PREFIX=' + $token.Substring(0, [Math]::Min(16, $token.Length)))

$headers = @{ Authorization = "Bearer $token" }

function Check($name, $uri) {
  Write-Output ("---- " + $name + " ----")
  try {
    $resp = Invoke-WebRequest -Method Get -Uri $uri -Headers $headers -UseBasicParsing -ErrorAction Stop
    Write-Output ("STATUS=" + $resp.StatusCode)
    if ($null -ne $resp.Content -and $resp.Content.Trim().Length -gt 0) {
      Write-Output 'BODY_BEGIN'
      Write-Output $resp.Content
      Write-Output 'BODY_END'
    } else {
      Write-Output 'BODY_EMPTY'
    }
  } catch {
    Write-Output ('EXCEPTION=' + $_.Exception.Message)

    try {
      if ($_.Exception.Response -and $_.Exception.Response.StatusCode) {
        $sc = $_.Exception.Response.StatusCode.value__
        Write-Output ("STATUS=" + $sc)
      }
    } catch {}

    try {
      if ($_.Exception.Response) {
        $stream = $_.Exception.Response.GetResponseStream()
        if ($null -ne $stream) {
          $reader = New-Object System.IO.StreamReader($stream)
          $body = $reader.ReadToEnd()
          if ($body) {
            Write-Output 'BODY_BEGIN'
            Write-Output $body
            Write-Output 'BODY_END'
          } else {
            Write-Output 'BODY_EMPTY'
          }
        } else {
          Write-Output 'RESPONSE_STREAM_NULL'
        }
      }
    } catch {
      Write-Output ('BODY_READ_ERROR=' + $_.Exception.Message)
    }
  }
}

Check 'analytics_dashboard' "$base/analytics/dashboard"
Check 'analytics_bookings' "$base/analytics/bookings?days=365"
Check 'admin_stats' "$base/admin/stats"
