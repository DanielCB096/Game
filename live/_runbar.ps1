param([string]$File = "_install.lua", [string]$Title = "Place1")
# Escribe el archivo en la Command Bar de Roblox Studio por UI Automation y pulsa Ejecutar.
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
$procs = Get-Process RobloxStudioBeta | Where-Object { $_.MainWindowTitle -like "*$Title*" }
if (-not $procs) { $procs = Get-Process RobloxStudioBeta }
$proc = $procs | Select-Object -First 1
if (-not $proc) { "no Studio process"; exit 1 }
$procId = [int]$proc.Id

$root = [System.Windows.Automation.AutomationElement]::RootElement
$cond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ProcessIdProperty, $procId)
$win = $root.FindFirst([System.Windows.Automation.TreeScope]::Children, $cond)
if (-not $win) { "no Studio window"; exit 1 }

$editCond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::AutomationIdProperty, "commandBarScriptEditor")
$edit = $win.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $editCond)
if (-not $edit) { "no command bar editor"; exit 1 }

$val = $edit.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
$val.SetValue((Get-Content -Raw $File).TrimEnd())
Start-Sleep -Milliseconds 300

$btnCond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::AutomationIdProperty, "multiLineRunButtonContainer.commandBarRunButton")
$btn = $win.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $btnCond)
if (-not $btn) { "no run button"; exit 1 }
$inv = $btn.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)
$inv.Invoke()
Start-Sleep -Milliseconds 800
"command bar ejecutada: $File (pid $procId)"
