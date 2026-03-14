import { useEffect, useState, useRef, useCallback } from 'react';
import { HardDrive, Terminal, RefreshCw, WifiOff, Circle, Filter, ChevronDown } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { NodeStatusBadge } from './NodeStatusBadge';
import { StorageNode, Video } from '@/types/baan';

interface StorageNodesViewProps {
  nodes: StorageNode[];
  videos: Video[];
  onRefresh?: () => void;
}

interface LogEntry {
  id: number;
  time: string;
  source: string;
  type: 'info' | 'success' | 'warn' | 'error' | 'upload' | 'store' | 'fetch';
  message: string;
  meta: Record<string, any>;
}

const COORDINATOR_URL = localStorage.getItem('baan_coordinator_url') || 'http://localhost:3001';

function formatBytes(bytes: number): string {
  if (!bytes || bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('en-US', { hour12: false });
  } catch { return '--:--:--'; }
}

const NODE_STYLE: Record<string, { border: string; text: string; bg: string }> = {
  'node-a': { border: 'border-green-500/40', text: 'text-green-400', bg: 'bg-green-500/10' },
  'node-b': { border: 'border-blue-500/40', text: 'text-blue-400', bg: 'bg-blue-500/10' },
  'node-c': { border: 'border-purple-500/40', text: 'text-purple-400', bg: 'bg-purple-500/10' },
};

// Terminal color per source
function srcColor(source: string): string {
  if (source === 'COORDINATOR') return '#f59e0b';
  if (source.includes('NODEA') || source === 'NODE-A') return '#4ade80';
  if (source.includes('NODEB') || source === 'NODE-B') return '#60a5fa';
  if (source.includes('NODEC') || source === 'NODE-C') return '#c084fc';
  return '#94a3b8';
}

// Config for each log type
const TYPE_CFG: Record<string, { color: string; bg: string; label: string; char: string }> = {
  info: { color: '#94a3b8', bg: 'rgba(148,163,184,0.12)', label: 'INFO', char: '·' },
  success: { color: '#4ade80', bg: 'rgba(74,222,128,0.10)', label: 'SUCCESS', char: '✓' },
  warn: { color: '#fb923c', bg: 'rgba(251,146,60,0.10)', label: 'WARN', char: '⚠' },
  error: { color: '#f87171', bg: 'rgba(248,113,113,0.12)', label: 'ERROR', char: '✗' },
  upload: { color: '#818cf8', bg: 'rgba(129,140,248,0.10)', label: 'UPLOAD', char: '↑' },
  store: { color: '#34d399', bg: 'rgba(52,211,153,0.10)', label: 'STORE', char: '⬡' },
  fetch: { color: '#38bdf8', bg: 'rgba(56,189,248,0.10)', label: 'FETCH', char: '↓' },
};

const ALL_TYPES = ['info', 'success', 'warn', 'error', 'upload', 'store', 'fetch'] as const;
type LogType = typeof ALL_TYPES[number];

export function StorageNodesView({ nodes, videos, onRefresh }: StorageNodesViewProps) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [lastLogId, setLastLogId] = useState(0);
  const [autoScroll, setAutoScroll] = useState(true);
  const [activeFilters, setActiveFilters] = useState<Set<LogType>>(new Set(ALL_TYPES));
  const [searchQuery, setSearchQuery] = useState('');
  const [isPaused, setIsPaused] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const pausedBuffer = useRef<LogEntry[]>([]);

  const getNodeChunks = (nodeId: string) =>
    videos.flatMap((video) =>
      video.chunks
        .filter((c) => c.nodeId === nodeId || c.replicas?.includes(nodeId))
        .map((c) => ({ ...c, videoName: video.name, isPrimary: c.nodeId === nodeId }))
    );

  // Poll /logs
  const fetchLogs = useCallback(async () => {
    try {
      const res = await fetch(`${COORDINATOR_URL}/logs?since=${lastLogId}`);
      if (!res.ok) return;
      const newLogs: LogEntry[] = await res.json();
      if (newLogs.length === 0) return;

      setLastLogId(newLogs[newLogs.length - 1].id);

      if (isPaused) {
        pausedBuffer.current.push(...newLogs);
      } else {
        setLogs((prev) => [...prev.slice(-180), ...newLogs]);
      }
    } catch { /* coordinator offline */ }
  }, [lastLogId, isPaused]);

  useEffect(() => {
    fetchLogs();
    const interval = setInterval(fetchLogs, 1200);
    return () => clearInterval(interval);
  }, [fetchLogs]);

  // Flush buffer when un-pausing
  useEffect(() => {
    if (!isPaused && pausedBuffer.current.length > 0) {
      setLogs((prev) => [...prev.slice(-180), ...pausedBuffer.current]);
      pausedBuffer.current = [];
    }
  }, [isPaused]);

  // Auto-scroll
  useEffect(() => {
    if (autoScroll && logRef.current && !isPaused) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [logs, autoScroll, isPaused]);

  const toggleFilter = (type: LogType) => {
    setActiveFilters((prev) => {
      const next = new Set(prev);
      if (next.has(type)) { if (next.size > 1) next.delete(type); }
      else next.add(type);
      return next;
    });
  };

  const filteredLogs = logs.filter((l) => {
    if (!activeFilters.has(l.type as LogType)) return false;
    if (searchQuery && !l.message.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !l.source.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const totalErrors = logs.filter(l => l.type === 'error').length;
  const totalUploads = logs.filter(l => l.type === 'upload').length;
  const totalFetches = logs.filter(l => l.type === 'fetch').length;
  const totalStores = logs.filter(l => l.type === 'store').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Storage Nodes</h2>
          <p className="text-muted-foreground text-sm">Live distributed storage — N=2 replication via Consistent Hashing</p>
        </div>
        {onRefresh && (
          <Button variant="outline" size="sm" onClick={onRefresh} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        )}
      </div>

      {/* Node Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {nodes.map((node) => {
          const chunks = getNodeChunks(node.id);
          const totalBytes = chunks.reduce((s, c) => s + (c.size || 0), 0);
          const style = NODE_STYLE[node.id] || NODE_STYLE['node-a'];
          const isOffline = node.status === 'offline';
          return (
            <Card key={node.id} className={`${style.border} border-2 ${isOffline ? 'opacity-55' : ''}`}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <HardDrive className={`h-5 w-5 ${isOffline ? 'text-destructive' : style.text}`} />
                    {node.name}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    {isOffline && <WifiOff className="h-4 w-4 text-destructive" />}
                    <NodeStatusBadge status={node.status} />
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground font-mono">{node.url}</p>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className={`${style.bg} rounded-lg p-3 text-center`}>
                    <p className={`text-2xl font-bold font-mono ${style.text}`}>{chunks.length}</p>
                    <p className="text-[10px] text-muted-foreground">Chunks Stored</p>
                  </div>
                  <div className={`${style.bg} rounded-lg p-3 text-center`}>
                    <p className={`text-base font-bold font-mono ${style.text}`}>{formatBytes(totalBytes)}</p>
                    <p className="text-[10px] text-muted-foreground">Disk Used</p>
                  </div>
                </div>
                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                  {isOffline ? (
                    <div className="text-center py-4">
                      <WifiOff className="h-6 w-6 text-destructive mx-auto mb-1" />
                      <p className="text-xs text-destructive font-mono">Node Offline — Not Serving</p>
                    </div>
                  ) : chunks.length === 0 ? (
                    <p className="text-xs text-muted-foreground font-mono italic text-center py-6">No chunks stored</p>
                  ) : (
                    chunks.map((chunk) => (
                      <div key={`${chunk.id}-${node.id}`} className="bg-muted/20 rounded-md px-2.5 py-2 font-mono">
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[11px] ${chunk.isPrimary ? 'text-yellow-400' : 'text-muted-foreground'}`}>
                              {chunk.isPrimary ? '★' : '⬡'}
                            </span>
                            <span className="text-[11px] font-semibold text-foreground truncate max-w-[100px]">{chunk.videoName}</span>
                            <span className={`text-[10px] px-1 rounded ${chunk.isPrimary ? 'bg-yellow-500/15 text-yellow-500' : 'bg-muted text-muted-foreground'}`}>
                              {chunk.isPrimary ? 'primary' : 'replica'}
                            </span>
                          </div>
                          <span className="text-[10px] text-muted-foreground shrink-0">{formatBytes(chunk.size)}</span>
                        </div>
                        <p className="text-[10px] text-muted-foreground">Chunk #{chunk.index + 1}</p>
                        <p className="text-[9px] text-muted-foreground/40 truncate">{chunk.id}</p>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* ====================================================
          SYSTEM EVENT LOG
      ==================================================== */}
      <Card className="border-border">
        {/* Terminal Title Bar */}
        <div className="flex items-center gap-1.5 px-4 pt-3 pb-1">
          <div className="h-3 w-3 rounded-full bg-red-500" />
          <div className="h-3 w-3 rounded-full bg-yellow-500" />
          <div className="h-3 w-3 rounded-full bg-green-500" />
          <span className="ml-3 text-xs font-mono text-muted-foreground select-none">baan-system-log — bash</span>
        </div>

        <CardHeader className="py-2 px-4">
          <div className="flex flex-wrap items-center gap-2">

            {/* Title + Live badge */}
            <div className="flex items-center gap-2 mr-auto">
              <Terminal className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold">System Event Log</span>
              {!isPaused && (
                <span className="flex items-center gap-1 text-[10px] font-mono text-green-400">
                  <Circle className="h-2 w-2 fill-green-400 animate-pulse" />
                  LIVE
                </span>
              )}
              {isPaused && (
                <span className="text-[10px] font-mono text-orange-400 bg-orange-400/10 px-2 py-0.5 rounded">
                  PAUSED  ({pausedBuffer.current.length} buffered)
                </span>
              )}
            </div>

            {/* Stats pills */}
            <div className="flex items-center gap-1.5 text-[10px] font-mono">
              <span className="px-2 py-0.5 rounded" style={{ background: TYPE_CFG.upload.bg, color: TYPE_CFG.upload.color }}>
                ↑ {totalUploads} uploads
              </span>
              <span className="px-2 py-0.5 rounded" style={{ background: TYPE_CFG.store.bg, color: TYPE_CFG.store.color }}>
                ⬡ {totalStores} stores
              </span>
              <span className="px-2 py-0.5 rounded" style={{ background: TYPE_CFG.fetch.bg, color: TYPE_CFG.fetch.color }}>
                ↓ {totalFetches} fetches
              </span>
              {totalErrors > 0 && (
                <span className="px-2 py-0.5 rounded animate-pulse" style={{ background: TYPE_CFG.error.bg, color: TYPE_CFG.error.color }}>
                  ✗ {totalErrors} errors
                </span>
              )}
            </div>

            {/* Controls */}
            <div className="flex items-center gap-1">
              <Button
                variant={isPaused ? 'default' : 'ghost'}
                size="sm"
                className="h-6 text-[10px] font-mono px-2"
                onClick={() => setIsPaused(!isPaused)}
              >
                {isPaused ? '▶ Resume' : '⏸ Pause'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-[10px] font-mono px-2"
                onClick={() => setAutoScroll(!autoScroll)}
              >
                <ChevronDown className={`h-3 w-3 mr-1 transition-transform ${autoScroll ? 'text-primary' : 'rotate-180 text-muted-foreground'}`} />
                {autoScroll ? 'Scroll' : 'Manual'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-[10px] font-mono px-2 text-destructive hover:text-destructive"
                onClick={() => { setLogs([]); setLastLogId(0); pausedBuffer.current = []; }}
              >
                ⌫ Clear
              </Button>
            </div>
          </div>

          {/* Filter chips + Search */}
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            <Filter className="h-3 w-3 text-muted-foreground shrink-0" />
            {ALL_TYPES.map((type) => {
              const cfg = TYPE_CFG[type];
              const active = activeFilters.has(type);
              return (
                <button
                  key={type}
                  onClick={() => toggleFilter(type)}
                  className="text-[10px] font-mono px-2 py-0.5 rounded border transition-all"
                  style={{
                    background: active ? cfg.bg : 'transparent',
                    color: active ? cfg.color : '#64748b',
                    borderColor: active ? cfg.color + '50' : '#334155',
                    opacity: active ? 1 : 0.5,
                  }}
                >
                  {cfg.char} {cfg.label}
                </button>
              );
            })}
            <input
              type="text"
              placeholder="Search logs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="ml-auto text-[10px] font-mono bg-muted/30 border border-border rounded px-2 py-0.5 text-foreground placeholder:text-muted-foreground outline-none w-36"
            />
            <span className="text-[10px] font-mono text-muted-foreground">
              {filteredLogs.length}/{logs.length}
            </span>
          </div>
        </CardHeader>

        <CardContent className="px-4 pb-4">
          {/* Terminal Window */}
          <div
            ref={logRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
              setAutoScroll(atBottom);
            }}
            className="rounded-lg border border-border overflow-y-auto"
            style={{ background: '#0a0e17', height: '360px', fontFamily: '"JetBrains Mono", "Fira Code", monospace' }}
          >
            {/* Terminal prompt line */}
            <div className="px-3 py-2 border-b border-white/5 flex items-center gap-2 sticky top-0" style={{ background: '#0d1421' }}>
              <span style={{ color: '#4ade80' }} className="text-[10px]">coordinator@baan</span>
              <span style={{ color: '#94a3b8' }} className="text-[10px]">:</span>
              <span style={{ color: '#60a5fa' }} className="text-[10px]">~/system-log</span>
              <span style={{ color: '#94a3b8' }} className="text-[10px]">$</span>
              <span style={{ color: '#f8fafc' }} className="text-[10px]">tail -f /var/log/baan/events.log</span>
              <span style={{ color: '#4ade80' }} className="text-[10px] ml-auto animate-pulse">▋</span>
            </div>

            {/* Log entries */}
            <div className="p-2 space-y-px">
              {filteredLogs.length === 0 ? (
                <div className="px-3 py-8 text-center">
                  <p style={{ color: '#475569' }} className="text-xs font-mono">
                    {logs.length === 0
                      ? 'Waiting for events... Upload a video or play one to see logs here.'
                      : `No events match your filters (${logs.length - filteredLogs.length} hidden)`}
                  </p>
                </div>
              ) : (
                filteredLogs.map((log, i) => {
                  const cfg = TYPE_CFG[log.type] || TYPE_CFG.info;
                  const sc = srcColor(log.source);
                  const isLast = i === filteredLogs.length - 1;
                  return (
                    <div
                      key={log.id}
                      className="flex gap-0 items-start px-2 py-[3px] rounded-sm hover:bg-white/[0.03] transition-colors group"
                      style={{ background: isLast && !isPaused ? cfg.bg : undefined }}
                    >
                      {/* Timestamp */}
                      <span className="shrink-0 text-[10px] select-none mr-2" style={{ color: '#334155', minWidth: '66px' }}>
                        {formatTime(log.time)}
                      </span>

                      {/* Type badge */}
                      <span
                        className="shrink-0 text-[9px] font-bold mr-2 px-1 rounded-sm self-start mt-[1px]"
                        style={{ background: cfg.bg, color: cfg.color, minWidth: '48px', textAlign: 'center' }}
                      >
                        {cfg.char} {cfg.label}
                      </span>

                      {/* Source */}
                      <span className="shrink-0 text-[10px] font-bold mr-2" style={{ color: sc, minWidth: '90px' }}>
                        [{log.source}]
                      </span>

                      {/* Message */}
                      <span className="text-[11px] break-all leading-5" style={{ color: log.type === 'info' ? '#94a3b8' : '#e2e8f0' }}>
                        {log.message}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Bottom legend */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mt-2 text-[10px] font-mono">
            <div className="flex items-center gap-3">
              <span style={{ color: '#f59e0b' }} className="font-bold">[COORDINATOR]</span>
              <span style={{ color: '#4ade80' }} className="font-bold">[NODEA]</span>
              <span style={{ color: '#60a5fa' }} className="font-bold">[NODEB]</span>
              <span style={{ color: '#c084fc' }} className="font-bold">[NODEC]</span>
            </div>
            <span className="text-muted-foreground ml-auto">Polls every 1.2s</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
