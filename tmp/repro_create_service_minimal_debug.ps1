$ErrorActionPreference = "Stop"

$base = "http://localhost:3001/api"

function W($msg) { Write-Output $msg }

function DumpWebException($ex) {
  W("EXCEPTION_TYPE=" + $ex.GetType().FullName)
  W("EXCEPTION_MESSAGE=" + $ex.Exception.Message)
  try {
    if ($null -ne $ex.Exception.Response) {
      $resp = $ex.Exception.Response
      W("HTTP_STATUS=" + $resp.StatusCode.value__)

      $stream = $resp.GetResponseStream()
      if ($null -eq $stream) {
        W("RESPONSE_STREAM=null")
        return
      }

      $reader = New-Object System.IO.StreamReader($stream)
      $content = $reader.ReadToEnd()
      W("RESPONSE_BODY_LENGTH=" + $content.Length)

      W("RESPONSE_BODY_BEGIN")
      W($content)
      W("RESPONSE_BODY_END")
    } else {
      W("RESPONSE=null")
    }
  } catch {
    W("DUMP_FAILED=" + $_.Exception.Message)
  }
}

W("==== STEP1: register Gmail user ====")
$unique = [guid]::NewGuid().ToString().Substring(0,8)
$userEmail = "e2e_min_debug_" + $unique + "@gmail.com"
$userPassword = "User123!"

$regBody = @{
  name = "E2E Minimal Debug"
  email = $userEmail
  password = $userPassword
} | ConvertTo-Json

$regResp = Invoke-RestMethod -Method Post -Uri ($base + "/auth/register") -ContentType "application/json" -Body $regBody
$userId = $regResp.data.user.id
W("USER_ID=" + $userId)

W("==== STEP2: login ====")
$loginBody = @{ email = $userEmail; password = $userPassword } | ConvertTo-Json
$loginResp = Invoke-RestMethod -Method Post -Uri ($base + "/auth/login") -ContentType "application/json" -Body $loginBody
$token = $loginResp.data.token
if ([string]::IsNullOrWhiteSpace($token)) { throw "NO_TOKEN" }

W("TOKEN_PREFIX=" + $token.Substring(0, [Math]::Min(16, $token.Length)))
W("TOKEN_FULL_BEGIN")
W($token)
W("TOKEN_FULL_END")

$headers = @{ Authorization = ("Bearer " + $token) }

W("==== STEP3: create location ====")
$locationBody = @{
  name = "Minimal Location Debug"
  address = "Sukhbaatar District, Ulaanbaatar"
  city = "Ulaanbaatar"
  latitude = $null
  longitude = $null
  employeesCount = 5
  googleMapsUrl = "https://www.google.com/maps?q=minimal-debug"
} | ConvertTo-Json

$locationResp = Invoke-RestMethod -Method Post -Uri ($base + "/locations") -ContentType "application/json" -Headers $headers -Body $locationBody
$locationId = $locationResp.data.location.id
W("LOCATION_ID=" + $locationId)

W("==== STEP4: fetch categories ====")
$catsResp = Invoke-RestMethod -Method Get -Uri ($base + "/categories")
$cats = $catsResp.data.categories
if ($null -eq $cats -or $cats.Count -lt 1) { throw "No categories returned" }
$categoryId = $cats[0].id
W("CATEGORY_ID=" + $categoryId)

W("==== STEP5: create service (minimal payload, no photos) ====")
$serviceBody = @{
  name = "Minimal Service Debug"
  price = 1000
  duration = 60
  categoryId = $categoryId
  locationId = $locationId
  description = "Minimal desc debug"
}
$serviceJson = ($serviceBody | ConvertTo-Json -Depth 10)

try {
  $res = Invoke-WebRequest -Method Post -Uri ($base + "/services") -ContentType "application/json" -Headers $headers -Body $serviceJson
  W("STATUS=" + $res.StatusCode)
  W("RESPONSE_BODY_LENGTH=" + $res.Content.Length)
  W("RESPONSE_BODY_BEGIN")
  W($res.Content)
  W("RESPONSE_BODY_END")
} catch {
  W("REQUEST_FAILED")
  DumpWebException($_)
}
