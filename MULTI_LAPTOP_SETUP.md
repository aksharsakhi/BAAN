# 🌐 BAAN Multi-Laptop Distributed Setup Guide

## 🎯 Goal
Run each storage node on a **separate physical laptop** to demonstrate true distributed storage across multiple machines connected via network/internet.

---

## 📋 Requirements

### Hardware:
- **3 Laptops/Computers** (can be different specs)
- All connected to the **same network** (WiFi/Ethernet) OR accessible over internet

### Software (on each laptop):
- Node.js v18 or higher
- npm package manager

---

## 🔧 Network Configuration

### Option A: Same Local Network (Recommended for Demo)
All laptops on same WiFi router with local IPs like:
- Laptop A: `192.168.1.100`
- Laptop B: `192.168.1.101`  
- Laptop C: `192.168.1.102`

### Option B: Different Networks (Internet)
Each laptop has public IP or uses port forwarding:
- Laptop A: Public IP or `router-ip:4001`
- Laptop B: Public IP or `router-ip:4002`
- Laptop C: Public IP or `router-ip:4003`

---

## 🚀 Step-by-Step Setup

### **Laptop A - Coordinator + Node A**

#### 1. Install Dependencies
```bash
cd /path/to/BAAN
npm install
cd backend && npm install
```

#### 2. Set Environment Variables
```bash
# Export node URLs with actual IP addresses
export NODE_A_URL=http://192.168.1.100:4001    # This laptop's IP
export NODE_B_URL=http://192.168.1.101:4002    # Laptop B's IP
export NODE_C_URL=http://192.168.1.102:4003    # Laptop C's IP
```

#### 3. Start Coordinator
```bash
node backend/coordinator/server.js
```

#### 4. Start Storage Node A (in new terminal)
```bash
node backend/storage-node/server.js 4001 node-a
```

#### 5. Start Frontend (in new terminal)
```bash
npm run dev
```

**Accessible at:** `http://localhost:8080` or `http://192.168.1.100:8080`

---

### **Laptop B - Storage Node B**

#### 1. Copy Deployment Package
From Laptop A:
```bash
# Create deployment folder
mkdir baan-node-b
cd baan-node-b

# Copy necessary files
cp -r ../backend/storage-node/* .
cp ../backend/package.json .
mkdir data
```

Or transfer the zip file:
```bash
# On Laptop A
cd deployment
zip -r node-b-deployment.zip node-b/
scp node-b-deployment.zip user@192.168.1.101:~/
```

#### 2. Install on Laptop B
```bash
unzip node-b-deployment.zip
cd node-b
npm install
```

#### 3. Create .env file (Optional - for Supabase registration)
```bash
cat > .env << EOF
SUPABASE_URL=https://flfzdjwxmkrnqxzeyheq.supabase.co
SUPABASE_ANON_KEY=sb_publishable_Ee2D3nxSSycSSQD0mJH5sw_20hUE4fF
EOF
```

#### 4. Start Node B
```bash
node server.js 4002 node-b
```

**Output should show:**
```
[node-b] Storage Node B starting on port 4002
[node-b] Storage directory: /path/to/data/node-b
[node-b] Accessible at http://192.168.1.101:4002
```

---

### **Laptop C - Storage Node C**

#### 1. Copy Deployment Package
From Laptop A:
```bash
cd deployment
zip -r node-c-deployment.zip node-c/
scp node-c-deployment.zip user@192.168.1.102:~/
```

#### 2. Install on Laptop C
```bash
unzip node-c-deployment.zip
cd node-c
npm install
```

#### 3. Start Node C
```bash
node server.js 4003 node-c
```

**Output should show:**
```
[node-c] Storage Node C starting on port 4003
[node-c] Accessible at http://192.168.1.102:4003
```

---

## ✅ Verification Steps

### 1. Test Connectivity

**On Laptop A (Coordinator), test connection to other nodes:**
```bash
# Test Node B
curl http://192.168.1.101:4002/status

# Test Node C
curl http://192.168.1.102:4003/status
```

**Expected response:**
```json
{
  "status": "online",
  "nodeId": "node-b",
  "ip": "192.168.1.101",
  "port": 4002,
  "usage": 0
}
```

### 2. Check in Admin Dashboard

1. Open browser on Laptop A: `http://localhost:8080/admin`
2. Go to **"Nodes"** tab
3. All 3 nodes should show as **ONLINE** with correct IPs

### 3. Upload Test Video

1. In Admin Dashboard, upload a video file
2. Watch the logs - chunks should distribute to all 3 laptops:
   ```
   [COORDINATOR] Chunk #1 → primary=node-b, replica=node-c
   [NODE-B] STORED chunk #1 (primary)
   [NODE-C] STORED chunk #1 (replica)
   ```

### 4. Verify Physical Distribution

**Check actual files on each laptop:**

**Laptop A:**
```bash
ls backend/data/node-a/
# Should show some chunks
```

**Laptop B:**
```bash
ls node-b/data/node-b/
# Should show different chunks
```

**Laptop C:**
```bash
ls node-c/data/node-c/
# Should show remaining chunks
```

---

## 🎬 Demonstration Flow

### Scene 1: Show All Nodes Online
```
Admin Dashboard → Nodes Tab
- Point to screen showing 3 nodes with different IPs
- Emphasize: "These are 3 PHYSICALLY SEPARATE machines"
```

### Scene 2: Upload Video
```
Admin Dashboard → Upload
- Select a video file (2-5 MB recommended)
- Show chunking happening in real-time
- Highlight logs showing distribution to different IPs
```

### Scene 3: Show Physical Files
```bash
# On each laptop terminal, show the actual chunk files
ssh user@192.168.1.101 "ls node-b/data/node-b/"
ssh user@192.168.1.102 "ls node-c/data/node-c/"
```

### Scene 4: Playback with Failover
```
Browse Dashboard → Play Video
- Show chunks loading from different nodes
- Kill Node B (Ctrl+C on Laptop B)
- Video continues playing from replicas on Node C
```

---

## 🔒 Internet/Remote Deployment

If laptops are on **different networks** (not same WiFi):

### Port Forwarding Setup

**On each laptop's router:**
- Laptop A: Forward port 4001 → 192.168.1.100:4001
- Laptop B: Forward port 4002 → 192.168.1.101:4002
- Laptop C: Forward port 4003 → 192.168.1.102:4003

### Get Public IPs
```bash
# On each laptop, run:
curl ifconfig.me
# or visit: https://whatismyip.com
```

### Update Coordinator Configuration
```bash
# On Laptop A (Coordinator)
export NODE_A_URL=http://YOUR_PUBLIC_IP:4001
export NODE_B_URL=http://LAPTOP_B_PUBLIC_IP:4002
export NODE_C_URL=http://LAPTOP_C_PUBLIC_IP:4003
```

### Firewall Rules
Allow incoming connections on ports 4001-4003:
```bash
# macOS
sudo /usr/libexec/ApplicationFirewall/socketfilterfw --add /usr/local/bin/node

# Windows
netsh advfirewall firewall add rule name="Node A" dir=in action=allow protocol=TCP localport=4001
```

---

## 🐛 Troubleshooting

### Issue: "Cannot connect to node"
**Solution:**
1. Check firewall settings
2. Verify IP addresses are correct
3. Test with `ping <IP>` command
4. Ensure nodes are running: `lsof -i :4002`

### Issue: "Chunks not distributing"
**Solution:**
1. Check coordinator logs for errors
2. Verify all nodes respond to `/status` endpoint
3. Restart coordinator with correct NODE_URL exports

### Issue: "Video won't play"
**Solution:**
1. Ensure CORS is enabled (already configured)
2. Check browser console for errors
3. Verify chunk blobs are loading (check Network tab)

---

## 📊 What This Demonstrates

✅ **True Distributed Storage** - Chunks physically on different machines  
✅ **Network Communication** - HTTP requests across network  
✅ **Fault Tolerance** - System survives laptop failures  
✅ **Load Balancing** - Chunks spread across machines  
✅ **Real-World Architecture** - Same pattern as AWS S3, DynamoDB  

---

## 💡 Pro Tips

1. **Use Terminal Multiplexer** (tmux/screen) to manage multiple sessions
2. **Monitor Network Traffic** with Wireshark to show HTTP requests
3. **Record Terminal Sessions** with `asciinema` for replay
4. **Label Laptops** with stickers: "Node A", "Node B", "Node C"
5. **Show Real IPs** on projector during demo

---

## 🎓 Key Talking Points

- "Each chunk is physically stored on a different laptop's hard drive"
- "The coordinator uses consistent hashing to decide placement"
- "When a laptop goes offline, replicas ensure no data loss"
- "This is the same architecture used by Amazon DynamoDB and Apache Cassandra"

---

**Ready to demonstrate real distributed systems! 🚀**
