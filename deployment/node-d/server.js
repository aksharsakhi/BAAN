require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
const { createClient } = require('@supabase/supabase-js');

const app = express();
app.use(cors());
app.use(express.json());

// Get config from args
const PORT = process.argv[2] || 4001;
const NODE_ID = process.argv[3] || 'node-a';
const DATA_DIR = path.join(__dirname, '..', 'data', NODE_ID);

// Supabase configuration
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || '';

// Only initialize Supabase client if credentials are provided
const supabase = SUPABASE_URL && SUPABASE_ANON_KEY 
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

// Get external IP address
const os = require('os');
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

// Node name mapping
const NODE_NAMES = {
  'node-a': 'Storage Node A',
  'node-b': 'Storage Node B',
  'node-c': 'Storage Node C',
};

const NODE_NAME = NODE_NAMES[NODE_ID] || NODE_ID;

// Ensure data dir exists
fs.ensureDirSync(DATA_DIR);

// Configure upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, DATA_DIR);
  },
  filename: function (req, file, cb) {
    cb(null, file.originalname); // Expecting chunkId as filename
  }
});

const upload = multer({ storage: storage });

console.log(`[${NODE_ID}] Starting storage node on port ${PORT}...`);
console.log(`[${NODE_ID}] Storage directory: ${DATA_DIR}`);
console.log(`[${NODE_ID}] Node URL: http://${EXTERNAL_IP}:${PORT}`);

// Register node with Supabase if credentials provided
if (supabase) {
  registerNodeWithSupabase();
} else {
  console.log(`[${NODE_ID}] Supabase credentials not provided, skipping registration`);
}

async function registerNodeWithSupabase() {
  try {
    console.log(`[${NODE_ID}] Registering with Supabase...`);
    
    const { data, error } = await supabase
      .from('storage_nodes')
      .upsert({
        id: NODE_ID,
        name: NODE_NAME,
        ip_address: EXTERNAL_IP,
        port: PORT,
        status: 'online'
      });
    
    if (error) {
      console.error(`[${NODE_ID}] Error registering with Supabase:`, error.message);
    } else {
      console.log(`[${NODE_ID}] Successfully registered with Supabase`);
    }
  } catch (err) {
    console.error(`[${NODE_ID}] Error during Supabase registration:`, err.message);
  }
}

// Periodically update node status
if (supabase) {
  setInterval(updateNodeStatus, 30000); // Update every 30 seconds
}

async function updateNodeStatus() {
  try {
    const { data, error } = await supabase
      .from('storage_nodes')
      .update({ 
        status: 'online', 
        last_seen: new Date().toISOString()
      })
      .eq('id', NODE_ID);
    
    if (error) {
      console.error(`[${NODE_ID}] Error updating status in Supabase:`, error.message);
    }
  } catch (err) {
    console.error(`[${NODE_ID}] Error updating node status:`, err.message);
  }
}

// 1. Status Check
app.get('/status', async (req, res) => {
  // Update status in Supabase if available
  if (supabase) {
    try {
      await supabase
        .from('storage_nodes')
        .update({ 
          status: 'online', 
          last_seen: new Date().toISOString()
        })
        .eq('id', NODE_ID);
    } catch (err) {
      console.error(`[${NODE_ID}] Error updating status:`, err.message);
    }
  }
  
  res.json({ status: 'online', nodeId: NODE_ID, ip: EXTERNAL_IP, port: PORT, usage: getDiskUsage() });
});

// 2. Store Chunk (POST /store_chunk)
app.post('/store_chunk', upload.single('chunk'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No chunk file provided' });
  }
  console.log(`[${NODE_ID}] Stored chunk: ${req.file.filename} (${req.file.size} bytes)`);
  res.json({ success: true, chunkId: req.file.filename, nodeId: NODE_ID });
});

// 3. Get Chunk (GET /get_chunk/:id)
app.get('/get_chunk/:id', (req, res) => {
  const chunkId = req.params.id;
  const filePath = path.join(DATA_DIR, chunkId);

  if (fs.existsSync(filePath)) {
    console.log(`[${NODE_ID}] Serving chunk: ${chunkId}`);
    // Artificial delay to simulate network/read time
    setTimeout(() => {
      res.sendFile(filePath);
    }, 100 + Math.random() * 200); 
  } else {
    console.log(`[${NODE_ID}] Chunk not found: ${chunkId}`);
    res.status(404).json({ error: 'Chunk not found' });
  }
});

// Helper: Get Mock Disk Usage
function getDiskUsage() {
  // In a real app, check fs stats. Here we mock.
  try {
    const files = fs.readdirSync(DATA_DIR);
    return files.length * 5; // Mock: 5MB per chunk avg
  } catch (e) {
    return 0;
  }
}

app.listen(PORT, '0.0.0.0', () => {
    console.log(`[${NODE_ID}] Listening on http://0.0.0.0:${PORT}`);
    console.log(`[${NODE_ID}] Accessible at http://${EXTERNAL_IP}:${PORT}`);
});
