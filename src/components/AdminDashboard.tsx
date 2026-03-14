import { useState, useCallback } from 'react';
import { Upload, Video, Server, HardDrive, RotateCcw, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NodeStatusBadge } from './NodeStatusBadge';
import { Video as VideoType, StorageNode } from '@/types/baan';
import { Switch } from '@/components/ui/switch';

interface AdminDashboardProps {
  videos: VideoType[];
  nodes: StorageNode[];
  onUpload: (name: string, file?: File) => void;
  onToggleNode: (nodeId: string) => void;
  onControlNode: (nodeId: string, action: 'up' | 'down') => void;
  onRefreshNodes: () => Promise<void> | void;
}

export function AdminDashboard({ videos, nodes, onUpload, onToggleNode, onControlNode, onRefreshNodes }: AdminDashboardProps) {
  const [newVideoName, setNewVideoName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [nodeControls, setNodeControls] = useState<Record<string, boolean>>({
    'node-a': true,
    'node-b': true,
    'node-c': true,
  });
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefreshNodes = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await onRefreshNodes();
    } finally {
      // Min 600ms so the spin is visible
      setTimeout(() => setIsRefreshing(false), 600);
    }
  }, [onRefreshNodes]);

  const handleUpload = async () => {
    if (!newVideoName.trim()) {
      alert("Please enter a video name.");
      return;
    }
    if (!selectedFile) {
      alert("Please select a real video file to upload. Generating an empty 'dummy' file will not allow it to play correctly in the watch app.");
      return;
    }

    setUploadProgress(0);
    // Keep interval ID in a closure variable so we can always clear it
    let progressInterval: ReturnType<typeof setInterval> | null = setInterval(() => {
      setUploadProgress(prev => {
        if (prev === null || prev >= 90) return prev; // stop at 90, let success jump to 100
        return prev + 8;
      });
    }, 250);

    try {
      await onUpload(newVideoName.trim(), selectedFile || undefined);

      // Success — jump to 100% briefly then clear
      clearInterval(progressInterval);
      progressInterval = null;
      setUploadProgress(100);

      setTimeout(() => {
        setUploadProgress(null);
        setNewVideoName('');
        setSelectedFile(null);
        const fileInput = document.getElementById('video-upload-input') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
      }, 600); // show 100% for 600ms so user sees success

    } catch (error) {
      console.error('Upload failed:', error);
      if (progressInterval) { clearInterval(progressInterval); progressInterval = null; }
      setUploadProgress(null);
      alert('Upload failed. Please ensure the backend is running.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Admin Dashboard</h2>
          <p className="text-muted-foreground">Manage videos and storage nodes</p>
        </div>
        <Button
          onClick={handleRefreshNodes}
          variant="outline"
          disabled={isRefreshing}
          className="flex items-center gap-2"
        >
          <RotateCcw className={`h-4 w-4 transition-transform duration-500 ${isRefreshing ? 'animate-spin' : ''}`} />
          {isRefreshing ? 'Refreshing...' : 'Refresh Nodes'}
        </Button>
      </div>

      {/* Upload Section */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Upload className="h-4 w-4 text-primary" />
            Upload Video
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3">
            <div className="flex gap-3 w-full">
              <Input
                placeholder="Enter video name..."
                value={newVideoName}
                onChange={(e) => setNewVideoName(e.target.value)}
                className="flex-1 bg-muted/50"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => document.getElementById('video-upload-input')?.click()}
              >
                Select File
              </Button>
              <input
                type="file"
                accept="video/*"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="hidden"
                id="video-upload-input"
              />
              <Button
                onClick={handleUpload}
                disabled={!newVideoName.trim() || uploadProgress !== null}
              >
                {uploadProgress !== null ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Upload
                  </>
                )}
              </Button>
            </div>
            {selectedFile && (
              <div className="mt-2 text-sm text-muted-foreground">
                Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
              </div>
            )}
            {uploadProgress !== null && (
              <div className="mt-2 space-y-1">
                <div className="flex justify-between text-xs">
                  <span>Uploading...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-2 font-mono">
            Video will be chunked and distributed across nodes automatically
          </p>
        </CardContent>
      </Card>

      {/* Node Status */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Server className="h-4 w-4 text-primary" />
            Node Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            {nodes.map((node) => (
              <div
                key={node.id}
                className="bg-muted/30 rounded-lg p-4 border border-border"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono font-semibold">{node.name}</span>
                  <NodeStatusBadge status={node.status} />
                </div>
                <div className="space-y-3">
                  {/* Actual Server Status */}
                  <div className="flex items-center justify-between pb-2 border-b">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">Server Status</span>
                      <NodeStatusBadge status={node.status} />
                    </div>
                    <span className="text-xs font-mono">
                      {node.status === 'online' ? '✓ Running' : '✗ Offline'}
                    </span>
                  </div>

                  {/* Admin Control */}
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Admin Enabled</span>
                    <Switch
                      checked={nodeControls[node.id]}
                      onCheckedChange={(checked) => {
                        setNodeControls(prev => ({ ...prev, [node.id]: checked }));
                        onControlNode(node.id, checked ? 'up' : 'down');
                      }}
                    />
                  </div>

                  {/* Service Status */}
                  <div className="flex items-center justify-between pt-2 border-t">
                    <span className="text-xs text-muted-foreground">Service Status</span>
                    <span className={`text-xs font-mono ${nodeControls[node.id] && node.status === 'online' ? 'text-green-500' : 'text-red-500'}`}>
                      {nodeControls[node.id] && node.status === 'online' ? '✓ Active' : '✗ Inactive'}
                    </span>
                  </div>

                  {/* Node Details */}
                  <div className="pt-2 border-t space-y-1">
                    <div className="text-xs text-muted-foreground font-medium">Node Details</div>
                    <div className="text-[10px] font-mono space-y-1">
                      <div>ID: {node.id}</div>
                      <div>Name: {node.name}</div>
                      {node.url && <div>URL: {node.url}</div>}
                      {node.ip && <div>IP: {node.ip}</div>}
                      {node.port && <div>Port: {node.port}</div>}
                      <div>Usage: {node.used} MB</div>
                      <div>Capacity: {node.capacity} MB</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Video List with Chunk Distribution */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Video className="h-4 w-4 text-primary" />
            Video List & Chunk Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {videos.map((video) => (
              <div
                key={video.id}
                className="bg-muted/30 rounded-lg p-4 border border-border"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="font-semibold">{video.name}</h4>
                    <p className="text-xs text-muted-foreground font-mono">
                      {video.chunks.length} chunks • {Math.floor(video.duration / 60)}:{(video.duration % 60).toString().padStart(2, '0')}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {video.uploadedAt.toLocaleDateString()}
                  </span>
                </div>

                {/* Chunk Distribution Matrix */}
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground font-mono mb-2">Chunk → Node Mapping (Primary + Replica):</p>
                  <div className="space-y-1.5">
                    {video.chunks.map((chunk) => {
                      const nodeColors: Record<string, string> = {
                        'node-a': 'bg-green-500/20 text-green-600 border-green-500/30',
                        'node-b': 'bg-blue-500/20 text-blue-600 border-blue-500/30',
                        'node-c': 'bg-purple-500/20 text-purple-600 border-purple-500/30',
                      };
                      const allNodes = [chunk.nodeId, ...(chunk.replicas || [])];
                      return (
                        <div key={chunk.id} className="flex items-center gap-2 text-[11px] font-mono">
                          <span className="text-muted-foreground w-16 shrink-0">Chunk {chunk.index + 1}:</span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {allNodes.map((nodeId, ni) => (
                              <span
                                key={nodeId}
                                className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${nodeColors[nodeId] || 'bg-muted'}`}
                              >
                                {ni === 0 ? '★ ' : '⬡ '}
                                {nodeId.split('-')[1].toUpperCase()}
                                {ni === 0 ? ' (primary)' : ' (replica)'}
                              </span>
                            ))}
                          </div>
                          <span className="text-muted-foreground text-[10px]">
                            {((chunk.size || 0) / 1024).toFixed(0)} KB
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-muted-foreground font-mono pt-1 border-t">
                    ★ = Primary node &nbsp;|&nbsp; ⬡ = Replica node &nbsp;|&nbsp; N=2 replication factor
                  </p>
                </div>

              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
