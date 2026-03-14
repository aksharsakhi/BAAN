// Fixed version with proper CORS for cross-origin browser requests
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

// CRITICAL: Allow ALL origins for distributed demo
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: false
}));

app.use(express.json());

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

app.post('/store_chunk', upload.single('chunk'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No chunk file provided' });
  }
  console.log(`[node-b] Stored: ${req.file.filename} (${(req.file.size / 1024).toFixed(1)} KB)`);
  res.json({ success: true, chunkId: req.file.filename, nodeId: NODE_ID });
});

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

app.delete('/delete_chunk/:id', (req, res) => {
  const filePath = path.join(DATA_DIR, req.params.id);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
  res.json({ success: true });
});

app.get('/chunks', (req, res) => {
  const files = fs.readdirSync(DATA_DIR);
  res.json({ nodeId: NODE_ID, chunks: files });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[node-b] Listening on http://0.0.0.0:${PORT}`);
  console.log(`[node-b] Accessible at http://${EXTERNAL_IP}:${PORT}`);
});
