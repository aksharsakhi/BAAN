const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs-extra');
const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 3001;
const UPLOAD_DIR = path.join(__dirname, 'uploads');
fs.ensureDirSync(UPLOAD_DIR);

// Chunk size: 1MB
const CHUNK_SIZE = 1024 * 1024;

// Supabase configuration
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || '';

// Only initialize Supabase client if credentials are provided
const supabase = SUPABASE_URL && SUPABASE_ANON_KEY 
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

// Storage Nodes Configuration - will be populated dynamically
let STORAGE_NODES = [];

// Fetch storage nodes from Supabase
async function fetchStorageNodesFromSupabase() {
  if (!supabase) {
    // Fallback to default configuration if Supabase not available
    STORAGE_NODES = [
      { id: 'node-a', url: process.env.NODE_A_URL || 'http://localhost:4001', ringToken: 0 },
      { id: 'node-b', url: process.env.NODE_B_URL || 'http://localhost:4002', ringToken: 120 },
      { id: 'node-c', url: process.env.NODE_C_URL || 'http://localhost:4003', ringToken: 240 },
    ];
    return;
  }
  
  try {
    const { data, error } = await supabase
      .from('storage_nodes')
      .select('*')
      .eq('status', 'online');
    
    if (error) {
      console.error('Error fetching storage nodes from Supabase:', error.message);
      // Use fallback configuration
      STORAGE_NODES = [
        { id: 'node-a', url: process.env.NODE_A_URL || 'http://localhost:4001', ringToken: 0 },
        { id: 'node-b', url: process.env.NODE_B_URL || 'http://localhost:4002', ringToken: 120 },
        { id: 'node-c', url: process.env.NODE_C_URL || 'http://localhost:4003', ringToken: 240 },
      ];
    } else {
      // Convert Supabase data to our format
      STORAGE_NODES = data.map((node, index) => ({
        id: node.id,
        url: `http://${node.ip_address}:${node.port}`,
        ringToken: index * 120, // Distribute evenly around the ring
      }));
      
      // If no nodes found, use fallback
      if (STORAGE_NODES.length === 0) {
        STORAGE_NODES = [
          { id: 'node-a', url: process.env.NODE_A_URL || 'http://localhost:4001', ringToken: 0 },
          { id: 'node-b', url: process.env.NODE_B_URL || 'http://localhost:4002', ringToken: 120 },
          { id: 'node-c', url: process.env.NODE_C_URL || 'http://localhost:4003', ringToken: 240 },
        ];
      }
    }
  } catch (err) {
    console.error('Error fetching storage nodes from Supabase:', err.message);
    // Use fallback configuration
    STORAGE_NODES = [
      { id: 'node-a', url: process.env.NODE_A_URL || 'http://localhost:4001', ringToken: 0 },
      { id: 'node-b', url: process.env.NODE_B_URL || 'http://localhost:4002', ringToken: 120 },
      { id: 'node-c', url: process.env.NODE_C_URL || 'http://localhost:4003', ringToken: 240 },
    ];
  }
  
  // Sort by ring token
  STORAGE_NODES.sort((a, b) => a.ringToken - b.ringToken);
  console.log('Storage nodes configured:', STORAGE_NODES);
}

// Fetch nodes at startup
fetchStorageNodesFromSupabase();

// Refresh nodes periodically
if (supabase) {
  setInterval(fetchStorageNodesFromSupabase, 30000); // Refresh every 30 seconds
}

// Storage Nodes Configuration is now dynamically loaded from Supabase
// See fetchStorageNodesFromSupabase() function

// Node status tracking
const NODE_STATUS = {
    'node-a': true,
    'node-b': true,
    'node-c': true,
};

// API endpoint to refresh node list from Supabase
app.get('/refresh-nodes', async (req, res) => {
  try {
    await fetchStorageNodesFromSupabase();
    res.json({ success: true, message: 'Node list refreshed', nodes: STORAGE_NODES });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// API endpoint to manually control node status
app.post('/control-node/:id', (req, res) => {
    const nodeId = req.params.id;
    const action = req.query.action; // 'up' or 'down'
    
    if (!NODE_STATUS.hasOwnProperty(nodeId)) {
        return res.status(404).json({ error: 'Node not found' });
    }
    
    if (action === 'up') {
        NODE_STATUS[nodeId] = true;
        res.json({ success: true, message: `Node ${nodeId} is now online` });
    } else if (action === 'down') {
        NODE_STATUS[nodeId] = false;
        res.json({ success: true, message: `Node ${nodeId} is now offline` });
    } else {
        res.status(400).json({ error: 'Action must be "up" or "down"' });
    }
});

// Modified status check to respect manual overrides
app.get('/nodes', async (req, res) => {
    // Refresh the node list from Supabase first
    await fetchStorageNodesFromSupabase();
    
    // Ping all nodes to check status
    const statuses = await Promise.all(STORAGE_NODES.map(async node => {
        // Check if node is manually set to offline
        if (!NODE_STATUS[node.id]) {
            return { ...node, status: 'offline', usage: 0 };
        }
        
        try {
            const response = await fetch(`${node.url}/status`);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const data = await response.json();
            return { ...node, status: 'online', usage: data.usage || 0 };
        } catch (e) {
            console.log(`Node ${node.id} is offline:`, e.message);
            return { ...node, status: 'offline', usage: 0 };
        }
    }));
    res.json(statuses);
});
// Sort by ring token
STORAGE_NODES.sort((a, b) => a.ringToken - b.ringToken);

// Metadata Database (In-Memory)
// { videoId: { id, name, chunks: [{ id, nodes: ['node-a', 'node-b'] }] } }
const METADATA_DB = {};

// Load restored videos if they exist
try {
  const fs = require('fs');
  const path = require('path');
  const restoredPath = path.join(__dirname, '../../restored_videos.json');
  if (fs.existsSync(restoredPath)) {
    const restoredVideos = JSON.parse(fs.readFileSync(restoredPath, 'utf8'));
    restoredVideos.forEach(video => {
      METADATA_DB[video.id] = video;
    });
    console.log(`Loaded ${restoredVideos.length} restored videos`);
  }
} catch (err) {
  console.log('No restored videos found or error loading them');
}

const upload = multer({ dest: UPLOAD_DIR });

console.log('[Coordinator] Starting on port 3001...');

// 1. Get All Videos (for browse view)
app.get('/videos', (req, res) => {
    res.json(Object.values(METADATA_DB));
});

// 2. Upload Video
app.post('/upload', upload.single('video'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'No video file' });

        const videoId = uuidv4();
        const filePath = req.file.path;
        const stats = await fs.stat(filePath);
        const fileSize = stats.size;
        const fileName = req.body.name || req.file.originalname;

        console.log(`[Coordinator] Processing upload: ${fileName} (${fileSize} bytes)`);

        // 2a. Split into Chunks
        // For demo: Fixed chunk size of 1MB (or smaller for small files)
        const CHUNK_SIZE = 1024 * 1024; // 1MB
        const buffer = await fs.readFile(filePath);
        const totalChunks = Math.ceil(fileSize / CHUNK_SIZE);

        const chunkMetadata = [];

        // 2b. Distribute Chunks
        for (let i = 0; i < totalChunks; i++) {
            const start = i * CHUNK_SIZE;
            const end = Math.min(start + CHUNK_SIZE, fileSize);
            const chunkBuffer = buffer.subarray(start, end);

            const chunkId = `${videoId}-chunk-${i}`;

            // 2c. Determine Nodes (Consistent Hashing)
            // Hash the chunk ID to valid number 0-359
            const hashVal = getHash(chunkId);
            const primaryNodeIndex = findNodeIndex(hashVal);
            const replicaNodeIndex = (primaryNodeIndex + 1) % STORAGE_NODES.length; // Next one in ring

            const targetNodes = [
                STORAGE_NODES[primaryNodeIndex],
                STORAGE_NODES[replicaNodeIndex]
            ];

            console.log(`- Chunk ${i}: Hash ${hashVal} -> Primary: ${targetNodes[0].id}, Replica: ${targetNodes[1].id}`);

            // 2d. Send to nodes (Parallel)
            await Promise.all(targetNodes.map(node => uploadChunkToNode(node, chunkId, chunkBuffer)));

            chunkMetadata.push({
                id: chunkId,
                index: i,
                size: chunkBuffer.length,
                nodes: targetNodes.map(n => n.id) // Metadata stores which nodes have it
            });
        }

        // 2e. Save Metadata
        const videoData = {
            id: videoId,
            name: fileName,
            duration: Math.floor(req.file.size / (1024 * 1024 * 0.5)), // Rough estimate: 0.5MB per second
            size_bytes: req.file.size,
            uploadedAt: new Date(),
            chunks: chunkMetadata,
            genre: 'Distributed',
            description: 'Uploaded via BAAN System'
        };

        METADATA_DB[videoId] = videoData;

        // Cleanup temp file
        await fs.remove(filePath);

        res.json({ success: true, video: videoData });

    } catch (error) {
        console.error('Upload failed:', error);
        res.status(500).json({ error: error.message });
    }
});

// 3. Get Video Playback Data
app.get('/video/:id', (req, res) => {
    const video = METADATA_DB[req.params.id];
    if (!video) return res.status(404).json({ error: 'Video not found' });

    // Return video metadata + current node statuses
    // The client will use this to decide where to fetch
    res.json(video);
});

// 4. Get Nodes Status
app.get('/nodes', async (req, res) => {
    // Ping all nodes to check status
    const statuses = await Promise.all(STORAGE_NODES.map(async node => {
        try {
            const response = await fetch(`${node.url}/status`);
            const data = await response.json();
            return { ...node, status: 'online', usage: data.usage };
        } catch (e) {
            return { ...node, status: 'offline', usage: 0 };
        }
    }));
    res.json(statuses);
});

// Helper: Hashing
function getHash(str) {
    const hash = crypto.createHash('sha256').update(str).digest('hex');
    // Take first 4 chars -> distinct integer
    return parseInt(hash.substring(0, 4), 16) % 360;
}

// Helper: Find first node with ringToken >= hash
function findNodeIndex(hash) {
    const idx = STORAGE_NODES.findIndex(n => n.ringToken >= hash);
    if (idx === -1) return 0; // Wrap around to first node
    return idx;
}

// Helper: Upload Chunk
async function uploadChunkToNode(node, chunkId, buffer) {
    const formData = new FormData();
    const blob = new Blob([buffer]); // Native Blob in Node 18+
    formData.append('chunk', blob, chunkId);

    try {
        const response = await fetch(`${node.url}/store_chunk`, {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        console.log(`[Coordinator] Uploaded chunk ${chunkId} to ${node.id}`);
    } catch (e) {
        console.error(`Failed to upload chunk ${chunkId} to ${node.id}:`, e.message);
        throw e; // Re-throw to handle in upload endpoint
    }
}

app.listen(PORT, () => {
    console.log(`Coordinator listening on http://localhost:${PORT}`);
});
