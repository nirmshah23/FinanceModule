param(
    [ValidateRange(1, 65535)]
    [int]$Port = 4200
)

$ErrorActionPreference = 'Stop'
# Keep dependencies off synced drives. Each checkout gets its own local workspace.
$hash = [Security.Cryptography.SHA256]::Create().ComputeHash(
    [Text.Encoding]::UTF8.GetBytes($PSScriptRoot.ToUpperInvariant()))
$workspace = Join-Path $env:LOCALAPPDATA "FinanceModule\$([BitConverter]::ToString($hash,0,8))"
$cliPath = 'node_modules\@angular\cli\bin\ng.js'
$cli = Join-Path $workspace $cliPath
$node = Join-Path $workspace 'node_modules\node-win-x64\bin\node.exe'
$allowedCli = @($cli, (Join-Path $PSScriptRoot $cliPath))

$listeners = Get-NetTCPConnection -State Listen |
    Where-Object LocalPort -eq $Port |
    Select-Object -ExpandProperty OwningProcess -Unique

foreach ($ownerId in $listeners) {
    $owner = Get-CimInstance Win32_Process -Filter "ProcessId = $ownerId"
    # npm start may use node_modules\.bin\..\@angular\cli\bin\ng.js.
    if ($owner.Name -ne 'node.exe' -or
        $owner.CommandLine -notmatch '^\s*(?:"[^"]+"|\S+)\s+"?([^"]+?ng\.js)"?\s+serve(?:\s|$)' -or
        [IO.Path]::GetFullPath($Matches[1]) -notin $allowedCli) {
        throw "Port $Port is in use by PID $ownerId. Cannot verify this project's server. Nothing was stopped."
    }
}

New-Item -ItemType Directory -Path $workspace -Force | Out-Null
foreach ($folder in 'src','public') {
    $link = Join-Path $workspace $folder
    $target = Join-Path $PSScriptRoot $folder
    if (-not (Test-Path -LiteralPath $link)) {
        New-Item -ItemType Junction -Path $link -Target $target | Out-Null
    }
}

Push-Location -LiteralPath $workspace
try {
    # Resolve imports from the local workspace while watching the original sources.
    $config = Get-Content -Raw -LiteralPath "$PSScriptRoot\angular.json" | ConvertFrom-Json
    $config.projects.finance.architect.build.options |
        Add-Member -NotePropertyName preserveSymlinks -NotePropertyValue $true -Force
    # Windows locks the local node.exe while the server is running.
    foreach ($ownerId in $listeners) {
        Write-Host "Stopping Finance server (PID $ownerId)..."
        Stop-Process -Id $ownerId -Force -PassThru | Wait-Process -Timeout 10
    }
    Copy-Item "$PSScriptRoot\package*.json","$PSScriptRoot\tsconfig*.json" -Destination .
    Copy-Item "$PSScriptRoot\eslint.config.mjs","$PSScriptRoot\stylelint.config.mjs" -Destination .
    Copy-Item "$PSScriptRoot\.spectral.yaml" -Destination .
    $config | ConvertTo-Json -Depth 40 | Set-Content angular.json -Encoding UTF8

    $lockHash = (Get-FileHash package-lock.json).Hash
    if (!(Test-Path $node) -or !(Test-Path $cli) -or
        !(Test-Path .installed) -or (Get-Content .installed) -ne $lockHash) {
        Write-Host 'Installing Finance dependencies and project-local Node.js...'
        npm.cmd ci --include=dev --include=optional --prefer-offline --no-audit --no-fund --loglevel=error
        if ($LASTEXITCODE -ne 0 -or !(Test-Path $node)) {
            throw 'Could not install the Finance dependencies and Node.js for Windows x64.'
        }
        Set-Content .installed $lockHash
    }
    npm.cmd run lint
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    Write-Host "Starting Finance at http://localhost:$Port/"
    & $node $cli serve --port $Port
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
    Pop-Location
}
