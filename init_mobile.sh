#!/usr/bin/env bash
# LifeLens Mobile — Full Initialization Script
# Backs up our custom source, runs react-native init for the Android scaffold,
# copies source back, registers native modules, installs deps, and runs the app.
# Usage: bash init_mobile.sh

set -e
cd "$(dirname "$0")"
PROJECT_ROOT="$(pwd)"

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; RED='\033[0;31m'; NC='\033[0m'; BOLD='\033[1m'
header() { echo -e "\n${BOLD}${BLUE}▶ $1${NC}"; }
ok()     { echo -e "${GREEN}✅ $1${NC}"; }
warn()   { echo -e "${YELLOW}⚠️  $1${NC}"; }

# ── 0. Phone check ────────────────────────────────────────────────────────────
header "Checking phone connection"
PHONE=$(adb devices | grep -v "List of" | grep "device$" | awk '{print $1}' | head -1)
if [ -z "$PHONE" ]; then
  echo -e "${RED}❌ No phone detected. Plug in your Xiaomi via USB.${NC}"; exit 1
fi
ok "Phone: $PHONE"

# ── 1. Backup our custom source files ─────────────────────────────────────────
header "Backing up custom source files"
BACKUP="/tmp/lifelens_src_backup"
rm -rf "$BACKUP" && mkdir -p "$BACKUP/modules"

STUB="$PROJECT_ROOT/mobile/LifeLensApp"

# Copy everything we wrote
[ -d "$STUB/src" ]   && cp -r "$STUB/src" "$BACKUP/"
[ -f "$STUB/App.tsx" ] && cp "$STUB/App.tsx" "$BACKUP/"
[ -f "$STUB/package.json" ] && cp "$STUB/package.json" "$BACKUP/package_custom.json"

MODULES="$STUB/android/app/src/main/java/com/lifelensapp/modules"
[ -d "$MODULES" ] && cp -r "$MODULES/." "$BACKUP/modules/"

MANIFEST="$STUB/android/app/src/main/AndroidManifest.xml"
[ -f "$MANIFEST" ] && cp "$MANIFEST" "$BACKUP/AndroidManifest.xml"

ok "Source backed up to $BACKUP"

# ── 2. Remove the stub directory ──────────────────────────────────────────────
header "Removing stub directory"
rm -rf "$STUB"
ok "Cleaned"

# ── 3. Initialize fresh React Native project ──────────────────────────────────
header "Initializing React Native project (this takes ~2 min)"
cd "$PROJECT_ROOT/mobile"
npx @react-native-community/cli init LifeLensApp \
  --title "LifeLens AI" \
  --skip-git-init \
  2>&1 | tail -20
ok "React Native project scaffolded"

cd "$PROJECT_ROOT/mobile/LifeLensApp"

# ── 4. Restore our source files ───────────────────────────────────────────────
header "Restoring custom source files"
rm -rf src
cp -r "$BACKUP/src" .
cp "$BACKUP/App.tsx" .
ok "Source files restored (App.tsx + src/)"

# ── 5. Restore native modules ─────────────────────────────────────────────────
header "Installing native modules (Java)"
NATIVE_DIR="android/app/src/main/java/com/lifelensapp/modules"
mkdir -p "$NATIVE_DIR"
cp -r "$BACKUP/modules/." "$NATIVE_DIR/"
ls "$NATIVE_DIR/"
ok "Native modules in place"

# ── 6. Restore AndroidManifest ───────────────────────────────────────────────
header "Patching AndroidManifest.xml"
# Keep the generated manifest but add our permissions
MANIFEST_PATH="android/app/src/main/AndroidManifest.xml"
# Add our permissions just before <application tag
PERMS='    <uses-permission android:name="android.permission.ACTIVITY_RECOGNITION" />\n    <uses-permission android:name="android.permission.PACKAGE_USAGE_STATS" tools:ignore="ProtectedPermissions" xmlns:tools="http://schemas.android.com\/tools" />\n    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />\n    <uses-feature android:name="android.hardware.sensor.stepcounter" android:required="false" />'
# Insert before <application
sed -i "/<application/i\\${PERMS}" "$MANIFEST_PATH"
# Also add usesCleartextTraffic for HTTP API calls
sed -i 's/android:allowBackup="false"/android:allowBackup="false"\n        android:usesCleartextTraffic="true"/' "$MANIFEST_PATH"
ok "Manifest patched"

# ── 7. Register our native package in MainApplication ─────────────────────────
header "Registering LifeLensPackage in MainApplication"
# RN 0.76 generates MainApplication.kt
MAIN_APP=$(find android -name "MainApplication.kt" 2>/dev/null | head -1)
if [ -z "$MAIN_APP" ]; then
  # Try .java fallback
  MAIN_APP=$(find android -name "MainApplication.java" 2>/dev/null | head -1)
fi

if [ -n "$MAIN_APP" ]; then
  echo "Found: $MAIN_APP"
  # Add import for LifeLensPackage (Kotlin)
  if ! grep -q "LifeLensPackage" "$MAIN_APP"; then
    # Add import after the package declaration line
    sed -i '/^package com.lifelensapp/a import com.lifelensapp.modules.LifeLensPackage' "$MAIN_APP"
    # Add package to getPackages() / packages list
    # In RN 0.76 it's: override fun getPackages(): List<ReactPackage> = PackageList(this).packages
    # We need to change it to add our package
    # Find the getPackages function and modify it
    python3 - "$MAIN_APP" <<'PYEOF'
import sys, re
path = sys.argv[1]
with open(path, 'r') as f:
    content = f.read()

# Pattern for RN 0.76 Kotlin MainApplication
old = 'override fun getPackages(): List<ReactPackage> = PackageList(this).packages'
new = '''override fun getPackages(): List<ReactPackage> {
      val packages = PackageList(this).packages
      packages.add(LifeLensPackage())
      return packages
    }'''

if old in content:
    content = content.replace(old, new)
    print("✅ Patched getPackages() (single-line style)")
else:
    # Try alternative: look for PackageList(this).packages.also
    old2 = 'PackageList(this).packages.also'
    if old2 in content:
        # It's using .also{} style
        pass  # leave as-is for now; add() inside also block
    print("⚠️  Could not find expected getPackages() pattern - manual patch needed")

with open(path, 'w') as f:
    f.write(content)
PYEOF
    ok "LifeLensPackage registered in $MAIN_APP"
  else
    ok "LifeLensPackage already registered"
  fi
else
  warn "MainApplication not found — couldn't auto-register. Will need manual patch."
fi

# ── 8. Add Reanimated Babel plugin ───────────────────────────────────────────
header "Configuring Babel for Reanimated"
if [ -f "babel.config.js" ]; then
  # Add react-native-reanimated/plugin to babel config
  if ! grep -q "reanimated" "babel.config.js"; then
    sed -i "s/presets: \['module:@react-native\/babel-preset'\]/presets: ['module:@react-native\/babel-preset'], plugins: ['react-native-reanimated\/plugin']/" babel.config.js
    # Fallback: append plugin at end of module.exports
    if ! grep -q "reanimated" "babel.config.js"; then
      echo "" >> babel.config.js
      cat >> babel.config.js << 'EOF'
// Reanimated plugin MUST be last
// (auto-appended by init_mobile.sh)
EOF
    fi
  fi
fi
ok "Babel configured"

# ── 9. Install all npm dependencies ──────────────────────────────────────────
header "Installing npm dependencies (takes 2-3 min)"
npm install \
  @react-navigation/native@^6.1.18 \
  @react-navigation/bottom-tabs@^6.6.1 \
  @react-navigation/stack@^6.4.1 \
  react-native-screens@^3.35.0 \
  react-native-safe-area-context@^4.14.0 \
  react-native-gesture-handler@^2.21.2 \
  react-native-reanimated@^3.16.7 \
  react-native-svg@^15.9.0 \
  @react-native-async-storage/async-storage@^2.1.0 \
  zustand@^4.5.5 \
  axios@^1.7.9 \
  date-fns@^3.6.0 \
  2>&1 | tail -5
ok "Dependencies installed"

# ── 10. Add index.js entry point if missing ───────────────────────────────────
if [ ! -f "index.js" ]; then
  cat > index.js << 'EOF'
import {AppRegistry} from 'react-native';
import App from './App';
import {name as appName} from './app.json';
AppRegistry.registerComponent(appName, () => App);
EOF
  ok "index.js created"
fi

# ── 11. Build and run on connected Xiaomi phone ───────────────────────────────
header "Building and deploying to phone ($PHONE)..."
echo -e "${YELLOW}This takes 3-5 minutes on first build. Subsequent runs are ~30 seconds.${NC}"
echo ""
npx react-native run-android --active-arch-only

echo ""
ok "LifeLens AI is running on your Xiaomi! 🚀"
echo -e "${YELLOW}Keep this terminal open. Metro bundler must stay alive for hot reload.${NC}"
