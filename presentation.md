# BAAN: Distributed Video Storage & Streaming System

## Project Overview

BAAN is a Dynamo-inspired distributed system designed to demonstrate key distributed systems concepts including consistent hashing, replication, fault tolerance, and parallel processing. The system distributes large video files across multiple storage nodes to achieve high availability and scalability.

## System Architecture

### Core Components

1. **Coordinator Node** (Port 3001)
   - Control plane for metadata management
   - Handles video uploads and chunk distribution
   - Implements consistent hashing algorithm
   - Manages replication across storage nodes

2. **Storage Nodes** (Ports 4001, 4002, 4003)
   - Data plane for chunk storage
   - Independent Flask servers
   - Store video chunks locally on disk
   - No metadata logic or authentication

3. **User Client**
   - React frontend with Supabase authentication
   - Handles parallel chunk fetching
   - Implements failover mechanisms
   - Provides video playback interface

4. **Supabase**
   - Authentication only (no storage/metadata)
   - User registration and login
   - Role-based access (admin/user)

### Network Topology

The system supports multi-machine deployment with auto-discovery of nodes via Supabase:
- Coordinator: Configurable via `baan_coordinator_url`
- Storage Nodes: Auto-discoverable via Supabase registry

Each node can run on a separate physical machine, with nodes automatically registering themselves with Supabase upon startup. The coordinator periodically polls Supabase to discover available nodes and their status, eliminating the need for manual IP configuration.

## Technical Implementation

### Chunk Distribution Strategy

- **Chunk Size**: 1MB per chunk
- **Replication Factor**: 2 (primary + 1 replica)
- **Hashing Algorithm**: SHA-256 → 4 hex chars → mod 360
- **Ring Configuration**: 0° (node-a), 120° (node-b), 240° (node-c)

### Data Flow Process

1. Admin uploads video → Coordinator splits into 1MB chunks
2. Each chunk hashed → assigned to primary + replica node using consistent hashing
3. Chunks uploaded to respective nodes in parallel
4. Metadata stored in Coordinator memory
5. User requests video → fetch metadata from Coordinator
6. Client fetches chunks in parallel from assigned nodes
7. If primary node fails → automatic failover to replica
8. Chunks reassembled → played via MediaSource API

### API Endpoints

#### Coordinator Node (Port 3001)
- `GET /videos` - Get all videos
- `POST /upload` - Upload video (multipart/form-data)
- `GET /video/:id` - Get video metadata
- `GET /nodes` - Get storage node status

#### Storage Nodes (Ports 4001, 4002, 4003)
- `POST /store_chunk` - Store chunk (multipart/form-data)
- `GET /get_chunk/:id` - Get chunk by ID
- `GET /status` - Get node status

## Key Distributed Systems Concepts

### Consistent Hashing
- 360-degree ring with evenly distributed tokens
- Ensures uniform distribution of chunks across nodes
- Minimizes reorganization when nodes join/leave

### Replication
- Each chunk stored on 2 nodes (primary + replica)
- Automatic failover when primary node is unavailable
- Maintains data availability during node failures

### Fault Tolerance
- Client-side detection of node failures
- Seamless failover to replica nodes
- Continues operation despite individual node failures

### Parallel Processing
- Concurrent chunk fetching from multiple nodes
- Improved throughput and reduced latency
- Efficient utilization of available bandwidth

## Implementation Details

### Frontend Features
- Supabase authentication integration
- Real-time node status monitoring
- Visual chunk loading indicators
- Interactive admin dashboard
- User-friendly video browsing interface

### Backend Features
- Efficient chunk splitting algorithms
- Proper error handling and logging
- Dynamic node discovery and status checks
- Memory-efficient metadata management

### Security Considerations
- Authentication handled exclusively by Supabase
- No authentication required for storage nodes
- Secure file upload validation
- Isolated storage node networks

## Deployment Instructions

### Prerequisites
- Node.js (v18 or higher)
- npm
- Supabase account (optional - for authentication)

### Single Machine Installation
1. Install dependencies: `npm install && cd backend && npm install`
2. Configure environment variables (optional): Copy `.env.example` to `.env`
3. Start backend: `./start_backend.sh`
4. Start frontend: `npm run dev`

### Multi-PC Distributed Deployment
For demonstrating true distributed system characteristics across multiple physical machines:

1. **Prepare All Machines**: Clone repository and install dependencies on all machines
2. **Set Supabase Environment Variables** on all machines (Coordinator and Storage Nodes):
   ```bash
   export SUPABASE_URL=your_supabase_project_url
   export SUPABASE_ANON_KEY=your_supabase_anon_key
   ```
3. **Deploy Storage Nodes**:
   - PC 1 (Node A): `node backend/storage-node/server.js 4001 node-a`
   - PC 2 (Node B): `node backend/storage-node/server.js 4002 node-b`
   - PC 3 (Node C): `node backend/storage-node/server.js 4003 node-c`
4. **Deploy Coordinator**: `node backend/coordinator/server.js`
5. **Start Client**: `npm run dev`

The storage nodes will automatically register themselves with Supabase upon startup, and the coordinator will periodically fetch the list of available nodes from Supabase.

### Configuration
- Network settings can be adjusted via the login screen
- Storage nodes auto-register with Supabase upon startup
- Administrator can remotely control node states (UP/DOWN) for demonstration
- "Refresh Nodes" button to manually sync with Supabase registry
- Coordinator can be scaled horizontally (future enhancement)

## Academic Value

This project demonstrates fundamental distributed systems principles:

- **CAP Theorem**: Prioritizing Availability over Consistency (AP system)
- **Partitioning Strategies**: Consistent hashing for uniform data distribution
- **Replication Techniques**: Maintaining data durability and availability
- **Failure Handling**: Graceful degradation and recovery mechanisms
- **Load Distribution**: Parallel processing for improved performance
- **Multi-PC Deployment**: True distributed system across multiple physical machines
- **Node Management**: Remote control of node states for demonstration purposes
- **Fault Tolerance**: Automatic failover when nodes become unavailable
- **Real-world Scalability**: Architecture that supports horizontal scaling

## Performance Characteristics

- Chunk-based distribution enables parallel downloads
- 1MB chunk size balances network efficiency with load distribution
- Replica nodes provide redundancy and increased read throughput
- Client-side buffering optimizes playback experience

## Conclusion

BAAN successfully demonstrates core distributed systems concepts through a practical video storage and streaming implementation. The system showcases how consistent hashing, replication, and fault tolerance can be implemented to create a robust distributed storage solution that maintains high availability even during node failures.