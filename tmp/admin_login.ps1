$body = @{ email = 'admin@telfresh.com'; password = 'Admin123!' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri 'http://localhost:3001/api/auth/login' -ContentType 'application/json' -Body $body | ConvertTo-Json -Depth 8
