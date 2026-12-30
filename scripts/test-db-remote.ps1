# Runs the pgTAP access-rule tests against the linked Supabase project without Docker.
# The test file runs in one transaction that is rolled back, so no data is left behind.
# Usage (from the project folder):  .\scripts\test-db-remote.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$src = Join-Path $root 'supabase\tests\database\access_rules.test.sql'
$runner = Join-Path ([IO.Path]::GetTempPath()) 'ignite-access-rules-runner.sql'

# Each pgTAP result is collected in a temp table, because the query command returns only the last result.
$t = Get-Content -Raw $src
$t = $t -replace '(?m)^select plan\((\d+)\);', "create temp table _tap (line text);`ngrant insert, select on _tap to authenticated, anon;`ninsert into _tap select plan(`$1);"
$t = $t -replace '(?m)^select (is|throws_ok|lives_ok)\(', 'insert into _tap select $1('
$t = $t -replace '(?m)^select \* from finish\(\);', "insert into _tap select * from finish();`nselect line from _tap;"
[IO.File]::WriteAllText($runner, $t, (New-Object Text.UTF8Encoding $false))

Push-Location $root
try {
  # The CLI prints status lines on stderr; Windows PowerShell would treat them as errors.
  $ErrorActionPreference = 'Continue'
  $raw = npx supabase db query --remote --yes --file $runner 2>$null | Out-String
  $ErrorActionPreference = 'Stop'
} finally {
  Pop-Location
  Remove-Item $runner -ErrorAction SilentlyContinue
}

$result = $raw | ConvertFrom-Json
if (-not $result.rows) { Write-Output $raw; exit 1 }
$lines = $result.rows | ForEach-Object { $_.line }
$lines | ForEach-Object { Write-Output $_ }
$failed = @($lines | Where-Object { $_ -match '^not ok' }).Count
if ($failed -gt 0) { Write-Output "$failed test(s) failed"; exit 1 }
Write-Output 'All access-rule tests passed.'
