# 🎓 BAAN Multi-Laptop Demonstration - Complete Guide

## 📌 What Changed from Single-System to Multi-Laptop?

### Before (Single System):
```
localhost:4001 → Node A (same machine)
localhost:4002 → Node B (same machine)
localhost:4003 → Node C (same machine)
All chunks on ONE hard drive
```

### After (Multi-Laptop):
```
192.168.1.100:4001 → Node A (Laptop A)
192.168.1.101:4002 → Node B (Laptop B)
192.168.1.102:4003 → Node C (Laptop C)
Chunks physically distributed across 3 machines
```

---

## 🆕 New Files Created for Multi-Laptop Setup

### 1. **Setup Scripts**
- `start-laptop-a.sh` - Starts Coordinator + Node A + Frontend
- `start-laptop-b.sh` - Starts Node B only
- `start-laptop-c.sh` - Starts Node C only

### 2. **Documentation**
- `MULTI_LAPTOP_SETUP.md` - Comprehensive setup guide
- `QUICK_START_MULTI_LAPTOP.md` - Quick reference card
- `DEMO_SCRIPT.md` - Step-by-step presentation script

### 3. **Helper Tools**
- `check-connectivity.sh` - Test network between laptops
- `package-deployment.sh` - Create deployment ZIPs

---

## 🔧 Technical Changes Required

### Coordinator Configuration

**Old (single system):**
```javascript
const STORAGE_NODES = [
  { url: 'http://localhost:4001' },
  { url: 'http://localhost:4002' },
  { url: 'http://localhost:4003' }
];
```

**New (multi-laptop):**
```javascript
const STORAGE_NODES = [
  { url: 'http://192.168.1.100:4001' }, // Laptop A
  { url: 'http://192.168.1.101:4002' }, // Laptop B
  { url: 'http://192.168.1.102:4003' }  // Laptop C
];
```

### Network Communication

**What happens now:**
1. Coordinator sends HTTP requests over WiFi
2. Storage nodes respond with chunk data
3. Browser makes cross-origin requests to different IPs
4. CORS handles security automatically

---

## 📊 Data Flow in Multi-Laptop Setup

### Upload Flow:
```
User uploads video.mp4
    ↓
Coordinator (Laptop A) splits into chunks
    ↓
Chunk 1 → HTTP POST → Node B (Laptop B)
    ├─ Writes to disk: /data/node-b/chunk-1
    └─ Returns: {"success": true}
    
Chunk 1 (replica) → HTTP POST → Node C (Laptop C)
    ├─ Writes to disk: /data/node-c/chunk-1
    └─ Returns: {"success": true}
```

### Playback Flow:
```
User clicks play
    ↓
Browser fetches metadata from Coordinator
    ↓
Parallel chunk requests:
├─ GET http://192.168.1.100:4001/get_chunk/0
├─ GET http://192.168.1.101:4002/get_chunk/1
├─ GET http://192.168.1.102:4003/get_chunk/2
    ↓
Reassemble in browser → Play video
```

### Failover Flow:
```
Node B offline detected
    ↓
Retry from replica on Node C
    ↓
Video plays without interruption
```

---

## 🎯 What This Demonstrates

### Distributed Systems Concepts:

| Concept | How It's Shown |
|---------|----------------|
| **Distribution** | Chunks on different physical machines |
| **Network Communication** | HTTP over WiFi between laptops |
| **Replication** | Each chunk exists in 2 places |
| **Fault Tolerance** | Survives laptop failure |
| **High Availability** | No downtime during failures |
| **Horizontal Scaling** | Add more laptops easily |
| **Consistent Hashing** | Deterministic chunk placement |

---

## 💻 Hardware Requirements

### Minimum:
- 3 laptops/computers
- Same WiFi network
- Node.js installed on each
- ~100 MB free disk space per node

### Recommended:
- Label laptops: "Node A", "Node B", "Node C"
- External monitor for Laptop A (coordinator)
- Terminal multiplexer (tmux/screen) for managing sessions

---

## 🚀 Quick Start Commands

### Laptop A (Coordinator):
```bash
./start-laptop-a.sh
# Enter when prompted:
# Laptop B IP: 192.168.1.101
# Laptop C IP: 192.168.1.102
```

### Laptop B (Storage Node):
```bash
./start-laptop-b.sh
```

### Laptop C (Storage Node):
```bash
./start-laptop-c.sh
```

### Verify:
```bash
./check-connectivity.sh
```

---

## 🔍 Verification Checklist

Before demo, verify:

- [ ] All 3 laptops on same WiFi
- [ ] Firewall disabled or Node.js allowed
- [ ] Can ping between all laptops
- [ ] All nodes show ONLINE in Admin Dashboard
- [ ] Video uploads successfully
- [ ] Video plays successfully
- [ ] Failover works (kill one node, video still plays)

---

## 🎬 Presentation Mode

### For In-Person Demo:
1. Arrange laptops visibly
2. Connect Laptop A to projector
3. Run terminals on each laptop
4. Follow DEMO_SCRIPT.md

### For Remote Demo:
1. Screen share Laptop A
2. Use Zoom/Teams to show other laptops
3. Or pre-record terminal outputs

---

## 📈 Performance Metrics

### Expected Behavior:

**Upload Speed:**
- Single system: ~50 MB/s
- Multi-laptop: ~10-20 MB/s (network limited)

**Playback Start:**
- Single system: < 1 second
- Multi-laptop: 2-3 seconds (network latency)

**Failover Time:**
- Detection: 2 seconds
- Recovery: < 1 second
- Total interruption: ~3 seconds

---

## 🛡️ Security Considerations

### Current Setup (Local Network):
- No authentication required
- CORS enabled for localhost
- Open access within network

### For Internet Deployment:
- Enable Supabase authentication
- Use HTTPS instead of HTTP
- Configure firewall rules
- Rate limit requests

---

## 🎓 Educational Value

### What Students Learn:

1. **Distributed Storage** - See actual file distribution
2. **Network Protocols** - HTTP requests between machines
3. **Fault Tolerance** - Watch system survive failures
4. **Load Balancing** - Chunks spread across nodes
5. **Real-World Architecture** - Same as cloud services

### Discussion Questions:

1. *"What happens if we lose 2 laptops?"* (Data loss with N=2)
2. *"How could we make it faster?"* (Increase replication, caching)
3. *"What if network is slow?"* (Timeouts, retries)
4. *"How does this compare to RAID?"* (Similar concepts, different scale)

---

## 🔄 Comparison Table

| Aspect | Single System | Multi-Laptop |
|--------|---------------|--------------|
| **Performance** | Fast (local disk) | Slower (network) |
| **Reliability** | Single point of failure | Fault tolerant |
| **Scalability** | Limited by one machine | Add more laptops |
| **Educational Value** | Good simulation | Real distributed system |
| **Demo Impact** | "It's simulated" | "It's REAL!" |

---

## ✨ Key Achievements

✅ **True Distribution** - Chunks physically on different machines  
✅ **Network Communication** - Real HTTP over WiFi  
✅ **Fault Tolerance** - Survives hardware failures  
✅ **No Code Changes** - Just configuration updates  
✅ **Easy Setup** - Simple scripts handle everything  
✅ **Visual Impact** - See the laptops, see the files  

---

## 🎉 Summary

You now have a **fully functional distributed system** running on 3 separate laptops that demonstrates:

- Consistent hashing for data placement
- N=2 replication for fault tolerance
- Automatic failover for high availability
- Horizontal scaling for growth
- Real network communication

This is **not a simulation** - it's a real distributed system using the same principles as Amazon DynamoDB, Apache Cassandra, and Riak!

---

**Ready to impress your audience! 🚀**
