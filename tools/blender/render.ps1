param(
    [Parameter(Mandatory)][string]$Blender,
    [Parameter(Mandatory)][string]$FFmpeg,
    [Parameter(Mandatory)][string[]]$Names,
    [string]$Source='output/blender/Eevee/Scenes'
)
$ErrorActionPreference='Stop'
$out='output/production'
New-Item -ItemType Directory -Path "$out/logs" -Force | Out-Null
foreach($name in $Names) {
    if ($name -notmatch '^(drive-([0-9]|1[0-3])|tutorial)$') {throw $name}
    $src="$Source/$name.blend"
    if (!(Test-Path -LiteralPath $src)) {throw $src}
    $argsList=@('--factory-startup','--disable-autoexec','--window-geometry','0','0','480','320',
        ('"{0}"' -f $src),'--python-exit-code','1','-P','tools/blender/production.py','--',$out,('"{0}"' -f $FFmpeg))
    $p=Start-Process -FilePath $Blender -WindowStyle Hidden -ArgumentList $argsList -PassThru `
       -RedirectStandardOutput "$out/logs/$name.log" -RedirectStandardError "$out/logs/$name.err"
    $p.WaitForExit()
    if($p.ExitCode -ne 0 -or !(Select-String -Path "$out/logs/$name.log" -Pattern '^COMPLETE' -Quiet)){
        Get-Content "$out/logs/$name.err" -Tail 16
        throw "Blender failed on $name, exit $($p.ExitCode)"
    }
    Get-Content "$out/logs/$name.log" -Tail 2
}
