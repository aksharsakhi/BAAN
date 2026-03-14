# 🚀 BAAN Node Setup Guide (For Friends)

## 📦 What You Received

A ZIP file containing everything needed to run a BAAN storage node on your laptop.

---

## ⚡ Quick Setup (2 Minutes)

### Step 1: Unzip
```bash
unzip baan-node-b.zip
cd backend
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Start Node
```bash
./start-laptop-b.sh   # For Laptop B
# OR
./start-laptop-c.sh   # For Laptop C
```

**That's it!** No IP configuration needed! ✅

---

## 🔍 What Happens Next

1. **Node Starts** on your laptop (port 4002 or 4003)
2. **Auto-detects** your laptop's network IP
3. **Coordinator discovers** your node automatically
4. **Appears in Admin Dashboard** within 10 seconds

---

## ✅ Verify It's Working

### Test Locally:
```bash
curl http://localhost:4002/status
# Should return: {"status":"online","nodeId":"node-b",...}
```

### Check with Coordinator:
The person running Laptop A should see your node appear in their browser at:
```
http://localhost:8080/admin → Nodes tab
```

---

## 🎯 What Your Node Does

- **Receives chunks** from coordinator (Laptop A)
- **Stores files** physically on your hard drive
- **Serves chunks** to users during playback
- **Reports status** every 10 seconds

---

## 🔧 Troubleshooting

### "Port already in use"
```bash
# Kill old process
lsof -ti:4002 | xargs kill -9
# Restart
./start-laptop-b.sh
```

### "Cannot find module"
```bash
# Reinstall dependencies
npm install
```

### "Firewall blocking"
**macOS:** Allow incoming connections when prompted  
**Windows:** Run as administrator once

---

## 🛑 To Stop

Press `Ctrl+C` in the terminal where the node is running.

---

## 📞 Need Help?

Contact the coordinator admin (person with Laptop A).

They should see your node ONLINE in the Admin Dashboard if:
- ✅ You're on the same WiFi network
- ✅ Node is running without errors
- ✅ Firewall allows connections

---

**You're now part of a distributed system! 🎉**
