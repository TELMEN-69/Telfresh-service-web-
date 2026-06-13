$ErrorActionPreference = "Stop"

$base = "http://localhost:3001/api"

Write-Output "STEP1: login (admin2@telfresh.com)"
$cred = @{ email = "admin2@telfresh.com"; password = "Admin123!" } | ConvertTo-Json -Depth 5
$login = Invoke-RestMethod -Method Post -Uri ($base + "/auth/login") -ContentType "application/json" -Body $cred
$token = $login.data.token

if ([string]::IsNullOrWhiteSpace($token)) { throw "NO_TOKEN" }
Write-Output ("TOKEN_PREFIX=" + $token.Substring(0, [Math]::Min(16, $token.Length)))

$headers = @{ Authorization = ("Bearer " + $token) }

Write-Output "STEP2: GET /businesses/me"
$bizResp = Invoke-RestMethod -Method Get -Uri ($base + "/businesses/me") -Headers $headers
$businesses = $bizResp.data.businesses

if ($null -eq $businesses -or $businesses.Count -lt 1) { throw "NO_BUSINESSES" }

$business = $businesses[0]
Write-Output ("BUSINESS_ID=" + $business.id)

Write-Output "STEP3: load payload (tmp/service_test_payload.json)"
$payload = (Get-Content -Raw "tmp/service_test_payload.json") | ConvertFrom-Json

# Match the frontend bug/behavior:
# AppContext/AddServicePage -> serviceApi.createService sets both:
#   locationId = businessId (passed in)
#   businessId = businessId (passed in)
$payload.businessId = $business.id
$payload.locationId = $business.id

$body = ($payload | ConvertTo-Json -Depth 30)

Write-Output "STEP4: POST /services"
try {
  $res = Invoke-WebRequest -Method Post -Uri ($base + "/services") -ContentType "application/json" -Headers $headers -Body $body
  Write-Output ("STATUS=" + $res.StatusCode)
  Write-Output "RESPONSE_BEGIN"
  Write-Output $res.Content
  Write-Output "RESPONSE_END"
}
catch {
  Write-Output "REQUEST_FAILED"
  if ($null -ne $_.Exception.Response) {
    $resp = $_.Exception.Response
    $status = $resp.StatusCode.value__
    Write-Output ("STATUS=" + $status)

    $stream = $resp.GetResponseStream()
    if ($null -ne $stream) {
      $reader = New-Object System.IO.StreamReader($stream)
      $content = $reader.ReadToEnd()
      Write-Output "RESPONSE_BEGIN"
      Write-Output $content
      Write-Output "RESPONSE_END"
    } else {
      Write-Output "NO_RESPONSE_STREAM"
    }
  } else {
    Write-Output ("ERROR=" + $_.Exception.Message)
  }
}
