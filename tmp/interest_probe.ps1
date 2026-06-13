$ErrorActionPreference = 'Stop'

$base = 'http://localhost:3001/api'
$loginBody = @{ email = 'admin@telfresh.com'; password = 'Admin123!' } | ConvertTo-Json -Compress
$login = Invoke-RestMethod -Method Post -Uri ($base + '/auth/login') -ContentType 'application/json' -Body $loginBody
$token = $login.data.token

if ([string]::IsNullOrWhiteSpace($token)) {
  throw 'Login succeeded but token missing'
}

Write-Output ('TOKEN_PREFIX=' + $token.Substring(0, [Math]::Min(16, $token.Length)))

Write-Output '--- GET /users/me/interests ---'
curl.exe -i -sS -H ('Authorization: Bearer ' + $token) ($base + '/users/me/interests')

Write-Output ''
Write-Output '--- PUT /users/me/interests with empty array ---'
$emptyBodyFile = 'tmp/interest_empty_body.json'
Set-Content -Path $emptyBodyFile -Value '{"categoryIds":[]}' -Encoding ASCII
curl.exe -i -sS -H ('Authorization: Bearer ' + $token) -H 'Content-Type: application/json' -X PUT --data-binary '@tmp/interest_empty_body.json' ($base + '/users/me/interests')

$categoriesResponse = Invoke-RestMethod -Method Get -Uri ($base + '/public/categories')
$categories = @()
if ($null -ne $categoriesResponse.data -and $null -ne $categoriesResponse.data.categories) {
  $categories = @($categoriesResponse.data.categories)
}

if ($categories.Count -gt 0) {
  $categoryId = $categories[0].id
  Write-Output ''
  Write-Output ('--- PUT one category ' + $categoryId + ' ---')
  $saveBodyFile = 'tmp/interest_save_body.json'
  Set-Content -Path $saveBodyFile -Value (@{ categoryIds = @($categoryId) } | ConvertTo-Json -Compress) -Encoding ASCII
  curl.exe -i -sS -H ('Authorization: Bearer ' + $token) -H 'Content-Type: application/json' -X PUT --data-binary '@tmp/interest_save_body.json' ($base + '/users/me/interests')

  Write-Output ''
  Write-Output '--- GET after save ---'
  curl.exe -i -sS -H ('Authorization: Bearer ' + $token) ($base + '/users/me/interests')
}
