import { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Search, X, Film, Loader2, ChevronLeft, Wifi, Database, Shield, Clock } from 'lucide-react';
import { useBaanStore } from '@/hooks/useBaanStore';
import { Video } from '@/types/baan';

const COORDINATOR_URL = localStorage.getItem('baan_coordinator_url') || 'http://localhost:3001';

function formatDuration(s: number) {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
}

function formatBytes(b: number) {
    if (!b) return '';
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} KB`;
    return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

// Simple gradient color per video index
const GRADIENTS = [
    'from-indigo-900 via-purple-900 to-pink-900',
    'from-blue-900 via-cyan-900 to-teal-900',
    'from-rose-900 via-red-900 to-orange-900',
    'from-green-900 via-emerald-900 to-teal-900',
    'from-violet-900 via-purple-900 to-fuchsia-900',
    'from-amber-900 via-orange-900 to-red-900',
];

export default function WatchPage() {
    const { videos, nodes, loadingChunks, loadedChunks, simulateChunkLoading, reassembleVideo, refreshNodes } = useBaanStore();
    const [search, setSearch] = useState('');
    const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
    const [videoUrl, setVideoUrl] = useState<string | null>(null);
    const [showChunkInfo, setShowChunkInfo] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);

    // Reassemble + poll for final URL when all chunks are loaded
    useEffect(() => {
        if (!selectedVideo) return;
        if (loadedChunks.size < selectedVideo.chunks.length) return;

        // Trigger reassembly
        reassembleVideo(selectedVideo);

        // Poll window.finalVideoUrl (set async by reassembleVideo)
        let attempts = 0;
        const poll = () => {
            const url = (window as any).finalVideoUrl;
            if (url) {
                setVideoUrl(url);
            } else if (attempts++ < 50) {
                setTimeout(poll, 200);
            }
        };
        poll();
    }, [selectedVideo, loadedChunks.size, reassembleVideo]); // eslint-disable-line

    const handlePlay = useCallback((video: Video) => {
        setSelectedVideo(video);
        setVideoUrl(null);
        (window as any).finalVideoUrl = null;
        (window as any).chunkBlobs = {};
        simulateChunkLoading(video);
    }, [simulateChunkLoading]);

    const handleClose = () => {
        setSelectedVideo(null);
        setVideoUrl(null);
        if (videoRef.current) videoRef.current.pause();
    };

    const filtered = videos.filter(v =>
        v.name.toLowerCase().includes(search.toLowerCase())
    );

    const progress = selectedVideo
        ? Math.round((loadedChunks.size / selectedVideo.chunks.length) * 100)
        : 0;

    const activeNodeCount = nodes.filter(n => n.status === 'online').length;

    // ─── Player Overlay ───────────────────────────────────────────
    if (selectedVideo) {
        const chunksList = [...selectedVideo.chunks].sort((a, b) => a.index - b.index);
        return (
            <div className="min-h-screen bg-black text-white">
                {/* Top Bar */}
                <div className="flex items-center justify-between px-6 py-4 bg-black/80 backdrop-blur border-b border-white/10 sticky top-0 z-50">
                    <button
                        onClick={handleClose}
                        className="flex items-center gap-2 text-sm text-white/70 hover:text-white transition-colors"
                    >
                        <ChevronLeft className="h-5 w-5" />
                        Back to Library
                    </button>
                    <div className="flex items-center gap-3">
                        <span className="text-[11px] font-mono text-white/40">{selectedVideo.id.substring(0, 16)}...</span>
                        <button
                            onClick={() => setShowChunkInfo(!showChunkInfo)}
                            className={`text-[11px] font-mono px-3 py-1 rounded border transition-all ${showChunkInfo
                                ? 'border-blue-500 text-blue-400 bg-blue-500/10'
                                : 'border-white/20 text-white/50 hover:border-white/40'
                                }`}
                        >
                            {showChunkInfo ? 'Hide' : 'Show'} Chunk Info
                        </button>
                    </div>
                </div>

                <div className={`flex gap-0 ${showChunkInfo ? 'flex-col lg:flex-row' : ''}`}>
                    {/* Video Area */}
                    <div className={`${showChunkInfo ? 'lg:flex-1' : 'w-full'}`}>
                        {/* Video player or loading state */}
                        <div className="aspect-video bg-black relative flex items-center justify-center">
                            {videoUrl ? (
                                <video
                                    ref={videoRef}
                                    src={videoUrl}
                                    controls
                                    autoPlay
                                    className="w-full h-full object-contain"
                                />
                            ) : (
                                <div className="absolute inset-0 flex flex-col items-center justify-center gap-6">
                                    {/* Animated rings */}
                                    <div className="relative">
                                        <div className="h-24 w-24 rounded-full border-2 border-blue-500/30 animate-ping absolute inset-0" />
                                        <div className="h-24 w-24 rounded-full border-2 border-blue-500/60 absolute inset-0" />
                                        <div className="h-24 w-24 rounded-full flex items-center justify-center relative">
                                            {loadingChunks.size > 0
                                                ? <Loader2 className="h-10 w-10 text-blue-400 animate-spin" />
                                                : <Film className="h-10 w-10 text-white/40" />
                                            }
                                        </div>
                                    </div>
                                    <div className="text-center space-y-1">
                                        <p className="text-lg font-semibold">{selectedVideo.name}</p>
                                        <p className="text-sm text-white/50">Fetching from distributed nodes...</p>
                                    </div>

                                    {/* Buffer bar */}
                                    <div className="w-64 space-y-2">
                                        <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-blue-500 rounded-full transition-all duration-300"
                                                style={{ width: `${progress}%` }}
                                            />
                                        </div>
                                        <div className="flex justify-between text-[11px] text-white/40 font-mono">
                                            <span>{loadedChunks.size}/{selectedVideo.chunks.length} chunks loaded</span>
                                            <span>{progress}%</span>
                                        </div>
                                    </div>

                                    {/* Mini chunk badges */}
                                    <div className="flex gap-2">
                                        {chunksList.map(chunk => {
                                            const loaded = loadedChunks.has(chunk.id);
                                            const loading = loadingChunks.has(chunk.id);
                                            const nodeColors: Record<string, string> = {
                                                'node-a': '#4ade80', 'node-b': '#60a5fa', 'node-c': '#c084fc',
                                            };
                                            return (
                                                <div
                                                    key={chunk.id}
                                                    title={`Chunk #${chunk.index + 1} → ${chunk.nodeId}`}
                                                    className={`h-8 w-8 rounded-md flex items-center justify-center text-[10px] font-bold font-mono transition-all ${loaded ? 'opacity-100' : loading ? 'opacity-60 animate-pulse' : 'opacity-20'
                                                        }`}
                                                    style={{
                                                        background: loaded || loading
                                                            ? (nodeColors[chunk.nodeId] || '#fff') + '22'
                                                            : '#ffffff11',
                                                        border: `1px solid ${(nodeColors[chunk.nodeId] || '#ffffff') + (loaded ? '99' : '33')}`,
                                                        color: nodeColors[chunk.nodeId] || '#fff'
                                                    }}
                                                >
                                                    {chunk.index + 1}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Video meta */}
                        <div className="px-8 py-5 bg-zinc-950 border-t border-white/5">
                            <div className="flex items-start justify-between">
                                <div>
                                    <h1 className="text-2xl font-bold">{selectedVideo.name}</h1>
                                    <div className="flex items-center gap-4 mt-2 text-sm text-white/50">
                                        <span>{formatDuration(selectedVideo.duration)}</span>
                                        <span>·</span>
                                        <span>{selectedVideo.chunks.length} chunks</span>
                                        <span>·</span>
                                        <span>{formatBytes(selectedVideo.chunks.reduce((s, c) => s + c.size, 0))}</span>
                                        <span>·</span>
                                        <span className="text-green-400">N=2 REPLICATION</span>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-[11px] font-mono text-white/30">Video ID</p>
                                    <p className="text-[11px] font-mono text-white/50">{selectedVideo.id}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Chunk Info Panel */}
                    {showChunkInfo && (
                        <div className="lg:w-80 border-l border-white/10 bg-zinc-950 flex flex-col">
                            <div className="px-4 py-3 border-b border-white/10">
                                <p className="text-sm font-semibold">Chunk Routing Table</p>
                                <p className="text-[11px] text-white/40 font-mono mt-0.5">Distributed replication details</p>
                            </div>
                            <div className="flex-1 overflow-y-auto p-3 space-y-2">
                                {chunksList.map(chunk => {
                                    const primaryNode = nodes.find(n => n.id === chunk.nodeId);
                                    const replicaId = chunk.replicas?.[0];
                                    const replicaNode = nodes.find(n => n.id === replicaId);
                                    const primaryOnline = primaryNode?.status === 'online';
                                    const replicaOnline = replicaNode?.status === 'online';
                                    const isFailover = !primaryOnline && replicaOnline;
                                    const loaded = loadedChunks.has(chunk.id);
                                    const loading = loadingChunks.has(chunk.id);

                                    const nodeColors: Record<string, string> = {
                                        'node-a': '#4ade80', 'node-b': '#60a5fa', 'node-c': '#c084fc',
                                    };

                                    return (
                                        <div
                                            key={chunk.id}
                                            className={`rounded-lg border p-2.5 font-mono text-[11px] ${isFailover ? 'border-orange-500/40 bg-orange-500/5'
                                                : loaded ? 'border-green-500/30 bg-green-500/5'
                                                    : loading ? 'border-blue-500/30 bg-blue-500/5'
                                                        : 'border-white/10 bg-white/5'
                                                }`}
                                        >
                                            <div className="flex items-center justify-between mb-1.5">
                                                <span className="font-bold text-white">
                                                    {loaded ? '✓' : loading ? '◌' : '○'} Chunk #{chunk.index + 1}
                                                </span>
                                                {isFailover && <span className="text-[9px] text-orange-400 font-bold">⚡FAILOVER</span>}
                                                {loaded && !isFailover && <span className="text-[9px] text-green-400">loaded</span>}
                                                {loading && <span className="text-[9px] text-blue-400 animate-pulse">fetching</span>}
                                            </div>
                                            <p className="text-[9px] text-white/30 truncate mb-2">{chunk.id}</p>
                                            {/* Primary */}
                                            <div className={`flex items-center gap-1.5 px-2 py-1 rounded mb-1 ${primaryOnline ? 'bg-white/5' : 'bg-red-500/10'}`}>
                                                <span className="text-yellow-400">★</span>
                                                <span style={{ color: nodeColors[chunk.nodeId] || '#fff' }} className="font-bold">{chunk.nodeId}</span>
                                                <span className={primaryOnline ? 'text-green-400' : 'text-red-400'}>{primaryOnline ? '● online' : '✗ offline'}</span>
                                                <span className="text-white/30">(primary)</span>
                                                {loaded && primaryOnline && !isFailover && <span className="text-green-400 ml-auto">← here</span>}
                                            </div>
                                            {/* Replica */}
                                            {replicaId && (
                                                <div className={`flex items-center gap-1.5 px-2 py-1 rounded ${isFailover ? 'bg-orange-500/15 border border-orange-500/30' : 'bg-white/5'}`}>
                                                    <span className="text-white/40">⬡</span>
                                                    <span style={{ color: nodeColors[replicaId] || '#fff' }} className="font-bold">{replicaId}</span>
                                                    <span className={replicaOnline ? 'text-green-400' : 'text-red-400'}>{replicaOnline ? '● online' : '✗ offline'}</span>
                                                    <span className="text-white/30">(replica)</span>
                                                    {isFailover && loaded && <span className="text-orange-400 ml-auto">← here</span>}
                                                </div>
                                            )}
                                            {isFailover && (
                                                <p className="text-[9px] text-orange-400 mt-1">
                                                    Primary offline → using replica
                                                </p>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    // ─── Browse Library ───────────────────────────────────────────
    return (
        <div className="min-h-screen bg-zinc-950 text-white">
            {/* Header */}
            <header className="sticky top-0 z-50 bg-zinc-950/90 backdrop-blur-md border-b border-white/10">
                <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 shrink-0">
                        <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center">
                            <Database className="h-4 w-4 text-white" />
                        </div>
                        <span className="font-black text-lg tracking-tight">BAAN</span>
                        <span className="text-xs text-white/40 font-mono hidden sm:block">Distributed Streaming</span>
                    </div>

                    {/* Node status pills */}
                    <div className="hidden md:flex items-center gap-2">
                        {nodes.map(n => (
                            <div
                                key={n.id}
                                className={`flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-1 rounded-full ${n.status === 'online' ? 'bg-green-500/15 text-green-400 border border-green-500/30' : 'bg-red-500/15 text-red-400 border border-red-500/30'
                                    }`}
                            >
                                <div className={`h-1.5 w-1.5 rounded-full ${n.status === 'online' ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
                                {n.id.split('-')[1].toUpperCase()}
                            </div>
                        ))}
                    </div>

                    {/* Search */}
                    <div className="relative flex-1 max-w-xs">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40" />
                        <input
                            type="text"
                            placeholder="Search videos..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="w-full bg-white/10 border border-white/10 rounded-lg pl-9 pr-4 py-2 text-sm placeholder:text-white/30 focus:outline-none focus:border-blue-500/50 transition-colors"
                        />
                        {search && (
                            <button onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2">
                                <X className="h-4 w-4 text-white/40 hover:text-white" />
                            </button>
                        )}
                    </div>
                </div>
            </header>

            {/* Main */}
            <main className="max-w-7xl mx-auto px-6 py-8 space-y-10">

                {/* System Status Bar */}
                <div className="flex items-center gap-6 text-sm bg-white/5 border border-white/10 rounded-xl px-5 py-3">
                    <div className="flex items-center gap-2">
                        <Wifi className={`h-4 w-4 ${activeNodeCount > 0 ? 'text-green-400' : 'text-red-400'}`} />
                        <span className="text-white/60">{activeNodeCount}/{nodes.length} nodes online</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Database className="h-4 w-4 text-blue-400" />
                        <span className="text-white/60">{videos.length} videos available</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-purple-400" />
                        <span className="text-white/60">N=2 fault-tolerant replication</span>
                    </div>
                    <button onClick={() => refreshNodes()} className="ml-auto text-xs text-blue-400 hover:text-blue-300 transition-colors">
                        Refresh
                    </button>
                </div>

                {/* Hero — first video */}
                {!search && videos.length > 0 && (
                    <div
                        className={`relative rounded-2xl overflow-hidden bg-gradient-to-br ${GRADIENTS[0]} aspect-[21/7] flex items-end cursor-pointer group`}
                        onClick={() => handlePlay(videos[0])}
                    >
                        {/* Pattern overlay */}
                        <div className="absolute inset-0 opacity-20" style={{
                            backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
                            backgroundSize: '32px 32px'
                        }} />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent" />
                        <div className="relative p-8 flex items-end justify-between w-full">
                            <div>
                                <span className="text-[11px] font-mono text-white/50 uppercase tracking-widest">Featured</span>
                                <h2 className="text-3xl font-black mt-1">{videos[0].name}</h2>
                                <div className="flex items-center gap-3 mt-2 text-sm text-white/60">
                                    <span>{formatDuration(videos[0].duration)}</span>
                                    <span>·</span>
                                    <span>{videos[0].chunks.length} chunks</span>
                                    <span>·</span>
                                    <span className="text-green-400">Available on {videos[0].chunks.length * 2} nodes</span>
                                </div>
                            </div>
                            <button className="flex items-center gap-2 bg-white text-black font-bold px-6 py-3 rounded-lg hover:bg-white/90 transition-all group-hover:scale-105">
                                <Play className="h-4 w-4 fill-black" />
                                Watch Now
                            </button>
                        </div>
                    </div>
                )}

                {/* Video Grid */}
                <div>
                    <div className="flex items-center justify-between mb-5">
                        <h2 className="text-xl font-bold">
                            {search ? `Results for "${search}"` : 'All Videos'}
                            <span className="text-white/40 font-normal ml-2 text-base">({filtered.length})</span>
                        </h2>
                    </div>

                    {filtered.length === 0 ? (
                        <div className="text-center py-20 space-y-3">
                            <Film className="h-12 w-12 text-white/20 mx-auto" />
                            <p className="text-white/40">
                                {search ? `No videos match "${search}"` : 'No videos uploaded yet'}
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5">
                            {filtered.map((video, idx) => {
                                const gradient = GRADIENTS[idx % GRADIENTS.length];
                                const allNodes = [...new Set(video.chunks.flatMap(c => [c.nodeId, ...(c.replicas || [])]))];
                                const onlineNodeCount = allNodes.filter(nid => nodes.find(n => n.id === nid)?.status === 'online').length;
                                const isHealthy = onlineNodeCount >= Math.ceil(allNodes.length / 2);

                                return (
                                    <div
                                        key={video.id}
                                        onClick={() => handlePlay(video)}
                                        className="group cursor-pointer rounded-xl overflow-hidden border border-white/10 hover:border-white/30 transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-black/50 bg-zinc-900"
                                    >
                                        {/* Thumbnail */}
                                        <div className={`aspect-video bg-gradient-to-br ${gradient} relative overflow-hidden`}>
                                            <div className="absolute inset-0 opacity-20" style={{
                                                backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
                                                backgroundSize: '28px 28px'
                                            }} />
                                            {/* Chunk distribution mini-viz */}
                                            <div className="absolute bottom-2 left-2 flex gap-1">
                                                {video.chunks.map(c => {
                                                    const nodeColors: Record<string, string> = {
                                                        'node-a': '#4ade80', 'node-b': '#60a5fa', 'node-c': '#c084fc',
                                                    };
                                                    return (
                                                        <div
                                                            key={c.id}
                                                            className="h-1.5 w-5 rounded-full opacity-70"
                                                            style={{ background: nodeColors[c.nodeId] || '#fff' }}
                                                            title={`Chunk ${c.index + 1} → ${c.nodeId}`}
                                                        />
                                                    );
                                                })}
                                            </div>
                                            {/* Play button on hover */}
                                            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30">
                                                <div className="h-14 w-14 rounded-full bg-white/90 flex items-center justify-center">
                                                    <Play className="h-6 w-6 text-black fill-black ml-0.5" />
                                                </div>
                                            </div>
                                            {/* Health indicator */}
                                            <div className={`absolute top-2 right-2 h-2 w-2 rounded-full ${isHealthy ? 'bg-green-400' : 'bg-orange-400'}`} />
                                        </div>

                                        {/* Info */}
                                        <div className="p-3.5">
                                            <h3 className="font-semibold text-sm truncate group-hover:text-blue-400 transition-colors">{video.name}</h3>
                                            <div className="flex items-center justify-between mt-1.5">
                                                <span className="text-[11px] text-white/40 font-mono flex items-center gap-1">
                                                    <Clock className="h-3 w-3" />
                                                    {formatDuration(video.duration)}
                                                </span>
                                                <span className="text-[11px] text-white/40 font-mono">{video.chunks.length} chunks</span>
                                            </div>
                                            {/* Chunk node map */}
                                            <div className="flex gap-1 mt-2.5">
                                                {video.chunks.map(c => {
                                                    const nodeColors: Record<string, string> = {
                                                        'node-a': '#4ade80', 'node-b': '#60a5fa', 'node-c': '#c084fc',
                                                    };
                                                    return (
                                                        <div
                                                            key={c.id}
                                                            className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded"
                                                            style={{
                                                                background: (nodeColors[c.nodeId] || '#fff') + '20',
                                                                color: nodeColors[c.nodeId] || '#fff',
                                                                border: `1px solid ${(nodeColors[c.nodeId] || '#fff') + '40'}`,
                                                            }}
                                                        >
                                                            #{c.index + 1}→{c.nodeId.split('-')[1]?.toUpperCase()}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </main>

            {/* Footer */}
            <footer className="border-t border-white/10 mt-16 py-6 text-center">
                <p className="text-[11px] text-white/20 font-mono">
                    BAAN Distributed Video Streaming — DynamoDB-inspired consistent hashing with N=2 replication
                </p>
            </footer>
        </div>
    );
}
