# LeetRooms Local Setup Guide

Quick reference for setting up and managing LeetRooms locally.

---

## Unified Management Script (`./leetrooms.sh`)

Use the unified control script in the repository root to start, stop, monitor, and tail logs for all services:

```sh
# Start all databases, build missing assets, and start servers (prompts for sudo for Caddy HTTPS)
./leetrooms.sh start

# Check real-time status of all 6 components
./leetrooms.sh status

# Tail logs (options: server, extension, website, caddy, postgres, redis, all)
./leetrooms.sh logs server

# Force rebuild extension and website bundles
./leetrooms.sh build

# Stop all running services
./leetrooms.sh stop

# Restart all services
./leetrooms.sh restart
```

---

## Logs Directory (`leetLogs/`)

All component logs are automatically written to `LeetRooms/leetLogs/`:
- `leetLogs/caddy.log` — HTTPS reverse proxy logs
- `leetLogs/server.log` — Backend Express API logs
- `leetLogs/extension.log` — Frontend React App dev server logs
- `leetLogs/website.log` — Astro Landing Page dev server logs
- `leetLogs/postgres.log` — PostgreSQL database engine logs
- `leetLogs/redis.log` — Redis in-memory cache logs
- `leetLogs/build.log` — Build artifacts compilation logs

---

## Application URLs

- **Web App**: [https://app.leetrooms.com](https://app.leetrooms.com)
- **API Server**: [https://api.leetrooms.com](https://api.leetrooms.com)
- **Landing Page**: [https://leetrooms.com](https://leetrooms.com)

---

## Local DNS (`/etc/hosts`) Setup

Ensure your `/etc/hosts` contains:
```text
127.0.0.1 leetrooms.com app.leetrooms.com api.leetrooms.com www.leetrooms.com
```
*(On Windows, add the same line to `C:\Windows\System32\drivers\etc\hosts` via Administrator PowerShell)*.

---

## Loading Chrome Extension

1. Build extension bundle: `./leetrooms.sh build`
2. Navigate to `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** (top left) and select `LeetRooms/extension/dist`.
5. Open any LeetCode problem page to test the multiplayer rooms overlay.
