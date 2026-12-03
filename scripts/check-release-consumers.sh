#!/usr/bin/env bash
set -euo pipefail

repo=$(pwd -P)
evidence=${1:?Expected the release evidence directory}
check_npm=${2:?Expected true or false for npm verification}
check_live_registry=${3:?Expected true or false for live registry verification}
work=$(cd "$(mktemp -d)" && pwd -P)
registry_pid=
preview_pid=
cleanup() {
  if [[ -n $preview_pid ]]; then kill "$preview_pid" 2>/dev/null || true; fi
  if [[ -n $registry_pid ]]; then kill "$registry_pid" 2>/dev/null || true; fi
  rm -r -- "$work"
}
trap cleanup EXIT

wait_for_server() {
  for _ in {1..30}; do
    if curl --silent --fail --output /dev/null "$1"; then return; fi
    sleep 1
  done
  echo "Server failed to become ready at $1" >&2
  return 1
}

registry_origin=http://127.0.0.1:4174
node scripts/build-ghost-release.mts --origin "$registry_origin" --out "$work/registry/r"
python3 -m http.server 4174 --bind 127.0.0.1 --directory "$work/registry" >"$work/registry.log" 2>&1 &
registry_pid=$!
wait_for_server "$registry_origin/r/message.json"
wait_for_server "$registry_origin/r/voice-indicator.json"

# Use the candidate's locked React and Vite versions in a separate project.
react_version=$(node -p 'require("./package-lock.json").packages["node_modules/react"].version')
react_dom_version=$(node -p 'require("./package-lock.json").packages["node_modules/react-dom"].version')
vite_version=$(node -p 'require("./package-lock.json").packages["node_modules/vite"].version')
react_plugin_version=$(node -p 'require("./package-lock.json").packages["node_modules/@vitejs/plugin-react"].version')
tailwind_plugin_version=$(node -p 'require("./package-lock.json").packages["node_modules/@tailwindcss/vite"].version')
tailwind_version=$(node -p 'require("./package-lock.json").packages["node_modules/tailwindcss"].version')
fiber_version=$(node -p 'require("./package-lock.json").packages["node_modules/@react-three/fiber"].version')
three_version=$(node -p 'require("./package-lock.json").packages["node_modules/three"].version')

if [[ $check_npm == true ]]; then
  package_name=$(node -p 'require("./packages/ghost-ui/package.json").name')
  mkdir "$work/pack"
  npm pack ./packages/ghost-ui --ignore-scripts --pack-destination "$work/pack" --json >"$evidence/npm-pack.json"
  tarball=$(find "$work/pack" -maxdepth 1 -name '*.tgz' -print)
  tar -xOzf "$tarball" package/LICENSE | cmp "$repo/LICENSE" -
  tar -tzf "$tarball" >"$evidence/npm-files.txt"
  (cd "$work/pack" && sha256sum ./*.tgz) >"$evidence/npm-sha256.txt"
  grep -Ei '(^|/)(licen[cs]e|notice|third.party)' "$evidence/npm-files.txt" >"$evidence/npm-notice-files.txt"
fi

sources=(registry)
if [[ $check_live_registry == true ]]; then sources+=(live-registry); fi
if [[ $check_npm == true ]]; then sources+=(npm); fi
for source in "${sources[@]}"; do
  mkdir -p "$work/$source-app/src"
  cd "$work/$source-app"
  npm init -y >/dev/null
  npm install --no-audit --no-fund --save-exact "react@$react_version" "react-dom@$react_dom_version" "vite@$vite_version" "@vitejs/plugin-react@$react_plugin_version" \
    "tailwindcss@$tailwind_version" "@tailwindcss/vite@$tailwind_plugin_version" playwright@1.65.2
  cp "$repo/tests/fixtures/release-consumer/smoke.mjs" .
  cat > index.html <<'HTML'
<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Ghost UI release check</title></head>
<body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>
HTML
  cat > vite.config.mjs <<'JS'
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default {
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
};
JS
  if [[ $source != npm ]]; then
    # The README starts from an already initialized shadcn project.
    cp "$repo/components.json" .
    node -e 'const fs = require("node:fs"); const p = "./components.json"; const config = require(p); config.style = "new-york"; config.tailwind.baseColor = "neutral"; fs.writeFileSync(p, JSON.stringify(config));'
    printf '{"compilerOptions":{"paths":{"@/*":["./src/*"]}}}\n' > tsconfig.json
    printf '@import "tailwindcss";\n' > src/styles.css
    origin=$registry_origin
    if [[ $source == live-registry ]]; then origin=https://ghost-ui.com; fi
    npx --yes shadcn@4.23.1 add "$origin/r/message.json" "$origin/r/voice-indicator.json" --yes
    printf 'import "./styles.css";\nimport { Message, MessageBody } from "@/components/ui/message";\nimport { VoiceIndicator } from "@/components/ui/voice-indicator";\n' > src/main.tsx
    if [[ $source == registry ]]; then npx playwright install --with-deps chromium; fi
  else
    npm install --no-audit --no-fund "$tarball" "@react-three/fiber@$fiber_version" "three@$three_version"
    printf 'import "%s/styles.css";\nimport "%s/components.css";\nimport { Message, MessageBody } from "%s/components/message";\nimport { VoiceIndicator } from "%s/components/voice-indicator";\n' "$package_name" "$package_name" "$package_name" "$package_name" > src/main.tsx
  fi
  cat >> src/main.tsx <<'TSX'
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root")!).render(
  <>
    <Message actor="assistant">
      <MessageBody>Staging passed the retry check.</MessageBody>
    </Message>
    <VoiceIndicator label="Voice preview" state="speaking" size="sm" orientation="horizontal" reducedMotion />
  </>,
);
TSX
  npx vite build
  ./node_modules/.bin/vite preview --host 127.0.0.1 --port 4175 --strictPort >"$work/$source-preview.log" 2>&1 &
  preview_pid=$!
  wait_for_server http://127.0.0.1:4175
  node smoke.mjs http://127.0.0.1:4175 "$evidence/$source-message.png" "$evidence/$source-voice"
  printf -- '- %s: Message styles, VoiceIndicator WebGL, and its SVG fallback rendered.\n' "$source" >>"$evidence/results.md"
  kill "$preview_pid"
  wait "$preview_pid" || true
  preview_pid=
done

if [[ $check_npm == true ]]; then cp -- "$tarball" "$evidence/"; fi
