#!/bin/bash

# Kill ports if running (optional, but good for cleanup)
lsof -ti:3001 | xargs kill -9 2>/dev/null
lsof -ti:4001 | xargs kill -9 2>/dev/null
lsof -ti:4002 | xargs kill -9 2>/dev/null
lsof -ti:4003 | xargs kill -9 2>/dev/null

echo "Starting Storage Node A (Port 4001)..."
node backend/storage-node/server.js 4001 node-a &

echo "Starting Storage Node B (Port 4002)..."
node backend/storage-node/server.js 4002 node-b &

echo "Starting Storage Node C (Port 4003)..."
node backend/storage-node/server.js 4003 node-c &

sleep 2

echo "Starting Coordinator (Port 3001)..."
node backend/coordinator/server.js &

echo "BAAN System Started!"
echo "Coordinator: http://localhost:3001"
echo "Nodes: 4001, 4002, 4003"
