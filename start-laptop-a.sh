#!/bin/bash

# BAAN Multi-Laptop Setup - Laptop A (Coordinator + Node A + Frontend)
# Usage: ./start-laptop-a.sh

echo "🚀 Starting BAAN on Laptop A (Coordinator + Node A + Frontend)"
echo ""

# Get local IP
LOCAL_IP=$(ipconfig getifaddr en0 2>/dev/null || hostname -I | awk '{print $1}')
echo "💻 This laptop's IP: $LOCAL_IP"
echo ""

# Ask for other laptop IPs if not set
if [ -z "$NODE_B_URL" ] || [ -z "$NODE_C_URL" ]; then
    echo "⚠️  NODE_B_URL or NODE_C_URL not set"
    echo ""
    read -p "Enter Laptop B IP address: " LAPTOP_B_IP
    read -p "Enter Laptop C IP address: " LAPTOP_C_IP
    
    export NODE_A_URL="http://${LOCAL_IP}:4001"
    export NODE_B_URL="http://${LAPTOP_B_IP}:4002"
    export NODE_C_URL="http://${LAPTOP_C_IP}:4003"
fi

echo ""
echo "📡 Node Configuration:"
echo "   Node A (this laptop): $NODE_A_URL"
echo "   Node B (Laptop B):    $NODE_B_URL"
echo "   Node C (Laptop C):    $NODE_C_URL"
echo ""

# Kill old processes
echo "🧹 Cleaning up old processes..."
lsof -ti:3001 | xargs kill -9 2>/dev/null
lsof -ti:4001 | xargs kill -9 2>/dev/null
lsof -ti:8080 | xargs kill -9 2>/dev/null
sleep 1

# Start Storage Node A
echo ""
echo "▶️  Starting Storage Node A on port 4001..."
node backend/storage-node/server.js 4001 node-a &
NODE_A_PID=$!
sleep 2

# Start Coordinator
echo "▶️  Starting Coordinator on port 3001..."
node backend/coordinator/server.js &
COORDINATOR_PID=$!
sleep 2

# Start Frontend
echo "▶️  Starting Frontend on port 8080..."
npm run dev &
FRONTEND_PID=$!

echo ""
echo "================================================"
echo "  ✅ Laptop A Services Started!"
echo "================================================"
echo "  Coordinator: http://localhost:3001"
echo "  Node A:      http://localhost:4001"
echo "  Frontend:    http://localhost:8080"
echo "  Public URL:  http://${LOCAL_IP}:8080"
echo "================================================"
echo ""
echo "PIDs:"
echo "  Node A:      $NODE_A_PID"
echo "  Coordinator: $COORDINATOR_PID"
echo "  Frontend:    $FRONTEND_PID"
echo ""
echo "To stop all services: kill $NODE_A_PID $COORDINATOR_PID $FRONTEND_PID"
echo ""
echo "Next steps:"
echo "1. On Laptop B, run: node server.js 4002 node-b"
echo "2. On Laptop C, run: node server.js 4003 node-c"
echo "3. Open http://localhost:8080/admin in your browser"
echo ""

# Wait for all processes
wait
