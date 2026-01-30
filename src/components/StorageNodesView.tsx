import { HardDrive, Database } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { NodeStatusBadge } from './NodeStatusBadge';
import { ChunkBadge } from './ChunkBadge';
import { StorageNode, Video } from '@/types/baan';

interface StorageNodesViewProps {
  nodes: StorageNode[];
  videos: Video[];
}

export function StorageNodesView({ nodes, videos }: StorageNodesViewProps) {
  const getNodeChunks = (nodeId: string) => {
    return videos.flatMap(video =>
      video.chunks
        .filter(chunk => chunk.nodeId === nodeId)
        .map(chunk => ({ ...chunk, videoName: video.name }))
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Storage Nodes</h2>
        <p className="text-muted-foreground">Visual proof of distributed storage</p>
      </div>

      {/* Node Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {nodes.map((node) => {
          const chunks = getNodeChunks(node.id);
          const totalSize = chunks.reduce((acc, c) => acc + c.size, 0);

          return (
            <Card
              key={node.id}
              className={
                node.status === 'offline'
                  ? 'border-destructive/50 opacity-60'
                  : 'border-success/30'
              }
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <HardDrive
                      className={`h-5 w-5 ${
                        node.status === 'online' ? 'text-success' : 'text-destructive'
                      }`}
                    />
                    {node.name}
                  </CardTitle>
                  <NodeStatusBadge status={node.status} />
                </div>
              </CardHeader>
              <CardContent>
                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="bg-muted/30 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold font-mono">{chunks.length}</p>
                    <p className="text-xs text-muted-foreground">Chunks</p>
                  </div>
                  <div className="bg-muted/30 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold font-mono">{totalSize}</p>
                    <p className="text-xs text-muted-foreground">MB Used</p>
                  </div>
                </div>

                {/* Stored Chunks List */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Database className="h-3 w-3" />
                    Stored Chunks:
                  </div>
                  
                  {chunks.length > 0 ? (
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                      {chunks.map((chunk) => (
                        <div
                          key={chunk.id}
                          className="flex items-center gap-2 bg-muted/20 rounded px-2 py-1.5"
                        >
                          <ChunkBadge
                            nodeId={node.id}
                            index={chunk.index}
                            size="sm"
                            isLoaded
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium truncate">
                              {chunk.videoName}
                            </p>
                            <p className="text-[10px] text-muted-foreground font-mono">
                              Chunk #{chunk.index + 1} • {chunk.size}MB
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">
                      No chunks stored
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Legend */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-wrap items-center gap-6 text-sm">
            <span className="text-muted-foreground">Chunk Colors:</span>
            <div className="flex items-center gap-2">
              <div className="h-4 w-4 rounded chunk-badge-a" />
              <span className="font-mono text-xs">Node A</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-4 w-4 rounded chunk-badge-b" />
              <span className="font-mono text-xs">Node B</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-4 w-4 rounded chunk-badge-c" />
              <span className="font-mono text-xs">Node C</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
