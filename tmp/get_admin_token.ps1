$body = @{ email = 'admin@telfresh.com'; password = 'Admin123!' } | ConvertTo-Json
$res = Invoke-RestMethod -Uri 'http://127.0.0.1:3001/api/auth/login' -Method Post -ContentType 'application/json' -Body $body
Write-Output $res.data.token
