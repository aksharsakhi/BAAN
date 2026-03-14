# 🌐 Complete 3-Laptop Setup Guide

## 📋 What You Need

- **3 Laptops** on the same WiFi network
- Node.js v18+ on each laptop
- This BAAN project folder

---

## 🔧 Step-by-Step Setup

### **LAPTOP A (Akshar - Coordinator + Node A + Frontend)**

#### 1. Set Environment Variables
```bash
export NODE_A_URL=http://YOUR_IP:4001
export NODE_B_URL=http://NISHANTH_IP:4002
export NODE_C_URL=http://LAPTOP_C_IP:4003
```

Replace:
- `YOUR_IP` = Your laptop's IP (e.g., 192.168.1.100)
- `NISHANTH_IP` = Nishanth's laptop IP (e.g., 192.168.1.101)
- `LAPTOP_C_IP` = Third laptop IP (e.g., 192.168.1.102)

#### 2. Start Everything
```bash
./start-laptop-a.sh
# When prompted, enter the other IPs if not set as env vars
```

#### 3. Verify
Open browser: `http://localhost:8080/admin` → Nodes tab
Should show Node A ONLINE

---

### **LAPTOP B (Nishanth - Storage Node B Only)**

#### 1. Copy Fixed Server File
Send `node-b-fixed-server.js` to Nishanth, or tell him to update his file:

```bash
# On Nishanth's laptop
cd /path/to/BAAN/backend/storage-node

# Backup old file
cp server.js server.js.backup

# Replace with fixed version
# (Copy content from node-b-fixed-server.js or re-download)
```

#### 2. Install Dependencies (if not done)
```bash
cd /path/to/BAAN/backend
npm install
```

#### 3. Start Node B
```bash
node storage-node/server.js 4002 node-b
```

Expected output:
```
[node-b] Starting storage node on port 4002...
[node-b] Accessible at http://192.168.1.101:4002
[node-b] Listening on http://0.0.0.0:4002
```

---

### **LAPTOP C (Third Laptop - Storage Node C)**

#### 1. Setup
```bash
cd /path/to/BAAN/backend
npm install
```

#### 2. Start Node C
```bash
node storage-node/server.js 4003 node-c
```

Expected output:
```
[node-c] Starting storage node on port 4003...
[node-c] Accessible at http://192.168.1.102:4003
```

---

## ✅ Verification Steps

### On Laptop A (Coordinator):

#### 1. Test Connectivity
```bash
# Test Node B
curl http://NISHANTH_IP:4002/status

# Test Node C  
curl http://LAPTOP_C_IP:4003/status
```

Both should return JSON with `"status": "online"`

#### 2. Check Admin Dashboard
```
http://localhost:8080/admin → Nodes tab
```

Should show:
- ✅ Node A ONLINE (your-ip:4001)
- ✅ Node B ONLINE (nishanth-ip:4002)
- ✅ Node C ONLINE (laptop-c-ip:4003)

---

## 🎯 Finding IP Addresses

### On Each Laptop:

**macOS:**
```bash
ipconfig getifaddr en0
```

**Linux:**
```bash
hostname -I | awk '{print $1}'
```

**Windows:**
```bash
ipconfig | findstr IPv4
```

All IPs should start with same prefix (e.g., `192.168.1.x`)

---

## 🔥 Quick Start Commands Summary

### Laptop A (Akshar):
```bash
export NODE_B_URL=http://192.168.1.101:4002
export NODE_C_URL=http://192.168.1.102:4003
./start-laptop-a.sh
```

### Laptop B (Nishanth):
```bash
# First time only - replace with fixed server
cp node-b-fixed-server.js backend/storage-node/server.js

# Start node
node backend/storage-node/server.js 4002 node-b
```

### Laptop C:
```bash
node backend/storage-node/server.js 4003 node-c
```

---

## 🐛 Troubleshooting

### Node Not Appearing in Admin Dashboard?

**Check firewall:**
- macOS: System Preferences → Security → Firewall → Allow incoming connections
- Windows: Allow Node.js through firewall
- Linux: `sudo ufw allow 4001,4002,4003/tcp`

**Test connectivity:**
```bash
# From Laptop A:
ping 192.168.1.101  # Should respond
curl http://192.168.1.101:4002/status  # Should return JSON
```

### Browser Still Can't Fetch from Remote Nodes?

**Verify CORS is enabled on remote nodes:**
```bash
curl -v http://192.168.1.101:4002/get_chunk/test 2>&1 | grep "Access-Control"
# Should show: Access-Control-Allow-Origin: *
```

If not showing, Nishanth needs to use the fixed `node-b-fixed-server.js`

### Chunks Not Distributing?

**Restart coordinator with correct URLs:**
```bash
# On Laptop A
lsof -ti:3001 | xargs kill -9
export NODE_B_URL=http://192.168.1.101:4002
export NODE_C_URL=http://192.168.1.102:4003
node backend/coordinator/server.js &
```

---

## 🎬 Demo Flow

1. **Show All Nodes Online** - Admin Dashboard → Nodes tab
2. **Upload Video** - Watch chunks distribute across 3 physical machines
3. **Play Video** - See chunks load from different IPs
4. **Kill One Node** - Video still plays (fault tolerance!)
5. **Show Chunk Routing Table** - Demonstrates replication

---

## 📊 Expected Network Topology

```
WiFi Router (192.168.1.1)
    │
    ├─ Laptop A: 192.168.1.100
    │  ├─ Coordinator :3001
    │  ├─ Node A      :4001
    │  └─ Frontend    :8080
    │
    ├─ Laptop B: 192.168.1.101 (Nishanth)
    │  └─ Node B      :4002
    │
    └─ Laptop C: 192.168.1.102
       └─ Node C      :4003
```

---

## ✨ Success Criteria

✅ All 3 nodes show ONLINE in admin dashboard  
✅ Different IP addresses visible (not localhost)  
✅ Video uploads successfully  
✅ Video plays successfully  
✅ Can kill any one node and video still plays  

---

**Ready for true distributed operation! 🚀**
