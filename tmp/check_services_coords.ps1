$r = Invoke-RestMethod -Uri 'http://localhost:3001/api/services' -Method Get

$services = @()
if ($null -ne $r.data -and $null -ne $r.data.services) {
  $services = @($r.data.services)
} elseif ($null -ne $r.services) {
  $services = @($r.services)
} elseif ($null -ne $r.data -and $null -ne $r.data) {
  # fallback: try data as list
  if ($r.data -is [System.Collections.IEnumerable]) {
    $services = @($r.data)
  }
}

if ($services.Count -eq 0) {
  Write-Host 'services_count=0'
  exit 1
}

$valid = 0
$bizSet = New-Object 'System.Collections.Generic.HashSet[string]'

$sample = New-Object 'System.Collections.Generic.List[string]'

foreach ($s in $services) {
  $latVal = $s.lat
  $lngVal = $s.lng

  if ($null -eq $latVal -or $null -eq $lngVal) { continue }

  try {
    $dlat = [double]$latVal
    $dlng = [double]$lngVal
  } catch {
    continue
  }

  if ([double]::IsNaN($dlat) -or [double]::IsNaN($dlng)) { continue }

  $valid++

  $bid = $s.businessId
  if ([string]::IsNullOrWhiteSpace($bid)) { $bid = $s.locationId }
  if ([string]::IsNullOrWhiteSpace($bid)) { $bid = $s.id }

  if (-not [string]::IsNullOrWhiteSpace($bid)) {
    [void]$bizSet.Add([string]$bid)
  }

  if ($sample.Count -lt 10) {
    $sample.Add(('bid=' + $bid + ' lat=' + $dlat.ToString('0.######') + ' lng=' + $dlng.ToString('0.######'))) | Out-Null
  }
}

Write-Host ('services_count=' + $services.Count)
Write-Host ('services_with_valid_latlng=' + $valid)
Write-Host ('distinct_businesses_with_valid_latlng=' + $bizSet.Count)
Write-Host 'sample='
foreach ($line in $sample) {
  Write-Host $line
}
