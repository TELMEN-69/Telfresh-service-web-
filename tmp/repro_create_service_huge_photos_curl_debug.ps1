$ErrorActionPreference = "Stop"

$base = "http://localhost:3001/api"

function W($msg) { Write-Output $msg }

W("==== STEP1: register Gmail user ====")
$unique = [guid]::NewGuid().ToString().Substring(0,8)
$userEmail = "e2e_huge_photos_" + $unique + "@gmail.com"
$userPassword = "User123!"

$regBody = @{
  name = "E2E Huge Photos"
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

W("==== STEP3: create location (creates matching business row too) ====")
$headers = @{ Authorization = ("Bearer " + $token) }

$locationBody = @{
  name = "Huge Photos Location"
  address = "Sukhbaatar District, Ulaanbaatar"
  city = "Ulaanbaatar"
  latitude = $null
  longitude = $null
  employeesCount = 5
  googleMapsUrl = "https://www.google.com/maps?q=huge-photos-debug"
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

W("==== STEP5: load huge photos payload (tmp/service_test_payload.json) ====")
$payload = (Get-Content -Raw "tmp/service_test_payload.json") | ConvertFrom-Json

# Match UI/serviceApi expectations: send both businessId and locationId.
# PowerShell sometimes refuses to set non-existent properties on ConvertFrom-Json output,
# so we add them explicitly.
Add-Member -InputObject $payload -MemberType NoteProperty -Name 'businessId' -Value $locationId -Force
Add-Member -InputObject $payload -MemberType NoteProperty -Name 'locationId' -Value $locationId -Force
Add-Member -InputObject $payload -MemberType NoteProperty -Name 'categoryId' -Value $categoryId -Force

# Ensure numeric fields are present
if ($null -eq $payload.price) { $payload.price = 1000 }
if ($null -eq $payload.duration) { $payload.duration = 60 }
if ($null -eq $payload.description) { $payload.description = "huge photos debug" }

$payloadJson = ($payload | ConvertTo-Json -Depth 30)
$payloadFile = "tmp/service_payload_huge_photos_curl_debug.json"
Set-Content -Path $payloadFile -Value $payloadJson -Encoding UTF8
W("PAYLOAD_FILE=" + $payloadFile)

W("==== STEP6: curl -i POST /services (huge photos) ====")
$curlHeaders = @(
  '-H', ('Authorization: Bearer ' + $token),
  '-H', 'Content-Type: application/json'
)

$curlOutput = & curl.exe -i -sS -X POST ($base + "/services") @curlHeaders --data-binary ("@$payloadFile")
W("CURL_RESPONSE_BEGIN")
W($curlOutput)
W("CURL_RESPONSE_END")
