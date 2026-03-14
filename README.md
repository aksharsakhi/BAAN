# BAAN: Distributed Video Streaming Platform
**Inspired by Amazon DynamoDB | Final Project - Distributed Systems**

---

## 🏗️ Project Overview

BAAN is a fully functional, highly fault-tolerant distributed video streaming platform designed to demonstrate the core principles of the **Amazon DynamoDB** architecture. 

Unlike traditional centralized storage, BAAN shatters high-definition videos into granular chunks and distributes them across a **Consistent Hash Ring** of independent storage nodes. This ensures that the system survives hardware failures and continues streaming without interruption.

### 🌟 Key Distributed Features
*   **Consistent Hashing**: A 360° virtual ring allows nodes to join and leave with minimal data movement.
*   **Leaderless Replication (N=2)**: Every video chunk is automatically replicated across primary and replica nodes for high durability.
*   **Smart Client Failover**: The custom streaming engine detects node outages in real-time and instantly reroutes requests to healthy replicas.
*   **Decentralized Architecture**: A "shared-nothing" design where storage nodes operate independently.

---

## 🚀 Quick Start (Single Machine)

### 1. Prerequisites
*   **Node.js** (v18+)
*   **npm**

### 2. Setup
```bash
npm install
./start_backend.sh
```
This script launches the **Coordinator** (Port 3001) and **3 Storage Nodes** (Ports 4001, 4002, 4003).

### 3. Launch Applications
*   **Admin Dashboard** (Port 8080): `npm run dev`
    *   *Upload videos and manage node health (Toggle Online/Offline).*
*   **User Watch App** (Port 3002): `npm run user`
    *   *The separate, user-facing streaming portal.*

---

## 🧪 The "Dynamo" Demo Workflow

1.  **Ingestion**: Open the **Admin Dashboard** and upload an `.mp4` file. Watch the system logs split the file into chunks and assign them to the Hash Ring.
2.  **Streaming**: Open the **User Watch App** and play the video.
3.  **Failover Challenge**: 
    *   While the video is playing, go back to the Admin Panel and **Kill Node A** (or set it to Offline).
    *   Notice the **User App continues playing** seamlessly. The "Smart Client" logs will show it instantly fetching the missing chunks from Node B (the replica).

---

## 📂 System Architecture

| Component | Responsibility | Port |
| :--- | :--- | :--- |
| **Coordinator** | Consistent Hashing logic & Metadata Catalog | 3001 |
| **Storage Node A,B,C** | Physical binary chunk storage & retrieval | 4001, 4002, 4003 |
| **Admin Panel** | System orchestration & health monitoring | 8080 |
| **User App** | Parallel chunk buffering & Auto-failover engine | 3002 |

---

## 📖 Deep Dive
For a comprehensive architectural breakdown, including the CAP theorem analysis and detailed algorithm descriptions, refer to:
👉 **[PROJECT_REPORT_FINAL.md](./PROJECT_REPORT_FINAL.md)**

---
*Created for the Distributed Systems Course Final Project - 2026*
