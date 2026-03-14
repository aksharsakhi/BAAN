#!/bin/bash

# Create deployment packages for friends
# Run this on YOUR machine (Laptop A) to prepare ZIP files

echo "📦 Creating BAAN deployment packages..."
echo ""

# Clean up old packages
rm -f deployment/baan-node-b-deployment.zip
rm -f deployment/baan-node-c-deployment.zip
rm -rf temp-node-b temp-node-c

# Create Node B package
echo "Creating Node B package..."
mkdir -p temp-node-b/backend/storage-node
cp backend/storage-node/server.js temp-node-b/backend/storage-node/
cp backend/package.json temp-node-b/backend/
cp start-laptop-b.sh temp-node-b/
cp FRIEND_SETUP_GUIDE.md temp-node-b/README.md
cd temp-node-b
zip -r ../deployment/baan-node-b-deployment.zip .
cd ..
rm -rf temp-node-b
echo "✅ Created: deployment/baan-node-b-deployment.zip"

# Create Node C package
echo "Creating Node C package..."
mkdir -p temp-node-c/backend/storage-node
cp backend/storage-node/server.js temp-node-c/backend/storage-node/
cp backend/package.json temp-node-c/backend/
cp start-laptop-c.sh temp-node-c/
cp FRIEND_SETUP_GUIDE.md temp-node-c/README.md
cd temp-node-c
zip -r ../deployment/baan-node-c-deployment.zip .
cd ..
rm -rf temp-node-c
echo "✅ Created: deployment/baan-node-c-deployment.zip"

echo ""
echo "================================================"
echo "  📦 Deployment Packages Ready!"
echo "================================================"
echo ""
echo "Send to Friend with Laptop B:"
echo "  📧 Email/Transfer: deployment/baan-node-b-deployment.zip"
echo "  📋 Include: FRIEND_SETUP_GUIDE.md (or they can read README.md inside ZIP)"
echo ""
echo "Send to Friend with Laptop C:"
echo "  📧 Email/Transfer: deployment/baan-node-c-deployment.zip"
echo "  📋 Include: FRIEND_SETUP_GUIDE.md"
echo ""
echo "What to tell your friends:"
echo "  1. 'Connect your laptop to the same WiFi as mine'"
echo "  2. 'Unzip the file I sent you'"
echo "  3. 'Run: npm install'"
echo "  4. 'Run: ./start-laptop-b.sh (or start-laptop-c.sh)'"
echo "  5. 'That's it! No IP configuration needed!'"
echo ""
echo "On your Laptop A (Coordinator):"
echo "  - Make sure coordinator is running"
echo "  - Open http://localhost:8080/admin"
echo "  - Go to Nodes tab"
echo "  - Watch their nodes appear automatically!"
echo ""
echo "================================================"
