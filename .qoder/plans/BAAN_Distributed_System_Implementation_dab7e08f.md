# BAAN: Distributed Video Storage & Streaming System

## System Architecture

### Core Components:
1. **Coordinator Node** (Port 3001) - Control plane for metadata management
2. **Storage Nodes** (Ports 4001, 4002, 4003) - Data plane for chunk storage
3. **User Client** - React frontend with Supabase authentication
4. **Supabase** - Authentication only (no storage/metadata)

## Implementation Plan

### Phase 1: Backend Infrastructure
- [ ] Fix Coordinator server to use proper chunk splitting (1MB chunks)
- [ ] Update Storage Node endpoints to match Coordinator expectations
- [ ] Implement consistent hashing with 360-degree ring
- [ ] Add replica assignment logic (1 replica per chunk)
- [ ] Create proper metadata structure in Coordinator

### Phase 2: Storage Node Enhancement
- [ ] Add chunk storage directory structure
- [ ] Implement GET /chunk/:id endpoint
- [ ] Add status monitoring endpoint
- [ ] Include disk usage tracking

### Phase 3: Client-Side Video Playback
- [ ] Implement parallel chunk fetching with async/await
- [ ] Add failover logic when primary node is offline
- [ ] Create chunk reassembly mechanism
- [ ] Build smooth video playback using MediaSource API

### Phase 4: Authentication & UI
- [ ] Integrate Supabase auth for user/admin login
- [ ] Create admin dashboard for video upload
- [ ] Build user browse/playback interface
- [ ] Add node status monitoring UI

### Phase 5: Testing & Documentation
- [ ] Create comprehensive README with setup instructions
- [ ] Add deployment scripts
- [ ] Document API endpoints
- [ ] Create presentation.md with all project details

## Technical Details

### Chunk Distribution:
- Chunk size: 1MB
- Replication: 1 replica (2 copies total per chunk)
- Hashing: SHA-256 -> 4 hex chars -> mod 360
- Node ring: 0°(node-a), 120°(node-b), 240°(node-c)

### Data Flow:
1. Admin uploads video → Coordinator splits into 1MB chunks
2. Each chunk hashed → assigned to primary + replica node
3. Chunks uploaded to respective nodes in parallel
4. Metadata stored in Coordinator memory
5. User requests video → fetch metadata from Coordinator
6. Client fetches chunks in parallel from assigned nodes
7. If node fails → fetch from replica
8. Reassemble chunks → play video via MediaSource

### File Structure:
```
BAAN/
├── backend/
│   ├── coordinator/
│   │   └── server.js
│   ├── storage-node/
│   │   └── server.js
│   └── data/
│       ├── node-a/
│       ├── node-b/
│       └── node-c/
├── src/
│   ├── components/
│   ├── pages/
│   └── hooks/
└── presentation.md
```

## Key Features:
- Consistent hashing for deterministic chunk placement
- Automatic failover to replica nodes
- Parallel chunk fetching for performance
- Real-time node status monitoring
- Supabase authentication integration
- Clean separation of control/data/client planes