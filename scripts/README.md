# HealthAI Platform Scripts

Utility scripts for managing the HealthAI Platform development environment.

## cleanup-dev-servers.ps1

PowerShell script to manage and cleanup running Node.js development servers.

### Quick Start

**Interactive Mode (Recommended):**
```powershell
.\scripts\cleanup-dev-servers.ps1
```

This opens an interactive menu where you can:
- View all running servers
- Kill specific servers by port
- Kill all Node processes
- Refresh the list

### Command Line Usage

**List all running servers:**
```powershell
.\scripts\cleanup-dev-servers.ps1 -Action list
```

**Kill a specific port:**
```powershell
# Kill Super Admin (port 3000)
.\scripts\cleanup-dev-servers.ps1 -Action kill-port -Port 3000

# Kill Diagnostic Center (port 3003)
.\scripts\cleanup-dev-servers.ps1 -Action kill-port -Port 3003
```

**Kill all Node processes:**
```powershell
.\scripts\cleanup-dev-servers.ps1 -Action kill-all
```

### Port Reference

| Port | Application |
|------|-------------|
| 3000 | Super Admin Portal |
| 3001 | Tenant Portal |
| 3002 | Patient Portal |
| 3003 | Diagnostic Center |

### Common Scenarios

**Scenario 1: Server won't start (port already in use)**
```powershell
# Check what's running
.\scripts\cleanup-dev-servers.ps1 -Action list

# Kill the specific port
.\scripts\cleanup-dev-servers.ps1 -Action kill-port -Port 3000
```

**Scenario 2: Multiple zombie processes**
```powershell
# Use interactive mode to see and kill selectively
.\scripts\cleanup-dev-servers.ps1
```

**Scenario 3: Clean slate (kill everything)**
```powershell
.\scripts\cleanup-dev-servers.ps1 -Action kill-all
```

### Troubleshooting

**"Execution of scripts is disabled on this system"**
```powershell
# Run PowerShell as Administrator and execute:
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

**Script not found**
```powershell
# Make sure you're in the project root
cd C:\Apps\healthai-platform

# Then run the script
.\scripts\cleanup-dev-servers.ps1
```

### Tips

1. **Before starting a dev server**, run the cleanup script to ensure no zombie processes
2. **Always use Ctrl+C** to stop dev servers properly
3. **Use interactive mode** for a visual overview of what's running
4. **Check regularly** for orphaned processes that consume resources
