#!/bin/bash

# BAAN Multi-Laptop Setup - Laptop C (Storage Node C Only)
# Usage: ./start-laptop-c.sh
# NO IP CONFIGURATION NEEDED - Auto-discovers and registers with coordinator!

echo "🚀 Starting BAAN Storage Node C on Laptop C"
echo ""

# Get local IP (for display only)
LOCAL_IP=$(ipconfig getifaddr en0 2>/dev/null || hostname -I | awk '{print $1}')
echo "💻 This laptop's IP: $LOCAL_IP"
echo ""

# Kill old process
echo "🧹 Cleaning up old processes..."
lsof -ti:4003 | xargs kill -9 2>/dev/null
sleep 1

# Start Storage Node C
echo ""
echo "▶️  Starting Storage Node C on port 4003..."
echo ""
echo "ℹ️  No configuration needed!"
echo "   - Node will auto-detect this machine's IP"
echo "   - Coordinator will discover it automatically"
echo "   - Check Admin panel → Nodes tab in ~10 seconds"
echo ""
node backend/storage-node/server.js 4003 node-c &
NODE_C_PID=$!

echo ""
echo "================================================"
echo "  ✅ Storage Node C Started!"
echo "================================================"
echo "  Node ID:     node-c"
echo "  Port:        4003"
echo "  Local URL:   http://localhost:4003"
echo "  Network URL: http://${LOCAL_IP}:4003"
echo "================================================"
echo ""
echo "PID: $NODE_C_PID"
echo ""
echo "📡 Other laptops can now reach this node at:"
echo "   http://${LOCAL_IP}:4003"
echo ""
echo "🔍 To verify it's working:"
echo "   curl http://localhost:4003/status"
echo ""
echo "👀 Watch the Admin Dashboard on Laptop A:"
echo "   This node should appear ONLINE within 10 seconds"
echo ""

# Wait for process
wait
