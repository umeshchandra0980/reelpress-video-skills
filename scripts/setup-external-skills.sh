#!/usr/bin/env bash
set -euo pipefail

TARGET_DIR="${1:-./external-skills}"
mkdir -p "$TARGET_DIR"

clone_one() {
  local name="$1" license="$2" url="$3"
  local dest="$TARGET_DIR/$name"
  if [ -d "$dest" ]; then
    echo "[skip] $name already exists at $dest"
  else
    echo "[clone] $name ($license) -> $dest"
    git clone --depth 1 --single-branch "$url" "$dest"
  fi
}

clone_one "video-shotcraft"         "Apache-2.0" "https://github.com/Vincentwei1021/video-shotcraft.git"
clone_one "cinetic"                 "MIT"        "https://github.com/Leonxlnx/cinetic.git"
clone_one "explainer-video"         "MIT"        "https://github.com/doorlessai/explainer-video.git"
clone_one "stickman-video-director" "MIT"        "https://github.com/doorlessai/stickman-video-director.git"
clone_one "archify"                 "Apache-2.0" "https://github.com/tt-a1i/archify.git"
clone_one "ghost-editor"            "MIT"        "https://github.com/kurbaitaev/ghost-editor.git"
clone_one "video-remake"            "MIT"        "https://github.com/openfilm/video-remake.git"
clone_one "easyedit"                "MIT"        "https://github.com/blixvip/easyedit.git"
clone_one "GenMotion"               "MIT"        "https://github.com/blixvip/GenMotion.git"
clone_one "MotionClone"             "MIT"        "https://github.com/blixvip/MotionClone.git"
clone_one "rea-video"               "Apache-2.0" "https://github.com/JuneYaooo/rea-video.git"
clone_one "cinecode"                "MIT"        "https://github.com/sarpstar/cinecode.git"

echo "Done. All MIT/Apache-2.0 companion skills are ready in $TARGET_DIR"
