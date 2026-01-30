import { useState, useCallback, useEffect } from 'react';
import { Video, StorageNode, VideoChunk } from '@/types/baan';

const getStoredUrl = (key: string, defaultUrl: string) => localStorage.getItem(key) || defaultUrl;

const NODE_CONFIG: Record<string, string> = {
  'node-a': getStoredUrl('baan_node_a_url', 'http://localhost:4001'),
  'node-b': getStoredUrl('baan_node_b_url', 'http://localhost:4002'),
  'node-c': getStoredUrl('baan_node_c_url', 'http://localhost:4003'),
};

const COORDINATOR_URL = getStoredUrl('baan_coordinator_url', 'http://localhost:3001');

const initialNodes: StorageNode[] = [];

export function useBaanStore() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [nodes, setNodes] = useState<StorageNode[]>(initialNodes);
  const [activeVideo, setActiveVideo] = useState<Video | null>(null);
  const [loadingChunks, setLoadingChunks] = useState<Set<string>>(new Set());
  const [loadedChunks, setLoadedChunks] = useState<Set<string>>(new Set());

  // Fetch videos and nodes from coordinator on mount
  useEffect(() => {
    fetchVideos();
    fetchNodes();
  }, []);

  const fetchVideos = async () => {
    try {
      console.log("Fetching videos from:", `${COORDINATOR_URL}/videos`);
      const res = await fetch(`${COORDINATOR_URL}/videos`);
      const data = await res.json();
      console.log("Videos data received:", data);
      
      // Transform backend data to frontend Video type if needed
      // Backend returns { id, name, chunks: [{id, index, nodes: []}], ... }
      // Frontend expects chunks to have nodeId (primary)
      const formattedVideos: Video[] = data.map((v: any) => ({
        ...v,
        uploadedAt: new Date(v.uploadedAt),
        chunks: v.chunks.map((c: any) => ({
          id: c.id,
          index: c.index,
          size: c.size,
          nodeId: c.nodes[0], // Primary
          replicas: c.nodes.slice(1) // Backup
        }))
      }));
      
      console.log("Formatted videos:", formattedVideos);
      setVideos(formattedVideos);
    } catch (err) {
      console.error("Failed to fetch videos from Coordinator:", err);
    }
  };

  const fetchNodes = async () => {
    try {
      const res = await fetch(`${COORDINATOR_URL}/nodes`);
      const data = await res.json();
      
      // Transform backend node data to frontend StorageNode type
      const formattedNodes: StorageNode[] = data.map((node: any) => ({
        id: node.id,
        name: node.name || node.id,
        status: node.status,
        chunks: [], // Will be populated based on videos
        capacity: 100,
        used: node.usage || 0,
        url: node.url,
        ip: node.ip_address,
        port: node.port
      }));
      
      setNodes(formattedNodes);
    } catch (err) {
      console.error("Failed to fetch nodes from Coordinator:", err);
      // Fallback to initial nodes if fetch fails
      setNodes(initialNodes);
    }
  };

  const toggleNodeStatus = useCallback((nodeId: string) => {
    setNodes(prev => prev.map(node =>
      node.id === nodeId
        ? { ...node, status: node.status === 'online' ? 'offline' : 'online' }
        : node
    ));
  }, []);

  const refreshNodes = useCallback(async () => {
    try {
      const res = await fetch(`${COORDINATOR_URL}/refresh-nodes`);
      const data = await res.json();
      
      if (data.success) {
        // Transform backend node data to frontend StorageNode type
        const formattedNodes: StorageNode[] = data.nodes.map((node: any) => ({
          id: node.id,
          name: node.name || node.id,
          status: 'online', // Initially assume online
          chunks: [], // Will be populated based on videos
          capacity: 100,
          used: 0,
          url: node.url,
          ip: node.ip_address,
          port: node.port
        }));
        
        setNodes(formattedNodes);
        console.log('Nodes refreshed from Supabase');
      }
    } catch (err) {
      console.error("Failed to refresh nodes from Coordinator:", err);
    }
  }, []);

  const uploadVideo = useCallback(async (name: string, file?: File) => {
    const formData = new FormData();
    
    if (file) {
      // Use the provided file
      formData.append('video', file, file.name);
    } else {
      // Create a dummy video file for demo purpose
      const blob = new Blob([new Array(1024 * 1024 * 5).fill(0).map(() => Math.random() * 255).join('')], { type: 'video/mp4' });
      formData.append('video', blob, `${name}.mp4`);
    }
    
    formData.append('name', name);

    try {
      const res = await fetch(`${COORDINATOR_URL}/upload`, {
        method: 'POST',
        body: formData
      });
      const result = await res.json();
      if (result.success) {
        await fetchVideos(); // Refresh list
        return result.video;
      }
    } catch (e) {
      console.error("Upload failed", e);
      throw e; // Re-throw so UI can handle the error
    }
  }, []);

  const simulateChunkLoading = useCallback((video: Video) => {
    console.log('Starting chunk loading for video:', video.name);
    setLoadedChunks(new Set());
    setLoadingChunks(new Set());
    setActiveVideo(video);

    // Sort chunks by index to ensure proper order
    const sortedChunks = [...video.chunks].sort((a, b) => a.index - b.index);
    console.log('Sorted chunks:', sortedChunks);

    sortedChunks.forEach((chunk, index) => {
      // Logic: Find available node (Primary or Replica)
      const primaryNode = nodes.find(n => n.id === chunk.nodeId);
      // We assume first replica is the backup. Logic can be extended for N replicas.
      const replicaNodeId = chunk.replicas && chunk.replicas.length > 0 ? chunk.replicas[0] : null;
      const replicaNode = nodes.find(n => n.id === replicaNodeId);

      let targetNodeId = null;
      let isReplica = false;

      // Failover Logic
      if (primaryNode?.status === 'online') {
        targetNodeId = chunk.nodeId;
      } else if (replicaNode?.status === 'online') {
        targetNodeId = replicaNodeId;
        isReplica = true;
      }

      console.log(`Chunk ${chunk.id}: Primary=${chunk.nodeId}(${primaryNode?.status}), Replica=${replicaNodeId}(${replicaNode?.status})`);

      if (targetNodeId) {
        setLoadingChunks(prev => new Set([...prev, chunk.id]));

        const nodeUrl = NODE_CONFIG[targetNodeId];
        console.log(`Fetching chunk ${chunk.id} from ${targetNodeId} (${isReplica ? 'Replica' : 'Primary'}) at ${nodeUrl}...`);

        // Actually fetch the chunk with proper endpoint
        fetch(`${nodeUrl}/get_chunk/${chunk.id}`)
          .then(res => {
            console.log(`Chunk ${chunk.id} response status:`, res.status);
            if (res.ok) return res.blob();
            throw new Error(`HTTP ${res.status}`);
          })
          .then(blob => {
            console.log(`Chunk ${chunk.id} loaded, size:`, blob.size);
            // Store chunk blob for later reassembly
            const url = URL.createObjectURL(blob);
            (window as any).chunkBlobs = (window as any).chunkBlobs || {};
            (window as any).chunkBlobs[chunk.id] = url;
            
            setLoadingChunks(prev => {
              const next = new Set(prev);
              next.delete(chunk.id);
              return next;
            });
            setLoadedChunks(prev => new Set([...prev, chunk.id]));
          })
          .catch(err => {
            console.error(`Failed to load chunk ${chunk.id}`, err);
            setLoadingChunks(prev => {
              const next = new Set(prev);
              next.delete(chunk.id);
              return next;
            });
          });
      } else {
        console.warn(`Chunk ${chunk.id} unavailable! All nodes offline.`);
        // Still mark as loaded to prevent infinite loading
        setLoadedChunks(prev => new Set([...prev, chunk.id]));
      }
    });
  }, [nodes]);

  // Reassemble chunks and create playable video
  const reassembleVideo = useCallback((video: Video) => {
    if (!video) {
      console.log('No video provided to reassemble');
      return null;
    }
    
    const chunkBlobs = (window as any).chunkBlobs || {};
    const sortedChunks = [...video.chunks].sort((a, b) => a.index - b.index);
    
    console.log('Reassembling video:', video.name);
    console.log('Total chunks:', sortedChunks.length);
    console.log('Loaded chunks:', loadedChunks.size);
    console.log('Chunk blobs available:', Object.keys(chunkBlobs).length);
    
    // Check if all chunks are loaded
    const allLoaded = sortedChunks.every(chunk => loadedChunks.has(chunk.id));
    if (!allLoaded) {
      console.warn('Not all chunks loaded yet');
      return null;
    }
    
    // Get blob URLs in correct order
    const blobUrls = sortedChunks.map(chunk => chunkBlobs[chunk.id]).filter(Boolean);
    console.log('Blob URLs retrieved:', blobUrls.length);
    
    if (blobUrls.length !== sortedChunks.length) {
      console.error('Missing chunk blobs:', sortedChunks.length - blobUrls.length, 'missing');
      return null;
    }
    
    // Create a simple playable video from the chunks
    console.log('Creating playable video from chunks');
    
    // Create a blob from all chunk data
    const promises = blobUrls.map(url => 
      fetch(url).then(res => res.arrayBuffer())
    );
    
    Promise.all(promises)
      .then(buffers => {
        // Concatenate all buffers
        const totalLength = buffers.reduce((sum, buffer) => sum + buffer.byteLength, 0);
        const combinedArray = new Uint8Array(totalLength);
        let offset = 0;
        buffers.forEach(buffer => {
          combinedArray.set(new Uint8Array(buffer), offset);
          offset += buffer.byteLength;
        });
        
        // Create blob and URL
        const videoBlob = new Blob([combinedArray], { type: 'video/mp4' });
        const videoUrl = URL.createObjectURL(videoBlob);
        console.log('Created combined video blob, size:', videoBlob.size);
        
        // Store the URL globally so we can access it
        (window as any).finalVideoUrl = videoUrl;
        return videoUrl;
      })
      .catch(err => {
        console.error('Error combining chunks:', err);
      });
    
    // Return a placeholder that will be replaced
    return '#';
  }, [loadedChunks]);

  const getNodeChunks = useCallback((nodeId: string) => {
    return videos.flatMap(video =>
      video.chunks.filter(chunk => chunk.nodeId === nodeId || chunk.replicas?.includes(nodeId))
    );
  }, [videos]);

  const controlNode = useCallback(async (nodeId: string, action: 'up' | 'down') => {
    try {
      const response = await fetch(`${COORDINATOR_URL}/control-node/${nodeId}?action=${action}`);
      const result = await response.json();
      
      if (result.success) {
        console.log(result.message);
        // Refresh node status
        fetchVideos();
      } else {
        console.error('Failed to control node:', result.error);
      }
    } catch (error) {
      console.error('Error controlling node:', error);
    }
  }, []);

  return {
    videos,
    nodes,
    activeVideo,
    loadingChunks,
    loadedChunks,
    toggleNodeStatus,
    uploadVideo,
    fetchVideos,
    simulateChunkLoading,
    reassembleVideo,
    getNodeChunks,
    setActiveVideo,
    controlNode,
    refreshNodes,
  };
}
