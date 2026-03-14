import { useState, useMemo } from 'react';
import { Search, X, Film, Play, Trash2, Database, HardDrive, RefreshCw } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Video, StorageNode } from '@/types/baan';

interface BrowseDashboardProps {
  videos: Video[];
  nodes: StorageNode[];
  activeVideo: Video | null;
  loadingChunks: Set<string>;
  loadedChunks: Set<string>;
  onPlayVideo: (video: Video) => void;
}

function formatDuration(s: number) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

function formatBytes(bytes: number) {
  if (!bytes) return '—';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const NODE_COLORS: Record<string, { text: string; bg: string; border: string }> = {
  'node-a': { text: 'text-green-400', bg: 'bg-green-500/15', border: 'border-green-500/30' },
  'node-b': { text: 'text-blue-400', bg: 'bg-blue-500/15', border: 'border-blue-500/30' },
  'node-c': { text: 'text-purple-400', bg: 'bg-purple-500/15', border: 'border-purple-500/30' },
};

export function BrowseDashboard({ videos, nodes, activeVideo, loadingChunks, loadedChunks, onPlayVideo }: BrowseDashboardProps) {
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);

  const filtered = useMemo(() =>
    videos.filter(v => v.name.toLowerCase().includes(search.toLowerCase())),
    [videos, search]
  );

  const totalSize = videos.reduce((s, v) => s + v.chunks.reduce((cs, c) => cs + c.size, 0), 0);
  const totalChunks = videos.reduce((s, v) => s + v.chunks.length, 0);
  const onlineNodes = nodes.filter(n => n.status === 'online').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Video Library</h2>
        <p className="text-muted-foreground text-sm">All uploaded videos and their distributed chunk mappings</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Videos', value: videos.length, icon: Film, color: 'text-primary' },
          { label: 'Total Chunks', value: totalChunks, icon: Database, color: 'text-blue-400' },
          { label: 'Storage Used', value: formatBytes(totalSize), icon: HardDrive, color: 'text-purple-400' },
          { label: 'Nodes Online', value: `${onlineNodes}/${nodes.length}`, icon: RefreshCw, color: onlineNodes === nodes.length ? 'text-green-400' : 'text-orange-400' },
        ].map(stat => (
          <Card key={stat.label}>
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                  <p className={`text-2xl font-bold font-mono mt-1 ${stat.color}`}>{stat.value}</p>
                </div>
                <stat.icon className={`h-8 w-8 ${stat.color} opacity-50`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search videos..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-10"
        />
        {search && (
          <Button variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7" onClick={() => setSearch('')}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Video List */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-3">
          <Film className="h-12 w-12 text-muted-foreground/30" />
          <p className="text-muted-foreground">
            {search ? `No videos match "${search}"` : 'No videos uploaded yet. Go to Admin to upload.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(video => {
            const isExpanded = expanded === video.id;
            const totalVideoSize = video.chunks.reduce((s, c) => s + c.size, 0);
            const uploadedAt = new Date(video.uploadedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            const isPlaying = activeVideo?.id === video.id;
            const loadProgess = isPlaying ? Math.round((loadedChunks.size / video.chunks.length) * 100) : null;

            return (
              <Card key={video.id} className={`transition-all ${isExpanded ? 'border-primary/30' : ''}`}>
                <CardContent className="p-0">
                  {/* Main row */}
                  <div
                    className="flex items-center gap-4 p-4 cursor-pointer hover:bg-muted/20 rounded-t-lg transition-colors"
                    onClick={() => setExpanded(isExpanded ? null : video.id)}
                  >
                    {/* Thumbnail placeholder */}
                    <div className="h-12 w-20 bg-primary/10 rounded-md flex items-center justify-center shrink-0">
                      <Film className="h-5 w-5 text-primary/60" />
                    </div>

                    {/* Meta */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold truncate">{video.name}</p>
                        {isPlaying && (
                          <span className="text-[10px] font-mono bg-primary/20 text-primary px-2 py-0.5 rounded animate-pulse">
                            {loadProgess}% buffered
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-[11px] text-muted-foreground font-mono">
                        <span>{formatDuration(video.duration)}</span>
                        <span>·</span>
                        <span>{video.chunks.length} chunks</span>
                        <span>·</span>
                        <span>{formatBytes(totalVideoSize)}</span>
                        <span>·</span>
                        <span>{uploadedAt}</span>
                      </div>
                    </div>

                    {/* Chunk node mini-map */}
                    <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                      {video.chunks.map(chunk => {
                        const nc = NODE_COLORS[chunk.nodeId];
                        const primaryOnline = nodes.find(n => n.id === chunk.nodeId)?.status === 'online';
                        return (
                          <div
                            key={chunk.id}
                            title={`Chunk #${chunk.index + 1} → ${chunk.nodeId} (${primaryOnline ? 'online' : 'OFFLINE'})`}
                            className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${nc?.bg} ${nc?.text} ${nc?.border} ${!primaryOnline ? 'opacity-40' : ''}`}
                          >
                            #{chunk.index + 1}→{chunk.nodeId.split('-')[1]?.toUpperCase()}
                          </div>
                        );
                      })}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant={isPlaying ? 'default' : 'outline'}
                        className="h-8 gap-1.5"
                        onClick={e => { e.stopPropagation(); onPlayVideo(video); }}
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        {isPlaying ? 'Playing' : 'Simulate'}
                      </Button>
                    </div>
                  </div>

                  {/* Expanded chunk detail */}
                  {isExpanded && (
                    <div className="border-t border-border px-4 py-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Chunk Distribution Table</p>
                        <span className="text-[10px] font-mono text-muted-foreground">video-id: {video.id}</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {video.chunks.sort((a, b) => a.index - b.index).map(chunk => {
                          const primaryNode = nodes.find(n => n.id === chunk.nodeId);
                          const replicaId = chunk.replicas?.[0];
                          const replicaNode = nodes.find(n => n.id === replicaId);
                          const primaryOnline = primaryNode?.status === 'online';
                          const replicaOnline = replicaNode?.status === 'online';
                          const isFailover = !primaryOnline && replicaOnline;
                          const nc = NODE_COLORS[chunk.nodeId];
                          const rnc = replicaId ? NODE_COLORS[replicaId] : null;

                          return (
                            <div
                              key={chunk.id}
                              className={`rounded-lg border p-3 font-mono text-[11px] ${isFailover ? 'border-orange-500/40 bg-orange-500/5'
                                  : !primaryOnline && !replicaOnline ? 'border-red-500/40 bg-red-500/5'
                                    : 'border-border bg-muted/20'
                                }`}
                            >
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-bold">Chunk #{chunk.index + 1}</span>
                                <span className="text-muted-foreground">{formatBytes(chunk.size)}</span>
                                {isFailover && <span className="text-[9px] text-orange-400 font-bold">⚡FAILOVER</span>}
                              </div>
                              <p className="text-[9px] text-muted-foreground/50 truncate mb-2">{chunk.id}</p>
                              {/* Primary */}
                              <div className={`flex items-center gap-1 px-2 py-1 rounded mb-1 text-[10px] ${nc?.bg} ${nc?.border} border`}>
                                <span className="text-yellow-400">★</span>
                                <span className={nc?.text}>{chunk.nodeId}</span>
                                <span className={primaryOnline ? 'text-green-400' : 'text-red-400'}>{primaryOnline ? '● online' : '✗ offline'}</span>
                                <span className="text-muted-foreground ml-auto">primary</span>
                              </div>
                              {/* Replica */}
                              {replicaId && rnc && (
                                <div className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] ${isFailover ? 'bg-orange-500/15 border border-orange-500/30' : `${rnc.bg} ${rnc.border} border`}`}>
                                  <span className="text-muted-foreground">⬡</span>
                                  <span className={rnc.text}>{replicaId}</span>
                                  <span className={replicaOnline ? 'text-green-400' : 'text-red-400'}>{replicaOnline ? '● online' : '✗ offline'}</span>
                                  <span className="text-muted-foreground ml-auto">{isFailover ? '← serving' : 'replica'}</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
