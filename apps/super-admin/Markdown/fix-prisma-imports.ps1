$files = Get-ChildItem -Path "app\api" -Recurse -Filter "*.ts"

foreach ($file in $files) {
    $content = Get-Content $file.FullName | Out-String
    $newContent = $content -replace "import prisma from '@/lib/db'", "import { prisma } from '@/lib/db'"
    
    if ($content -ne $newContent) {
        Set-Content -Path $file.FullName -Value $newContent -NoNewline
        Write-Host "Fixed: $($file.FullName)"
    }
}

Write-Host "Done fixing prisma imports!"
