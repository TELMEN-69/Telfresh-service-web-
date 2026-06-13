param()

$base = 'http://localhost:3001/api'
$cred = @{ email = 'admin2@telfresh.com'; password = 'Admin123!' }

Write-Output 'STEP1: login (admin2)'
$login = Invoke-RestMethod -Method Post -Uri ($base + '/auth/login') -ContentType 'application/json' -Body ($cred | ConvertTo-Json -Depth 5)

if ($null -eq $login.data -or $null -eq $login.data.token) {
  Write-Output 'NO_TOKEN'
  exit 1
}

$token = $login.data.token
Write-Output ('TOKEN_PREFIX=' + $token.Substring(0, [Math]::Min(16, $token.Length)))

$headers = @{ Authorization = ("Bearer " + $token) }

Write-Output 'STEP2: GET /admin/users'
$resp = Invoke-RestMethod -Method Get -Uri ($base + '/admin/users') -Headers $headers -ErrorAction Stop

$users = $resp.data.users
if ($null -eq $users) {
  Write-Output 'NO_USERS_IN_RESPONSE'
  exit 2
}

$businessmen = $users | Where-Object { $_.role -eq 'businessman' }

Write-Output ('TOTAL_USERS=' + ($users | Measure-Object).Count)
Write-Output ('BUSINESSMEN_COUNT=' + ($businessmen | Measure-Object).Count)

Write-Output '--- BUSINESSMEN (first 25) ---'
$i = 0
foreach ($u in $businessmen) {
  if ($i -ge 25) { break }
  $i++
  Write-Output (('' + $u.email) + ' | id=' + $u.id)
}
