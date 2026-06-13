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
try {
  $resp = Invoke-WebRequest -Method Get -Uri ($base + '/businesses/me') -Headers $headers -UseBasicParsing -ErrorAction Stop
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

  try {
    if ($null -ne $_.Exception.Response) {
      Write-Output ('ERROR_STATUS=' + $_.Exception.Response.StatusCode.value__ )
      $stream = $_.Exception.Response.GetResponseStream()
      if ($null -ne $stream) {
        $reader = New-Object System.IO.StreamReader($stream)
        $body = $reader.ReadToEnd()
        Write-Output 'ERROR_BODY_BEGIN'
        Write-Output $body
        Write-Output 'ERROR_BODY_END'
      } else {
        Write-Output 'NO_RESPONSE_STREAM'
      }
    } else {
      Write-Output 'NO_EXCEPTION_RESPONSE'
    }
  } catch {
    Write-Output ('ERROR_BODY_READ_FAILED=' + $_.Exception.Message)
  }
}
