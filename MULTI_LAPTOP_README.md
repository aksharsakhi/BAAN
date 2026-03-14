# 🌐 BAAN Multi-Laptop Distributed System Setup

## 🎯 What This Is

A **complete multi-laptop setup** for demonstrating the BAAN distributed video storage system across 3 physically separate machines, showing real distributed storage, fault tolerance, and high availability.

---

## 📦 What's Included

### ✅ New Files Created:

1. **Startup Scripts:**
   - `start-laptop-a.sh` - Coordinator + Node A + Frontend
   - `start-laptop-b.sh` - Storage Node B only
   - `start-laptop-c.sh` - Storage Node C only

2. **Documentation:**
   - `MULTI_LAPTOP_SETUP.md` - Comprehensive guide (345 lines)
   - `QUICK_START_MULTI_LAPTOP.md` - Quick reference (290 lines)
   - `DEMO_SCRIPT.md` - Presentation script (274 lines)
   - `MULTI_LAPTOP_SUMMARY.md` - Technical summary (293 lines)
   - `CHEAT_SHEET.md` - One-page reference (148 lines)

3. **Helper Tools:**
   - `check-connectivity.sh` - Network connectivity tester
   - `package-deployment.sh` - Deployment package creator

---

## 🚀 Quick Start

### Step 1: Get IP Addresses

Find each laptop's WiFi IP:

**macOS:**
```bash
ipconfig getifaddr en0
```

**Linux/Windows:**
```bash
hostname -I | awk '{print $1}'
```

Example IPs:
- Laptop A: `192.168.1.100`
- Laptop B: `192.168.1.101`
- Laptop C: `192.168.1.102`

---

### Step 2: Start Each Laptop

#### **Laptop A** (Main Machine):
```bash
./start-laptop-a.sh
# Enter when prompted:
# Laptop B IP: 192.168.1.101
# Laptop C IP: 192.168.1.102
```

#### **Laptop B** (Storage Node):
```bash
./start-laptop-b.sh
```

#### **Laptop C** (Storage Node):
```bash
./start-laptop-c.sh
```

---

### Step 3: Verify

Open browser on Laptop A:
```
http://localhost:8080/admin
```

Go to **"Nodes"** tab - should show:
- ✅ Storage Node A - ONLINE (192.168.1.100:4001)
- ✅ Storage Node B - ONLINE (192.168.1.101:4002)
- ✅ Storage Node C - ONLINE (192.168.1.102:4003)

---

## 🎬 Demo Highlights

### 1. Show Distribution
Point to 3 laptops → Show IPs on screen → "Each is a separate node"

### 2. Upload Video
Upload in Admin Dashboard → Watch logs show chunk distribution

### 3. Physical Proof
```bash
# On Laptop B:
ls backend/data/node-b/

# On Laptop C:
ls backend/data/node-c/

# Different files on each = REAL distribution!
```

### 4. Fault Tolerance ⭐
Kill Laptop B (`Ctrl+C`) → Video still plays from replicas!

---

## 📊 Architecture Overview

```
                    WiFi Router
                         │
        ┌────────────────┼────────────────┐
        │                │                │
  192.168.1.100    192.168.1.101    192.168.1.102
  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
  │   Laptop A  │  │   Laptop B  │  │   Laptop C  │
  │             │  │             │  │             │
  │ Coordinator │  │  Storage    │  │  Storage    │
  │  (Port 3001)│  │  Node B     │  │  Node C     │
  │  Node A     │  │  (Port 4002)│  │  (Port 4003)│
  │  (Port 4001)│  │             │  │             │
  │  Frontend   │  │  Chunks:    │  │  Chunks:    │
  │  (Port 8080)│  │  2,5,8,...  │  │  1,4,7,...  │
  └─────────────┘  └─────────────┘  └─────────────┘
```

---

## 🔧 Configuration Details

### Environment Variables (Set by Scripts):

```bash
export NODE_A_URL=http://192.168.1.100:4001
export NODE_B_URL=http://192.168.1.101:4002
export NODE_C_URL=http://192.168.1.102:4003
```

### How Coordinator Knows:

The coordinator reads these URLs and sends HTTP requests to:
- Store chunks: `POST http://<IP>:<PORT>/store_chunk`
- Fetch chunks: `GET http://<IP>:<PORT>/get_chunk/<id>`

---

## 🎯 What This Demonstrates

| Concept | Demonstration |
|---------|---------------|
| **Distribution** | Chunks on different physical machines |
| **Networking** | HTTP over WiFi between laptops |
| **Replication** | N=2 copies for redundancy |
| **Fault Tolerance** | Survives laptop failure |
| **High Availability** | No downtime during failures |
| **Scaling** | Add more laptops easily |

---

## 📁 File Structure

```
BAAN/
├── start-laptop-a.sh          # Main launcher
├── start-laptop-b.sh          # Node B launcher
├── start-laptop-c.sh          # Node C launcher
├── check-connectivity.sh      # Network tester
├── package-deployment.sh      # Package creator
├── MULTI_LAPTOP_SETUP.md      # Full guide
├── QUICK_START_MULTI_LAPTOP.md # Quick ref
├── DEMO_SCRIPT.md             # Presentation
├── CHEAT_SHEET.md             # One pager
└── backend/
    ├── coordinator/           # Central coordinator
    └── storage-node/          # Storage node code
```

---

## 🔍 Verification Commands

### Test Connectivity:
```bash
./check-connectivity.sh
```

### Manual Tests:
```bash
# From Laptop A:
curl http://192.168.1.101:4002/status
curl http://192.168.1.102:4003/status

# Expected response:
{"status":"online","nodeId":"node-b","port":4002}
```

### Check Running Processes:
```bash
lsof -i :4001  # Node A
lsof -i :4002  # Node B
lsof -i :4003  # Node C
lsof -i :3001  # Coordinator
lsof -i :8080  # Frontend
```

---

## 🛡️ Firewall Setup

### macOS:
```bash
# Allow Node.js through firewall
sudo /usr/libexec/ApplicationFirewall/socketfilterfw --add /usr/local/bin/node
```

### Windows:
```bash
netsh advfirewall firewall add rule name="Node A" dir=in action=allow protocol=TCP localport=4001
```

### Linux:
```bash
sudo ufw allow 3001,4001,4002,4003,8080/tcp
```

---

## 🎓 Educational Impact

### Before (Single System):
- Students think: "It's just ports on one machine"
- Hard to believe it's "distributed"
- Feels like simulation

### After (Multi-Laptop):
- Students see: "Three PHYSICAL machines!"
- Can watch files transfer over network
- Real "aha!" moment when laptop dies and system survives

---

## 💡 Pro Tips

1. **Label Laptops** - Use sticky notes: "Node A", "Node B", "Node C"
2. **Arrange Visibly** - Put laptops side-by-side during demo
3. **Show Terminals** - Keep terminal windows visible on projector
4. **Practice Failover** - Rehearse killing node before actual demo
5. **Have Backup** - Record video of working demo just in case

---

## 🚨 Troubleshooting Quick Fixes

| Issue | Solution |
|-------|----------|
| Can't connect | Check same WiFi, disable firewall |
| Port busy | Kill old process: `kill -9 $(lsof -t -i:PORT)` |
| CORS errors | Browser allows localhost, should work |
| Slow transfer | Normal - WiFi speed vs disk speed |

---

## 📞 Need Help?

Read these docs in order:

1. **Start Here:** `CHEAT_SHEET.md` (1 page)
2. **Setup Guide:** `QUICK_START_MULTI_LAPTOP.md` (5 min read)
3. **Full Details:** `MULTI_LAPTOP_SETUP.md` (comprehensive)
4. **Demo Prep:** `DEMO_SCRIPT.md` (presentation flow)
5. **Technical:** `MULTI_LAPTOP_SUMMARY.md` (deep dive)

---

## ✨ Success Criteria

Your setup is working when:

- ✅ All 3 nodes show ONLINE in browser
- ✅ Video uploads and distributes chunks
- ✅ You can `ls` chunks on each laptop
- ✅ Video plays from distributed chunks
- ✅ Killing one laptop doesn't stop playback

---

## 🎉 You're Ready!

You now have a **real distributed system** running on 3 laptops that demonstrates:

- Consistent hashing
- N=2 replication  
- Automatic failover
- High availability
- Horizontal scaling

**This is not a simulation - it's the real deal!** 🚀

---

**Questions? Check `CHEAT_SHEET.md` for quick answers.**
