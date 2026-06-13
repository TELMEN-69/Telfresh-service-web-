$ErrorActionPreference = 'Stop'

$base = 'http://localhost:3001/api'
$pw = 'Test12345!'

function New-Email {
  param([Parameter(Mandatory=$true)][string]$suffix)
  $token = ([guid]::NewGuid().ToString('N').Substring(0,8))
  return "smoke_${suffix}_$token"
}

function Invoke-JsonRequest {
  param(
    [Parameter(Mandatory=$true)][string]$Method,
    [Parameter(Mandatory=$true)][string]$Uri,
    [Parameter(Mandatory=$false)][string]$Token,
    [Parameter(Mandatory=$false)][object]$Body
  )

  $headers = @{}
  if ($Token) { $headers['Authorization'] = "Bearer $Token" }

  $jsonBody = $null
  if ($null -ne $Body) {
    $jsonBody = ($Body | ConvertTo-Json -Depth 20)
  }

  try {
    $resp = Invoke-WebRequest -Method $Method -Uri $Uri -Headers $headers -ContentType 'application/json' -Body $jsonBody -UseBasicParsing -ErrorAction Stop
    $content = $null
    if ($resp.Content) {
      try { $content = $resp.Content | ConvertFrom-Json } catch { $content = $resp.Content }
    }
    return [PSCustomObject]@{ ok=$true; status=$resp.StatusCode; body=$content }
  } catch {
    $status = $null
    $raw = $null

    try { $status = $_.Exception.Response.StatusCode.value__ } catch {}
    try {
      $stream = $_.Exception.Response.GetResponseStream()
      if ($stream) {
        $reader = New-Object System.IO.StreamReader($stream)
        $raw = $reader.ReadToEnd()
      }
    } catch {}

    $parsed = $null
    if ($raw) {
      try { $parsed = $raw | ConvertFrom-Json } catch { $parsed = $raw }
    }

    return [PSCustomObject]@{ ok=$false; status=$status; body=$parsed }
  }
}

function RegisterAndLogin {
  param([Parameter(Mandatory=$true)][string]$Email)

  $reg = Invoke-JsonRequest -Method 'POST' -Uri "$base/auth/register" -Body @{ email = $Email; name = 'Smoke'; password = $pw }
  if (-not $reg.ok) {
    throw "register failed for ${Email}: status=$($reg.status) body=$($reg.body | ConvertTo-Json -Depth 10 -Compress)"
  }

  $login = Invoke-JsonRequest -Method 'POST' -Uri "$base/auth/login" -Body @{ email = $Email; password = $pw }
  if (-not $login.ok) {
    throw "login failed for ${Email}: status=$($login.status) body=$($login.body | ConvertTo-Json -Depth 10 -Compress)"
  }

  $token = $login.body.data.token
  if (-not $token) { throw "missing token for ${Email}" }
  return $token
}

function CreateBusinessLocation {
  param([Parameter(Mandatory=$true)][string]$Token)

  $payload = @{
    name = 'BizSmoke'
    address = 'Addr'
    city = 'Ulaanbaatar'
    employeesCount = 5
    googleMapsUrl = 'https://www.google.com/maps?q=test'
  }

  return Invoke-JsonRequest -Method 'POST' -Uri "$base/locations" -Token $Token -Body $payload
}

Write-Host "=== Smoke 1: Non-Gmail user should be rejected for /api/locations ==="
$nonGmailEmail = "$(New-Email -suffix 'non_gmail')@example.com"
$nonGmailToken = RegisterAndLogin -Email $nonGmailEmail
$r1 = CreateBusinessLocation -Token $nonGmailToken
Write-Host ("nonGmail email: " + $nonGmailEmail)
Write-Host ("status: " + $r1.status)
Write-Host ("body: " + ($r1.body | ConvertTo-Json -Depth 10 -Compress))

Write-Host ""
Write-Host "=== Smoke 2: Gmail user should be allowed for /api/locations + call segments endpoint ==="
$gmailEmail = "$(New-Email -suffix 'gmail')@gmail.com"
$gmailToken = RegisterAndLogin -Email $gmailEmail
$r2 = CreateBusinessLocation -Token $gmailToken

# businessId should equal location id (Business.id == Location.id for backward compatibility)
$businessId = $null
try {
  $businessId = $r2.body.data.location.id
} catch {
  $businessId = $null
}

Write-Host ("gmail email: " + $gmailEmail)
Write-Host ("status: " + $r2.status)
Write-Host ("businessId: " + $businessId)

Write-Host ("token: " + $gmailToken)

Write-Host ""
Write-Host "=== GET /api/businesses/:businessId/segments ==="
if (-not $businessId) {
  Write-Host "Missing businessId; cannot call segments endpoint."
} else {
  $segments = Invoke-JsonRequest -Method 'GET' -Uri "$base/businesses/$businessId/segments" -Token $gmailToken
  Write-Host ("segments status: " + $segments.status)
  Write-Host ("segments body: " + ($segments.body | ConvertTo-Json -Depth 10 -Compress))
}
