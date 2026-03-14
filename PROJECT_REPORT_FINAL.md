# BAAN: Distributed Video Streaming Platform
**Final Project Report — Distributed Systems Course**

---

## 1. Project Context & Inspiration

This project was developed as the final submission for our **Distributed Systems course**. For our group topic, we selected the landmark 2007 research paper: **"Dynamo: Amazon’s Highly Available Key-value Store"**. 

Our goal was not just to study the paper, but to actively build a working system using its mathematical and architectural principles. **BAAN** is the result.

While Amazon DynamoDB stores simple e-commerce key-value pairs (like a shopping cart), BAAN applies the exact same distributed systems principles (Consistent Hashing, Leaderless Replication, Quorum, and Automatic Failover) to scale and stream massive binary data—specifically, high-definition video files. The system shatters large videos into granular chunks and distributes them across a ring of independent storage nodes, ensuring that the loss of any single server never results in video downtime.

---

## 2. Architecture Diagram (The Dynamo Ring)

BAAN implements a **Leaderless Distributed Storage Architecture** using a 360-degree hash ring. 

```mermaid
graph TD
    UserWatch[User App /watch] -->|Streaming / Failover| DataPlane
    Admin[Admin Panel /admin] -->|Uploads / Node Control| ControlPlane
    
    subgraph "Control Plane (Coordinator)"
        Coord[Coordinator Service: Port 3001]
        Meta[(In-Memory Metadata Catalog)]
        Coord --- Meta
    end
    
    subgraph "Data Plane (Storage Ring)"
        NodeA[Storage Node A - Port 4001<br/>Token: 0°]
        NodeB[Storage Node B - Port 4002<br/>Token: 120°]
        NodeC[Storage Node C - Port 4003<br/>Token: 240°]
        
        %% Ring Topology
        NodeA .->|Replicates to| NodeB
        NodeB .->|Replicates to| NodeC
        NodeC .->|Replicates to| NodeA
    end
    
    Admin -->|1. Upload Video| Coord
    Coord -->|2. Hash & Distribute chunks| NodeA
    Coord -->|2. Hash & Distribute chunks| NodeB
    Coord -->|2. Hash & Distribute chunks| NodeC
    
    UserWatch -->|3. Fetch Video Manifest| Coord
    UserWatch -->|4. Parallel Fetch Chunk 1| NodeA
    UserWatch -->|4. Parallel Fetch Chunk 2| NodeC
```

### Component Roles:
1. **Coordinator (Port 3001)**: The brain of the system. Maintains the Consistent Hash Ring and the "Metadata Catalog". It handles uploads, chunks the videos, determines routing, and serves the system event stream. It stores *no video data*.
2. **Storage Nodes (Ports 4001, 4002, 4003)**: Independent, shared-nothing data nodes. They receive raw binary chunks, store them on disk, and serve them to clients via HTTP.
3. **Admin Dashboard (Port 8080)**: React SPA used to upload videos, view system event logs in a real-time terminal, and manually toggle nodes online/offline to test fault tolerance.
4. **User Watch App (Port 3002)**: Completely isolated standalone React application. Simulates the client. Features a custom chunk-buffering engine that fetches chunks in parallel and seamlessly fails over if a primary node is unreachable.

---

## 3. Core Distributed Systems Concepts Implemented

To emulate DynamoDB, BAAN implements three core distributed algorithms entirely from scratch in Node.js:

### A. Consistent Hashing (The Ring)
Standard database sharding uses modulo hashing (`hash(key) % N`). When a node dies, `N` changes, forcing a massive reshuffling of all data. 
BAAN uses **Consistent Hashing**:
* The hash space is a circle from `0` to `360` degrees.
* Nodes are assigned static tokens (`Node A: 0`, `Node B: 120`, `Node C: 240`).
* When a video chunk is uploaded, its ID is hashed to a degree. The system walks clockwise around the ring to find the first node greater than the hash. That node becomes the **Primary Node**.

### B. Replication Factor (N=2)
Data durability requires redundancy. BAAN runs with a strict replication factor of `N=2`.
* Once the Primary Node is determined via Consistent Hashing, the system automatically selects the *next adjacent node* on the ring as the **Replica Node**.
* A 1MB chunk is sent to *both* nodes simultaneously during upload.
* If Node A (Primary) crashes, the data still safely resides on Node B (Replica).

### C. Client-Side Smart Routing & Failover
In BAAN, the client is "smart" (like Dynamo's smart client SDKs). 
1. The client asks the Coordinator for the video manifest.
2. The manifest contains the exact routing table for every chunk (e.g., `Chunk 1: Primary=NodeA, Replica=NodeB`).
3. The client attempts to fetch from the Primary. 
4. **Failover**: If the Primary HTTP request fails or times out, the client automatically catches the error and requests the chunk from the Replica. The video never stops playing.

---

## 4. The Engineering Workflow

### 1. The Write Path (Upload to Storage)
1. **Ingestion**: Admin uploads a 15MB MP4 file.
2. **Chunking**: The Coordinator buffers the file and splits it into precise 1MB chunks (0-14).
3. **Hashing & Routing**: 
   * `chunk-0` hashes to 110°. Primary: Node B. Replica: Node C.
   * `chunk-1` hashes to 300°. Primary: Node A. Replica: Node B.
4. **Parallel Write**: The Coordinator initiates `Promise.all` network requests, firing the chunks directly to the storage nodes.
5. **Acknowledge**: Once the chunks successfully write to disk on the nodes, the Coordinator updates its JSON Metadata Catalog and returns success to the UI.

### 2. The Read Path (Streaming to User)
1. **Manifest Retrieval**: The user clicks a video. The app fetches the metadata.
2. **Concurrent Fetching**: The browser initiates 15 parallel HTTP `fetch` requests directly to the Storage Nodes.
3. **Reassembly**: As chunks stream into the browser, they are stored as Blob instances in memory.
4. **Stitching**: Once all chunks arrive (either from Primary or Replica), they are concatenated into a single `Uint8Array`, converted into a temporary `blob://` URL, and fed into the HTML5 `<video>` tag for immediate playback.

---

## 5. CAP Theorem Alignment
Under the CAP Theorem (Consistency, Availability, Partition Tolerance), BAAN is strictly designed as an **AP System (Availability + Partition Tolerance)**—exactly like DynamoDB.

* **Availability**: By replicating chunks across multiple nodes, the system can tolerate the death of a node and still return the video. The system prioritizes "always serving the video" over "absolute strict consistency."
* **Partition Tolerance**: The nodes operate entirely independently. If the network splits and Node C cannot talk to Node A, both nodes will still serve the specific chunks they possess directly to the user.

---

## 6. Real-World Relevance

BAAN's architecture is not theoretical; it is the exact foundational pattern utilized by the world's largest companies to handle exabyte-scale traffic:

| Company | System | How it compares to BAAN |
| :--- | :--- | :--- |
| **Amazon** | **DynamoDB** | Provided the complete mathematical model for BAAN. The consistent hash ring, replication factor, and stateless coordinator are direct implementations of the Dynamo paper. |
| **Netflix** | **Open Connect** | Netflix distributes physical storage boxes to ISPs globally. These boxes store video chunks. The Netflix app acts like BAAN's Watch App: it parallel fetches chunks from the closest, healthiest physical nodes. |
| **Google** | **Colossus (GFS)** | Google splits files into 64MB chunks and replicates them 3x across different physical racks to survive hardware/power failures. |
| **Discord** | **Cassandra** | Discord's message history uses Cassandra, a database directly derived from DynamoDB's peer-to-peer ring architecture, providing extreme write-availability. |

---

## 7. How We Built It (Tech Stack & Implementation)

BAAN was built from the ground up as a microservices architecture to truly simulate a distributed environment on a single machine or local network.

### The Tech Stack
* **Frontend (Admin & User Apps)**: React 18, TypeScript, Tailwind CSS, Vite, Lucide React (for icons), and TanStack Query.
* **Backend (Coordinator & Nodes)**: Node.js, Express.js, Multer (for multipart video uploads), CORS, and UUID for chunk tracking.
* **Storage Protocol**: REST APIs communicating via HTTP over separate dedicated ports.

### How the Nodes Actually Work
To prove that this is a *real* distributed system and not just a database trick, BAAN spins up **four completely separate Backend API servers**:

1. **The Metadata Coordinator (Port 3001)**
   * Built as an Express.js server.
   * Keeps a running JSON ledger of which videos are on the network and what chunk IDs belong to them.
   * Contains the `crypto` library logic that maps a chunk's ID string to a 0-360 hash degree.
   * Exposes a real-time event log terminal API so admins can watch chunks routing through the system.

2. **The "Shared-Nothing" Storage Nodes (Ports 4001, 4002, 4003)**
   * We run three separate `server.js` instances, each bound to a different network port (simulating different physical servers).
   * **Node A** runs on `http://localhost:4001`
   * **Node B** runs on `http://localhost:4002`
   * **Node C** runs on `http://localhost:4003`
   * Each node has its own isolated file directory (`/backend/storage-node/chunks`). 
   * When the Coordinator wants to write a chunk to Node B, it literally makes an HTTP `POST http://localhost:4002/store_chunk` request over the network. 
   * The Storage Nodes are entirely "dumb" data stores. They don't know what a video is. They only know how to receive a binary file blob, save it to their local disk folder, and return it when an HTTP `GET` request asks for it by ID.

### Independent Frontend Clients
To further mimic the real world, BAAN separates the control planes into entirely different web apps:
* **Admin Dashboard (`http://localhost:8080`)**: Allows system administrators to upload master files, visualize chunk distribution across the hash ring in real-time, and manually shut down (`KILL`) specific Storage Nodes to test system resilience.
* **User Watch App (`http://localhost:3002`)**: A read-only streaming client. When a user clicks play, this app's logic queries the Coordinator for the chunk locations, but actually connects directly to the Node URLs (e.g., `4002`) to download the binary pieces and stitch them in memory into an HTML `<video>` stream. If `Node B` is manually killed by the admin, the User App's `fetch()` call catches the network failure and instantly redirects the request to the replica node (`Node C`), seamlessly preventing the video from buffering.

---

## 8. Project File Structure & Code Organization

The project is organized to cleanly separate the backend microservices from the React frontend applications.

```text
BAAN/
├── backend/                             # The Distributed Systems Logic
│   ├── coordinator/
│   │   ├── server.js                    # Core Control Plane: Handles consistent hashing, uploads, and metadata routing.
│   │   └── videos.json                  # The "Metadata Catalog" (stores video filenames & chunk mapping).
│   └── storage-node/
│       ├── server.js                    # The "Dumb" Data Node logic: Only handles storing and serving binary blobs.
│       └── chunks/                      # The isolated physical storage folders for each running node (A, B, C).
│
├── src/                                 # Frontend Applications (React)
│   ├── components/                      # Reusable UI components
│   │   ├── AdminDashboard.tsx           # Admin feature: Uploading videos and monitoring network logs.
│   │   ├── StorageNodesView.tsx         # Renders the real-time "System Terminal" event stream.
│   │   └── UserPlayback.tsx             # The custom video player containing the chunk buffering and failover engine.
│   ├── hooks/
│   │   └── useBaanStore.ts              # Central Zustand state management: Handles all HTTP communication with the Coordinator and Nodes.
│   │
│   ├── pages/
│   │   ├── Admin.tsx                    # The layout wrapper for all control plane views.
│   │   └── WatchPage.tsx                # The completely isolated User streaming app boundary.
│   │
│   ├── user-main.tsx                    # Independent entry point dedicated exclusively to the User Watch App.
│   └── main.tsx                         # Primary entry point for the Admin application.
│
├── start_backend.sh                     # Bash script unifying the startup of the Coordinator and Nodes A, B, and C.
├── start_user.sh                        # Bash script to boot the port 3002 User streaming client.
├── vite.config.ts                       # Build configuration for the Admin web app (Port 8080).
└── vite.user.config.ts                  # Dedicated build configuration for the User web app (Port 3002).
```

### Key Logic Files Detailed

* **`backend/coordinator/server.js`**: The most critical distributed systems file. It defines the `#findPrimaryNode` consistent hashing function, the N=2 replica assignment logic, and the HTTP endpoints that fan out chunk uploads to multiple servers in parallel.
* **`backend/storage-node/server.js`**: The simplest file by design. It proves the separation of concerns. It exposes exactly two routes: `/store_chunk` (writes a byte stream to `/chunks`) and `/get_chunk` (reads a byte stream and returns it to the client).
* **`src/hooks/useBaanStore.ts`**: The "Smart Client" SDK. This is where the DynamoDB-style client logic lives. Particularly the `simulateChunkLoading()` function, which resolves the primary and replica node token IDs for every chunk, attempts to `fetch` the primary, and gracefully catches network timeouts to instantly reroute the `fetch` to the replica node if a physical server is offline.
