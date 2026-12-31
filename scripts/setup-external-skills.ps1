param(
  [string]$TargetDir = ".\external-skills"
)
$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Path $TargetDir -Force | Out-Null

$repos = @(
  @{ Name = "video-shotcraft";         License = "Apache-2.0"; Url = "https://github.com/Vincentwei1021/video-shotcraft.git" },
  @{ Name = "cinetic";                 License = "MIT";        Url = "https://github.com/Leonxlnx/cinetic.git" },
  @{ Name = "explainer-video";         License = "MIT";        Url = "https://github.com/doorlessai/explainer-video.git" },
  @{ Name = "stickman-video-director"; License = "MIT";        Url = "https://github.com/doorlessai/stickman-video-director.git" },
  @{ Name = "archify";                 License = "Apache-2.0"; Url = "https://github.com/tt-a1i/archify.git" },
  @{ Name = "ghost-editor";            License = "MIT";        Url = "https://github.com/kurbaitaev/ghost-editor.git" },
  @{ Name = "video-remake";            License = "MIT";        Url = "https://github.com/openfilm/video-remake.git" },
  @{ Name = "easyedit";                License = "MIT";        Url = "https://github.com/blixvip/easyedit.git" },
  @{ Name = "GenMotion";               License = "MIT";        Url = "https://github.com/blixvip/GenMotion.git" },
  @{ Name = "MotionClone";             License = "MIT";        Url = "https://github.com/blixvip/MotionClone.git" },
  @{ Name = "rea-video";               License = "Apache-2.0"; Url = "https://github.com/JuneYaooo/rea-video.git" },
  @{ Name = "cinecode";                License = "MIT";        Url = "https://github.com/sarpstar/cinecode.git" }
)

foreach ($r in $repos) {
  $dest = Join-Path $TargetDir $r.Name
  if (Test-Path $dest) {
    Write-Host "[skip] $($r.Name) already exists at $dest"
  } else {
    Write-Host "[clone] $($r.Name) ($($r.License)) -> $dest"
    git clone --depth 1 --single-branch $r.Url $dest
  }
}
Write-Host "`nDone. All MIT/Apache-2.0 companion skills are ready in $TargetDir"
