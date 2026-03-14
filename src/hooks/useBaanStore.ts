import { useState, useCallback, useEffect } from 'react';
import { Video, StorageNode } from '@/types/baan';

// Read URLs from localStorage (so users can configure via UI) or fall back to defaults
const getUrl = (key: string, def: string) => localStorage.getItem(key) || def;

const COORDINATOR_URL = getUrl('baan_coordinator_url', 'http://localhost:3001');

const NODE_URLS: Record<string, string> = {
  'node-a': getUrl('baan_node_a_url', 'http://localhost:4001'),
  'node-b': getUrl('baan_node_b_url', 'http://localhost:4002'),
  'node-c': getUrl('baan_node_c_url', 'http://localhost:4003'),
};

export function useBaanStore() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [nodes, setNodes] = useState<StorageNode[]>([]);
  const [activeVideo, setActiveVideo] = useState<Video | null>(null);
  const [loadingChunks, setLoadingChunks] = useState<Set<string>>(new Set());
  const [loadedChunks, setLoadedChunks] = useState<Set<string>>(new Set());
  const [isUploading, setIsUploading] = useState(false);

  // ─── Fetch videos from coordinator ───────────────────────
  const fetchVideos = useCallback(async () => {
    try {
      const res = await fetch(`${COORDINATOR_URL}/videos`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: any[] = await res.json();

      const formatted: Video[] = data.map((v) => ({
        id: v.id,
        name: v.name,
        duration: v.duration,
        uploadedAt: new Date(v.uploadedAt),
        chunks: v.chunks.map((c: any) => ({
          id: c.id,
          index: c.index,
          size: c.size,
          nodeId: c.nodes[0],       // primary node
          replicas: c.nodes.slice(1), // replica nodes
        })),
      }));

      setVideos(formatted);
    } catch (err) {
      console.error('[Store] Failed to fetch videos:', err);
    }
  }, []);

  // ─── Fetch node statuses from coordinator ────────────────
  const fetchNodes = useCallback(async () => {
    try {
      const res = await fetch(`${COORDINATOR_URL}/nodes`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: any[] = await res.json();

      const formatted: StorageNode[] = data.map((n) => ({
        id: n.id,
        name: n.name,
        status: n.status as 'online' | 'offline',
        chunks: [],
        capacity: n.capacity || 100,
        used: n.usage || 0,
        url: n.url,
      }));

      setNodes(formatted);
    } catch (err) {
      console.error('[Store] Failed to fetch nodes:', err);
    }
  }, []);

  // ─── Load on mount ────────────────────────────────────────
  useEffect(() => {
    fetchVideos();
    fetchNodes();
    // Refresh node status every 10 seconds
    const interval = setInterval(fetchNodes, 10000);
    return () => clearInterval(interval);
  }, [fetchVideos, fetchNodes]);

  // ─── Refresh nodes (manual) ──────────────────────────────
  const refreshNodes = useCallback(async () => {
    await Promise.all([fetchNodes(), fetchVideos()]);
  }, [fetchNodes, fetchVideos]);

  // ─── Toggle node status locally (for demo only) ──────────
  const toggleNodeStatus = useCallback((nodeId: string) => {
    setNodes((prev) =>
      prev.map((n) =>
        n.id === nodeId
          ? { ...n, status: n.status === 'online' ? 'offline' : 'online' }
          : n
      )
    );
  }, []);

  // ─── controlNode — hits coordinator so state persists across refreshes ──
  const controlNode = useCallback(async (nodeId: string, action: 'up' | 'down') => {
    try {
      await fetch(`${COORDINATOR_URL}/control-node/${nodeId}?action=${action}`, { method: 'POST' });
    } catch (err) {
      console.error('[Store] controlNode failed:', err);
    }
    // Optimistically update local state immediately
    setNodes((prev) =>
      prev.map((n) =>
        n.id === nodeId ? { ...n, status: action === 'up' ? 'online' : 'offline' } : n
      )
    );
  }, []);

  // ─── Upload video ─────────────────────────────────────────
  const uploadVideo = useCallback(async (name: string, file?: File) => {
    setIsUploading(true);
    try {
      const formData = new FormData();
      if (file) {
        formData.append('video', file, file.name);
      } else {
        // Dummy 5MB blob for demo
        const blob = new Blob([new Uint8Array(5 * 1024 * 1024)], { type: 'video/mp4' });
        formData.append('video', blob, `${name}.mp4`);
      }
      formData.append('name', name);

      const res = await fetch(`${COORDINATOR_URL}/upload`, { method: 'POST', body: formData });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      const result = await res.json();
      if (result.success) {
        await fetchVideos();
        await fetchNodes();
        return result.video;
      }
      throw new Error('Upload failed');
    } finally {
      setIsUploading(false);
    }
  }, [fetchVideos, fetchNodes]);

  // ─── Simulate chunk loading (with real HTTP fetches) ─────
  const simulateChunkLoading = useCallback((video: Video) => {
    // Clear previous state
    setLoadedChunks(new Set());
    setLoadingChunks(new Set());
    setActiveVideo(video);

    // Clear any cached blob URLs
    (window as any).chunkBlobs = {};

    const sortedChunks = [...video.chunks].sort((a, b) => a.index - b.index);

    sortedChunks.forEach((chunk, idx) => {
      const primaryNode = nodes.find((n) => n.id === chunk.nodeId);
      const replicaNodeId = chunk.replicas?.[0] ?? null;
      const replicaNode = nodes.find((n) => n.id === replicaNodeId);

      let targetNodeId: string | null = null;
      let isReplica = false;

      if (primaryNode?.status === 'online') {
        targetNodeId = chunk.nodeId;
      } else if (replicaNode?.status === 'online') {
        targetNodeId = replicaNodeId;
        isReplica = true;
        console.warn(`[Failover] Chunk ${chunk.index}: primary ${chunk.nodeId} OFFLINE → using replica ${replicaNodeId}`);
      } else {
        console.error(`[CRITICAL] Chunk ${chunk.index}: ALL nodes offline. Cannot fetch.`);
        return; // skip — chunk stays unloaded
      }

      const nodeUrl = NODE_URLS[targetNodeId!];
      const delay = idx * 400; // stagger requests for visual effect

      // Mark as loading
      setLoadingChunks((prev) => new Set([...prev, chunk.id]));

      setTimeout(async () => {
        try {
          console.log(`[Fetch] Chunk ${chunk.index} from ${targetNodeId} (${isReplica ? 'replica' : 'primary'})`);
          const res = await fetch(`${nodeUrl}/get_chunk/${chunk.id}`);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const blob = await res.blob();

          // Report success to coordinator log
          fetch(`${COORDINATOR_URL}/log-fetch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chunkId: chunk.id,
              chunkIndex: chunk.index,
              nodeId: targetNodeId,
              videoName: video.name,
              isReplica,
              success: true,
            }),
          }).catch(() => { });

          // Cache blob URL for reassembly
          const blobUrl = URL.createObjectURL(blob);
          (window as any).chunkBlobs = (window as any).chunkBlobs || {};
          (window as any).chunkBlobs[chunk.id] = blobUrl;

          setLoadingChunks((prev) => { const s = new Set(prev); s.delete(chunk.id); return s; });
          setLoadedChunks((prev) => new Set([...prev, chunk.id]));
        } catch (err: any) {
          console.error(`[Fetch] Chunk ${chunk.id} failed:`, err);

          // Report failure to coordinator log
          fetch(`${COORDINATOR_URL}/log-fetch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chunkId: chunk.id,
              chunkIndex: chunk.index,
              nodeId: targetNodeId,
              videoName: video.name,
              isReplica,
              success: false,
              error: err?.message || 'fetch failed',
            }),
          }).catch(() => { });

          setLoadingChunks((prev) => { const s = new Set(prev); s.delete(chunk.id); return s; });
        }
      }, delay);

    });
  }, [nodes]);

  // ─── Reassemble chunks into a playable blob URL ──────────
  const reassembleVideo = useCallback((video: Video): string | null => {
    const chunkBlobs: Record<string, string> = (window as any).chunkBlobs || {};
    const sorted = [...video.chunks].sort((a, b) => a.index - b.index);

    const allLoaded = sorted.every((c) => loadedChunks.has(c.id));
    if (!allLoaded) return null;

    const blobUrls = sorted.map((c) => chunkBlobs[c.id]).filter(Boolean);
    if (blobUrls.length !== sorted.length) return null;

    // Async: fetch all blob URLs → concat → create object URL → set on window
    Promise.all(blobUrls.map((url) => fetch(url).then((r) => r.arrayBuffer())))
      .then((buffers) => {
        const total = buffers.reduce((s, b) => s + b.byteLength, 0);
        const combined = new Uint8Array(total);
        let offset = 0;
        for (const buf of buffers) {
          combined.set(new Uint8Array(buf), offset);
          offset += buf.byteLength;
        }
        const videoBlob = new Blob([combined], { type: 'video/mp4' });
        (window as any).finalVideoUrl = URL.createObjectURL(videoBlob);
        console.log('[Reassemble] Video ready, size:', videoBlob.size);
      })
      .catch((err) => console.error('[Reassemble] Failed:', err));

    return '#'; // signal to component to poll window.finalVideoUrl
  }, [loadedChunks]);

  return {
    videos,
    nodes,
    activeVideo,
    loadingChunks,
    loadedChunks,
    isUploading,
    toggleNodeStatus,
    controlNode,
    uploadVideo,
    fetchVideos,
    refreshNodes,
    simulateChunkLoading,
    reassembleVideo,
    setActiveVideo,
  };
}
