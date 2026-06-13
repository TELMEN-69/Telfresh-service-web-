$ErrorActionPreference = "Stop"

$base = "http://localhost:3001/api"

function W($msg) { Write-Output $msg }

W("==== STEP1: register Gmail user ====")
$unique = [guid]::NewGuid().ToString().Substring(0,8)
$userEmail = "e2e_min_curl_" + $unique + "@gmail.com"
$userPassword = "User123!"

$regBody = @{
  name = "E2E Minimal Curl Debug"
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

W("==== STEP3: create location ====")
$headers = @{ Authorization = ("Bearer " + $token) }

$locationBody = @{
  name = "Minimal Curl Location"
  address = "Sukhbaatar District, Ulaanbaatar"
  city = "Ulaanbaatar"
  latitude = $null
  longitude = $null
  employeesCount = 5
  googleMapsUrl = "https://www.google.com/maps?q=minimal-curl"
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

W("==== STEP5: build service payload (minimal, no photos) ====")
$serviceBody = @{
  name = "Minimal Service Curl Debug"
  price = 1000
  duration = 60
  categoryId = $categoryId
  locationId = $locationId
  description = "Minimal desc curl debug"
}

$payloadJson = ($serviceBody | ConvertTo-Json -Depth 10)
$payloadFile = "tmp/service_payload_curl_debug.json"
Set-Content -Path $payloadFile -Value $payloadJson -Encoding UTF8
W("PAYLOAD_FILE=" + $payloadFile)

W("==== STEP6: curl -i POST /services ====")
# Use curl.exe explicitly for consistent behavior.
$curlHeaders = @('-H', ('Authorization: Bearer ' + $token), '-H', 'Content-Type: application/json')

# Print full curl output including headers
$curlOutput = & curl.exe -i -sS -X POST ($base + "/services") @curlHeaders --data-binary ("@$payloadFile")
W("CURL_RESPONSE_BEGIN")
W($curlOutput)
W("CURL_RESPONSE_END")
