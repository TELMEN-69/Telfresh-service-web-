$ErrorActionPreference = 'Stop'
$base = 'http://localhost:3002/api'
$loginBody = @{ email = 'admin@telfresh.com'; password = 'Admin123!' } | ConvertTo-Json
$login = Invoke-RestMethod -Method Post -Uri ($base + '/auth/login') -ContentType 'application/json' -Body $loginBody
$headers = @{ Authorization = 'Bearer ' + $login.data.token }

$paths = @(
  '/admin/dashboard',
  '/admin/reports',
  '/admin/settings',
  '/admin/users',
  '/admin/advertisements',
  '/admin/service-places',
  '/admin/categories',
  '/analytics/dashboard',
  '/analytics/categories',
  '/analytics/services',
  '/analytics/engagement',
  '/analytics/recommendations',
  '/analytics/bookings'
)

foreach ($path in $paths) {
  Write-Output ("### {0}" -f $path)
  try {
    $resp = Invoke-WebRequest -Method Get -Uri ($base + $path) -Headers $headers -UseBasicParsing
    Write-Output ("STATUS={0}" -f $resp.StatusCode)
    Write-Output $resp.Content
  } catch {
    if ($_.Exception.Response) {
      $r = $_.Exception.Response
      $reader = New-Object System.IO.StreamReader($r.GetResponseStream())
      $content = $reader.ReadToEnd()
      Write-Output ("STATUS={0}" -f [int]$r.StatusCode)
      Write-Output $content
    } else {
      Write-Output ("ERROR={0}" -f $_.Exception.Message)
    }
  }
  Write-Output ''
}
