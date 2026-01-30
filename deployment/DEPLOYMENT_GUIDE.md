# BAAN Distributed System Deployment Guide

## Overview
This guide explains how to deploy the BAAN Distributed Video Storage System across multiple machines to demonstrate its distributed capabilities.

## System Architecture
The BAAN system consists of:
- **Coordinator Node**: Central management (runs on main machine)
- **Storage Nodes**: Distributed storage (node-a, node-b, node-c, node-d)
- **Frontend**: User interface (runs on main machine)

## Deployment Packages
Each storage node has its own deployment package in the `deployment/` directory:
- `node-b/` - Storage Node B (port 4002)
- `node-c/` - Storage Node C (port 4003)
- `node-d/` - Storage Node D (port 4004) *(optional)*

## Deployment Steps

### 1. Main Machine Setup (Coordinator + node-a + Frontend)
The main machine runs everything except additional storage nodes:

```bash
# Clone the full repository on main machine
git clone <repository-url>
cd BAAN

# Install dependencies
npm install
cd backend && npm install

# Start services
npm run dev  # Frontend on port 8080
# In another terminal:
cd backend
npm run start:coordinator  # Coordinator on port 3001
npm run start:node-a       # Storage node-a on port 4001
```

### 2. Additional Storage Node Deployment
For each additional machine (node-b, node-c, node-d):

#### Transfer Deployment Package
Copy the appropriate node folder to each machine:
```bash
# On main machine, compress and transfer:
tar -czf node-b-deployment.tar.gz deployment/node-b/
scp node-b-deployment.tar.gz user@machine-b-ip:~/

# On remote machine:
tar -xzf node-b-deployment.tar.gz
cd node-b
```

#### Install and Configure
```bash
# Install dependencies
npm install

# Create environment file
cat > .env << EOF
SUPABASE_URL=https://flfzdjwxmkrnqxzeyheq.supabase.co
SUPABASE_ANON_KEY=sb_publishable_Ee2D3nxSSycSSQD0mJH5sw_20hUE4fF
EOF

# Start the node
npm start
```

### 3. Verification
Check that all nodes are registered:
1. Visit the admin dashboard at `http://main-machine-ip:8080/admin`
2. Navigate to the "Nodes" section
3. Verify all deployed nodes show as "ONLINE"

## Demonstration Workflow

### During Presentation:
1. **Show Single Node Operation**: Demonstrate with just node-a
2. **Add Node-b**: Deploy on second machine, show automatic discovery
3. **Add Node-c**: Deploy on third machine, demonstrate increased capacity
4. **Fault Tolerance Demo**: Shut down one node, show system continues working
5. **Load Distribution**: Upload large video, show chunks distributed across nodes

### Key Talking Points:
- **Zero Configuration**: Nodes auto-register via Supabase
- **Dynamic Scaling**: Add/remove nodes without system restart
- **Fault Tolerance**: System continues operating with node failures
- **Load Balancing**: Chunks distributed using consistent hashing
- **Real-time Discovery**: Coordinator automatically detects node status changes

## Network Requirements
- All machines must be on the same network
- Ports 3001, 4001-4004 should be accessible between machines
- Supabase connectivity required for node registration

## Troubleshooting Tips
- Check Supabase credentials in `.env` files
- Verify network connectivity between machines
- Ensure ports are not blocked by firewalls
- Monitor node status in admin dashboard

## Cleanup
To remove a node from the system:
1. Stop the node service
2. The coordinator will automatically detect it as offline
3. Optionally remove from Supabase registry via admin dashboard