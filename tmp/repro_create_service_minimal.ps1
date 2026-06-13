$ErrorActionPreference = "Stop"

$base = "http://localhost:3001/api"

function Write-Section($msg) { Write-Output "==== $msg ====" }

Write-Section "STEP1: register Gmail user"
$unique = [guid]::NewGuid().ToString().Substring(0,8)
$userEmail = "e2e_min_" + $unique + "@gmail.com"
$userPassword = "User123!"

$regBody = @{
  name = "E2E Minimal"
  email = $userEmail
  password = $userPassword
} | ConvertTo-Json

$regResp = Invoke-RestMethod -Method Post -Uri ($base + "/auth/register") -ContentType "application/json" -Body $regBody
$userId = $regResp.data.user.id
Write-Output ("USER_ID=" + $userId)

Write-Section "STEP2: login"
$loginBody = @{ email = $userEmail; password = $userPassword } | ConvertTo-Json
$loginResp = Invoke-RestMethod -Method Post -Uri ($base + "/auth/login") -ContentType "application/json" -Body $loginBody
$token = $loginResp.data.token
if ([string]::IsNullOrWhiteSpace($token)) { throw "NO_TOKEN" }
Write-Output ("TOKEN_PREFIX=" + $token.Substring(0, [Math]::Min(16, $token.Length)))
$headers = @{ Authorization = ("Bearer " + $token) }

Write-Section "STEP3: create location"
$locationBody = @{
  name = "Minimal Location"
  address = "Sukhbaatar District, Ulaanbaatar"
  city = "Ulaanbaatar"
  latitude = $null
  longitude = $null
  employeesCount = 5
  googleMapsUrl = "https://www.google.com/maps?q=minimal"
} | ConvertTo-Json

$locationResp = Invoke-RestMethod -Method Post -Uri ($base + "/locations") -ContentType "application/json" -Headers $headers -Body $locationBody
$locationId = $locationResp.data.location.id
Write-Output ("LOCATION_ID=" + $locationId)

Write-Section "STEP4: fetch categories"
$catsResp = Invoke-RestMethod -Method Get -Uri ($base + "/categories")
$cats = $catsResp.data.categories
if ($null -eq $cats -or $cats.Count -lt 1) { throw "No categories returned" }
$categoryId = $cats[0].id
Write-Output ("CATEGORY_ID=" + $categoryId)

Write-Section "STEP5: create service (minimal payload, no photos)"
$serviceBody = @{
  name = "Minimal Service"
  price = 1000
  duration = 60
  categoryId = $categoryId
  locationId = $locationId
  description = "Minimal desc"
}

$serviceJson = ($serviceBody | ConvertTo-Json -Depth 10)

try {
  $res = Invoke-WebRequest -Method Post -Uri ($base + "/services") -ContentType "application/json" -Headers $headers -Body $serviceJson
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
