#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
#  LifeLens AI — run.sh
#  One command to start the entire stack.
#  Usage:
#    ./run.sh          → start (build if needed)
#    ./run.sh stop     → stop all services
#    ./run.sh restart  → down + up
#    ./run.sh logs     → tail all logs
#    ./run.sh status   → show container status
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
BOLD='\033[1m'
NC='\033[0m'

COMMAND="${1:-up}"

banner() {
  echo ""
  echo -e "${BOLD}${BLUE}  ██╗     ██╗███████╗███████╗██╗     ███████╗███╗   ██╗███████╗${NC}"
  echo -e "${BOLD}${BLUE}  ██║     ██║██╔════╝██╔════╝██║     ██╔════╝████╗  ██║██╔════╝${NC}"
  echo -e "${BOLD}${BLUE}  ██║     ██║█████╗  █████╗  ██║     █████╗  ██╔██╗ ██║███████╗${NC}"
  echo -e "${BOLD}${BLUE}  ██║     ██║██╔══╝  ██╔══╝  ██║     ██╔══╝  ██║╚██╗██║╚════██║${NC}"
  echo -e "${BOLD}${BLUE}  ███████╗██║██║     ███████╗███████╗███████╗██║ ╚████║███████║${NC}"
  echo -e "${BOLD}${BLUE}  ╚══════╝╚═╝╚═╝     ╚══════╝╚══════╝╚══════╝╚═╝  ╚═══╝╚══════╝ AI${NC}"
  echo -e "${BOLD}                  AI-Powered Personal Life Analytics${NC}"
  echo ""
}

check_docker() {
  if ! docker info &>/dev/null; then
    echo -e "${RED}❌  Docker daemon is not running. Please start Docker first.${NC}"
    exit 1
  fi
  if ! docker compose version &>/dev/null; then
    echo -e "${RED}❌  Docker Compose v2 not found. Please upgrade Docker Desktop.${NC}"
    exit 1
  fi
}

wait_healthy() {
  echo -e "${YELLOW}⏳  Waiting for all services to become healthy…${NC}"
  local max_wait=90
  local elapsed=0
  local interval=5

  while [ $elapsed -lt $max_wait ]; do
    local unhealthy
    unhealthy=$(docker compose ps --format json 2>/dev/null \
      | python3 -c "
import sys, json
lines = sys.stdin.read().strip().split('\n')
bad = []
for line in lines:
    try:
        c = json.loads(line)
        status = c.get('Health','') or c.get('Status','')
        if 'unhealthy' in status or ('starting' in status):
            bad.append(c.get('Name','?'))
    except: pass
print(','.join(bad))
" 2>/dev/null || echo "")

    if [ -z "$unhealthy" ]; then
      echo -e "${GREEN}✅  All services healthy!${NC}"
      return 0
    fi

    sleep $interval
    elapsed=$((elapsed + interval))
    echo -e "   Still waiting… (${elapsed}s / ${max_wait}s)"
  done

  echo -e "${YELLOW}⚠️   Timeout reached — some services may still be starting.${NC}"
}

print_urls() {
  echo ""
  echo -e "${BOLD}  Service URLs:${NC}"
  echo -e "  ${GREEN}🌐  Frontend:${NC}   http://localhost:5173"
  echo -e "  ${GREEN}🔌  API:${NC}        http://localhost:8000"
  echo -e "  ${GREEN}📚  API Docs:${NC}   http://localhost:8000/docs"
  echo -e "  ${GREEN}❤️   Health:${NC}     http://localhost:8000/health"
  echo ""
  echo -e "  Useful commands:"
  echo -e "    ${BLUE}./run.sh logs${NC}    → tail all logs"
  echo -e "    ${BLUE}./run.sh stop${NC}    → stop everything"
  echo -e "    ${BLUE}./run.sh status${NC}  → container health"
  echo ""
}

case "$COMMAND" in
  up|start)
    banner
    check_docker
    echo -e "${BOLD}🔨  Building & starting all services…${NC}"
    docker compose up -d --build
    wait_healthy
    echo ""
    docker compose ps
    print_urls
    ;;

  stop|down)
    echo -e "${BOLD}🛑  Stopping LifeLens AI…${NC}"
    docker compose down
    echo -e "${GREEN}✅  All services stopped.${NC}"
    ;;

  restart)
    echo -e "${BOLD}🔄  Restarting LifeLens AI…${NC}"
    docker compose down
    docker compose up -d --build
    wait_healthy
    docker compose ps
    print_urls
    ;;

  logs)
    echo -e "${BOLD}📋  Tailing logs (Ctrl+C to exit)…${NC}"
    docker compose logs -f --tail=50
    ;;

  status)
    echo -e "${BOLD}📊  Container Status:${NC}"
    docker compose ps
    ;;

  *)
    echo -e "${RED}Unknown command: $COMMAND${NC}"
    echo "Usage: ./run.sh [up|stop|restart|logs|status]"
    exit 1
    ;;
esac
