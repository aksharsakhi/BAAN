const fs = require('fs');
const path = require('path');

// Read existing chunks from node-a storage
const nodeAPath = '/Users/aksharsakhi/Documents/Files/VScode/APPS/BAAN/backend/data/node-a';
const files = fs.readdirSync(nodeAPath);

// Group chunks by video ID
const videoChunks = {};
files.forEach(file => {
  if (file.endsWith('.chunk')) {
    const parts = file.split('-chunk-');
    const videoId = parts[0];
    const chunkIndex = parseInt(parts[1]);
    
    if (!videoChunks[videoId]) {
      videoChunks[videoId] = [];
    }
    videoChunks[videoId].push({
      id: `${videoId}-chunk-${chunkIndex}`,
      index: chunkIndex,
      size: fs.statSync(path.join(nodeAPath, file)).size,
      nodes: ['node-a']
    });
  }
});

// Create video metadata
const videos = Object.keys(videoChunks).map(videoId => {
  const chunks = videoChunks[videoId].sort((a, b) => a.index - b.index);
  const totalSize = chunks.reduce((sum, chunk) => sum + chunk.size, 0);
  
  // Estimate duration based on size (rough approximation)
  const duration = Math.max(10, Math.floor(totalSize / 100000)); // seconds
  
  return {
    id: videoId,
    name: `Restored Video ${videoId.substring(0, 8)}`,
    duration: duration,
    uploadedAt: new Date().toISOString(),
    chunks: chunks
  };
});

console.log('Restored videos:', JSON.stringify(videos, null, 2));

// Save to a file that coordinator can read
fs.writeFileSync('/Users/aksharsakhi/Documents/Files/VScode/APPS/BAAN/restored_videos.json', JSON.stringify(videos, null, 2));
console.log('Videos saved to restored_videos.json');