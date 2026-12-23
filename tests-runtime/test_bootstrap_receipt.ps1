# Test the bootstrap receipt in a disposable workspace. No owner applications,
# package managers or database commands are started.
$ErrorActionPreference = 'Stop'
$root = Join-Path ([System.IO.Path]::GetTempPath()) ('koali-receipt-' + [guid]::NewGuid().ToString('N'))
$koali = Join-Path $root 'kOA-Linux\koali-spaces'
$script = Join-Path $koali 'scripts\bootstrap-koali.ps1'
$receipt = Join-Path $koali '.koali-dev\bootstrap\bootstrap-status.json'
$original = Join-Path $PSScriptRoot '..\scripts\bootstrap-koali.ps1'
$tokens = $null
$errors = $null
[void][System.Management.Automation.Language.Parser]::ParseFile($original, [ref]$tokens, [ref]$errors)
if ($errors.Count -gt 0) { throw "Bootstrap parser errors: $errors" }
$source = Get-Content -Raw -LiteralPath $original -Encoding UTF8
$end = $source.IndexOf('# Node >=22 is the shared floor', [System.StringComparison]::Ordinal)
if ($end -lt 0) { throw 'Cannot isolate the bootstrap preamble.' }
$preamble = $source.Substring(0, $end)
if ($preamble -notmatch "Write-BootstrapStatus 'running'" -or $preamble -match '(?m)^Invoke-Native ') {
  throw 'Unexpected bootstrap preamble.'
}
try {
  foreach ($dir in @('kOA-Linux\koali-spaces\scripts', 'kOA-Linux\koali-spaces\config', 'Konnaxion\Konnaxion\koali')) {
    New-Item -ItemType Directory -Force -Path (Join-Path $root $dir) | Out-Null
  }
  foreach ($file in @('kOA-Linux\koali-spaces\config\ecosystem.catalog.json', 'kOA-Linux\koali-spaces\scripts\check-media-instance.py', 'Konnaxion\Konnaxion\WORLD_ENGINE.lock.json', 'Konnaxion\Konnaxion\koali\check-launch-profile.py')) {
    Set-Content -Encoding UTF8 -LiteralPath (Join-Path $root $file) -Value '{}'
  }
  $shell = (Get-Process -Id $PID).Path
  $prior = ''
  foreach ($expected in @('succeeded', 'failed', 'running')) {
    $suffix = switch ($expected) {
      'succeeded' { "Add-Event 'fixture' 'ready' 'ok'`nWrite-BootstrapStatus 'succeeded'" }
      'failed' { "throw 'Synthetic interruption'" }
      'running' { "exit 0" }
    }
    Set-Content -Encoding UTF8 -LiteralPath $script -Value ($preamble + $suffix)
    & $shell -NoProfile -NonInteractive -File $script | Out-Null
    $code = $LASTEXITCODE
    if (($expected -eq 'failed') -ne ($code -ne 0)) { throw "Unexpected child exit code $code" }
    $record = Get-Content -Raw -LiteralPath $receipt -Encoding UTF8 | ConvertFrom-Json
    if ($record.state -ne $expected -or -not $record.runId -or $record.runId -eq $prior) {
      throw "Stale or invalid bootstrap status for $expected"
    }
    if ($expected -eq 'succeeded' -and ($record.inputs.script.Length -ne 64 -or $record.events[0].state -ne 'ready')) {
      throw 'Incomplete success receipt.'
    }
    $prior = $record.runId
  }
  Write-Output 'Bootstrap receipt checks passed.'
} finally {
  if (Test-Path -LiteralPath $root) { Remove-Item -Recurse -Force -LiteralPath $root }
}
