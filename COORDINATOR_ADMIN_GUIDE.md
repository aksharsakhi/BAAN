# 🎯 Coordinator Admin Setup Guide

## 👤 You Are the Coordinator!

As the admin running **Laptop A**, you're the central hub of this distributed system.

---

## 📋 What You Need to Do

### 1. Keep Full Codebase
Your laptop has the complete BAAN system:
- ✅ Coordinator (manages everything)
- ✅ Node A (storage)
- ✅ Frontend (UI)

### 2. Prepare Deployment Packages
```bash
./create-deployment-packages.sh
```

This creates ZIP files in `deployment/` folder:
- `baan-node-b-deployment.zip` → Send to Friend B
- `baan-node-c-deployment.zip` → Send to Friend C

### 3. Send to Friends
Email/transfer the ZIP files with instructions:
> "Connect to my WiFi, unzip, run `npm install`, then run the start script"

### 4. Start Your Services
```bash
./start-laptop-a.sh
# Enter friends' IPs when prompted (they'll tell you after starting)
```

### 5. Watch Nodes Appear!
Open browser: `http://localhost:8080/admin` → **Nodes** tab

Within 10 seconds you should see:
```
✅ Storage Node A - ONLINE (your-ip:4001)
✅ Storage Node B - ONLINE (friend-b-ip:4002)
✅ Storage Node C - ONLINE (friend-c-ip:4003)
```

---

## 🔍 How Auto-Discovery Works

**You DON'T need to collect IPs beforehand!**

Here's what happens:

1. **Friend starts node** on their laptop
2. **Their node auto-detects** its own IP (e.g., 192.168.1.101)
3. **Their node binds** to `0.0.0.0:4002` (all network interfaces)
4. **Your coordinator pings** `http://their-ip:4002/status`
5. **Node responds** with its IP address
6. **Admin dashboard updates** automatically!

### The Magic Code:

In your coordinator (`backend/coordinator/server.js`):
```javascript
const STORAGE_NODES = [
  { id: 'node-b', url: process.env.NODE_B_URL || 'http://localhost:4002' }
];

// When you ping /status, node returns its actual IP
GET http://192.168.1.101:4002/status
// Response: {"ip": "192.168.1.101", "port": 4002}
```

The node tells YOU its IP - no manual configuration! ✨

---

## 🌐 Network Requirement

**CRITICAL:** All laptops must be on the **same WiFi network**

Example IPs:
- You (Laptop A): `192.168.1.100`
- Friend B: `192.168.1.101`
- Friend C: `192.168.1.102`

First 3 numbers must match (`192.168.1.x`) = same network ✅

---

## 📊 What You'll See in Admin Dashboard

### Before Friends Connect:
```
✅ Node A - ONLINE (192.168.1.100:4001)
❌ Node B - OFFLINE
❌ Node C - OFFLINE
```

### After Friends Connect:
```
✅ Node A - ONLINE (192.168.1.100:4001)
✅ Node B - ONLINE (192.168.1.101:4002) ← Friend's laptop!
✅ Node C - ONLINE (192.168.1.102:4003) ← Friend's laptop!
```

The IPs appear **automatically** - you don't enter them!

---

## 🎬 Demo Flow (For Presentation)

### Scene 1: Show Setup
Point to 3 laptops:
> "Each laptop is running a storage node. I'm the coordinator on Laptop A."

### Scene 2: Upload Video
Upload in Admin Dashboard:
> "Watch how chunks distribute across all 3 laptops..."

Show terminal logs:
```
[COORDINATOR] Chunk #1 → primary=node-b (192.168.1.101), replica=node-c (192.168.1.102)
```

### Scene 3: Prove Distribution
Ask friends to run on their terminals:
```bash
# Friend B:
ls backend/data/node-b/

# Friend C:
ls backend/data/node-c/
```

Different files on each = **REAL distribution!**

### Scene 4: Failover Demo
Tell Friend B: "Kill your node!"
```
[Friend B presses Ctrl+C]
```

Back in your browser, show:
```
✅ Node A - ONLINE
❌ Node B - OFFLINE ← Just died!
✅ Node C - ONLINE
```

Play video - **still works!** (replicas on Node C save the day!)

---

## 🔧 Troubleshooting

### Node Not Appearing?

**Check:**
1. ✅ Same WiFi network? (ping to test)
2. ✅ Friend ran `npm install`?
3. ✅ No errors in friend's terminal?
4. ✅ Firewall allows connections?

**Debug command:**
```bash
# From your laptop, test connection to friend's node:
curl http://their-ip:4002/status

# Should return JSON with status:"online"
```

### Still Not Working?

Ask friend to:
1. Check terminal for errors
2. Run `lsof -i :4002` (should show node process)
3. Restart: `Ctrl+C`, then rerun start script

---

## 📞 What to Tell Friends

### Message Template:

> "Hey! Here's your BAAN node setup:
> 
> 1. **Before we start:** Connect your laptop to this WiFi network: [Your-WiFi-Name]
> 
> 2. **Unzip** the file I sent you
> 
> 3. **Open terminal** in the unzipped folder
> 
> 4. **Run:** `npm install` (takes ~1 minute)
> 
> 5. **Run:** `./start-laptop-b.sh`
> 
> 6. **Done!** I'll see your node appear on my screen in ~10 seconds
> 
> If anything fails, message me the error!"

---

## ✨ Key Points

✅ **No IP collection needed** - Nodes auto-report their IPs  
✅ **No manual config** - Scripts handle everything  
✅ **Auto-discovery** - Coordinator finds nodes via HTTP  
✅ **Same WiFi only** - Must be on same network  
✅ **Real distribution** - Chunks physically on different machines  

---

## 🎉 Success Checklist

Before your demo, verify:

- [ ] All 3 laptops on same WiFi
- [ ] Deployment packages created and sent
- [ ] Friends installed and started nodes
- [ ] Admin Dashboard shows all 3 nodes ONLINE
- [ ] Video uploads successfully
- [ ] Video plays successfully
- [ ] Failover works (kill one node, video still plays)

---

**You're ready to demonstrate a real distributed system! 🚀**
