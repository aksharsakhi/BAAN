#!/bin/bash

# BAAN User Watch App — runs on port 3002
# This is completely separate from the admin app (port 8080)
# Run this in a new terminal window

echo ""
echo "================================="
echo "  BAAN User Watch App"
echo "  http://localhost:3002"
echo "================================="
echo ""
echo "Starting user app on port 3002..."
echo "(Admin app runs separately on port 8080)"
echo ""

cd "$(dirname "$0")"
npx vite --config vite.user.config.ts --host --port 3002
