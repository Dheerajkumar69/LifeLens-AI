#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
#  LifeLens AI — run.sh
#  Starts backend services via Docker + frontend natively (hot-reload).
#
#  Usage:
#    ./run.sh           → start everything (backend docker + frontend local)
#    ./run.sh stop      → stop everything (docker down + kill frontend)
#    ./run.sh restart   → stop + start
#    ./run.sh logs      → tail backend docker logs
#    ./run.sh status    → show docker container status
#    ./run.sh frontend  → (re)start only the local frontend
#    ./run.sh backend   → (re)start only the docker backend
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND_DIR="$PROJECT_DIR/frontend"
FRONTEND_PID_FILE="$PROJECT_DIR/.frontend.pid"
FRONTEND_LOG="$PROJECT_DIR/.frontend.log"

# ── colours ──────────────────────────────────────────────────────────────────
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

COMMAND="${1:-up}"

# ── banner ───────────────────────────────────────────────────────────────────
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

# ── helpers ───────────────────────────────────────────────────────────────────
check_docker() {
  if ! docker info &>/dev/null; then
    echo -e "${RED}❌  Docker daemon is not running. Please start Docker first.${NC}"
    exit 1
  fi
  if ! docker compose version &>/dev/null; then
    echo -e "${RED}❌  Docker Compose v2 not found. Please upgrade Docker.${NC}"
    exit 1
  fi
}

check_node() {
  if ! command -v node &>/dev/null; then
    echo -e "${RED}❌  Node.js not found. Please install Node.js 18+.${NC}"
    exit 1
  fi
  if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
    echo -e "${YELLOW}📦  node_modules not found — running npm install…${NC}"
    (cd "$FRONTEND_DIR" && npm install)
  fi
}

wait_api_healthy() {
  echo -e "${YELLOW}⏳  Waiting for API to be healthy (http://localhost:8000/health)…${NC}"
  local max_wait=90
  local elapsed=0
  local interval=5
  while [ $elapsed -lt $max_wait ]; do
    if curl -sf http://localhost:8000/health -o /dev/null 2>/dev/null; then
      echo -e "${GREEN}✅  API is healthy!${NC}"
      return 0
    fi
    sleep $interval
    elapsed=$((elapsed + interval))
    echo -e "   Still waiting… (${elapsed}s / ${max_wait}s)"
  done
  echo -e "${YELLOW}⚠️   API health timeout — it may still be starting up.${NC}"
}

start_backend() {
  echo -e "${BOLD}🐳  Starting backend services (Docker)…${NC}"
  # Run all services EXCEPT the frontend container (we run that natively)
  docker compose up -d --build db redis api worker beat api-init
  wait_api_healthy
  echo ""
  docker compose ps db redis api worker beat
}

stop_backend() {
  echo -e "${BOLD}🛑  Stopping Docker backend services…${NC}"
  docker compose stop db redis api worker beat api-init 2>/dev/null || true
  docker compose rm -f db redis api worker beat api-init 2>/dev/null || true
  echo -e "${GREEN}✅  Backend stopped.${NC}"
}

start_frontend() {
  check_node
  # Stop any existing frontend process
  stop_frontend 2>/dev/null || true

  echo -e "${BOLD}⚡  Starting frontend (native, hot-reload)…${NC}"
  echo -e "   ${CYAN}Logs → ${FRONTEND_LOG}${NC}"

  # Set VITE_API_URL so the frontend talks to the backend
  export VITE_API_URL="http://localhost:8000"

  (cd "$FRONTEND_DIR" && npm run dev > "$FRONTEND_LOG" 2>&1) &
  local pid=$!
  echo $pid > "$FRONTEND_PID_FILE"

  # Wait up to 15s for the Vite dev server to be ready
  local waited=0
  while [ $waited -lt 15 ]; do
    if curl -sf http://localhost:5173 -o /dev/null 2>/dev/null; then
      echo -e "${GREEN}✅  Frontend is live at http://localhost:5173${NC}"
      return 0
    fi
    sleep 1
    waited=$((waited + 1))
  done
  echo -e "${YELLOW}⚠️   Frontend started (PID $pid) — may take a moment to be ready.${NC}"
}

stop_frontend() {
  if [ -f "$FRONTEND_PID_FILE" ]; then
    local pid
    pid=$(cat "$FRONTEND_PID_FILE")
    if kill -0 "$pid" 2>/dev/null; then
      echo -e "${BOLD}🛑  Stopping frontend (PID $pid)…${NC}"
      # Kill the process group so vite child processes also die
      kill -- -"$(ps -o pgid= -p "$pid" | tr -d ' ')" 2>/dev/null || kill "$pid" 2>/dev/null || true
    fi
    rm -f "$FRONTEND_PID_FILE"
  else
    # Fallback: find any vite process on port 5173
    local vite_pid
    vite_pid=$(lsof -ti:5173 2>/dev/null || true)
    if [ -n "$vite_pid" ]; then
      echo -e "${BOLD}🛑  Killing stale process on port 5173 (PID $vite_pid)…${NC}"
      kill "$vite_pid" 2>/dev/null || true
    fi
  fi
}

print_urls() {
  echo ""
  echo -e "${BOLD}  ─────────────────────────────────────────────${NC}"
  echo -e "${BOLD}  🚀  LifeLens AI is RUNNING!${NC}"
  echo -e "${BOLD}  ─────────────────────────────────────────────${NC}"
  echo -e "  ${GREEN}🌐  Frontend:${NC}   http://localhost:5173"
  echo -e "  ${GREEN}🔌  Backend API:${NC} http://localhost:8000"
  echo -e "  ${GREEN}📚  API Docs:${NC}   http://localhost:8000/docs"
  echo -e "  ${GREEN}❤️   Health:${NC}     http://localhost:8000/health"
  echo ""
  echo -e "  ${CYAN}Useful commands:${NC}"
  echo -e "    ${BLUE}./run.sh stop${NC}     → stop everything"
  echo -e "    ${BLUE}./run.sh restart${NC}  → full restart"
  echo -e "    ${BLUE}./run.sh logs${NC}     → tail backend logs"
  echo -e "    ${BLUE}./run.sh status${NC}   → docker container status"
  echo -e "    ${BLUE}tail -f .frontend.log${NC}  → tail frontend logs"
  echo -e "  ─────────────────────────────────────────────"
  echo ""
}

# ── main commands ─────────────────────────────────────────────────────────────
case "$COMMAND" in
  up|start)
    banner
    check_docker
    start_backend
    start_frontend
    print_urls
    ;;

  stop|down)
    banner
    stop_frontend
    stop_backend
    echo -e "${GREEN}✅  Everything stopped.${NC}"
    ;;

  restart)
    banner
    check_docker
    stop_frontend
    stop_backend
    start_backend
    start_frontend
    print_urls
    ;;

  frontend)
    banner
    start_frontend
    echo -e "${GREEN}✅  Frontend restarted → http://localhost:5173${NC}"
    ;;

  backend)
    banner
    check_docker
    start_backend
    echo -e "${GREEN}✅  Backend services started.${NC}"
    ;;

  logs)
    echo -e "${BOLD}📋  Tailing backend Docker logs (Ctrl+C to exit)…${NC}"
    echo -e "    ${CYAN}(For frontend logs: tail -f .frontend.log)${NC}"
    echo ""
    docker compose logs -f --tail=50 api worker beat
    ;;

  status)
    echo -e "${BOLD}📊  Backend Container Status:${NC}"
    docker compose ps
    echo ""
    echo -e "${BOLD}⚡  Frontend (local):${NC}"
    if [ -f "$FRONTEND_PID_FILE" ]; then
      local_pid=$(cat "$FRONTEND_PID_FILE")
      if kill -0 "$local_pid" 2>/dev/null; then
        echo -e "  ${GREEN}✅  Running (PID $local_pid) → http://localhost:5173${NC}"
      else
        echo -e "  ${RED}❌  PID file exists but process is dead. Run: ./run.sh frontend${NC}"
      fi
    else
      port_check=$(lsof -ti:5173 2>/dev/null || true)
      if [ -n "$port_check" ]; then
        echo -e "  ${GREEN}✅  Running on port 5173 (PID $port_check)${NC}"
      else
        echo -e "  ${RED}❌  Not running. Run: ./run.sh frontend${NC}"
      fi
    fi
    ;;

  *)
    echo -e "${RED}Unknown command: $COMMAND${NC}"
    echo "Usage: ./run.sh [up|stop|restart|frontend|backend|logs|status]"
    exit 1
    ;;
esac
