#!/usr/bin/env bash
# LifeLens AI — Mobile Environment Setup Script
# Run this ONCE on your Linux machine before starting React Native development
# Usage: bash setup_mobile_env.sh

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'
BOLD='\033[1m'

echo -e "${BOLD}${BLUE}LifeLens AI — Mobile Environment Setup${NC}"
echo ""

# ── 1. JDK 17 ────────────────────────────────────────────────────────────────
if java -version 2>&1 | grep -q '17'; then
  echo -e "${GREEN}✅ JDK 17 already installed${NC}"
else
  echo -e "${YELLOW}📦 Installing JDK 17...${NC}"
  sudo apt update -q
  sudo apt install -y openjdk-17-jdk
  echo -e "${GREEN}✅ JDK 17 installed${NC}"
fi

export JAVA_HOME=$(dirname $(dirname $(readlink -f $(which java))))

# ── 2. Android SDK (CLI tools only — no Android Studio) ──────────────────────
ANDROID_HOME="$HOME/Android/Sdk"
CMDLINE_TOOLS="$ANDROID_HOME/cmdline-tools/latest"

if [ -d "$CMDLINE_TOOLS" ]; then
  echo -e "${GREEN}✅ Android SDK already present${NC}"
else
  echo -e "${YELLOW}📦 Installing Android SDK CLI tools...${NC}"
  mkdir -p "$ANDROID_HOME/cmdline-tools"
  cd /tmp
  wget -q "https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip" -O cmdtools.zip
  unzip -q cmdtools.zip -d "$ANDROID_HOME/cmdline-tools"
  mv "$ANDROID_HOME/cmdline-tools/cmdline-tools" "$CMDLINE_TOOLS"
  rm cmdtools.zip
  echo -e "${GREEN}✅ Android SDK CLI tools downloaded${NC}"
fi

# ── 3. Accept licenses + install required SDK packages ───────────────────────
export PATH="$CMDLINE_TOOLS/bin:$PATH"
yes | sdkmanager --sdk_root="$ANDROID_HOME" --licenses > /dev/null 2>&1 || true
sdkmanager --sdk_root="$ANDROID_HOME" \
  "platforms;android-34" \
  "build-tools;34.0.0" \
  "platform-tools"
echo -e "${GREEN}✅ Android SDK packages installed${NC}"

# ── 4. Node.js (if missing) ──────────────────────────────────────────────────
if ! command -v node &> /dev/null; then
  echo -e "${YELLOW}📦 Installing Node.js 20...${NC}"
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt install -y nodejs
fi
echo -e "${GREEN}✅ Node $(node -v) / npm $(npm -v)${NC}"

# ── 5. Write env vars to ~/.bashrc ──────────────────────────────────────────
BASHRC="$HOME/.bashrc"
if ! grep -q "ANDROID_HOME" "$BASHRC"; then
  echo "" >> "$BASHRC"
  echo "# Android SDK" >> "$BASHRC"
  echo "export ANDROID_HOME=\$HOME/Android/Sdk" >> "$BASHRC"
  echo "export PATH=\$PATH:\$ANDROID_HOME/platform-tools" >> "$BASHRC"
  echo "export PATH=\$PATH:\$ANDROID_HOME/cmdline-tools/latest/bin" >> "$BASHRC"
  echo "export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64" >> "$BASHRC"
  echo -e "${GREEN}✅ Environment variables added to ~/.bashrc${NC}"
else
  echo -e "${GREEN}✅ Environment variables already in ~/.bashrc${NC}"
fi

# ── 6. ADB device check ──────────────────────────────────────────────────────
export PATH="$ANDROID_HOME/platform-tools:$PATH"
echo ""
echo -e "${BOLD}Checking connected devices...${NC}"
adb devices

echo ""
echo -e "${BOLD}${GREEN}🎉 Setup complete!${NC}"
echo ""
echo "Next steps:"
echo "  1. ${YELLOW}source ~/.bashrc${NC}    ← reload env vars in this terminal"
echo "  2. Plug in your phone via USB + accept the RSA fingerprint popup"
echo "  3. ${YELLOW}adb devices${NC}         ← verify phone appears"
echo "  4. ${YELLOW}cd LifeLens-AI && bash run_mobile.sh${NC}"
