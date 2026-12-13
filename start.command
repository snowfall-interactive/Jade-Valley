#!/bin/bash
# Mac / Linux launcher. If it will not open: right-click > Open, or run  chmod +x start.command
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Download the LTS version from https://nodejs.org"
  read -p "Press Enter to close."
  exit 1
fi
node server.js
