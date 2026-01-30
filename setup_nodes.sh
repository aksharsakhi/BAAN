#!/bin/bash

echo "BAAN Distributed System - Multi-PC Setup Script"
echo "==============================================="

echo "
1. Make sure you have installed Node.js and npm on all machines
2. Run 'npm install' in the project root on all machines
3. Run 'cd backend && npm install' in the project root on all machines
4. Make sure all machines are on the same network
"

read -p "Enter Coordinator IP Address: " COORDINATOR_IP
read -p "Enter Node A IP Address: " NODE_A_IP  
read -p "Enter Node B IP Address: " NODE_B_IP
read -p "Enter Node C IP Address: " NODE_C_IP

echo "
Environment variables to set on the Coordinator machine:
------------------------------------------------------
export NODE_A_URL=http://$NODE_A_IP:4001
export NODE_B_URL=http://$NODE_B_IP:4002
export NODE_C_URL=http://$NODE_C_IP:4003
"

echo "
Deployment Steps:
-----------------

On Node A ($NODE_A_IP):
  cd /path/to/baan
  node backend/storage-node/server.js 4001 node-a

On Node B ($NODE_B_IP):
  cd /path/to/baan
  node backend/storage-node/server.js 4002 node-b

On Node C ($NODE_C_IP):
  cd /path/to/baan
  node backend/storage-node/server.js 4003 node-c

On Coordinator ($COORDINATOR_IP):
  cd /path/to/baan
  export NODE_A_URL=http://$NODE_A_IP:4001
  export NODE_B_URL=http://$NODE_B_IP:4002
  export NODE_C_URL=http://$NODE_C_IP:4003
  node backend/coordinator/server.js

On Client machine (any machine):
  cd /path/to/baan
  npm run dev

Network Configuration for Client:
---------------------------------
1. Go to the login screen
2. Click on 'Network' tab
3. Set Coordinator URL to: http://$COORDINATOR_IP:3001
4. Save the configuration
"

echo "
Demo Instructions:
------------------
1. Upload a video file via the Admin Dashboard
2. Observe how chunks are distributed across nodes
3. Use the UP/DOWN buttons to manually control node states
4. Kill a storage node process to demonstrate failover
5. Show how the system continues operating with reduced nodes
"