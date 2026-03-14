#!/bin/bash

# Kill anything on those ports
echo "Cleaning up old processes..."
lsof -ti:3001 | xargs kill -9 2>/dev/null
lsof -ti:4001 | xargs kill -9 2>/dev/null
lsof -ti:4002 | xargs kill -9 2>/dev/null
lsof -ti:4003 | xargs kill -9 2>/dev/null

sleep 1

# Node URLs (change these if friends are running nodes on other machines)
export NODE_A_URL="${NODE_A_URL:-http://localhost:4001}"
export NODE_B_URL="${NODE_B_URL:-http://localhost:4002}"
export NODE_C_URL="${NODE_C_URL:-http://localhost:4003}"

echo ""
echo "================================================"
echo "  BAAN Distributed System Starting..."
echo "================================================"
echo "  Node A: $NODE_A_URL"
echo "  Node B: $NODE_B_URL"
echo "  Node C: $NODE_C_URL"
echo "================================================"
echo ""

# Start storage nodes (only if they are local)
if [[ "$NODE_A_URL" == *"localhost"* ]]; then
  echo "Starting Node A locally (port 4001)..."
  node backend/storage-node/server.js 4001 node-a &
fi

if [[ "$NODE_B_URL" == *"localhost"* ]]; then
  echo "Starting Node B locally (port 4002)..."
  node backend/storage-node/server.js 4002 node-b &
fi

if [[ "$NODE_C_URL" == *"localhost"* ]]; then
  echo "Starting Node C locally (port 4003)..."
  node backend/storage-node/server.js 4003 node-c &
fi

sleep 2

echo "Starting Coordinator (port 3001)..."
node backend/coordinator/server.js &

echo ""
echo "All services started. Frontend: http://localhost:8080"
wait
