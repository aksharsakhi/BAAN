#!/bin/bash

# Package deployment files for Laptop B and C
# Run this on Laptop A to prepare transfer packages

echo "📦 Packaging BAAN deployment files..."
echo ""

DEPLOYMENT_DIR="deployment"
mkdir -p $DEPLOYMENT_DIR

# Package for Node B
echo "Creating Node B package..."
mkdir -p temp-node-b
cp -r backend/storage-node/* temp-node-b/
cp backend/package.json temp-node-b/
cd temp-node-b
zip -r ../$DEPLOYMENT_DIR/baan-node-b-deployment.zip .
cd ..
rm -rf temp-node-b
echo "✅ Created: deployment/baan-node-b-deployment.zip"

# Package for Node C
echo "Creating Node C package..."
mkdir -p temp-node-c
cp -r backend/storage-node/* temp-node-c/
cp backend/package.json temp-node-c/
cd temp-node-c
zip -r ../$DEPLOYMENT_DIR/baan-node-c-deployment.zip .
cd ..
rm -rf temp-node-c
echo "✅ Created: deployment/baan-node-c-deployment.zip"

echo ""
echo "================================================"
echo "  📦 Deployment Packages Ready!"
echo "================================================"
echo ""
echo "Transfer to Laptop B:"
echo "  scp $DEPLOYMENT_DIR/baan-node-b-deployment.zip user@LAPTOP_B_IP:~/"
echo ""
echo "Transfer to Laptop C:"
echo "  scp $DEPLOYMENT_DIR/baan-node-c-deployment.zip user@LAPTOP_C_IP:~/"
echo ""
echo "On each laptop, run:"
echo "  unzip baan-node-*-deployment.zip"
echo "  npm install"
echo "  node storage-node/server.js <port> node-<id>"
echo ""
echo "================================================"
