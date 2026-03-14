const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs-extra');
const crypto = require('crypto');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 3001;
const UPLOAD_DIR = path.join(__dirname, 'uploads');
fs.ensureDirSync(UPLOAD_DIR);

const CHUNK_SIZE = 1024 * 1024; // 1MB

const STORAGE_NODES = [
  { id: 'node-a', url: process.env.NODE_A_URL || 'http://localhost:4001', ringToken: 0 },
  { id: 'node-b', url: process.env.NODE_B_URL || 'http://localhost:4002', ringToken: 120 },
  { id: 'node-c', url: process.env.NODE_C_URL || 'http://localhost:4003', ringToken: 240 },
];

// In-memory stores
const METADATA_DB = {};
const manualOfflineNodes = new Set();

// ============================================================
// SYSTEM EVENT LOG
// ============================================================
const SYSTEM_LOGS = []; // max 200 entries

function addLog(source, type, message, meta = {}) {
  const entry = {
    id: SYSTEM_LOGS.length + 1,
    time: new Date().toISOString(),
    source,   // e.g. 'COORDINATOR', 'NODE-A', 'NODE-B', 'NODE-C'
    type,     // 'info' | 'success' | 'warn' | 'error' | 'upload' | 'store' | 'fetch'
    message,
    meta,     // extra fields: chunkId, videoName, nodeId, size, hash, etc.
  };
  SYSTEM_LOGS.push(entry);
  if (SYSTEM_LOGS.length > 200) SYSTEM_LOGS.shift(); // rolling window
  console.log(`[${source}] ${message}`);
  return entry;
}

// ============================================================
// HELPERS
// ============================================================
function formatBytes(b) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

function getHash(str) {
  const hash = crypto.createHash('sha256').update(str).digest('hex');
  return parseInt(hash.substring(0, 4), 16) % 360;
}

function findPrimaryNode(hashVal) {
  const idx = STORAGE_NODES.findIndex(n => n.ringToken >= hashVal);
  return idx === -1 ? 0 : idx;
}

async function uploadChunkToNode(node, chunkId, buffer) {
  const formData = new FormData();
  const blob = new Blob([buffer]);
  formData.append('chunk', blob, chunkId);

  const response = await fetch(`${node.url}/store_chunk`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return await response.json();
}

const upload = multer({ dest: UPLOAD_DIR });

addLog('COORDINATOR', 'info', `Started on port ${PORT}`);
addLog('COORDINATOR', 'info', `Storage ring: ${STORAGE_NODES.map(n => `${n.id}@${n.url}`).join(', ')}`);

// ============================================================
// ROUTES
// ============================================================

// GET /logs — return all system logs (frontend polls this)
app.get('/logs', (req, res) => {
  const since = parseInt(req.query.since || '0'); // last seen log id
  const filtered = SYSTEM_LOGS.filter(l => l.id > since);
  res.json(filtered);
});

// GET /videos
app.get('/videos', (req, res) => {
  res.json(Object.values(METADATA_DB));
});

// GET /nodes — ping all, respect manual overrides
app.get('/nodes', async (req, res) => {
  const statuses = await Promise.all(
    STORAGE_NODES.map(async (node) => {
      if (manualOfflineNodes.has(node.id)) {
        return {
          id: node.id,
          name: `Storage Node ${node.id.split('-')[1].toUpperCase()}`,
          url: node.url,
          status: 'offline',
          manualOverride: true,
          usage: 0,
          chunkCount: 0,
          capacity: 100,
        };
      }
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 2000);
        const response = await fetch(`${node.url}/status`, { signal: controller.signal });
        clearTimeout(timeout);
        const data = await response.json();
        return {
          id: node.id,
          name: `Storage Node ${node.id.split('-')[1].toUpperCase()}`,
          url: node.url,
          status: 'online',
          manualOverride: false,
          usage: data.usage || 0,
          chunkCount: data.chunkCount || 0,
          capacity: 100,
        };
      } catch (e) {
        return {
          id: node.id,
          name: `Storage Node ${node.id.split('-')[1].toUpperCase()}`,
          url: node.url,
          status: 'offline',
          manualOverride: false,
          usage: 0,
          chunkCount: 0,
          capacity: 100,
        };
      }
    })
  );
  res.json(statuses);
});

// POST /control-node/:id — admin toggles node online/offline
app.post('/control-node/:id', (req, res) => {
  const { id } = req.params;
  const { action } = req.query;
  const node = STORAGE_NODES.find(n => n.id === id);
  if (!node) return res.status(404).json({ error: 'Node not found' });

  if (action === 'down') {
    manualOfflineNodes.add(id);
    addLog(id.toUpperCase().replace('-', ''), 'warn', `Node manually set OFFLINE by admin`, { nodeId: id });
    res.json({ success: true, nodeId: id, status: 'offline' });
  } else if (action === 'up') {
    manualOfflineNodes.delete(id);
    addLog(id.toUpperCase().replace('-', ''), 'success', `Node manually set ONLINE by admin`, { nodeId: id });
    res.json({ success: true, nodeId: id, status: 'online' });
  } else {
    res.status(400).json({ error: 'action must be "up" or "down"' });
  }
});

// POST /upload — chunk and distribute a video file
app.post('/upload', upload.single('video'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No video file provided' });

  const videoId = uuidv4();
  const filePath = req.file.path;
  const stats = await fs.stat(filePath);
  const fileSize = stats.size;
  const fileName = req.body.name || req.file.originalname;
  const totalChunks = Math.ceil(fileSize / CHUNK_SIZE);

  addLog('COORDINATOR', 'upload', `UPLOAD STARTED: "${fileName}"`, {
    videoId,
    videoName: fileName,
    fileSize,
    totalChunks,
  });
  addLog('COORDINATOR', 'info', `File size: ${formatBytes(fileSize)} → splitting into ${totalChunks} chunk(s) of ${formatBytes(CHUNK_SIZE)} each`);

  try {
    const buffer = await fs.readFile(filePath);
    const chunkMetadata = [];

    for (let i = 0; i < totalChunks; i++) {
      const start = i * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, fileSize);
      const chunkBuffer = buffer.subarray(start, end);
      const chunkId = `${videoId}-chunk-${i}`;
      const hashVal = getHash(chunkId);
      const primaryIdx = findPrimaryNode(hashVal);
      const replicaIdx = (primaryIdx + 1) % STORAGE_NODES.length;
      const primaryNode = STORAGE_NODES[primaryIdx];
      const replicaNode = STORAGE_NODES[replicaIdx];

      addLog('COORDINATOR', 'info',
        `Chunk #${i + 1} | ID: ${chunkId} | hash=${hashVal}° → primary=${primaryNode.id}, replica=${replicaNode.id}`,
        { chunkId, chunkIndex: i, hashVal, primaryNode: primaryNode.id, replicaNode: replicaNode.id }
      );

      const results = await Promise.allSettled([
        uploadChunkToNode(primaryNode, chunkId, chunkBuffer),
        uploadChunkToNode(replicaNode, chunkId, chunkBuffer),
      ]);

      const successfulNodeIds = [];
      results.forEach((r, idx) => {
        const targetNode = [primaryNode, replicaNode][idx];
        const role = idx === 0 ? 'primary' : 'replica';
        if (r.status === 'fulfilled') {
          successfulNodeIds.push(targetNode.id);
          addLog(targetNode.id.toUpperCase().replace('-', ''), 'store',
            `STORED chunk #${i + 1} (${role}) — ${formatBytes(chunkBuffer.length)} | ID: ${chunkId}`,
            { chunkId, chunkIndex: i, nodeId: targetNode.id, role, size: chunkBuffer.length }
          );
        } else {
          addLog(targetNode.id.toUpperCase().replace('-', ''), 'error',
            `FAILED to store chunk #${i + 1} (${role}) — ${r.reason?.message || 'unknown error'}`,
            { chunkId, chunkIndex: i, nodeId: targetNode.id, role, error: r.reason?.message }
          );
        }
      });

      if (successfulNodeIds.length === 0) {
        throw new Error(`All nodes failed for chunk ${i}`);
      }

      chunkMetadata.push({
        id: chunkId,
        index: i,
        size: chunkBuffer.length,
        nodes: successfulNodeIds,
      });
    }

    const videoData = {
      id: videoId,
      name: fileName,
      size_bytes: fileSize,
      duration: Math.max(1, Math.floor(fileSize / (128 * 1024))),
      uploadedAt: new Date().toISOString(),
      chunks: chunkMetadata,
    };

    METADATA_DB[videoId] = videoData;
    await fs.remove(filePath);

    addLog('COORDINATOR', 'success',
      `UPLOAD COMPLETE: "${fileName}" | ${totalChunks} chunks distributed | Video ID: ${videoId}`,
      { videoId, videoName: fileName, totalChunks }
    );

    res.json({ success: true, video: videoData });

  } catch (error) {
    addLog('COORDINATOR', 'error', `UPLOAD FAILED: ${error.message}`, { error: error.message });
    res.status(500).json({ error: error.message });
  }
});

// Log chunk fetch events (called by frontend via a lightweight proxy)
// GET /log-fetch — frontend reports when it fetches a chunk
app.post('/log-fetch', express.json(), (req, res) => {
  const { chunkId, chunkIndex, nodeId, videoName, isReplica, success, error } = req.body;
  const role = isReplica ? 'REPLICA' : 'PRIMARY';
  if (success) {
    addLog(nodeId ? nodeId.toUpperCase().replace('-', '') : 'CLIENT', 'fetch',
      `FETCH chunk #${chunkIndex + 1} from ${nodeId} [${role}] — ${videoName} | ID: ${chunkId}`,
      { chunkId, chunkIndex, nodeId, videoName, isReplica }
    );
  } else {
    addLog(nodeId ? nodeId.toUpperCase().replace('-', '') : 'CLIENT', 'error',
      `FETCH FAILED chunk #${chunkIndex + 1} from ${nodeId} [${role}] — ${error || 'unknown'} | ID: ${chunkId}`,
      { chunkId, chunkIndex, nodeId, videoName, isReplica, error }
    );
  }
  res.json({ ok: true });
});

// GET /video/:id
app.get('/video/:id', (req, res) => {
  const video = METADATA_DB[req.params.id];
  if (!video) return res.status(404).json({ error: 'Video not found' });
  res.json(video);
});

// DELETE /video/:id
app.delete('/video/:id', async (req, res) => {
  const video = METADATA_DB[req.params.id];
  if (!video) return res.status(404).json({ error: 'Video not found' });

  addLog('COORDINATOR', 'warn', `DELETE video "${video.name}" (${video.chunks.length} chunks)`, { videoId: req.params.id });

  for (const chunk of video.chunks) {
    for (const nodeId of chunk.nodes) {
      const node = STORAGE_NODES.find(n => n.id === nodeId);
      if (node) {
        try { await fetch(`${node.url}/delete_chunk/${chunk.id}`, { method: 'DELETE' }); } catch (e) { }
      }
    }
  }

  delete METADATA_DB[req.params.id];
  res.json({ success: true });
});

app.listen(PORT, '0.0.0.0', () => {
  addLog('COORDINATOR', 'success', `Listening on http://0.0.0.0:${PORT}`);
});
