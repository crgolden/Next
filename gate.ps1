$ErrorActionPreference = 'Continue'
$gateCommon = Join-Path $PSScriptRoot '..\Tools\Gates\GateCommon.ps1'
if (-not (Test-Path -LiteralPath $gateCommon)) {
    Write-Host "GATE: FAILED (the Tools repository must be cloned beside this one: $gateCommon)"
    exit 1
}
. $gateCommon
$gateOutput = Join-Path ([IO.Path]::GetTempPath()) "crgolden-gates\$(Split-Path -Leaf $PSScriptRoot)"
New-Item -ItemType Directory -Force -Path $gateOutput | Out-Null
$GateDelta = @('plant:src/zz-typecheck-plant.ts', 'plant:public/data.csv',
    'plant:e2e/features/zz-plant.feature', 'plant:e2e/steps/zz-plant.steps.ts', 'plant:src/zz-plant.spec.ts')

Register-GateSteps @('node_modules install markers', 'Tree data', 'Type check', 'Vite build',
    'Data shipped in the build', 'Install Playwright browser', 'Unit and browser tests', 'E2E', 'Unit test plant',
    'E2E plant', 'Tree data plant', 'Type check plant')
Register-StepInputs @{
    'node_modules install markers' = @('*')
    'Tree data'                    = @('*')
    'Type check'                   = @('*')
    'Vite build'                   = @('*')
    'Data shipped in the build'    = @('*')
    'Install Playwright browser'   = @('*')
    'Unit and browser tests'       = @('*')
    'E2E'                          = @('*')
    'Unit test plant'              = @('*')
    'E2E plant'                    = @('*')
    'Tree data plant'              = @('*')
    'Type check plant'             = @('*')
}
$repo = $PSScriptRoot
$plant = Join-Path $repo 'src\zz-typecheck-plant.ts'
$dataFile = Join-Path $repo 'public\data.csv'
$dataStep = 'Tree data (npm run check:data)'
$typeCheckStep = 'Type check (npm run check)'
$buildStep = 'Vite build (npm run build)'
$env:TZ = 'UTC'
$env:CI = 'true'
if ($env:TZ -ne 'UTC') { Write-Host 'GATE: FAILED (TZ pin)'; exit 1 }
Set-Location $repo
Initialize-GateState 'Next' $repo
Resolve-OwedSteps
Invoke-CatalogSteps

$installed = (Test-Path (Join-Path $repo 'node_modules\.package-lock.json')) -and
    (Test-Path (Join-Path $repo 'node_modules\.bin\vite.cmd')) -and
    (Test-Path (Join-Path $repo 'node_modules\.bin\playwright.cmd')) -and
    (Test-Path (Join-Path $repo 'node_modules\.bin\vitest.cmd')) -and
    (Test-Path (Join-Path $repo 'node_modules\typescript\package.json'))
if (-not $installed) { Stop-Gate 'node_modules install markers' 'incomplete install; run npm install deliberately first (package-lock.json predates the Playwright devDependencies, so npm ci fails on the mismatch)' }
Write-Row 'node_modules install markers' 'PASS' '.package-lock.json, vite.cmd, playwright.cmd, vitest.cmd, typescript present'

if (-not (Test-StepCarried $dataStep)) {
    $global:LASTEXITCODE = $null
    node ./scripts/check-data.mjs
    $null = Test-Exit $dataStep
}

if (-not (Test-StepCarried $typeCheckStep)) {
    $global:LASTEXITCODE = $null
    npx tsc --noEmit
    $null = Test-Exit $typeCheckStep
}

if (-not (Test-StepCarried $buildStep)) {
    $global:LASTEXITCODE = $null
    npx vite build
    $null = Test-Exit $buildStep
}

$shippedStep = 'Data shipped in the build (dist\data.csv must match public\data.csv byte for byte)'
if (-not (Test-StepCarried $shippedStep)) {
    $shipped = Join-Path $repo 'dist\data.csv'
    if (-not (Test-Path $shipped)) { Stop-Gate $shippedStep 'the build did not copy data.csv into dist, so the explorer would load nothing' }
    $sourceHash = (Get-FileHash -Path $dataFile -Algorithm SHA256).Hash
    $shippedHash = (Get-FileHash -Path $shipped -Algorithm SHA256).Hash
    if ($sourceHash -ne $shippedHash) { Stop-Gate $shippedStep "dist\data.csv differs from public\data.csv ($shippedHash vs $sourceHash)" }
    Write-Row $shippedStep 'PASS' "dist\data.csv present and identical ($sourceHash)"
}

Install-PlaywrightBrowsers 'Install Playwright browser (npx playwright install chromium)' { npx playwright install --dry-run chromium } { npx playwright install chromium }

$unitStep = 'Unit and browser tests (npm test)'
if (-not (Test-StepCarried $unitStep)) {
    $global:LASTEXITCODE = $null
    npm test
    $null = Test-Exit $unitStep
}

$e2eStep = 'E2E (npm run e2e)'
if (-not (Test-StepCarried $e2eStep)) {
    $global:LASTEXITCODE = $null
    npm run e2e
    $null = Test-Exit $e2eStep
}

$unitPlantStep = 'Unit test plant (a planted failing spec must fail npm test)'
if (-not (Test-StepCarried $unitPlantStep)) {
    $unitPlant = Join-Path $repo 'src\zz-plant.spec.ts'
    try {
        Set-Content -Path $unitPlant -Value @(
            "import { expect, it } from 'vitest';",
            '',
            "it('planted spec must fail', () => {",
            '  expect(true).toBe(false);',
            '});'
        )
        $global:LASTEXITCODE = $null
        npm test
        $unitPlantExit = $global:LASTEXITCODE
    }
    finally {
        Remove-Item $unitPlant -Force -ErrorAction SilentlyContinue
    }
    if (Test-Path $unitPlant) { Stop-Gate $unitPlantStep 'the planted spec could not be removed' }
    if ($unitPlantExit -eq 0) { Stop-Gate $unitPlantStep 'npm test passed with a planted failing spec, so it cannot fail' }
    Write-Row $unitPlantStep 'PASS' "planted spec failed the run (exit $unitPlantExit); plant removed"
}

$e2ePlantStep = 'E2E plant (a planted failing scenario must fail npm run e2e)'
if (-not (Test-StepCarried $e2ePlantStep)) {
    $plantFeature = Join-Path $repo 'e2e\features\zz-plant.feature'
    $plantSteps = Join-Path $repo 'e2e\steps\zz-plant.steps.ts'
    try {
        Set-Content -Path $plantFeature -Value @(
            'Feature: Planted failure',
            '',
            '  Scenario: the planted scenario must fail',
            '    Given a planted step that fails'
        )
        Set-Content -Path $plantSteps -Value @(
            "import { expect } from '@playwright/test';",
            "import { Given } from './fixtures.js';",
            '',
            "Given('a planted step that fails', () => {",
            '  expect(true).toBe(false);',
            '});'
        )
        $global:LASTEXITCODE = $null
        npm run e2e
        $e2ePlantExit = $global:LASTEXITCODE
    }
    finally {
        Remove-Item $plantFeature -Force -ErrorAction SilentlyContinue
        Remove-Item $plantSteps -Force -ErrorAction SilentlyContinue
    }
    if ((Test-Path $plantFeature) -or (Test-Path $plantSteps)) { Stop-Gate $e2ePlantStep 'the planted feature or steps could not be removed' }
    if ($e2ePlantExit -eq 0) { Stop-Gate $e2ePlantStep 'the E2E suite passed with a planted failing scenario, so it cannot fail' }
    Write-Row $e2ePlantStep 'PASS' "planted scenario failed the suite (exit $e2ePlantExit); plants removed"
}

$dataPlantStep = 'Tree data plant (an unquoted comma must fail npm run check:data)'
if (-not (Test-StepCarried $dataPlantStep)) {
    $originalData = [IO.File]::ReadAllBytes($dataFile)
    $plantedRow = '/zz-plant,Planted,A description with a comma, unquoted so the row splits.,plant'
    try {
        Add-Content -Path $dataFile -Value $plantedRow -Encoding utf8
        $global:LASTEXITCODE = $null
        node ./scripts/check-data.mjs
        $dataPlantExit = $global:LASTEXITCODE
    }
    finally {
        [IO.File]::WriteAllBytes($dataFile, $originalData)
    }
    if ($dataPlantExit -eq 0) { Stop-Gate $dataPlantStep 'the data check passed against a split row, so it cannot fail' }
    Write-Row $dataPlantStep 'PASS' "planted split row failed the check (exit $dataPlantExit); data.csv restored"
}

$plantStep = 'Type check plant (a type error must fail npm run check)'
if (-not (Test-StepCarried $plantStep)) {
    Set-Content -Path $plant -Value @(
        'export const plantedTypeError: number = "the type check must reject this";'
    )
    try {
        $global:LASTEXITCODE = $null
        npx tsc --noEmit
        $plantExit = $global:LASTEXITCODE
    }
    finally {
        Remove-Item $plant -Force -ErrorAction SilentlyContinue
    }
    if (Test-Path $plant) { Stop-Gate $plantStep 'the plant file could not be removed' }
    if ($plantExit -eq 0) { Stop-Gate $plantStep 'the type check passed against a planted type error, so it cannot fail' }
    Write-Row $plantStep 'PASS' "planted type error failed the check (exit $plantExit); plant removed"
}

Write-Row 'Deploy' 'NOT RUN' 'delivery step, not a check'
Complete-Gate
