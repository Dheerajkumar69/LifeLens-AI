#!/usr/bin/env bash
# LifeLens Mobile — Bulletproof Fix & Run Script
# Fixes all known issues in one shot and deploys to phone
# Usage: bash fix_and_run.sh

set -e
APP="$(cd "$(dirname "$0")" && pwd)/mobile/LifeLensApp"
cd "$APP"

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; NC='\033[0m'; BOLD='\033[1m'
step() { echo -e "\n${BOLD}${BLUE}[$1] $2${NC}"; }
ok()   { echo -e "${GREEN}  ✅ $1${NC}"; }
warn() { echo -e "${YELLOW}  ⚠️  $1${NC}"; }

# ── 0. Kill any stale Metro / Gradle daemons ─────────────────────────────────
step 0 "Kill stale processes"
kill $(lsof -t -i:8081) 2>/dev/null && ok "Killed Metro on 8081" || ok "No Metro running"
pkill -f "react-native start" 2>/dev/null || true
cd android && ./gradlew --stop 2>/dev/null && ok "Gradle daemons stopped" || ok "No daemons"; cd ..

# ── 1. Fix async-storage (v2.x needs missing Maven artifact → downgrade to v1) ──
step 1 "Fix async-storage (v2 → v1.23.1)"
npm install --save --silent @react-native-async-storage/async-storage@1.23.1
ok "async-storage pinned to 1.23.1"

# ── 2. Disable New Architecture (our Java native modules use Old Arch API) ───
step 2 "Disable New Architecture"
GRADLE_PROPS="android/gradle.properties"
if grep -q "newArchEnabled=true" "$GRADLE_PROPS"; then
  sed -i 's/newArchEnabled=true/newArchEnabled=false/' "$GRADLE_PROPS"
  ok "newArchEnabled → false"
elif ! grep -q "newArchEnabled" "$GRADLE_PROPS"; then
  echo "newArchEnabled=false" >> "$GRADLE_PROPS"
  ok "newArchEnabled=false added"
else
  ok "newArchEnabled already false"
fi

# ── 3. Register our native modules in MainApplication ────────────────────────
step 3 "Register LifeLensPackage in MainApplication"
MAIN_APP=$(find android/app/src/main -name "MainApplication.kt" 2>/dev/null | head -1)
[ -z "$MAIN_APP" ] && MAIN_APP=$(find android/app/src/main -name "MainApplication.java" 2>/dev/null | head -1)

if [ -n "$MAIN_APP" ]; then
  echo "  File: $MAIN_APP"
  if grep -q "LifeLensPackage" "$MAIN_APP"; then
    ok "LifeLensPackage already registered"
  else
    # Add import
    sed -i '/^package com.lifelensapp/a import com.lifelensapp.modules.LifeLensPackage' "$MAIN_APP"
    # Patch getPackages: replace the apply comment placeholder OR the PackageList line
    # RN 0.85 uses: PackageList(this).packages.apply { ... }
    python3 - "$MAIN_APP" << 'PYEOF'
import sys, re

path = sys.argv[1]
with open(path) as f:
    content = f.read()

# Strategy 1: replace commented placeholder
if '// add(MyReactNativePackage())' in content:
    content = content.replace(
        '// add(MyReactNativePackage())',
        'add(LifeLensPackage())'
    )
    print("  ✅ Registered via placeholder replacement")
# Strategy 2: PackageList single-line style
elif 'PackageList(this).packages' in content and 'apply {' not in content:
    content = content.replace(
        'PackageList(this).packages',
        'PackageList(this).packages.also { it.add(LifeLensPackage()) }'
    )
    print("  ✅ Registered via .also{} style")
# Strategy 3: Already has apply {} block — inject before closing brace
elif 'PackageList(this).packages.apply {' in content:
    content = content.replace(
        'PackageList(this).packages.apply {',
        'PackageList(this).packages.apply {\n              add(LifeLensPackage())'
    )
    print("  ✅ Registered via apply{} injection")
else:
    print("  ⚠️  Could not auto-patch — check MainApplication manually")

with open(path, 'w') as f:
    f.write(content)
PYEOF
  fi
else
  warn "MainApplication not found — native modules won't work until registered"
fi

# ── 4. Fix babel config ───────────────────────────────────────────────────────
step 4 "Fix babel.config.js"
cat > babel.config.js << 'EOF'
module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: ['react-native-reanimated/plugin'],
};
EOF
ok "babel.config.js written"

# ── 5. Ensure index.js has GestureHandler import at top ──────────────────────
step 5 "Ensure index.js is correct"
cat > index.js << 'EOF'
import 'react-native-gesture-handler';
import {AppRegistry} from 'react-native';
import App from './App';
import {name as appName} from './app.json';
AppRegistry.registerComponent(appName, () => App);
EOF
ok "index.js updated"

# ── 6. Clean Gradle build cache ───────────────────────────────────────────────
step 6 "Clean Gradle build cache"
cd android
./gradlew clean -q
ok "Build cache cleaned"
cd ..

# ── 7. Check phone is connected ───────────────────────────────────────────────
step 7 "Verify phone connection"
PHONE=$(adb devices | grep -v "List of" | grep "device$" | awk '{print $1}')
if [ -z "$PHONE" ]; then
  echo -e "\033[0;31m  ❌ No phone detected! Plug in Xiaomi via USB.\033[0m"
  exit 1
fi
ok "Phone connected: $PHONE"

# ── 8. Build and deploy ───────────────────────────────────────────────────────
step 8 "Building and deploying to Xiaomi (first build ~5 min)"
echo -e "  ${YELLOW}Subsequent builds will take ~30 seconds${NC}"
npx react-native run-android --active-arch-only 2>&1

echo ""
echo -e "${BOLD}${GREEN}🚀 LifeLens AI is live on your Xiaomi!${NC}"
echo -e "${YELLOW}   Metro is running. Keep this terminal open for hot reload.${NC}"
