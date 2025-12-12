# Fix API paths - remove /super-admin prefix from all API calls

$files = Get-ChildItem -Path "." -Include "*.tsx","*.ts" -Recurse -File | Where-Object { 
    $_.FullName -notmatch "node_modules" -and 
    $_.FullName -notmatch ".next" -and
    $_.FullName -notmatch "route.ts"  # Don't modify API route files
}

$count = 0
foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    $newContent = $content -replace '/api/super-admin/', '/api/'
    
    if ($content -ne $newContent) {
        Set-Content -Path $file.FullName -Value $newContent -NoNewline
        Write-Host "Fixed: $($file.FullName)"
        $count++
    }
}

Write-Host "`nTotal files fixed: $count"
