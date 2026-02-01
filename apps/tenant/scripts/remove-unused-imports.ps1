# Script to help identify and remove unused imports
# This script parses TypeScript compiler output and groups by file

Write-Host "Analyzing unused imports..." -ForegroundColor Cyan

# Run TypeScript compiler to get unused declarations
$tscOutput = npx tsc --noEmit --noUnusedLocals --noUnusedParameters 2>&1 | Select-String -Pattern "is declared but"

# Group by file
$fileGroups = @{}
foreach ($line in $tscOutput) {
    if ($line -match '^([^(]+)\((\d+),(\d+)\): error TS6133: ''([^'']+)'' is declared but') {
        $file = $matches[1]
        $lineNum = $matches[2]
        $col = $matches[3]
        $varName = $matches[4]
        
        if (-not $fileGroups.ContainsKey($file)) {
            $fileGroups[$file] = @()
        }
        
        $fileGroups[$file] += @{
            Line = [int]$lineNum
            Column = [int]$col
            Variable = $varName
        }
    }
}

# Display summary
Write-Host "`nFound unused declarations in $($fileGroups.Count) files:" -ForegroundColor Yellow
Write-Host "Total unused declarations: $($tscOutput.Count)" -ForegroundColor Yellow

# Sort files by number of issues (descending)
$sortedFiles = $fileGroups.GetEnumerator() | Sort-Object { $_.Value.Count } -Descending

Write-Host "`nTop 20 files with most unused declarations:" -ForegroundColor Cyan
$sortedFiles | Select-Object -First 20 | ForEach-Object {
    Write-Host "  $($_.Key): $($_.Value.Count) unused" -ForegroundColor White
}

# Export full list to JSON for processing
$fileGroups | ConvertTo-Json -Depth 10 | Out-File "unused-imports-grouped.json" -Encoding utf8
Write-Host "`nFull list exported to: unused-imports-grouped.json" -ForegroundColor Green
