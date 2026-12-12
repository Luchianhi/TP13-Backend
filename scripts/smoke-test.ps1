# LAB13 – étape 20 : tests de fumée (version Windows PowerShell)
# Usage : .\scripts\smoke-test.ps1 http://localhost:8080 http://localhost:3000 http://localhost:8000
param([string[]]$Urls = @("http://localhost:8080", "http://localhost:3000", "http://localhost:8000"))

foreach ($base in $Urls) {
    Write-Host "=== $base"
    $ok = $false
    for ($i = 1; $i -le 30 -and -not $ok; $i++) {
        try { Invoke-RestMethod "$base/api/health" -TimeoutSec 5 | Out-Null; $ok = $true }
        catch { Write-Host "  ... en attente de $base ($i/30)"; Start-Sleep -Seconds 2 }
    }
    try {
        $health = Invoke-RestMethod "$base/api/health" -TimeoutSec 5
        $health | ConvertTo-Json -Compress | Write-Host
        Write-Host "API is healthy" -ForegroundColor Green
        Invoke-RestMethod "$base/api/products" -TimeoutSec 5 | Out-Null
        Write-Host "GET /api/products OK"
    } catch {
        Write-Host "Echec du test de fumee sur $base : $($_.Exception.Message)" -ForegroundColor Red
        exit 1
    }
}
Write-Host "Tous les tests de fumee sont passes." -ForegroundColor Green
