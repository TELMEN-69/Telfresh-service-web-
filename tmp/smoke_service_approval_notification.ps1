$ErrorActionPreference = "Stop"
$base = "http://localhost:3001/api"

function W($msg) { Write-Output $msg }

# STEP A: Create businessman (Gmail), create location+business row, create pending service
$uniqueBiz = [guid]::NewGuid().ToString().Substring(0,8)
$bizEmail = "smoke_biz_" + $uniqueBiz + "@gmail.com"
$bizPassword = "User123!"

W("==== STEP1: register businessman (gmail) ====")
$regBody = @{
  name = "Smoke Biz " + $uniqueBiz
  email = $bizEmail
  password = $bizPassword
} | ConvertTo-Json

$regResp = Invoke-RestMethod -Method Post -Uri ($base + "/auth/register") -ContentType "application/json" -Body $regBody
$bizUserId = $regResp.data.user.id
W("BIZ_USER_ID=" + $bizUserId)

W("==== STEP2: login businessman ====")
$loginBody = @{ email = $bizEmail; password = $bizPassword } | ConvertTo-Json
$loginResp = Invoke-RestMethod -Method Post -Uri ($base + "/auth/login") -ContentType "application/json" -Body $loginBody
$bizToken = $loginResp.data.token
if ([string]::IsNullOrWhiteSpace($bizToken)) { throw "NO_BIZ_TOKEN" }

$bizHeaders = @{ Authorization = ("Bearer " + $bizToken) }
W("BIZ_TOKEN_PREFIX=" + $bizToken.Substring(0, [Math]::Min(16, $bizToken.Length)))

W("==== STEP3: create location (creates businesses row too) ====")
$locationBody = @{
  name = "Smoke Biz Location " + $uniqueBiz
  address = "Sukhbaatar District, Ulaanbaatar"
  city = "Ulaanbaatar"
  latitude = $null
  longitude = $null
  employeesCount = 5
  googleMapsUrl = "https://www.google.com/maps?q=smoke-biz-" + $uniqueBiz
} | ConvertTo-Json

$locationResp = Invoke-RestMethod -Method Post -Uri ($base + "/locations") -ContentType "application/json" -Headers $bizHeaders -Body $locationBody
$locationId = $locationResp.data.location.id
W("LOCATION_ID=" + $locationId)

# businessId == locationId (see LocationController insert logic)
$businessId = $locationId
W("BUSINESS_ID=" + $businessId)

W("==== STEP4: fetch categories ====")
$catsResp = Invoke-RestMethod -Method Get -Uri ($base + "/categories")
$cats = $catsResp.data.categories
if ($null -eq $cats -or $cats.Count -lt 1) { throw "NO_CATEGORIES" }
$categoryId = $cats[0].id
W("CATEGORY_ID=" + $categoryId)

W("==== STEP5: create service (unapproved) ====")
$serviceBody = @{
  name = "Smoke Service " + $uniqueBiz
  price = 1000
  duration = 60
  categoryId = $categoryId
  locationId = $locationId
  description = "Smoke desc " + $uniqueBiz
} | ConvertTo-Json -Depth 10

$serviceResp = Invoke-RestMethod -Method Post -Uri ($base + "/services") -ContentType "application/json" -Headers $bizHeaders -Body $serviceBody
$serviceId = $serviceResp.data.service.id
W("SERVICE_ID=" + $serviceId)

# STEP B: Create customer + follow the business
$uniqueCust = [guid]::NewGuid().ToString().Substring(0,8)
$custEmail = "smoke_user_" + $uniqueCust + "@gmail.com"
$custPassword = "User123!"

W("==== STEP6: register customer ====")
$regBody2 = @{
  name = "Smoke User " + $uniqueCust
  email = $custEmail
  password = $custPassword
} | ConvertTo-Json

$regResp2 = Invoke-RestMethod -Method Post -Uri ($base + "/auth/register") -ContentType "application/json" -Body $regBody2
$custUserId = $regResp2.data.user.id
W("CUST_USER_ID=" + $custUserId)

W("==== STEP7: login customer ====")
$loginBody2 = @{ email = $custEmail; password = $custPassword } | ConvertTo-Json
$loginResp2 = Invoke-RestMethod -Method Post -Uri ($base + "/auth/login") -ContentType "application/json" -Body $loginBody2
$custToken = $loginResp2.data.token
if ([string]::IsNullOrWhiteSpace($custToken)) { throw "NO_CUST_TOKEN" }
$custHeaders = @{ Authorization = ("Bearer " + $custToken) }

W("==== STEP8: customer follows business ====")
$followUrl = $base + "/businesses/" + $businessId + "/follow"
$followResp = Invoke-RestMethod -Method Post -Uri $followUrl -Headers $custHeaders
W("FOLLOW_OK")

# STEP C: Login as admin -> approve the service -> trigger notifications
$adminEmail = "admin@telfresh.com"
$adminPassword = "Admin123!"
W("==== STEP9: login admin ====")
$adminLogin = @{ email = $adminEmail; password = $adminPassword } | ConvertTo-Json
$adminLoginResp = Invoke-RestMethod -Method Post -Uri ($base + "/auth/login") -ContentType "application/json" -Body $adminLogin
$adminToken = $adminLoginResp.data.token
if ([string]::IsNullOrWhiteSpace($adminToken)) { throw "NO_ADMIN_TOKEN" }
$adminHeaders = @{ Authorization = ("Bearer " + $adminToken) }

W("==== STEP10: admin approves service ====")
$approveUrl = $base + "/admin/services/" + $serviceId + "/approve"
$approveResp = Invoke-RestMethod -Method Put -Uri $approveUrl -Headers $adminHeaders
W("APPROVE_OK")

# STEP D: Customer fetch notifications -> verify unread -> mark read / mark all read
W("==== STEP11: customer fetch service approval notifications ====")
$notifUrl = $base + "/notifications/services/me"
$notifResp = Invoke-RestMethod -Method Get -Uri $notifUrl -Headers $custHeaders

$unread = $notifResp.data.unreadCount
W("UNREAD_COUNT=" + $unread)

# Print notifications (compact)
$notifs = $notifResp.data.notifications
W("NOTIFS_COUNT=" + $notifs.Count)

if ($notifs.Count -gt 0) {
  W("FIRST_NOTIFICATION_ID=" + $notifs[0].id)
  W("FIRST_NOTIFICATION_TITLE=" + $notifs[0].title)
}

if ($notifs.Count -lt 1) {
  throw "NO_NOTIFICATIONS_CREATED"
}

$firstId = $notifs[0].id
W("==== STEP12: mark first notification as read ====")
$readUrl = $base + "/notifications/services/" + $firstId + "/read"
$readResp = Invoke-RestMethod -Method Put -Uri $readUrl -Headers $custHeaders
W("MARK_ONE_READ_OK")

$notifResp2 = Invoke-RestMethod -Method Get -Uri $notifUrl -Headers $custHeaders
W("UNREAD_COUNT_AFTER_ONE=" + $notifResp2.data.unreadCount)

W("==== STEP13: mark all as read ====")
$readAllUrl = $base + "/notifications/services/read-all"
$readAllResp = Invoke-RestMethod -Method Put -Uri $readAllUrl -Headers $custHeaders
W("MARK_ALL_READ_OK")

$notifResp3 = Invoke-RestMethod -Method Get -Uri $notifUrl -Headers $custHeaders
W("UNREAD_COUNT_AFTER_ALL=" + $notifResp3.data.unreadCount)

W("==== SMOKE COMPLETE ====")
