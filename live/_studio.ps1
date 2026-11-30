param([string]$Keys = "F5", [string]$Match = "Place1", [switch]$NoClick)
Add-Type @"
using System;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public class St24 {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern int GetWindowThreadProcessId(IntPtr h, out int pid);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, int flags, int extra);
  [DllImport("user32.dll")] public static extern bool AttachThreadInput(uint a, uint b, bool f);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, IntPtr o);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(int f, int dx, int dy, int d, int e);
  public struct RECT { public int Left, Top, Right, Bottom; }
  public static List<string> Find(int pid, string match) {
    var list = new List<string>();
    EnumWindows((h, l) => {
      int wp; GetWindowThreadProcessId(h, out wp);
      if (wp != pid || !IsWindowVisible(h)) return true;
      var sb = new StringBuilder(512); GetWindowText(h, sb, 512);
      var t = sb.ToString();
      if (t.Contains(match)) list.Add(h.ToInt64() + "|" + t);
      return true;
    }, IntPtr.Zero);
    return list;
  }
}
"@
$proc = Get-Process RobloxStudioBeta | Where-Object { $_.MainWindowTitle -like "*$Match*" } | Select-Object -First 1
if (-not $proc) { $proc = Get-Process RobloxStudioBeta | Select-Object -First 1 }
$found = [St24]::Find($proc.Id, $Match)
if ($found.Count -eq 0) { "sin ventana que coincida con '$Match'"; exit 1 }
$line = $found[0]
$parts = $line.Split("|")
$h = [IntPtr][long]$parts[0]
"ventana: $($parts[1])"
if ([St24]::IsIconic($h)) { [St24]::ShowWindow($h, 9) | Out-Null; Start-Sleep -Milliseconds 500 }
$fg = [St24]::GetForegroundWindow()
$t1 = [St24]::GetWindowThreadProcessId($fg, [IntPtr]::Zero)
$t2 = [St24]::GetWindowThreadProcessId($h, [IntPtr]::Zero)
[St24]::AttachThreadInput($t1, $t2, $true) | Out-Null
[St24]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 600

# Un clic en el viewport quita el foco de la Command Bar; si no, F5 no llega a Studio.
if (-not $NoClick) {
  $r = New-Object St24+RECT
  [St24]::GetWindowRect($h, [ref]$r) | Out-Null
  $cx = $r.Left + [int](($r.Right - $r.Left) * 0.60)
  $cy = $r.Top + [int](($r.Bottom - $r.Top) * 0.45)
  [St24]::SetCursorPos($cx, $cy) | Out-Null
  Start-Sleep -Milliseconds 150
  [St24]::mouse_event(0x0002, 0, 0, 0, 0)
  [St24]::mouse_event(0x0004, 0, 0, 0, 0)
  Start-Sleep -Milliseconds 250
}

function Tap([byte]$vk) { [St24]::keybd_event($vk, 0, 0, 0); Start-Sleep -Milliseconds 60; [St24]::keybd_event($vk, 0, 2, 0) }
if ($Keys -eq "ShiftF5") {
  [St24]::keybd_event(0x10, 0, 0, 0); Start-Sleep -Milliseconds 60
  Tap 0x74
  [St24]::keybd_event(0x10, 0, 2, 0)
} elseif ($Keys -eq "F5") { Tap 0x74 }
"tecla $Keys enviada a hwnd $h"
