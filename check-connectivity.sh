#!/bin/bash

# BAAN Multi-Laptop Connectivity Checker
# Run this on each laptop to verify network connectivity

echo "🔍 BAAN Network Connectivity Checker"
echo "===================================="
echo ""

# Get local IP
LOCAL_IP=$(ipconfig getifaddr en0 2>/dev/null || hostname -I | awk '{print $1}')
echo "💻 This laptop's IP: $LOCAL_IP"
echo ""

# Ask for coordinator IP
read -p "Enter Coordinator laptop IP (Laptop A): " COORDINATOR_IP

echo ""
echo "Testing connectivity..."
echo ""

# Test if we can reach coordinator
echo "1. Testing connection to Coordinator ($COORDINATOR_IP)..."
if ping -c 2 -W 2 $COORDINATOR_IP &>/dev/null; then
    echo "   ✅ PING successful - $COORDINATOR_IP is reachable"
else
    echo "   ❌ PING failed - Cannot reach $COORDINATOR_IP"
    echo "      Check: Same WiFi network? Firewall disabled?"
fi
echo ""

# Test Coordinator port (3001)
echo "2. Testing Coordinator API port (3001)..."
if nc -z -w 2 $COORDINATOR_IP 3001 &>/dev/null; then
    echo "   ✅ Port 3001 OPEN - Coordinator is running"
else
    echo "   ❌ Port 3001 CLOSED - Coordinator not running or firewall blocking"
    echo "      On Laptop A, run: node backend/coordinator/server.js"
fi
echo ""

# Test our own storage node port
if [ "$1" == "laptop-a" ]; then
    PORT=4001
    NODE_NAME="Node A"
elif [ "$1" == "laptop-b" ]; then
    PORT=4002
    NODE_NAME="Node B"
elif [ "$1" == "laptop-c" ]; then
    PORT=4003
    NODE_NAME="Node C"
else
    PORT=""
fi

if [ -n "$PORT" ]; then
    echo "3. Testing local storage node ($NODE_NAME on port $PORT)..."
    if nc -z -w 2 localhost $PORT &>/dev/null; then
        echo "   ✅ Port $PORT OPEN - Storage node is running"
    else
        echo "   ❌ Port $PORT CLOSED - Storage node not running"
        echo "      Run: node backend/storage-node/server.js $PORT node-${1: -1}"
    fi
    echo ""
fi

# Test HTTP endpoint
echo "4. Testing HTTP endpoints..."
if [ -n "$PORT" ]; then
    echo "   Testing local node status..."
    RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:$PORT/status 2>/dev/null)
    if [ "$RESPONSE" == "200" ]; then
        echo "   ✅ Node status endpoint responding (HTTP $RESPONSE)"
    else
        echo "   ❌ Node status endpoint failed (HTTP $RESPONSE)"
    fi
fi

echo ""
echo "5. Testing Coordinator nodes endpoint..."
RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" http://$COORDINATOR_IP:3001/nodes 2>/dev/null)
if [ "$RESPONSE" == "200" ]; then
    echo "   ✅ Coordinator API responding (HTTP $RESPONSE)"
else
    echo "   ❌ Coordinator API failed (HTTP $RESPONSE)"
fi

echo ""
echo "===================================="
echo "Summary:"
echo "  - If all tests pass, you're ready!"
echo "  - Open http://$COORDINATOR_IP:8080 in browser"
echo "  - Go to Admin Dashboard → Nodes tab"
echo "  - All nodes should show ONLINE"
echo "===================================="
