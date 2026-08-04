#!/usr/bin/env bash

# ==============================================================================
# LeetRooms Unified Control Script
# Usage: ./leetrooms.sh [start|stop|restart|status|logs|build|share]
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Resolve real user home directory (works seamlessly with or without sudo)
REAL_USER="${SUDO_USER:-$USER}"
REAL_HOME=$(eval echo "~$REAL_USER")
LOCAL_BIN="$REAL_HOME/.local/bin"
LOCAL_LIB="$REAL_HOME/.local/lib"
LOCAL_VAR="$REAL_HOME/.local/var"

# Environment & Binary PATH setup
export PATH="$LOCAL_BIN:$PATH"
export LD_LIBRARY_PATH="$LOCAL_LIB:$LD_LIBRARY_PATH"

if [ -f "$SCRIPT_DIR/.env" ]; then
    set -a
    source "$SCRIPT_DIR/.env"
    set +a
fi

LOG_DIR="$SCRIPT_DIR/leetLogs"
mkdir -p "$LOG_DIR"
touch "$LOG_DIR/server.log" "$LOG_DIR/extension.log" "$LOG_DIR/website.log" "$LOG_DIR/caddy.log" "$LOG_DIR/postgres.log" "$LOG_DIR/redis.log" "$LOG_DIR/build.log" "$LOG_DIR/share.log"

# Colors for terminal output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
BOLD='\033[1m'
NC='\033[0m' # No Color

# Helper: Print Banner
print_header() {
    echo -e "${BLUE}${BOLD}==================================================${NC}"
    echo -e "${BLUE}${BOLD}               LeetRooms Manager                  ${NC}"
    echo -e "${BLUE}${BOLD}==================================================${NC}"
}

# Command: build [prod|dev] (Always appends >> to build.log)
# Usage:
#   ./leetrooms.sh build        -> production build (api.leetrooms-ayush.com)
#   ./leetrooms.sh build:dev    -> development build (localhost:5050)
cmd_build() {
    BUILD_MODE="${1:-prod}"

    if [ "$BUILD_MODE" = "dev" ]; then
        EXTENSION_SERVER_URL="http://localhost:5050"
        echo -e "${YELLOW}[+] Building Extension and Website bundles [DEV - localhost]...${NC}"
    else
        EXTENSION_SERVER_URL="https://api.leetrooms-ayush.com"
        echo -e "${YELLOW}[+] Building Extension and Website bundles [PROD - api.leetrooms-ayush.com]...${NC}"
    fi

    mkdir -p "$LOG_DIR"
    TIMESTAMP=$(date '+%Y-%m-%d %H:%M:%S')
    echo -e "\n==================== Build Started [$BUILD_MODE]: $TIMESTAMP ====================" >> "$LOG_DIR/build.log"

    echo "--- Building Extension (VITE_SERVER_URL=$EXTENSION_SERVER_URL) ---" >> "$LOG_DIR/build.log"
    (cd "$SCRIPT_DIR/extension" && VITE_SERVER_URL="$EXTENSION_SERVER_URL" npm run build) >> "$LOG_DIR/build.log" 2>&1

    echo "--- Building Website ---" >> "$LOG_DIR/build.log"
    (cd "$SCRIPT_DIR/website" && npm run build) >> "$LOG_DIR/build.log" 2>&1

    echo -e "${GREEN}[✓] Build complete! Mode: ${BOLD}$BUILD_MODE${NC}${GREEN} | Server URL baked in: ${BOLD}$EXTENSION_SERVER_URL${NC}"
    echo -e "${GREEN}    Logs appended to: $LOG_DIR/build.log${NC}"
}

# Command: setup:hosts — print Windows hosts file instructions for WSL2
LOCAL_DOMAINS="api.leetrooms-ayush.com app.leetrooms-ayush.com leetrooms-ayush.com www.leetrooms-ayush.com"
cmd_setup_hosts() {
    WSL_IP=$(hostname -I | awk '{print $1}')

    # Detect if running in WSL
    if grep -qi microsoft /proc/version 2>/dev/null; then
        echo -e "${YELLOW}[WSL2 Detected]${NC} Your WSL2 IP is: ${BOLD}${WSL_IP}${NC}"
        echo -e "${YELLOW}Chrome runs on Windows, so you must update the${NC} ${BOLD}Windows hosts file${NC}${YELLOW}, not the WSL one.${NC}"
        echo ""
        echo -e "${BOLD}Run this in PowerShell as Administrator on Windows:${NC}"
        echo -e "${BLUE}------------------------------------------------------------${NC}"
        echo    "(Get-Content 'C:\Windows\System32\drivers\etc\hosts') |"
        echo    "  Where-Object { \$_ -notmatch 'leetrooms-ayush' } |"
        echo    "  Set-Content 'C:\Windows\System32\drivers\etc\hosts'"
        echo ""
        echo    "Add-Content -Path 'C:\Windows\System32\drivers\etc\hosts' -Value \"\`n${WSL_IP} $LOCAL_DOMAINS\""
        echo -e "${BLUE}------------------------------------------------------------${NC}"
        echo ""
        echo -e "${RED}NOTE: WSL2 IP changes on every Windows reboot.${NC}"
        echo -e "      Re-run ${BOLD}./leetrooms.sh setup:hosts${NC} after each reboot to get the updated command."
    else
        # Native Linux — just write /etc/hosts directly
        MISSING=""
        for domain in $LOCAL_DOMAINS; do
            if ! grep -q "$domain" /etc/hosts; then
                MISSING="$MISSING $domain"
            fi
        done
        if [ -z "$MISSING" ]; then
            echo -e "${GREEN}[✓] All local domain entries already exist in /etc/hosts${NC}"
            return
        fi
        echo "127.0.0.1$MISSING" | sudo tee -a /etc/hosts > /dev/null
        echo -e "${GREEN}[✓] /etc/hosts updated with: 127.0.0.1$MISSING${NC}"
    fi
}

# Command: start
cmd_start() {
    print_header
    echo -e "${YELLOW}Starting all LeetRooms services...${NC}"
    TIMESTAMP=$(date '+%Y-%m-%d %H:%M:%S')

    # 0. Ensure /etc/hosts entries exist (WSL2: just print reminder)
    WSL_IP=$(hostname -I | awk '{print $1}')
    if grep -qi microsoft /proc/version 2>/dev/null; then
        echo -e "${YELLOW}[WSL2] Your current WSL2 IP: ${BOLD}${WSL_IP}${NC}"
        echo -e "       Run ${BOLD}./leetrooms.sh setup:hosts${NC} to get the Windows hosts file command."
    fi

    # 1. PostgreSQL
    if ! "$LOCAL_BIN/pg_isready" -h localhost -p 5432 >/dev/null 2>&1; then
        echo -e "${YELLOW}[+] Starting PostgreSQL...${NC}"
        "$LOCAL_BIN/pg_ctl" -D "$LOCAL_VAR/postgres" -l "$LOG_DIR/postgres.log" start
    else
        echo -e "${GREEN}[✓] PostgreSQL is running.${NC}"
    fi

    # 2. Redis
    if ! "$LOCAL_BIN/redis-cli" -a redis ping >/dev/null 2>&1; then
        echo -e "${YELLOW}[+] Starting Redis...${NC}"
        echo -e "\n--- Redis Service Start: $TIMESTAMP ---" >> "$LOG_DIR/redis.log"
        "$LOCAL_BIN/redis-server" --requirepass redis --daemonize yes >> "$LOG_DIR/redis.log" 2>&1
    else
        echo -e "${GREEN}[✓] Redis is running.${NC}"
    fi

    # 3. Check Builds (start always uses prod build)
    if [ ! -d "$SCRIPT_DIR/extension/dist" ] || [ ! -d "$SCRIPT_DIR/website/dist" ]; then
        cmd_build prod
    fi

    # 4. API Server
    if ! pgrep -f "ts-node src/index.ts" >/dev/null 2>&1; then
        echo -e "${YELLOW}[+] Starting Express API Server (port 5050)...${NC}"
        echo -e "\n--- API Server Start: $TIMESTAMP ---" >> "$LOG_DIR/server.log"
        (cd "$SCRIPT_DIR/server" && nohup npx ts-node src/index.ts >> "$LOG_DIR/server.log" 2>&1 &)
    else
        echo -e "${GREEN}[✓] Express API Server is running.${NC}"
    fi

    # 5. Extension App
    if ! pgrep -f "vite" >/dev/null 2>&1; then
        echo -e "${YELLOW}[+] Starting Extension App Dev Server (port 5173)...${NC}"
        echo -e "\n--- Extension Dev Server Start: $TIMESTAMP ---" >> "$LOG_DIR/extension.log"
        (cd "$SCRIPT_DIR/extension" && nohup npm run dev >> "$LOG_DIR/extension.log" 2>&1 &)
    else
        echo -e "${GREEN}[✓] Extension App Dev Server is running.${NC}"
    fi

    # 6. Website
    if ! pgrep -f "astro dev" >/dev/null 2>&1; then
        echo -e "${YELLOW}[+] Starting Landing Website (port 5155)...${NC}"
        echo -e "\n--- Website Dev Server Start: $TIMESTAMP ---" >> "$LOG_DIR/website.log"
        (cd "$SCRIPT_DIR/website" && nohup npm run dev >> "$LOG_DIR/website.log" 2>&1 &)
    else
        echo -e "${GREEN}[✓] Landing Website is running.${NC}"
    fi

    # 7. Caddy Proxy
    if ! pgrep -f "caddy run" >/dev/null 2>&1; then
        echo -e "${YELLOW}[+] Starting Caddy Reverse Proxy...${NC}"
        echo -e "\n--- Caddy Start: $TIMESTAMP ---" >> "$LOG_DIR/caddy.log"
        if [ "$EUID" -eq 0 ]; then
            nohup "$LOCAL_BIN/caddy" run --config "$SCRIPT_DIR/Caddyfile" >> "$LOG_DIR/caddy.log" 2>&1 &
        else
            nohup sudo -E "$LOCAL_BIN/caddy" run --config "$SCRIPT_DIR/Caddyfile" >> "$LOG_DIR/caddy.log" 2>&1 &
        fi
    else
        echo -e "${GREEN}[✓] Caddy Reverse Proxy is running.${NC}"
    fi

    sleep 2
    echo -e "${BLUE}${BOLD}==================================================${NC}"
    echo -e "${GREEN}${BOLD} LeetRooms is LIVE!${NC}"
    echo -e "   - Web App:      ${APP_URL:-https://app.leetrooms-ayush.com}"
    echo -e "   - API Server:   ${SERVER_URL:-https://api.leetrooms-ayush.com}"
    echo -e "   - Website:      ${WEBSITE_URL:-https://leetrooms-ayush.com}"
    echo -e "   - Logs Directory: $LOG_DIR"
    echo -e "${BLUE}${BOLD}==================================================${NC}"
}

# Command: share (Generate instant public HTTPS link for friends)
cmd_share() {
    print_header
    echo -e "${YELLOW}[+] Generating public HTTPS tunnel link for your friends...${NC}"
    
    # Ensure local servers are running
    cmd_start >/dev/null 2>&1

    # Kill old tunnel if running
    pgrep -f "cloudflared tunnel" | xargs -r kill -9 2>/dev/null || true

    echo -e "${YELLOW}[+] Launching Cloudflare Tunnel...${NC}"
    nohup "$LOCAL_BIN/cloudflared" tunnel --url http://127.0.0.1:5173 > "$LOG_DIR/share.log" 2>&1 &
    
    # Wait for URL generation and edge registration
    for i in {1..20}; do
        TUNNEL_URL=$(grep -o -E "https://[a-zA-Z0-9-]+\.trycloudflare\.com" "$LOG_DIR/share.log" | tail -n 1)
        if [ -n "$TUNNEL_URL" ] && grep -q "Registered tunnel connection" "$LOG_DIR/share.log"; then
            break
        fi
        sleep 1
    done

    if [ -n "$TUNNEL_URL" ]; then
        echo -e "${BLUE}${BOLD}==================================================${NC}"
        echo -e "${GREEN}${BOLD} PUBLIC TEST LINK IS READY!${NC}"
        echo -e " Share this link with your friends (No setup needed):"
        echo -e " 👉 ${YELLOW}${BOLD}$TUNNEL_URL${NC}"
        echo -e "${BLUE}${BOLD}==================================================${NC}"
    else
        echo -e "${RED}[!] Could not generate tunnel link automatically. Check logs at: $LOG_DIR/share.log${NC}"
    fi
}

# Command: stop
cmd_stop() {
    print_header
    echo -e "${YELLOW}Stopping all LeetRooms services...${NC}"

    echo "[+] Stopping Caddy Reverse Proxy..."
    if [ "$EUID" -eq 0 ]; then
        pkill -f "caddy run" 2>/dev/null || true
    else
        sudo -n pkill -f "caddy run" 2>/dev/null || pkill -f "caddy run" 2>/dev/null || true
    fi

    echo "[+] Stopping Cloudflare Share Tunnel..."
    pgrep -f "cloudflared tunnel" | xargs -r kill -9 2>/dev/null || true

    echo "[+] Stopping Node Servers (API, Extension, Website)..."
    pkill -f "nodemon" 2>/dev/null || true
    # Kill the full npm/ts-node process tree for the API server
    pgrep -f "npm exec ts-node" | xargs -r kill -9 2>/dev/null || true
    pgrep -f "ts-node src/index.ts" | xargs -r kill -9 2>/dev/null || true
    pgrep -f "sh -c ts-node" | xargs -r kill -9 2>/dev/null || true
    # Fallback: kill whatever is holding port 5050
    PIDS_5050=$(for pid in $(ls /proc | grep '^[0-9]'); do
        ls -la /proc/$pid/fd 2>/dev/null | grep -q "socket" && \
        cat /proc/$pid/net/tcp6 /proc/$pid/net/tcp 2>/dev/null | awk '{print $2}' | grep -qi "13BA" && echo $pid
    done 2>/dev/null)
    [ -n "$PIDS_5050" ] && echo "$PIDS_5050" | xargs -r kill -9 2>/dev/null || true
    pgrep -f "vite" | xargs -r kill -9 2>/dev/null || true
    pgrep -f "astro dev" | xargs -r kill -9 2>/dev/null || true
    sleep 1

    echo "[+] Stopping Databases (PostgreSQL, Redis)..."
    "$LOCAL_BIN/pg_ctl" -D "$LOCAL_VAR/postgres" stop 2>/dev/null || true
    "$LOCAL_BIN/redis-cli" -a redis shutdown 2>/dev/null || true

    echo -e "${GREEN}[✓] All services stopped cleanly.${NC}"
}

# Command: status
cmd_status() {
    print_header
    echo -e "${BOLD}Current Service Status:${NC}\n"

    # PostgreSQL
    if "$LOCAL_BIN/pg_isready" -h localhost -p 5432 >/dev/null 2>&1; then
        echo -e "  [PostgreSQL]  ${GREEN}RUNNING${NC} (Port 5432)"
    else
        echo -e "  [PostgreSQL]  ${RED}STOPPED${NC}"
    fi

    # Redis
    if "$LOCAL_BIN/redis-cli" -a redis ping >/dev/null 2>&1; then
        echo -e "  [Redis]       ${GREEN}RUNNING${NC} (Port 6379)"
    else
        echo -e "  [Redis]       ${RED}STOPPED${NC}"
    fi

    # Express API
    if pgrep -f "ts-node src/index.ts" >/dev/null 2>&1; then
        echo -e "  [API Server]  ${GREEN}RUNNING${NC} (Port 5050)"
    else
        echo -e "  [API Server]  ${RED}STOPPED${NC}"
    fi

    # Extension App
    if pgrep -f "vite" >/dev/null 2>&1; then
        echo -e "  [React App]   ${GREEN}RUNNING${NC} (Port 5173)"
    else
        echo -e "  [React App]   ${RED}STOPPED${NC}"
    fi

    # Website
    if pgrep -f "astro dev" >/dev/null 2>&1; then
        echo -e "  [Website]     ${GREEN}RUNNING${NC} (Port 5155)"
    else
        echo -e "  [Website]     ${RED}STOPPED${NC}"
    fi

    # Caddy
    if pgrep -f "caddy run" >/dev/null 2>&1; then
        echo -e "  [Caddy HTTPS] ${GREEN}RUNNING${NC} (Ports 80 / 443)"
    else
        echo -e "  [Caddy HTTPS] ${RED}STOPPED${NC}"
    fi

    # Cloudflare Share Tunnel
    if pgrep -f "cloudflared tunnel" >/dev/null 2>&1; then
        TUNNEL_URL=$(grep -o -E "https://[a-zA-Z0-9-]+\.trycloudflare\.com" "$LOG_DIR/share.log" | tail -n 1)
        echo -e "  [Public Share] ${GREEN}ACTIVE${NC} -> $TUNNEL_URL"
    fi
    echo ""
}

# Command: logs [component]
cmd_logs() {
    COMPONENT="${1:-all}"
    touch "$LOG_DIR/server.log" "$LOG_DIR/extension.log" "$LOG_DIR/website.log" "$LOG_DIR/caddy.log" "$LOG_DIR/postgres.log" "$LOG_DIR/redis.log" "$LOG_DIR/build.log" "$LOG_DIR/share.log"
    case "$COMPONENT" in
        server|api)
            tail -n 50 -f "$LOG_DIR/server.log"
            ;;
        extension|app)
            tail -n 50 -f "$LOG_DIR/extension.log"
            ;;
        website)
            tail -n 50 -f "$LOG_DIR/website.log"
            ;;
        caddy)
            tail -n 50 -f "$LOG_DIR/caddy.log"
            ;;
        postgres)
            tail -n 50 -f "$LOG_DIR/postgres.log"
            ;;
        redis)
            tail -n 50 -f "$LOG_DIR/redis.log"
            ;;
        share)
            tail -n 50 -f "$LOG_DIR/share.log"
            ;;
        all)
            tail -n 50 -f "$LOG_DIR"/*.log
            ;;
        *)
            echo -e "${RED}Unknown log target '${COMPONENT}'. Available: server, extension, website, caddy, postgres, redis, share, all${NC}"
            ;;
    esac
}

# Command: clean-logs / clear-logs
cmd_clean_logs() {
    print_header
    echo -e "${YELLOW}[+] Clearing all log files in $LOG_DIR...${NC}"
    mkdir -p "$LOG_DIR"
    for logfile in "$LOG_DIR"/*.log; do
        if [ -f "$logfile" ]; then
            > "$logfile"
        fi
    done
    touch "$LOG_DIR/server.log" "$LOG_DIR/extension.log" "$LOG_DIR/website.log" "$LOG_DIR/caddy.log" "$LOG_DIR/postgres.log" "$LOG_DIR/redis.log" "$LOG_DIR/build.log" "$LOG_DIR/share.log"
    echo -e "${GREEN}[✓] All log files cleared successfully.${NC}"
}

# Main CLI Switch
case "$1" in
    start)
        cmd_start
        ;;
    stop)
        cmd_stop
        ;;
    restart)
        cmd_stop
        sleep 2
        cmd_start
        ;;
    status)
        cmd_status
        ;;
    build|build:prod)
        cmd_build prod
        ;;
    build:dev)
        cmd_build dev
        ;;
    setup:hosts)
        cmd_setup_hosts
        ;;
    share)
        cmd_share
        ;;
    clean-logs|clear-logs|logs:clear)
        cmd_clean_logs
        ;;
    logs)
        if [ "$2" = "clear" ] || [ "$2" = "clean" ]; then
            cmd_clean_logs
        else
            cmd_logs "$2"
        fi
        ;;
    *)
        print_header
        echo -e "Usage: ${BOLD}./leetrooms.sh${NC} ${YELLOW}[command]${NC}\n"
        echo "Commands:"
        echo -e "  ${YELLOW}start${NC}         Start all databases, build missing assets, and launch servers"
        echo -e "  ${YELLOW}stop${NC}          Stop all running LeetRooms processes"
        echo -e "  ${YELLOW}restart${NC}       Stop and restart all services"
        echo -e "  ${YELLOW}status${NC}        Show health & running status of all services"
        echo -e "  ${YELLOW}build:prod${NC}    Build extension & website for PRODUCTION (api.leetrooms-ayush.com)"
        echo -e "  ${YELLOW}build:dev${NC}     Build extension & website for DEVELOPMENT (localhost:5050)"
        echo -e "  ${YELLOW}setup:hosts${NC}   Add local domain entries to /etc/hosts (run once, needs sudo)"
        echo -e "  ${YELLOW}share${NC}         Generate instant public HTTPS link for friends to test"
        echo -e "  ${YELLOW}logs [target]${NC} Tail logs (target: server, extension, website, caddy, postgres, redis, share, all)"
        echo -e "  ${YELLOW}logs clear${NC}    Clear/truncate all log files in leetLogs directory"
        echo ""
        exit 1
        ;;
esac
