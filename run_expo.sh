#!/usr/bin/env bash
# LifeLens AI — Run Mobile App via Expo Go
# Usage: ./run_expo.sh

set -e

GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'
BOLD='\033[1m'

echo -e "${BOLD}${CYAN}LifeLens AI — Starting Expo Go Development Server${NC}"
echo -e "${GREEN}Scan the QR code below with the Expo Go app on your phone.${NC}"
echo ""

cd mobile/LifeLensApp

# Clear stale caches
rm -rf .expo node_modules/.cache 2>/dev/null || true

# Get WiFi IP from wlp3s0 interface directly (avoids Cloudflare WARP VPN IP)
HOST_IP=""
if ip -4 addr show wlp3s0 >/dev/null 2>&1; then
  HOST_IP=$(ip -4 addr show wlp3s0 | grep -oP 'inet \K[0-9.]+' || true)
fi

# Fallback: try wlan0
if [ -z "$HOST_IP" ] && ip -4 addr show wlan0 >/dev/null 2>&1; then
  HOST_IP=$(ip -4 addr show wlan0 | grep -oP 'inet \K[0-9.]+' || true)
fi

if [ -z "$HOST_IP" ]; then
  echo -e "${RED}ERROR: Could not find WiFi IP address.${NC}"
  echo -e "${YELLOW}Make sure WiFi is connected and Cloudflare WARP is disabled.${NC}"
  exit 1
fi

export REACT_NATIVE_PACKAGER_HOSTNAME="$HOST_IP"
echo -e "${GREEN}Server IP: ${BOLD}${HOST_IP}${NC}"
echo -e "${YELLOW}Make sure your phone is on the SAME WiFi network!${NC}"
echo ""

npx expo start -c
