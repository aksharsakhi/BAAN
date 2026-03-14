# 🎬 BAAN Multi-Laptop Demo Script

## Pre-Demo Setup (5 minutes before)

### 1. Position Laptops
```
[Laptop A]    [Laptop B]    [Laptop C]
 Coordinator   Storage Node  Storage Node
 + Frontend    Only          Only
```

### 2. Start Services

**On Laptop A:**
```bash
./start-laptop-a.sh
# Enter IPs when prompted:
# Laptop B: 192.168.1.101
# Laptop C: 192.168.1.102
```

**On Laptop B:**
```bash
node backend/storage-node/server.js 4002 node-b
```

**On Laptop C:**
```bash
node backend/storage-node/server.js 4003 node-c
```

### 3. Verify All Green
Open `http://localhost:8080/admin` → Nodes tab
- ✅ All 3 nodes show ONLINE
- ✅ Different IP addresses visible

---

## 🎯 Demo Part 1: Introduction (2 minutes)

### What You Say:
> "Today I'll demonstrate a **distributed video storage system** running on these three physically separate laptops."
> 
> "This is the same architecture used by Amazon S3 and DynamoDB, but scaled down for demonstration."

### Show on Screen:
1. Open Admin Dashboard on projector
2. Point to Nodes section
3. Highlight the 3 different IP addresses

### Key Point:
> "Each 'Node' you see here is actually one of these laptops. They're all on the same WiFi network, communicating over HTTP."

---

## 🎯 Demo Part 2: Upload Video (3 minutes)

### What You Say:
> "When I upload this video, the coordinator will split it into chunks and distribute them across all three laptops using **consistent hashing**."

### Actions:
1. Go to Upload section
2. Select a 2-5 MB video file
3. Click "Upload"

### Show Terminal Logs:
Switch to Laptop A terminal showing:
```
[COORDINATOR] UPLOAD STARTED: "demo.mp4"
[COORDINATOR] File size: 3.2 MB → splitting into 4 chunk(s)
[COORDINATOR] Chunk #1 → primary=node-b, replica=node-c
[NODE-B] STORED chunk #1 (primary)
[NODE-C] STORED chunk #1 (replica)
```

### What You Say:
> "See how each chunk is sent to TWO different laptops? That's **replication** for fault tolerance."
>
> "Right now, actual files are being written to the hard drives of these physical machines."

---

## 🎯 Demo Part 3: Show Physical Distribution (2 minutes)

### Actions:
Open terminals on each laptop:

**Laptop B:**
```bash
ls -lh backend/data/node-b/
```

**Laptop C:**
```bash
ls -lh backend/data/node-c/
```

### What You Say:
> "Look at Laptop B - it has chunks 2, 5, and 8"
>
> "Laptop C has chunks 1, 4, and 7"
>
> "These are REAL files on REAL hard drives, not simulated!"

### Switch to Browser:
Show chunk distribution matrix in Admin Dashboard

### What You Say:
> "The color coding shows which laptop stores which chunk"
>
> "Green = Node A, Blue = Node B, Purple = Node C"

---

## 🎯 Demo Part 4: Playback (2 minutes)

### Actions:
1. Go to Browse Dashboard
2. Click "Play" on the uploaded video
3. Show loading animation

### What You Say:
> "Now when we play the video, the client fetches chunks from all three laptops in parallel"
>
> "Watch the progress indicators - each chunk comes from a different physical machine"

### Show Network Tab:
Open browser DevTools → Network tab
Show multiple parallel requests to:
- `http://192.168.1.100:4001/get_chunk/...`
- `http://192.168.1.101:4002/get_chunk/...`
- `http://192.168.1.102:4003/get_chunk/...`

### What You Say:
> "See these parallel HTTP requests? Each goes to a different laptop's IP address"

---

## 🎯 Demo Part 5: Fault Tolerance! ⭐ (3 minutes)

### Build Up:
> "Now for the magic moment - what happens if one laptop fails?"

### Actions:
1. Walk over to Laptop B
2. Show it's storing chunks: `ls backend/data/node-b/`
3. **Kill the process**: `Ctrl+C` on Node B terminal
4. Return to Laptop A

### Show on Screen:
Browser should automatically show Node B as OFFLINE
(Or refresh the Nodes page)

### What You Say:
> "Laptop B is now completely offline. But watch what happens..."

### Play the Same Video Again:
1. Go to Browse Dashboard
2. Click Play on any video
3. Video plays normally!

### Show Chunk Info Panel:
Click "Show Chunk Info" to reveal:
```
★ node-b  ✗ offline  (primary)
⬡ node-c  ● online   (replica) ← serving
```

### What You Say:
> "The system automatically detected that Node B was offline"
>
> "It fetched chunks from the REPLICA on Node C instead"
>
> "No data loss, no interruption - this is **high availability**!"

---

## 🎯 Demo Part 6: Recovery (2 minutes)

### Actions:
Restart Node B on Laptop B:
```bash
node backend/storage-node/server.js 4002 node-b
```

### Show on Screen:
Refresh Nodes page - Node B back ONLINE

### What You Say:
> "When we bring Laptop B back online, it automatically rejoins the cluster"
>
> "The replicas ensure we never lost any data during the outage"

---

## 🎯 Demo Part 7: Scale Up (Optional, 2 minutes)

### What You Say:
> "Want to add more storage capacity? Just add another laptop!"

### If You Have 4th Laptop:
Start Node D:
```bash
node backend/storage-node/server.js 4004 node-d
```

Show it automatically appears in Admin Dashboard

### What You Say:
> "The system scales horizontally - more laptops = more storage capacity"

---

## 📝 Key Phrases to Use

✅ **"Physical distribution"** - Emphasize chunks are on different machines  
✅ **"Consistent hashing"** - Mathematical placement algorithm  
✅ **"N=2 replication"** - Every chunk exists in 2 places  
✅ **"Automatic failover"** - No manual intervention needed  
✅ **"High availability"** - System survives failures  
✅ **"Horizontal scaling"** - Add more nodes easily  

---

## 🎤 Audience Engagement Questions

Ask the audience:
1. *"Where do you think chunk #3 is stored right now?"*
2. *"What would happen if I unplugged Laptop C's power?"*
3. *"How many laptop failures can this system survive?"* (Answer: 1 with N=2)

---

## ⏱️ Timing Breakdown

| Part | Duration | Key Moment |
|------|----------|------------|
| 1. Intro | 2 min | Show 3 IPs |
| 2. Upload | 3 min | Watch logs |
| 3. Distribution | 2 min | Show `ls` commands |
| 4. Playback | 2 min | Network tab |
| 5. Failover | 3 min | Kill Node B ⭐ |
| 6. Recovery | 2 min | Bring back |
| **Total** | **14 min** | Leave 6 min Q&A |

---

## 🚨 Common Issues & Fixes

**Issue:** Node shows offline  
**Fix:** Check firewall, restart node process

**Issue:** Video won't play  
**Fix:** Refresh browser, check console logs

**Issue:** Chunks not loading  
**Fix:** Verify all laptops on same WiFi

**Backup Plan:** Have screenshots ready in case of network issues

---

## 🎉 Closing Statement

> "You've just seen a distributed system running on 3 laptops"
>
> "The same principles apply at cloud scale with thousands of nodes"
>
> "Questions?"

---

**Good luck with your demo! 🚀**
