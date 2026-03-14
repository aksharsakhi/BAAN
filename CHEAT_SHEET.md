# 🚀 BAAN Multi-Laptop - One Page Cheat Sheet

## 📋 Setup (First Time)

### Laptop A (Coordinator + Node A + Frontend)
```bash
./start-laptop-a.sh
# Enter IPs: 192.168.1.101, 192.168.1.102
```

### Laptop B (Node B Only)
```bash
./start-laptop-b.sh
```

### Laptop C (Node C Only)
```bash
./start-laptop-c.sh
```

---

## ✅ Verify It Works

```bash
# On Laptop A:
curl http://192.168.1.101:4002/status
curl http://192.168.1.102:4003/status

# Browser:
http://localhost:8080/admin → Nodes tab
```

**Should show:**
- ✅ Node A ONLINE (192.168.1.100:4001)
- ✅ Node B ONLINE (192.168.1.101:4002)
- ✅ Node C ONLINE (192.168.1.102:4003)

---

## 🎬 Demo Flow

1. **Show Nodes** - Point to 3 laptops, show IPs on screen
2. **Upload Video** - Watch chunk distribution logs
3. **Show Files** - `ls backend/data/node-*/` on each laptop
4. **Play Video** - Opens in browser, loads from all nodes
5. **Kill Node B** - Ctrl+C on Laptop B
6. **Play Again** - Still works! (failover to replicas)
7. **Restart Node B** - Brings back online automatically

---

## 🔧 Quick Troubleshooting

| Problem | Fix |
|---------|-----|
| Node offline | Check firewall, restart process |
| Can't connect | `ping <IP>` to test network |
| Video won't play | Refresh browser, check console |
| Port busy | `lsof -i :4002` then `kill -9 <PID>` |

---

## 💡 Key Commands

```bash
# Check if node running
lsof -i :4002

# Test endpoint
curl http://localhost:4002/status

# Restart node
node backend/storage-node/server.js 4002 node-b

# See stored chunks
ls backend/data/node-b/
```

---

## 🌐 Network Diagram

```
WiFi Router
   │
   ├─ 192.168.1.100 → Laptop A (Coordinator + Node A)
   ├─ 192.168.1.101 → Laptop B (Node B)
   └─ 192.168.1.102 → Laptop C (Node C)
```

---

## 🎯 What Each Port Does

| Port | Service | Purpose |
|------|---------|---------|
| 3001 | Coordinator | Manages uploads, metadata |
| 4001 | Node A | Stores chunks |
| 4002 | Node B | Stores chunks |
| 4003 | Node C | Stores chunks |
| 8080 | Frontend | User interface |

---

## 📊 Chunk Distribution Example

Upload 10 MB video → 10 chunks (1 MB each):

```
Chunk 0 → Node A (primary) + Node B (replica)
Chunk 1 → Node B (primary) + Node C (replica)
Chunk 2 → Node C (primary) + Node A (replica)
...and so on
```

Total storage: 20 MB (2x for replication)

---

## ✨ Magic Moment

**Kill Laptop B:**
```bash
# On Laptop B terminal
Ctrl+C
```

**Result:**
- Video STILL plays
- Chunks served from replicas on Node C
- No data loss!

---

## 📞 Emergency Contacts

If something fails:

1. **Refresh browser** - Fixes 80% of issues
2. **Restart coordinator** - `Ctrl+C`, rerun script
3. **Check connectivity** - Run `check-connectivity.sh`
4. **Fallback** - Show screenshots/video recording

---

**You got this! 🎉**
