$ErrorActionPreference = "Stop"

$base = "http://localhost:3001/api"

# 1) Admin login (for approving service)
$adminLoginBody = @{
  email = "admin@telfresh.com"
  password = "Admin123!"
} | ConvertTo-Json

Write-Output "STEP1: admin login"
$adminLogin = Invoke-RestMethod -Method Post -Uri ($base + "/auth/login") -ContentType "application/json" -Body $adminLoginBody
$adminToken = $adminLogin.data.token

if ([string]::IsNullOrWhiteSpace($adminToken)) { throw "Admin token missing" }
Write-Output ("ADMIN_TOKEN_PREFIX=" + $adminToken.Substring(0,12))

$adminHeaders = @{ Authorization = ("Bearer " + $adminToken) }

# 2) Register a Gmail user (passes Gmail requirement on business creation)
$userEmail = ("auto_user_e2e_" + ([guid]::NewGuid().ToString().Substring(0,8)) + "@gmail.com")
$userPassword = "User123!"

$userRegBody = @{
  name = "E2E Owner"
  email = $userEmail
  password = $userPassword
} | ConvertTo-Json

Write-Output "STEP2: register user $userEmail"
$userReg = Invoke-RestMethod -Method Post -Uri ($base + "/auth/register") -ContentType "application/json" -Body $userRegBody

$registeredUserId = $userReg.data.user.id
$registeredUserRole = $userReg.data.user.role
Write-Output ("NEW_USER_ID=" + $registeredUserId)
Write-Output ("NEW_USER_ROLE=" + $registeredUserRole)

# login to get JWT
Write-Output "STEP3: login as new user"
$userLoginBody = @{
  email = $userEmail
  password = $userPassword
} | ConvertTo-Json

$userLogin = Invoke-RestMethod -Method Post -Uri ($base + "/auth/login") -ContentType "application/json" -Body $userLoginBody
$userToken = $userLogin.data.token
$userHeaders = @{ Authorization = ("Bearer " + $userToken) }

Write-Output ("USER_TOKEN_PREFIX=" + $userToken.Substring(0,12))

# 4) Create business location (POST /api/locations)
Write-Output "STEP4: create location/business"
$locationBody = @{
  name = "E2E Business Location"
  address = "Sukhbaatar District, Ulaanbaatar"
  city = "Ulaanbaatar"
  latitude = $null
  longitude = $null
  employeesCount = 5
  googleMapsUrl = "https://www.google.com/maps?q=e2e"
} | ConvertTo-Json

$locationResp = Invoke-RestMethod -Method Post -Uri ($base + "/locations") -ContentType "application/json" -Headers $userHeaders -Body $locationBody
$locationId = $locationResp.data.location.id

Write-Output ("LOCATION_ID=" + $locationId)

# 5) Fetch categories and pick first UUID
Write-Output "STEP5: fetch categories"
$catsResp = Invoke-RestMethod -Method Get -Uri ($base + "/categories")
$cats = $catsResp.data.categories
if (-not $cats -or $cats.Count -lt 1) { throw "No categories returned" }

$categoryId = $cats[0].id
Write-Output ("CATEGORY_ID=" + $categoryId)

# 6) Create service (POST /api/services)
Write-Output "STEP6: create service (will be pending approval)"
$serviceCreateBody = @{
  name = "E2E Service"
  price = 1000
  duration = 60
  categoryId = $categoryId
  locationId = $locationId
  description = "E2E created service"
} | ConvertTo-Json

$serviceCreateResp = Invoke-RestMethod -Method Post -Uri ($base + "/services") -ContentType "application/json" -Headers $userHeaders -Body $serviceCreateBody
$service = $serviceCreateResp.data.service
$serviceId = $service.id

Write-Output ("SERVICE_ID=" + $serviceId)
Write-Output ("SERVICE_IS_APPROVED=" + $service.isApproved)

# 7) Approve service as admin
Write-Output "STEP7: admin approve service"
$approveResp = Invoke-RestMethod -Method Put -Uri ($base + "/admin/services/" + $serviceId + "/approve") -Headers $adminHeaders
$approvedService = $approveResp.data.service

Write-Output ("APPROVED_SERVICE_IS_APPROVED=" + $approvedService.isApproved)

# 8) Fetch businesses/me and ensure services show
Write-Output "STEP8: GET /businesses/me (as new user)"
$myBizResp = Invoke-RestMethod -Method Get -Uri ($base + "/businesses/me") -Headers $userHeaders
$businesses = $myBizResp.data.businesses

Write-Output ("MY_BUSINESSES_COUNT=" + $businesses.Count)

if ($businesses.Count -lt 1) {
  throw "No businesses returned for new owner"
}

$myBusiness = $businesses[0]
Write-Output ("MY_BUSINESS_ID=" + $myBusiness.id)
Write-Output ("MY_BUSINESS_SERVICES_COUNT=" + $myBusiness.services.Count)

# verify our service appears
$found = $false
foreach ($s in $myBusiness.services) {
  if ($s.id -eq $serviceId) { $found = $true; break }
}

Write-Output ("MY_SERVICE_FOUND=" + $found)

# success exit
if (-not $found) {
  throw "Approved service not found in /businesses/me response"
}

Write-Output "E2E_FLOW_OK"
