<#
.SYNOPSIS
    Cleanup script for HealthAI Platform development servers

.DESCRIPTION
    This script helps you manage and cleanup running Node.js development servers.
    It can list, kill specific ports, or kill all Node processes.

.PARAMETER Action
    The action to perform: list, kill-port, kill-all, or interactive

.PARAMETER Port
    The port number to kill (used with -Action kill-port)

.EXAMPLE
    .\cleanup-dev-servers.ps1 -Action list
    Lists all running Node processes and their ports

.EXAMPLE
    .\cleanup-dev-servers.ps1 -Action kill-port -Port 3003
    Kills the process running on port 3003

.EXAMPLE
    .\cleanup-dev-servers.ps1 -Action kill-all
    Kills all Node.js processes

.EXAMPLE
    .\cleanup-dev-servers.ps1
    Runs in interactive mode
#>

param(
    [Parameter(Mandatory=$false)]
    [ValidateSet('list', 'kill-port', 'kill-all', 'interactive')]
    [string]$Action = 'interactive',
    
    [Parameter(Mandatory=$false)]
    [int]$Port
)

# Color output functions
function Write-Success { param($Message) Write-Host "✅ $Message" -ForegroundColor Green }
function Write-Error { param($Message) Write-Host "❌ $Message" -ForegroundColor Red }
function Write-Info { param($Message) Write-Host "ℹ️  $Message" -ForegroundColor Cyan }
function Write-Warning { param($Message) Write-Host "⚠️  $Message" -ForegroundColor Yellow }

# Function to list all Node processes
function Get-NodeProcesses {
    Write-Info "Scanning for Node.js processes..."
    $processes = Get-Process -Name node -ErrorAction SilentlyContinue
    
    if (-not $processes) {
        Write-Success "No Node.js processes found running."
        return @()
    }
    
    $processInfo = @()
    foreach ($proc in $processes) {
        $processInfo += [PSCustomObject]@{
            PID = $proc.Id
            StartTime = $proc.StartTime
            Memory = [math]::Round($proc.WorkingSet64 / 1MB, 2)
        }
    }
    
    return $processInfo
}

# Function to get listening ports
function Get-ListeningPorts {
    Write-Info "Checking listening ports (3000-3010)..."
    $netstat = netstat -ano | Select-String "LISTENING" | Select-String "300"
    
    if (-not $netstat) {
        Write-Success "No development servers found on ports 3000-3010."
        return @()
    }
    
    $ports = @()
    foreach ($line in $netstat) {
        if ($line -match ':(\d+)\s+.*LISTENING\s+(\d+)') {
            $portNum = $matches[1]
            $pid = $matches[2]
            
            # Determine which app based on port
            $app = switch ($portNum) {
                "3000" { "Super Admin" }
                "3001" { "Tenant Portal" }
                "3002" { "Patient Portal" }
                "3003" { "Diagnostic Center" }
                default { "Unknown" }
            }
            
            $ports += [PSCustomObject]@{
                Port = $portNum
                PID = $pid
                App = $app
            }
        }
    }
    
    return $ports
}

# Function to display process information
function Show-ProcessInfo {
    $processes = Get-NodeProcesses
    $ports = Get-ListeningPorts
    
    if ($processes.Count -eq 0 -and $ports.Count -eq 0) {
        Write-Success "No Node.js development servers running."
        return
    }
    
    Write-Host "`n╔════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
    Write-Host "║          HealthAI Platform - Running Servers          ║" -ForegroundColor Cyan
    Write-Host "╚════════════════════════════════════════════════════════╝`n" -ForegroundColor Cyan
    
    if ($ports.Count -gt 0) {
        Write-Host "Active Development Servers:" -ForegroundColor Yellow
        $ports | Format-Table -Property Port, App, PID -AutoSize
    }
    
    if ($processes.Count -gt 0) {
        Write-Host "`nAll Node.js Processes:" -ForegroundColor Yellow
        $processes | Format-Table -Property PID, StartTime, @{Name='Memory (MB)';Expression={$_.Memory}} -AutoSize
    }
}

# Function to kill process by port
function Stop-ProcessByPort {
    param([int]$PortNumber)
    
    $netstat = netstat -ano | Select-String "LISTENING" | Select-String ":$PortNumber\s"
    
    if (-not $netstat) {
        Write-Warning "No process found listening on port $PortNumber"
        return $false
    }
    
    foreach ($line in $netstat) {
        if ($line -match 'LISTENING\s+(\d+)') {
            $pid = $matches[1]
            try {
                Stop-Process -Id $pid -Force -ErrorAction Stop
                Write-Success "Killed process $pid on port $PortNumber"
                return $true
            }
            catch {
                Write-Error "Failed to kill process $pid : $_"
                return $false
            }
        }
    }
    
    return $false
}

# Function to kill all Node processes
function Stop-AllNodeProcesses {
    $processes = Get-Process -Name node -ErrorAction SilentlyContinue
    
    if (-not $processes) {
        Write-Success "No Node.js processes to kill."
        return
    }
    
    Write-Warning "About to kill $($processes.Count) Node.js process(es)..."
    $confirm = Read-Host "Are you sure? (y/N)"
    
    if ($confirm -eq 'y' -or $confirm -eq 'Y') {
        foreach ($proc in $processes) {
            try {
                Stop-Process -Id $proc.Id -Force -ErrorAction Stop
                Write-Success "Killed process $($proc.Id)"
            }
            catch {
                Write-Error "Failed to kill process $($proc.Id): $_"
            }
        }
        Write-Success "All Node.js processes terminated."
    }
    else {
        Write-Info "Operation cancelled."
    }
}

# Interactive menu
function Show-InteractiveMenu {
    while ($true) {
        Clear-Host
        Write-Host "`n╔════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
        Write-Host "║     HealthAI Platform - Dev Server Cleanup Tool       ║" -ForegroundColor Cyan
        Write-Host "╚════════════════════════════════════════════════════════╝`n" -ForegroundColor Cyan
        
        Show-ProcessInfo
        
        Write-Host "`nOptions:" -ForegroundColor Yellow
        Write-Host "  1. Refresh list"
        Write-Host "  2. Kill Super Admin (port 3000)"
        Write-Host "  3. Kill Tenant Portal (port 3001)"
        Write-Host "  4. Kill Patient Portal (port 3002)"
        Write-Host "  5. Kill Diagnostic Center (port 3003)"
        Write-Host "  6. Kill specific port"
        Write-Host "  7. Kill ALL Node processes"
        Write-Host "  8. Exit"
        
        $choice = Read-Host "`nEnter your choice (1-8)"
        
        switch ($choice) {
            "1" { continue }
            "2" { Stop-ProcessByPort -PortNumber 3000; Start-Sleep -Seconds 2 }
            "3" { Stop-ProcessByPort -PortNumber 3001; Start-Sleep -Seconds 2 }
            "4" { Stop-ProcessByPort -PortNumber 3002; Start-Sleep -Seconds 2 }
            "5" { Stop-ProcessByPort -PortNumber 3003; Start-Sleep -Seconds 2 }
            "6" { 
                $customPort = Read-Host "Enter port number"
                Stop-ProcessByPort -PortNumber ([int]$customPort)
                Start-Sleep -Seconds 2
            }
            "7" { Stop-AllNodeProcesses; Start-Sleep -Seconds 2 }
            "8" { 
                Write-Info "Goodbye!"
                return 
            }
            default { 
                Write-Warning "Invalid choice. Please try again."
                Start-Sleep -Seconds 1
            }
        }
    }
}

# Main script execution
switch ($Action) {
    'list' {
        Show-ProcessInfo
    }
    'kill-port' {
        if (-not $Port) {
            Write-Error "Port parameter is required for kill-port action."
            Write-Info "Usage: .\cleanup-dev-servers.ps1 -Action kill-port -Port 3003"
            exit 1
        }
        Stop-ProcessByPort -PortNumber $Port
    }
    'kill-all' {
        Stop-AllNodeProcesses
    }
    'interactive' {
        Show-InteractiveMenu
    }
}
