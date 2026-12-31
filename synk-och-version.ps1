# ============================================================================
#  synk-och-version.ps1  —  Lasses Loppis i By
#
#  Gör två saker i ett svep:
#    1. Kopierar data/marknad-items.json in i <script id="marknad-data"> i
#       index.html, så att sidans data och JSON-filen blir exakt lika.
#    2. Höjer versionen (patch) på alla ställen: <meta name="version"> i
#       index.html, version.json (version, artifacts, history) och
#       CHANGELOG.md.
#
#  Användning (i mappen Hemsidan). Skriptkörning är avstängd i den här datorn,
#  så kör det via powershell med -ExecutionPolicy Bypass:
#
#      powershell -NoProfile -ExecutionPolicy Bypass -File .\synk-och-version.ps1 `
#          -Summary "Rättat pris på g1 nr 3"
#
#  Vill du bara synka datan utan att höja versionen: lägg till -BumpaInte
#
#  Egna rader i CHANGELOG/version.json (annars används -Summary):
#      ... -Change "fix: g1 nr 3 kostar 45 kr","fix: g1 nr 7 höjd 10 kr"
#
#  -Typ minor höjer minor-siffran i stället, -Typ major den stora.
# ============================================================================

param(
  [Parameter(Mandatory = $true)]
  [string]$Summary,

  # En eller flera ändringsrader, separerade med komma eller ny rad.
  # Med kommatecken fungerar det i vilken PowerShell som helst:
  #     -Change "rader ett","rad två"
  [string]$Change = "",

  [ValidateSet("patch", "minor", "major")]
  [string]$Typ = "patch",

  [switch]$BumpaInte
)

$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot

# Dela ändringsraderna på ny rad; en eventuell inledande/avslutande rad tömms bort.
$changeRader = @($Change -split "`n" | ForEach-Object { ($_ -replace '`[nr]', '').Trim() } | Where-Object { $_ })

$jsonFil = "data/marknad-items.json"
$htmlFil = "index.html"
$utf8IngenBom = New-Object System.Text.UTF8Encoding($false)

function Rakna-Version([string]$v, [string]$typ) {
  $m = [regex]::Match($v, '^(\d+)\.(\d+)\.(\d+)$')
  if (-not $m.Success) { throw "Oväntat versionsnummer: $v" }
  $a = [int]$m.Groups[1].Value; $b = [int]$m.Groups[2].Value; $c = [int]$m.Groups[3].Value
  switch ($typ) {
    "major" { return "$($a + 1).0.0" }
    "minor" { return "$a.$($b + 1).0" }
    default { return "$a.$b.$($c + 1)" }
  }
}

# Skriver JSON med 4 blankstegs indrag, "{" och "[" på egen rad och
# nyckel/värde som "namn": "värde" — samma stil som version.json haft.
function Serialize-Prydligt($varde, [int]$niva = 0) {
  $in = " " * (4 * $niva)
  $inIn = " " * (4 * ($niva + 1))
  if ($null -eq $varde) { return "null" }
  # Vanliga tecken lämnas råa (som i filen förut) i stället för \u00e2 osv.
  if ($varde -is [string]) { return (ConvertTo-Json $varde -Compress).Replace('\u00e5','å').Replace('\u00e4','ä').Replace('\u00f6','ö').Replace('\u00c5','Å').Replace('\u00c4','Ä').Replace('\u00d6','Ö').Replace('\u2013','–').Replace('\u2014','—').Replace('\u0027',"'") }
  if ($varde -is [bool]) { return $(if ($varde) { "true" } else { "false" }) }
  if ($varde -is [int] -or $varde -is [long] -or $varde -is [double] -or $varde -is [decimal]) {
    return ([string]::Format([System.Globalization.CultureInfo]::InvariantCulture, "{0}", $varde))
  }
  # Dictionary och PSCustomObject är objekt; allt annat som går att loopa är lista.
  $arObjekt = ($varde -is [System.Collections.IDictionary]) -or
              ($varde -is [System.Management.Automation.PSCustomObject])

  if ($arObjekt) {
    $par = if ($varde -is [System.Collections.IDictionary]) { $varde.GetEnumerator() } else { $varde.PSObject.Properties }
    $rader = @(foreach ($p in $par) {
      $namn = if ($varde -is [System.Collections.IDictionary]) { $p.Key } else { $p.Name }
      $val = if ($varde -is [System.Collections.IDictionary]) { $p.Value } else { $p.Value }
      $inIn + (ConvertTo-Json ([string]$namn) -Compress) + ": " + (Serialize-Prydligt $val ($niva + 1))
    })
    if (-not $rader.Count) { return "{}" }
    return "{" + "`n" + ($rader -join ",`n") + "`n" + $in + "}"
  }

  $rader = @(foreach ($x in $varde) { $inIn + (Serialize-Prydligt $x ($niva + 1)) })
  if (-not $rader.Count) { return "[]" }
  return "[" + "`n" + ($rader -join ",`n") + "`n" + $in + "]"
}

# --- 1. Läs JSON-filen med rena svenska tecken -------------------------------
$filBytes = [IO.File]::ReadAllBytes((Resolve-Path $jsonFil))
$filText = (New-Object System.Text.UTF8Encoding($false)).GetString($filBytes)
$data = $filText | ConvertFrom-Json
# ConvertTo-Json skriver "&" som "\u0026". Sidan har rå "&", så vi byter tillbaka
# (samma sak som JSON.stringify i webbläsaren gör) för att tecknen ska bli lika.
# Dessutom escapeas "<" så att inget innehåll kan stänga skriptblocket i HTML.
$serialiserad = (($data | ConvertTo-Json -Depth 16 -Compress) -replace '\\u0026', '&').Replace('<', '\u003c')
if ($filText.TrimStart().StartsWith("{") -and ($filText -notmatch '^\s*\{[\s\S]*\}\s*$')) {
  throw "$jsonFil ser inte ut som ett enda JSON-objekt."
}

# --- 2. Läs index.html byte för byte (behåll UTF-8 utan BOM och LF) ----------
$html = $utf8IngenBom.GetString([IO.File]::ReadAllBytes((Resolve-Path $htmlFil)))

# Radslut: sidan har LF, medan Windows-utcheckningen kan ge CRLF. Behåll det
# som filen redan använder, så att diffs blir små och testet jämför lika.
$radslut = if ($html.Contains("`r`n")) { "`r`n" } else { "`n" }
$html = $html -replace "`r`n", "`n"

# Samma layout som sidan haft hela tiden: data på egen rad inuti skriptblocket.
$nyttBlock = "`n" + 'window.MARKNAD_DATA=' + $serialiserad + ";`n"
$monster = '(?s)(<script id="marknad-data">)[\s\S]*?(</script>)'
if ($html -notmatch $monster) { throw "Hittade inte <script id=`"marknad-data`"> i $htmlFil." }
$html = [regex]::Replace($html, $monster, { param($m) $m.Groups[1].Value + $nyttBlock + $m.Groups[2].Value })

# --- 3. Höj versionen --------------------------------------------------------
if (-not $BumpaInte) {
  $meta = [regex]::Match($html, '<meta name="version" content="([^"]+)">')
  if (-not $meta.Success) { throw "Hittade inte <meta name=`"version`"> i $htmlFil." }
  $gammal = $meta.Groups[1].Value
  $ny = Rakna-Version $gammal $Typ

  $html = $html.Replace($meta.Value, ('<meta name="version" content="' + $ny + '">'))

  # version.json skrivs om i samma stil (4 blanksteg, svenska tecken).
  $vBytes = [IO.File]::ReadAllBytes((Resolve-Path "version.json"))
  $v = (New-Object System.Text.UTF8Encoding($false)).GetString($vBytes) | ConvertFrom-Json
  $idag = Get-Date -Format "yyyy-MM-dd"

  $post = [pscustomobject][ordered]@{
    version = $ny
    type    = $Typ
    date    = $idag
    summary = $Summary
    changes = [string[]]@($changeRader) + [string]("publicering: webpage-grenen uppdaterad med $ny")
  }

  $v.version = $ny
  $v.releaseDate = $idag
  $v.artifacts.'index.html' = $ny
  $historik = @($post) + @($v.history)
  $v.history = $historik

  # Filen skrivs med samma prydliga layout som förut: 4 blanksteg, hakparenteser
  # på egen rad och inga extra mellanslag (ConvertTo-Json 5.x gör annars
  #   "name":  "..." och {} på flera rader, vilket bara ger brus i diffen).
  $vJson = Serialize-Prydligt $v
  [IO.File]::WriteAllText((Join-Path $PWD "version.json"), $vJson + "`n", $utf8IngenBom)

  # CHANGELOG.md: ny post direkt efter "---" före förra versionen.
  $clPath = Join-Path $PWD "CHANGELOG.md"
  $cl = $utf8IngenBom.GetString([IO.File]::ReadAllBytes($clPath))
  $lista = @($changeRader | ForEach-Object { "- $_" })
  if (-not $lista.Count) { $lista = @("- $Summary") }
  $postText = "## [$ny] — $idag`n`n### Ändrat`n" + ($lista -join "`n") + "`n`n"

  if ($cl.Contains("`r`n")) { $postText = $postText -replace "`n", "`r`n" }
  $forsta = [regex]::Match($cl, '(?m)^## \[[^\]]+\]')
  if ($forsta.Success) {
    $cl = $cl.Insert($forsta.Index, $postText)
  } else {
    $cl = $cl.TrimEnd() + "`n`n" + $postText
  }
  [IO.File]::WriteAllText($clPath, $cl, $utf8IngenBom)

  $nyVersion = $ny
} else {
  $nyVersion = ([regex]::Match($html, '<meta name="version" content="([^"]+)">')).Groups[1].Value
}

# --- 4. Skriv tillbaka sidan -------------------------------------------------
if ($radslut -eq "`r`n") { $html = $html -replace "`n", "`r`n" }
[IO.File]::WriteAllText((Join-Path $PWD $htmlFil), $html, $utf8IngenBom)

Write-Host "Klart." -ForegroundColor Green
Write-Host "  Data: $($data.grupper.Count) grupper, $(($data.grupper | ForEach-Object { $_.objekt.Count } | Measure-Object -Sum).Sum) föremål synkade in i $htmlFil."
Write-Host "  Version: $nyVersion"
Write-Host ""
Write-Host "Kör nu testerna:" -ForegroundColor Cyan
Write-Host '  & "C:\Users\Katarina\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe" test/statisk.test.mjs'
Write-Host '  & "C:\Users\Katarina\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe" test/interaktion.test.mjs'
