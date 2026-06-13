param()

$base = 'http://localhost:3001/api'
$cred = @{ email = 'admin@telfresh.com'; password = 'Admin123!' }

$login = Invoke-RestMethod -Method Post -Uri "$base/auth/login" -ContentType 'application/json' -Body ($cred | ConvertTo-Json -Depth 5)

$token = $null
if ($null -ne $login.data -and $null -ne $login.data.token) {
  $token = $login.data.token
}

$headers = @{ Authorization = "Bearer $token" }

try {
  $resp = Invoke-WebRequest -Method Get -Uri "$base/analytics/dashboard" -Headers $headers -ErrorAction Stop -UseBasicParsing
  "ANALYTICS_OK"
  $resp.StatusCode
  $resp.Content
} catch {
  "ANALYTICS_ERR"
  try {
    if ($_.Exception.Response -and $_.Exception.Response.StatusCode) {
      "STATUS_CODE=$($_.Exception.Response.StatusCode.value__)"
    }
  } catch { }

  try {
    $stream = $_.Exception.Response.GetResponseStream()
    if ($null -ne $stream) {
      $reader = New-Object System.IO.StreamReader($stream)
      $body = $reader.ReadToEnd()
      if ($body) { $body } else { "BODY_EMPTY" }
    } else {
      "RESPONSE_STREAM_NULL"
    }
  } catch {
    $_.Exception.Message
  }
}
