const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
const os = require('os');

const PORT = parseInt(process.argv[2]) || 4001;
const NODE_ID = process.argv[3] || 'node-a';
const DATA_DIR = path.join(__dirname, '..', 'data', NODE_ID);

fs.ensureDirSync(DATA_DIR);

const app = express();
app.use(cors());
app.use(express.json());

function getExternalIP() {
  const priority = ['en0', 'wlan0', 'eth0'];
  const interfaces = os.networkInterfaces();
  for (const name of priority) {
    if (interfaces[name]) {
      for (const iface of interfaces[name]) {
        if (!iface.internal && iface.family === 'IPv4') return iface.address;
      }
    }
  }
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (!iface.internal && iface.family === 'IPv4') return iface.address;
    }
  }
  return 'localhost';
}

const NODE_NAMES = { 'node-a': 'Storage Node A', 'node-b': 'Storage Node B', 'node-c': 'Storage Node C' };
const EXTERNAL_IP = getExternalIP();
const NODE_NAME = NODE_NAMES[NODE_ID] || NODE_ID;

// Multer — store chunks by chunkId (from originalname)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, DATA_DIR),
  filename: (req, file, cb) => cb(null, file.originalname),
});
const upload = multer({ storage });

console.log(`[${NODE_ID}] ${NODE_NAME} starting on port ${PORT}`);
console.log(`[${NODE_ID}] Storage directory: ${DATA_DIR}`);
console.log(`[${NODE_ID}] Accessible at http://${EXTERNAL_IP}:${PORT}`);

// GET /status — health check
app.get('/status', (req, res) => {
  const files = fs.readdirSync(DATA_DIR);
  res.json({
    status: 'online',
    nodeId: NODE_ID,
    name: NODE_NAME,
    ip: EXTERNAL_IP,
    port: PORT,
    usage: files.length, // number of chunks stored
    chunkCount: files.length,
  });
});

// POST /store_chunk — receive and save a chunk
app.post('/store_chunk', upload.single('chunk'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No chunk file' });
  console.log(`[${NODE_ID}] Stored: ${req.file.filename} (${(req.file.size / 1024).toFixed(1)} KB)`);
  res.json({ success: true, chunkId: req.file.filename, nodeId: NODE_ID });
});

// GET /get_chunk/:id — serve a chunk file
app.get('/get_chunk/:id', (req, res) => {
  const chunkId = req.params.id;
  const filePath = path.join(DATA_DIR, chunkId);
  if (!fs.existsSync(filePath)) {
    console.error(`[${NODE_ID}] Chunk NOT FOUND: ${chunkId}`);
    return res.status(404).json({ error: 'Chunk not found' });
  }
  console.log(`[${NODE_ID}] Serving: ${chunkId}`);
  res.sendFile(filePath);
});

// DELETE /delete_chunk/:id — remove a chunk
app.delete('/delete_chunk/:id', (req, res) => {
  const filePath = path.join(DATA_DIR, req.params.id);
  if (fs.existsSync(filePath)) fs.removeSync(filePath);
  res.json({ success: true });
});

// GET /chunks — list all chunk IDs on this node
app.get('/chunks', (req, res) => {
  const files = fs.readdirSync(DATA_DIR);
  res.json({ nodeId: NODE_ID, chunks: files });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[${NODE_ID}] Listening on http://0.0.0.0:${PORT}`);
});
