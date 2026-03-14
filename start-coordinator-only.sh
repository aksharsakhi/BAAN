#!/bin/bash

# BAAN Coordinator-Only Starter
# Use this when storage nodes are already running on other machines

echo "🚀 Starting BAAN Coordinator with Multi-Machine Support"
echo ""

# Get local IP
LOCAL_IP=$(ipconfig getifaddr en0 2>/dev/null || hostname -I | awk '{print $1}')
echo "💻 This machine's IP: $LOCAL_IP"
echo ""

# Kill old coordinator
echo "🧹 Cleaning up old coordinator..."
lsof -ti:3001 | xargs kill -9 2>/dev/null
sleep 1

# Start Node A locally (always)
echo ""
echo "▶️  Starting Storage Node A on port 4001..."
node backend/storage-node/server.js 4001 node-a &
NODE_A_PID=$!
sleep 2

# Check if we have remote node URLs
if [ -z "$NODE_B_URL" ] && [ -z "$NODE_C_URL" ]; then
    echo ""
    echo "⚠️  No remote node URLs configured!"
    echo ""
    echo "To add remote nodes, set environment variables BEFORE starting:"
    echo "  export NODE_B_URL=http://172.20.10.8:4002"
    echo "  export NODE_C_URL=http://172.20.10.9:4003"
    echo ""
    echo "Starting with localhost defaults for now..."
    export NODE_B_URL="http://localhost:4002"
    export NODE_C_URL="http://localhost:4003"
fi

# Export local Node A URL
export NODE_A_URL="http://${LOCAL_IP}:4001"

echo ""
echo "📡 Node Configuration:"
echo "   Node A (local):  $NODE_A_URL"
echo "   Node B (remote): $NODE_B_URL"
echo "   Node C (remote): $NODE_C_URL"
echo ""

# Start Coordinator
echo "▶️  Starting Coordinator on port 3001..."
node backend/coordinator/server.js &
COORDINATOR_PID=$!
sleep 2

echo ""
echo "================================================"
echo "  ✅ Coordinator Started!"
echo "================================================"
echo "  Coordinator: http://localhost:3001"
echo "  Node A:      http://localhost:4001"
echo "  Frontend:    Will connect separately"
echo "================================================"
echo ""
echo "PIDs:"
echo "  Node A:      $NODE_A_PID"
echo "  Coordinator: $COORDINATOR_PID"
echo ""
echo "To stop: kill $NODE_A_PID $COORDINATOR_PID"
echo ""
echo "🌐 Admin Dashboard:"
echo "   http://localhost:8080/admin → Nodes tab"
echo ""
echo "Remote nodes should appear within 10 seconds!"
echo ""

# Wait
wait
