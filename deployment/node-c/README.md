# BAAN Storage Node C

## Overview
This is a deployment package for node-c of the BAAN Distributed Video Storage System.

## Prerequisites
- Node.js v18 or higher
- npm or yarn package manager

## Setup Instructions

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Configure Environment Variables:**
   Create a `.env` file with your Supabase credentials:
   ```bash
   SUPABASE_URL=your_supabase_project_url
   SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

3. **Start the Node:**
   ```bash
   npm start
   ```
   or
   ```bash
   npm run dev
   ```

## Default Configuration
- **Port**: 4003
- **Node ID**: node-c
- **Auto-registration**: Enabled (requires Supabase credentials)

## Features
- Automatic node registration with coordinator via Supabase
- Self-discovery capabilities
- Automatic environment variable loading from .env file
- Chunk storage and retrieval
- Health status reporting
- Zero-configuration deployment

## Directory Structure
```
node-c/
├── server.js          # Main application
├── package.json       # Dependencies and scripts
├── .env              # Environment configuration (create this)
└── data/             # Storage directory (created automatically)
```

## Integration with BAAN System
This node will automatically register with the BAAN coordinator and participate in the distributed storage network. The coordinator will discover this node and distribute video chunks accordingly.

## Troubleshooting
- Ensure Supabase credentials are correct
- Check that port 4003 is available
- Verify network connectivity to the coordinator