#!/bin/bash

# BAAN Multi-Laptop Setup - Laptop B (Storage Node B Only)
# Usage: ./start-laptop-b.sh
# NO IP CONFIGURATION NEEDED - Auto-discovers and registers with coordinator!

echo "🚀 Starting BAAN Storage Node B on Laptop B"
echo ""

# Get local IP (for display only)
LOCAL_IP=$(ipconfig getifaddr en0 2>/dev/null || hostname -I | awk '{print $1}')
echo "💻 This laptop's IP: $LOCAL_IP"
echo ""

# Kill old process
echo "🧹 Cleaning up old processes..."
lsof -ti:4002 | xargs kill -9 2>/dev/null
sleep 1

# Start Storage Node B
echo ""
echo "▶️  Starting Storage Node B on port 4002..."
echo ""
echo "ℹ️  No configuration needed!"
echo "   - Node will auto-detect this machine's IP"
echo "   - Coordinator will discover it automatically"
echo "   - Check Admin panel → Nodes tab in ~10 seconds"
echo ""
node backend/storage-node/server.js 4002 node-b &
NODE_B_PID=$!

echo ""
echo "================================================"
echo "  ✅ Storage Node B Started!"
echo "================================================"
echo "  Node ID:     node-b"
echo "  Port:        4002"
echo "  Local URL:   http://localhost:4002"
echo "  Network URL: http://${LOCAL_IP}:4002"
echo "================================================"
echo ""
echo "PID: $NODE_B_PID"
echo ""
echo "📡 Other laptops can now reach this node at:"
echo "   http://${LOCAL_IP}:4002"
echo ""
echo "🔍 To verify it's working:"
echo "   curl http://localhost:4002/status"
echo ""
echo "👀 Watch the Admin Dashboard on Laptop A:"
echo "   This node should appear ONLINE within 10 seconds"
echo ""

# Wait for process
wait
