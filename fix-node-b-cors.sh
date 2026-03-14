#!/bin/bash

# Fix CORS issue on Node B (Nishanth's laptop)
# This updates the server.js to allow all origins

echo "🔧 Fixing CORS on Node B..."

# Create backup
cp backend/storage-node/server.js backend/storage-node/server.js.backup

# Update CORS configuration
cat > backend/storage-node/server.js << 'EOF'
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
const os = require('os');

const PORT = 4002;
const NODE_ID = 'node-b';
const DATA_DIR = path.join(__dirname, 'data', NODE_ID);

fs.ensureDirSync(DATA_DIR);

const app = express();

// Allow ALL origins (for demo purposes)
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Get external IP address
function getExternalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (!iface.internal && iface.family === 'IPv4') {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

const EXTERNAL_IP = getExternalIP();

const NODE_NAME = 'Storage Node B';

// Configure upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, DATA_DIR);
  },
  filename: function (req, file, cb) {
    cb(null, file.originalname);
  }
});

const upload = multer({ storage: storage });

console.log(`[node-b] Starting storage node on port ${PORT}...`);
console.log(`[node-b] Storage directory: ${DATA_DIR}`);
console.log(`[node-b] Accessible at http://${EXTERNAL_IP}:${PORT}`);

// Status endpoint
app.get('/status', (req, res) => {
  const files = fs.readdirSync(DATA_DIR);
  res.json({
    status: 'online',
    nodeId: NODE_ID,
    name: NODE_NAME,
    ip: EXTERNAL_IP,
    port: PORT,
    usage: files.length,
    chunkCount: files.length,
  });
});

// Store chunk
app.post('/store_chunk', upload.single('chunk'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No chunk file provided' });
  }
  console.log(`[node-b] Stored: ${req.file.filename} (${(req.file.size / 1024).toFixed(1)} KB)`);
  res.json({ success: true, chunkId: req.file.filename, nodeId: NODE_ID });
});

// Get chunk - CRITICAL FOR PLAYBACK
app.get('/get_chunk/:id', (req, res) => {
  const chunkId = req.params.id;
  const filePath = path.join(DATA_DIR, chunkId);
  
  if (fs.existsSync(filePath)) {
    console.log(`[node-b] Serving: ${chunkId}`);
    res.sendFile(filePath);
  } else {
    console.error(`[node-b] NOT FOUND: ${chunkId}`);
    res.status(404).json({ error: 'Chunk not found' });
  }
});

// Delete chunk
app.delete('/delete_chunk/:id', (req, res) => {
  const filePath = path.join(DATA_DIR, req.params.id);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    console.log(`[node-b] Deleted: ${chunkId}`);
  }
  res.json({ success: true });
});

// List chunks
app.get('/chunks', (req, res) => {
  const files = fs.readdirSync(DATA_DIR);
  res.json({ nodeId: NODE_ID, chunks: files });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[node-b] Listening on http://0.0.0.0:${PORT}`);
  console.log(`[node-b] Accessible at http://${EXTERNAL_IP}:${PORT}`);
});
EOF

echo "✅ CORS fix applied!"
echo ""
echo "Restarting Node B..."

# Kill old process
lsof -ti:4002 | xargs kill -9 2>/dev/null
sleep 1

# Start new process
cd backend
node storage-node/server.js &

echo ""
echo "🎉 Node B restarted with CORS fix!"
echo "Chunks should now load in the browser."

