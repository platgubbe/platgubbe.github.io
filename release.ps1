# release.ps1 - hjalp for semantisk versionering av Min marknadsplats
#
#   .\release.ps1                    Visa nuvarande version och kontrollera att allt stammer
#   .\release.ps1 major|minor|patch  Hoj versionen, uppdatera filerna och committa + tagga
#   .\release.ps1 -Check             Bara kontrollera
#
# Reglerna finns ocksa i .git/hooks/pre-commit.

param(
  [Parameter(Position = 0)]
  [ValidateSet('major', 'minor', 'patch')]
  [string]$Bump,

  [switch]$Check
)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

function Get-Versions {
  $html = Get-Content 'marknad.html' -Raw
  $meta = [regex]::Match($html, '<meta name="version" content="([^"]+)"').Groups[1].Value
  $var = [regex]::Match($html, 'var VERSION="([^"]+)"').Groups[1].Value
  $json = (Get-Content 'version.json' -Raw | ConvertFrom-Json).version
  [pscustomobject]@{ Meta = $meta; Var = $var; Json = $json }
}

function Step-Version([string]$current, [string]$bump) {
  $parts = $current.Split('.') | ForEach-Object { [int]$_ }
  switch ($bump) {
    'major' { $parts[0]++; $parts[1] = 0; $parts[2] = 0 }
    'minor' { $parts[1]++; $parts[2] = 0 }
    'patch' { $parts[2]++ }
  }
  $parts -join '.'
}

function Set-Version([string]$old, [string]$new) {
  foreach ($f in 'marknad.html', 'version.json') {
    $c = Get-Content $f -Raw
    # Bara i citerade sammanhang, sa att en version inte traffar en langre version
    $c = $c.Replace('"' + $old + '"', '"' + $new + '"')
    [System.IO.File]::WriteAllText((Resolve-Path $f), $c, (New-Object System.Text.UTF8Encoding($false)))
  }
}

$v = Get-Versions
if ($v.Meta -ne $v.Var -or $v.Var -ne $v.Json -or $v.Json -notmatch '^\d+\.\d+\.\d+$') {
  Write-Host 'Versionerna stammer inte mellan filerna:' -ForegroundColor Red
  $v | Format-List
  exit 1
}

$current = $v.Json
Write-Host "Nuvarande version: $current"

if ($Check -or -not $Bump) {
  Write-Host 'Allt stammer: marknad.html och version.json ar i takt.' -ForegroundColor Green
  Write-Host ''
  Write-Host 'Hoj versionen med t.ex.:  .\release.ps1 patch' -ForegroundColor Cyan
  exit 0
}

# Forhindra att en commit gors med fel version: jamfor med git:s index dar det gar
$staged = git show :marknad.html 2>$null
if ($LASTEXITCODE -eq 0 -and $staged) {
  $stagedVer = [regex]::Match(($staged -join "`n"), 'var VERSION="([^"]+)"').Groups[1].Value
  if ($stagedVer -and $stagedVer -ne $current) {
    Write-Host ("OBS: den staged versionen av marknad.html har " + $stagedVer + ", arbetsytan har " + $current) -ForegroundColor Yellow
  }
}

$new = Step-Version $current $Bump
Write-Host "Ny version:        $new  ($Bump)" -ForegroundColor Yellow

$msg = Read-Host 'Kort beskrivning av andringen (anvands i commit-meddelandet)'
if ([string]::IsNullOrWhiteSpace($msg)) { $msg = "release $new" }

Set-Version $current $new

# Rubrik i CHANGELOG strax ovanfor senaste versionen
$cl = Get-Content 'CHANGELOG.md' -Raw
$today = Get-Date -Format 'yyyy-MM-dd'
$nl = "`r`n"
$heading = '## [' + $new + '] - ' + $today + $nl + $nl + '### Andrat' + $nl + '- ' + $msg + $nl + $nl
$idx = $cl.IndexOf('## [')
if ($idx -ge 0) { $cl = $cl.Insert($idx, $heading) }
[System.IO.File]::WriteAllText((Resolve-Path 'CHANGELOG.md'), $cl, (New-Object System.Text.UTF8Encoding($false)))

# Ny post i version.json-historiken
$j = Get-Content 'version.json' -Raw | ConvertFrom-Json
$entry = [pscustomobject]@{
  version = $new; type = $Bump; date = $today; summary = $msg; changes = @($msg)
}
$j.history = @($entry) + @($j.history)
$j.artifacts.'marknad.html' = $new
($j | ConvertTo-Json -Depth 10) | Set-Content 'version.json' -Encoding utf8

# Committmeddelandet byggs i en fil for att undvika citeringsproblem
$commitFile = Join-Path ([System.IO.Path]::GetTempPath()) ("release_" + [guid]::NewGuid().ToString('N') + ".txt")
Set-Content -Path $commitFile -Value ("chore(release): " + $new), "", $msg -Encoding utf8
git add marknad.html version.json CHANGELOG.md
git commit -F $commitFile
Remove-Item $commitFile -Force
git tag -a ("v" + $new) -m $msg

Write-Host ("Klar: " + $new + " ar committad och taggad som v" + $new + ".") -ForegroundColor Green
