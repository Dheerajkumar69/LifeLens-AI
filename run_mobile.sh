#!/usr/bin/env bash
# LifeLens AI — Mobile App Runner
# Usage:
#   bash run_mobile.sh          → initialise project + run on phone
#   bash run_mobile.sh start    → start Metro bundler only
#   bash run_mobile.sh run      → build + deploy to phone (Metro must be running)
#   bash run_mobile.sh clean    → clean build cache and node_modules

set -e
cd "$(dirname "$0")"

MOBILE_DIR="mobile/LifeLensApp"
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m'
BOLD='\033[1m'

header() { echo -e "\n${BOLD}${BLUE}▶ $1${NC}"; }
ok()     { echo -e "${GREEN}✅ $1${NC}"; }
warn()   { echo -e "${YELLOW}⚠️  $1${NC}"; }
err()    { echo -e "${RED}❌ $1${NC}"; exit 1; }

# ── Prerequisites check ───────────────────────────────────────────────────────
header "Checking prerequisites"
command -v node  &>/dev/null || err "Node.js not found. Run: bash setup_mobile_env.sh"
command -v adb   &>/dev/null || err "ADB not found. Run: bash setup_mobile_env.sh"

PHONE=$(adb devices | grep -v "List of" | grep "device$" | awk '{print $1}')
if [ -z "$PHONE" ]; then
  err "No phone detected. Plug in your Xiaomi via USB and accept the RSA prompt."
fi
ok "Phone detected: $PHONE"

# ── Initialise project (first time only) ─────────────────────────────────────
if [ ! -d "$MOBILE_DIR/node_modules" ]; then
  header "First-time setup — initialising React Native project"

  # Create the scaffold if android/ dir doesn't exist yet
  if [ ! -d "$MOBILE_DIR/android" ]; then
    echo -e "${YELLOW}Creating React Native project scaffold...${NC}"
    npx react-native@0.76.7 init LifeLensApp \
      --directory "$MOBILE_DIR" \
      --version 0.76.7 \
      --skip-install \
      --title "LifeLens AI" \
      2>/dev/null || true
  fi

  header "Installing npm dependencies"
  cd "$MOBILE_DIR"
  npm install
  cd - > /dev/null
  ok "Dependencies installed"
fi

# ── Ensure LifeLensPackage is registered in MainApplication ──────────────────
MAIN_APP="$MOBILE_DIR/android/app/src/main/java/com/lifelensapp/MainApplication.kt"
if [ -f "$MAIN_APP" ]; then
  if ! grep -q "LifeLensPackage" "$MAIN_APP"; then
    warn "Adding LifeLensPackage to MainApplication.kt..."
    # Insert import after the first import line
    sed -i '/^import/a import com.lifelensapp.modules.LifeLensPackage' "$MAIN_APP"
    # Insert package into getPackages()
    sed -i '/PackageList(this).packages/a\            packages.add(LifeLensPackage())' "$MAIN_APP"
    ok "LifeLensPackage registered"
  fi
fi

# ── Handle commands ───────────────────────────────────────────────────────────
CMD="${1:-all}"
cd "$MOBILE_DIR"

case "$CMD" in
  start)
    header "Starting Metro bundler"
    npx react-native start
    ;;
  run)
    header "Building and deploying to phone"
    npx react-native run-android --active-arch-only
    ;;
  clean)
    header "Cleaning build cache"
    rm -rf android/build android/app/build .gradle node_modules/.cache
    cd android && ./gradlew clean && cd ..
    ok "Cleaned"
    ;;
  all|*)
    header "Starting Metro + deploying to phone"
    echo -e "${YELLOW}Open another terminal and watch Metro logs.${NC}"
    # Start Metro in background
    npx react-native start &
    METRO_PID=$!
    sleep 6

    echo -e "${BLUE}Building app...${NC}"
    npx react-native run-android --active-arch-only

    echo ""
    ok "App deployed! Check your Xiaomi screen."
    echo -e "${YELLOW}Metro bundler PID: $METRO_PID — keep this terminal open.${NC}"
    wait $METRO_PID
    ;;
esac
