# 🚀 BAAN Multi-Laptop Quick Start Guide

## 📋 What You Need

- **3 Laptops** on the same WiFi network
- Node.js v18+ installed on each
- This BAAN project folder copied to each laptop

---

## ⚡ Quick Setup (5 Minutes)

### **LAPTOP A - Coordinator + Node A + Frontend**

```bash
# 1. Get your WiFi IP
ipconfig getifaddr en0
# Example output: 192.168.1.100

# 2. Start everything (it will prompt for other IPs)
./start-laptop-a.sh

# When prompted, enter:
# Laptop B IP: 192.168.1.101
# Laptop C IP: 192.168.1.102
```

**Expected Output:**
```
✅ Laptop A Services Started!
Coordinator: http://localhost:3001
Node A:      http://localhost:4001
Frontend:    http://localhost:8080
Public URL:  http://192.168.1.100:8080
```

---

### **LAPTOP B - Storage Node B Only**

```bash
# 1. Copy just the backend folder (smaller transfer)
# From Laptop A, run:
cd /path/to/BAAN
zip -r node-b-setup.zip backend/storage-node/ backend/package.json

# Transfer to Laptop B:
scp node-b-setup.zip user@192.168.1.101:~/

# 2. On Laptop B:
unzip node-b-setup.zip
cd backend
npm install

# 3. Start Node B
node storage-node/server.js 4002 node-b
```

**Expected Output:**
```
[node-b] Storage Node B starting on port 4002
[node-b] Accessible at http://192.168.1.101:4002
```

---

### **LAPTOP C - Storage Node C Only**

```bash
# 1. Copy to Laptop C:
scp node-b-setup.zip user@192.168.1.102:~/

# 2. On Laptop C:
unzip node-b-setup.zip
cd backend
npm install

# 3. Start Node C
node storage-node/server.js 4003 node-c
```

**Expected Output:**
```
[node-c] Storage Node C starting on port 4003
[node-c] Accessible at http://192.168.1.102:4003
```

---

## ✅ Verify Everything Works

### On Laptop A (Coordinator):

```bash
# Test connection to Node B
curl http://192.168.1.101:4002/status

# Should return:
{"status":"online","nodeId":"node-b","ip":"192.168.1.101","port":4002,"usage":0}

# Test connection to Node C
curl http://192.168.1.102:4003/status
```

### Open Browser:
```
http://localhost:8080/admin
```

**Go to "Nodes" tab - should show:**
- ✅ Storage Node A - ONLINE (192.168.1.100:4001)
- ✅ Storage Node B - ONLINE (192.168.1.101:4002)
- ✅ Storage Node C - ONLINE (192.168.1.102:4003)

---

## 🎬 Demo Flow

### 1. Show Distributed Nodes
```
Admin Dashboard → Nodes Tab
Point out: "Each node is on a DIFFERENT physical laptop"
Show the IP addresses
```

### 2. Upload Video
```
Admin Dashboard → Upload
Select 2-5 MB video file
Watch logs showing chunk distribution
```

**What to highlight:**
```
[COORDINATOR] Chunk #1 → primary=node-b, replica=node-c
[NODE-B] STORED chunk #1 (physically on Laptop B)
[NODE-C] STORED chunk #1 (physically on Laptop C)
```

### 3. Show Physical Files
```bash
# On Laptop B terminal:
ls backend/data/node-b/

# On Laptop C terminal:
ls backend/data/node-c/

# Different chunks on each laptop = TRUE DISTRIBUTION!
```

### 4. Playback with Failover
```
Browse Dashboard → Play any video
Kill Node B: Ctrl+C on Laptop B
Video keeps playing from replicas!
```

---

## 🔧 Troubleshooting

### "Cannot connect to node"
**Fix:**
```bash
# Check firewall on Mac:
System Preferences → Security & Privacy → Firewall → Turn Off

# Or allow Node.js:
sudo /usr/libexec/ApplicationFirewall/socketfilterfw --add /usr/local/bin/node
```

### "Node shows offline"
**Check:**
```bash
# On Laptop B/C, test if running:
lsof -i :4002  # Should show node process

# If not running, restart:
node backend/storage-node/server.js 4002 node-b
```

### "Chunks not loading"
**Verify:**
1. All laptops on same WiFi ✓
2. No firewall blocking ✓
3. Can ping between laptops ✓
```bash
ping 192.168.1.101
ping 192.168.1.102
```

---

## 💻 Terminal Management Tips

Use **separate terminal windows/tabs** for each service:

**Laptop A:**
- Tab 1: Coordinator (`node backend/coordinator/server.js`)
- Tab 2: Node A (`node backend/storage-node/server.js 4001 node-a`)
- Tab 3: Frontend (`npm run dev`)

**Laptop B:**
- Tab 1: Node B (`node backend/storage-node/server.js 4002 node-b`)

**Laptop C:**
- Tab 1: Node C (`node backend/storage-node/server.js 4003 node-c`)

---

## 🎯 Key Demonstration Points

1. **"See these 3 different IP addresses? Each represents a PHYSICALLY SEPARATE computer"**

2. **"When we upload this video, it gets split into chunks and distributed across all 3 laptops"**

3. **"Each chunk is physically stored on the hard drive of a different laptop"**

4. **"If I shut down Laptop B right now... [kills node] ...the video still plays because replicas exist on Laptop C!"**

5. **"This is the EXACT same architecture that Amazon S3 and DynamoDB use at cloud scale"**

---

## 📊 What Each Laptop Stores

After uploading a 10 MB video:

**Laptop A (Node A):**
- ~3-4 MB of chunks (primary or replica)
- Coordinator metadata
- Frontend files

**Laptop B (Node B):**
- ~3-4 MB of chunks (different set)
- Pure storage node

**Laptop C (Node C):**
- ~3-4 MB of chunks (remaining set)
- Pure storage node

**Total: 10 MB video → 30 MB total storage (N=2 replication)**

---

## 🌐 Network Diagram

```
                    WiFi Router (192.168.1.1)
                          /     |     \
                         /      |      \
                        /       |       \
          192.168.1.100   192.168.1.101   192.168.1.102
        ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
        │   Laptop A  │ │   Laptop B  │ │   Laptop C  │
        │             │ │             │ │             │
        │ Coordinator │ │  Storage    │ │  Storage    │
        │   :3001     │ │  Node B     │ │  Node C     │
        │  Node A     │ │  :4002      │ │  :4003      │
        │  :4001      │ │             │ │             │
        │  Frontend   │ │  Chunks:    │ │  Chunks:    │
        │  :8080      │ │  2,5,8,...  │ │  1,4,7,...  │
        └─────────────┘ └─────────────┘ └─────────────┘
              │                │               │
              └────────────────┴───────────────┘
                    HTTP Requests Over WiFi
```

---

## ✨ Advanced: Internet Deployment

For laptops on **different networks**:

1. **Setup Port Forwarding** on each router
2. **Get Public IPs**: `curl ifconfig.me`
3. **Update coordinator** with public IPs
4. **Allow firewall ports**: 3001, 4001-4003

Example:
```bash
export NODE_A_URL=http://123.45.67.89:4001
export NODE_B_URL=http://98.76.54.32:4002
export NODE_C_URL=http://11.22.33.44:4003
```

---

**You're now running a TRUE distributed system! 🎉**
