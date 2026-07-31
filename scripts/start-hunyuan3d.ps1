$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
$backendDir = Join-Path $repoRoot "backend\Hunyuan3D-2"
$venvPython = Join-Path $repoRoot "backend\.venv-hunyuan\Scripts\python.exe"

if (-not (Test-Path $venvPython)) {
  Write-Host "Hunyuan3D virtual environment is missing. Run the install steps first."
  exit 1
}

$env:HTTP_PROXY = "http://127.0.0.1:7890"
$env:HTTPS_PROXY = "http://127.0.0.1:7890"
$env:HF_HUB_DISABLE_XET = "1"
$env:HF_HUB_DISABLE_SYMLINKS_WARNING = "1"

Set-Location $backendDir
& $venvPython api_server.py --host 127.0.0.1 --port 8081 --model_path tencent/Hunyuan3D-2mini --device cuda
