# BAAN: Distributed Video Storage & Streaming System

A Dynamo-Inspired Distributed System Prototype for Academic Research.

## 🏗️ System Overview

BAAN demonstrates how large video content is distributed across multiple storage nodes using **Consistent Hashing** and **Replication**. It prioritizes **High Availability** (AP in CAP theorem).

**Key Features:**
- **Coordinator Node**: Handles uploads, chunking, and hashing.
- **Storage Nodes**: Independent nodes that store binary chunks on disk.
- **Client**: React UI that fetches chunks in parallel from storage nodes, handling failover if a node goes offline.

## 🚀 How to Run

1. **Prerequisites**
   - Node.js (v18 or higher)
   - npm

2. **Install Dependencies**
   ```sh
   npm install
   cd backend && npm install
   ```

3. **Configure Supabase (Optional)**
   Copy `.env.example` to `.env` and add your Supabase credentials:
   ```
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Multi-PC Deployment Setup**
   To deploy nodes on different PCs, configure environment variables:
   ```bash
   export NODE_A_URL=http://<pc1_ip_address>:4001
   export NODE_B_URL=http://<pc2_ip_address>:4002
   export NODE_C_URL=http://<pc3_ip_address>:4003
   ```
   
   On each PC, start the specific storage node:
   - **PC 1 (Node A)**: `node backend/storage-node/server.js 4001 node-a`
   - **PC 2 (Node B)**: `node backend/storage-node/server.js 4002 node-b`
   - **PC 3 (Node C)**: `node backend/storage-node/server.js 4003 node-c`
   
   On the coordinator PC, start the coordinator:
   - **Coordinator**: `node backend/coordinator/server.js`

5. **Single Machine Deployment**
   For single machine deployment (default):
   ```sh
   ./start_backend.sh
   ```
   This will start:
   - Coordinator: http://localhost:3001
   - Storage Node A: http://localhost:4001 (Node A)
   - Storage Node B: http://localhost:4002 (Node B)
   - Storage Node C: http://localhost:4003 (Node C)

6. **Start the Admin Dashboard** (Port 8080)
   ```sh
   npm run dev
   ```
   Open http://localhost:8080 for the Admin control plane.

7. **Start the User Watch App** (Port 3002)
   ```sh
   ./start_user.sh
   # OR
   npm run user
   ```
   Open http://localhost:3002 for the independent User streaming client.

## 🧪 How to Demonstrate

1. **Upload**: Go to **Admin Dashboard**, select a real `.mp4` file, and upload. Watch the Coordinator logs split it into chunks and distribute them.
2. **Streaming**: Open the **User Watch App** (port 3002). Select your video and click play.
3. **Fault Tolerance**: 
   - While the video is playing (or before), use the Admin Dashboard to set a node to **OFFLINE**.
   - Watch the User Watch App's "Chunk Routing Table" (click 'Show Chunk Info'). It will show the client automatically rerouting from the offline Primary to the healthy Replica node with zero buffering.
   - You can also physically kill a node process in your terminal to see real network recovery.

## 🔧 API Endpoints

### Coordinator Node (Port 3001)
- `GET /videos` - Get all videos
- `POST /upload` - Upload video (multipart/form-data)
- `GET /video/:id` - Get video metadata
- `GET /nodes` - Get storage node status

### Storage Nodes (Ports 4001, 4002, 4003)
- `POST /store_chunk` - Store chunk (multipart/form-data)
- `GET /get_chunk/:id` - Get chunk by ID
- `GET /status` - Get node status

## 📂 Project Structure

- `src/`: React Frontend (Client Layer)
- `backend/coordinator/`: Coordinator Server Logic
- `backend/storage-node/`: Storage Node Server Logic
- `backend/data/`: Physical storage for chunks
- `.env.example`: Environment variables template
- `SUPABASE_SCHEMA.sql`: Database schema for metadata

## 🎯 Distributed Systems Concepts Demonstrated

- **Consistent Hashing**: 360-degree ring with tokens at 0°, 120°, 240°
- **Replication**: Each chunk replicated to 2 nodes (primary + 1 replica)
- **Partitioning**: Deterministic placement using SHA-256 hash
- **Fault Tolerance**: Automatic failover to replica nodes
- **Parallel Processing**: Concurrent chunk fetching from multiple nodes
- **Load Balancing**: Even distribution across storage nodes

---
*Created for Distributed Systems Final Project - 2026*
