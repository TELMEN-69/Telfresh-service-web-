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

# 2) Register a new user
$userEmail = ("auto_user_month_e2e_" + ([guid]::NewGuid().ToString().Substring(0,8)) + "@gmail.com")
$userPassword = "User123!"

$userRegBody = @{
  name = "Month E2E Owner"
  email = $userEmail
  password = $userPassword
} | ConvertTo-Json

Write-Output ("STEP2: register user " + $userEmail)
$userReg = Invoke-RestMethod -Method Post -Uri ($base + "/auth/register") -ContentType "application/json" -Body $userRegBody

# login
Write-Output "STEP3: login as new user"
$userLoginBody = @{
  email = $userEmail
  password = $userPassword
} | ConvertTo-Json

$userLogin = Invoke-RestMethod -Method Post -Uri ($base + "/auth/login") -ContentType "application/json" -Body $userLoginBody
$userToken = $userLogin.data.token
$userHeaders = @{ Authorization = ("Bearer " + $userToken) }

Write-Output ("USER_TOKEN_PREFIX=" + $userToken.Substring(0,12))

# 4) Create location/business
Write-Output "STEP4: create location"
$locationBody = @{
  name = "Month E2E Business Location"
  address = "Sukhbaatar District, Ulaanbaatar"
  city = "Ulaanbaatar"
  latitude = $null
  longitude = $null
  employeesCount = 5
  googleMapsUrl = "https://www.google.com/maps?q=month_e2e"
} | ConvertTo-Json

$locationResp = Invoke-RestMethod -Method Post -Uri ($base + "/locations") -ContentType "application/json" -Headers $userHeaders -Body $locationBody
$locationId = $locationResp.data.location.id
Write-Output ("LOCATION_ID=" + $locationId)

# 5) Pick first category UUID
Write-Output "STEP5: fetch categories"
$catsResp = Invoke-RestMethod -Method Get -Uri ($base + "/categories") -Headers $userHeaders
$cats = $catsResp.data.categories
if (-not $cats -or $cats.Count -lt 1) { throw "No categories returned" }
$categoryId = $cats[0].id
Write-Output ("CATEGORY_ID=" + $categoryId)

# 6) Create service with month duration (43200 minutes == 1 сар)
$serviceDuration = 43200
Write-Output ("STEP6: create service duration=" + $serviceDuration)
$serviceCreateBody = @{
  name = "Month Duration Service"
  price = 1000
  duration = $serviceDuration
  categoryId = $categoryId
  locationId = $locationId
  description = "E2E month-duration service"
} | ConvertTo-Json

$serviceCreateResp = Invoke-RestMethod -Method Post -Uri ($base + "/services") -ContentType "application/json" -Headers $userHeaders -Body $serviceCreateBody
$service = $serviceCreateResp.data.service
$serviceId = $service.id

Write-Output ("SERVICE_ID=" + $serviceId)
Write-Output ("SERVICE_IS_APPROVED=" + $service.isApproved)

# 7) Approve service
Write-Output "STEP7: admin approve service"
$approveResp = Invoke-RestMethod -Method Put -Uri ($base + "/admin/services/" + $serviceId + "/approve") -Headers $adminHeaders
$approvedService = $approveResp.data.service
Write-Output ("APPROVED_SERVICE_IS_APPROVED=" + $approvedService.isApproved)

# 8) Create booking (server only checks that bookingDate is future + no same timestamp conflict)
#    Use tomorrow at 11:00 local server time
$tomorrow = (Get-Date).AddDays(1).ToString("yyyy-MM-dd")
$bookingDateTime = (Get-Date).AddDays(1).Date.AddHours(11).AddMinutes(0)
$bookingDateIso = $bookingDateTime.ToString("o")

Write-Output ("STEP8: create booking at " + $bookingDateIso)

$bookingCreateBody = @{
  serviceId = $serviceId
  bookingDate = $bookingDateIso
  notes = "E2E booking for month duration"
} | ConvertTo-Json

$bookingResp = Invoke-RestMethod -Method Post -Uri ($base + "/bookings") -ContentType "application/json" -Headers $userHeaders -Body $bookingCreateBody
$booking = $bookingResp.data.booking

Write-Output ("BOOKING_ID=" + $booking.id)
Write-Output ("BOOKING_STATUS=" + $booking.status)

Write-Output "E2E_MONTH_SERVICE_BOOKING_OK"
