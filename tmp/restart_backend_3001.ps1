param()

$port = 3001
$base = "backend/my-web-backend"

$p = $null
try {
  $p = (Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty OwningProcess)
} catch {
  $p = $null
}

if ($null -ne $p) {
  try {
    Stop-Process -Id $p -Force -ErrorAction SilentlyContinue
    Start-Sleep -Milliseconds 500
  } catch {
    # ignore
  }
}

Write-Output "STARTING: $base (PORT $port)"
& npm --prefix $base run start
