# BAAN: Multi-PC Distributed Setup Guide

## Overview
This guide explains how to deploy the BAAN Distributed Video Storage & Streaming System across multiple physical computers (PCs) to demonstrate true distributed system characteristics.

## System Architecture
- **Coordinator Node**: Central management node (handles metadata, routing, and coordination)
- **Storage Node A**: Self-registering storage node (runs on PC 1)
- **Storage Node B**: Self-registering storage node (runs on PC 2)
- **Storage Node C**: Self-registering storage node (runs on PC 3)
- **Client Machines**: Any number of machines for accessing the system
- **Supabase**: Acts as a central registry for discovering and managing storage nodes

## Auto-Discovery Feature
Storage nodes automatically register themselves with Supabase when they start up, eliminating the need for manual IP configuration. The Coordinator periodically polls Supabase to discover available nodes and their status.

## Network Requirements
- All PCs must be on the same network or have network connectivity between them
- Ensure ports 3001 (Coordinator), 4001 (Node A), 4002 (Node B), 4003 (Node C) are available
- Firewall rules may need adjustment to allow inter-PC communication

## Setup Instructions

### Step 1: Prepare All Machines
On each machine (all 4+ PCs), perform these initial steps:

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd BAAN
   ```

2. Install Node.js dependencies:
   ```bash
   npm install
   cd backend && npm install
   cd ..
   ```

### Step 2: Identify IP Addresses
Determine the IP addresses of each machine:
- Find the coordinator machine IP (e.g., 192.168.1.100)
- Find Node A machine IP (e.g., 192.168.1.101)
- Find Node B machine IP (e.g., 192.168.1.102)
- Find Node C machine IP (e.g., 192.168.1.103)

### Step 3: Configure Supabase Environment Variables
Set up the Supabase environment variables on all machines (Coordinator and Storage Nodes):

```bash
export SUPABASE_URL=your_supabase_project_url
export SUPABASE_ANON_KEY=your_supabase_anon_key
```

With auto-discovery, storage nodes will register themselves with Supabase upon startup, eliminating the need for manual IP configuration.

### Step 4: Deploy Storage Nodes
On each storage node machine:

**On PC 1 (Node A):**
```bash
node backend/storage-node/server.js 4001 node-a
```

**On PC 2 (Node B):**
```bash
node backend/storage-node/server.js 4002 node-b
```

**On PC 3 (Node C):**
```bash
node backend/storage-node/server.js 4003 node-c
```

### Step 5: Deploy Coordinator
On the coordinator machine:
```bash
node backend/coordinator/server.js
```

### Step 6: Start Client
On any client machine (can be the coordinator machine or a separate one):
```bash
npm run dev
```

## Configuration for Client Access
To access the system from different machines:

1. Go to the Login screen
2. Click on "Network" tab
3. Enter the coordinator IP address:
   - Coordinator URL: `http://<coordinator-ip>:3001`
4. Save the configuration

## Demonstrating Distributed System Features

### 1. Node Failure Simulation
- Kill any storage node process using Ctrl+C
- Observe how the system continues to operate using replicas
- Show how chunks are fetched from alternative nodes

### 2. Manual Node Control
- Access the Admin Dashboard
- Use the "UP"/"DOWN" buttons to manually control node states
- Demonstrate failover and recovery

### 3. Load Distribution
- Upload a large video file
- Observe how chunks are distributed across all three nodes
- Show the consistent hashing algorithm in action

### 4. Parallel Fetching
- Play a video
- Observe chunks being fetched in parallel from multiple nodes
- Show performance benefits of distributed storage

## Troubleshooting

### Common Issues:
1. **Connection Refused Errors**: Check firewall settings and ensure the correct ports are open
2. **Node Unreachable**: Verify IP addresses and network connectivity between machines
3. **Chunk Not Found**: Ensure all storage nodes are running and accessible

### Network Connectivity Test:
```bash
# From coordinator, test access to storage nodes:
curl http://<node-ip>:<port>/status

# From client, test access to coordinator:
curl http://<coordinator-ip>:3001/videos
```

## Security Considerations
- In production, implement proper authentication for storage nodes
- Use HTTPS instead of HTTP for inter-node communication
- Implement rate limiting and access controls
- Monitor network traffic between nodes

## Performance Tuning
- Adjust chunk size based on network conditions
- Optimize the number of concurrent connections
- Monitor and tune timeout values for node communication

## Demo Script for Presentation

### Opening the Demo:
1. Show all 4+ PCs with the system running
2. Explain the distributed architecture
3. Highlight the roles of each node

### Demonstrating Resilience:
1. Play a video successfully with all nodes operational
2. Shut down one storage node
3. Show that video playback continues (using replicas)
4. Restart the node and show recovery

### Demonstrating Load Distribution:
1. Upload a large video file
2. Show how chunks are distributed across all nodes
3. Explain consistent hashing principles
4. Show metadata tracking

This setup effectively demonstrates key distributed systems concepts including fault tolerance, load distribution, and resilience across multiple physical machines.