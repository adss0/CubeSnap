# Installs the built app for the current user and puts a CubeSnap shortcut on the desktop.
# Run with: npm run install:desktop
$ErrorActionPreference = 'Stop'
$repo = Split-Path (Split-Path $PSScriptRoot)
$dist = Join-Path $repo 'dist'
if (-not (Test-Path (Join-Path $dist 'index.html'))) { throw 'No build found. Run "npm run build" first.' }

$target = Join-Path $env:LOCALAPPDATA 'Programs\CubeSnap'
$app = Join-Path $target 'app'
if (Test-Path $app) { Remove-Item $app -Recurse -Force }
New-Item -ItemType Directory -Force $target | Out-Null
Copy-Item $dist $app -Recurse
Copy-Item (Join-Path $PSScriptRoot 'server.mjs') $target -Force

# A Windows .ico is a small header around the PNG icon.
$png = [IO.File]::ReadAllBytes((Join-Path $dist 'icons\icon-192.png'))
$header = [byte[]](0,0, 1,0, 1,0, 192,192,0,0, 1,0, 32,0) + [BitConverter]::GetBytes([uint32]$png.Length) + [BitConverter]::GetBytes([uint32]22)
$icon = Join-Path $target 'cubesnap.ico'
[IO.File]::WriteAllBytes($icon, [byte[]]($header + $png))

# wscript starts node without flashing a console window.
$node = (Get-Command node).Source
$launcher = Join-Path $target 'launch.vbs'
$server = Join-Path $target 'server.mjs'
Set-Content $launcher -Encoding Unicode -Value "CreateObject(""WScript.Shell"").Run """"""$node"""" """"$server"""""", 0, False"

$shell = New-Object -ComObject WScript.Shell
foreach ($folder in [Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs')) {
  $shortcut = $shell.CreateShortcut((Join-Path $folder 'CubeSnap.lnk'))
  $shortcut.TargetPath = Join-Path $env:SystemRoot 'System32\wscript.exe'
  $shortcut.Arguments = """$launcher"""
  $shortcut.WorkingDirectory = $target
  $shortcut.IconLocation = $icon
  $shortcut.Description = "Solve a Rubik's cube step by step"
  $shortcut.Save()
  Write-Output "Shortcut: $($shortcut.FullName)"
}
Write-Output "Installed to $target"
