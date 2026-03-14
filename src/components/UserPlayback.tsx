import { useState, useEffect, useRef } from 'react';
import { Play, Loader2, Film, Pause, SkipBack, SkipForward, Volume2, VolumeX, Maximize, Minimize } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { ChunkBadge } from './ChunkBadge';
import { Video, StorageNode } from '@/types/baan';

interface UserPlaybackProps {
  videos: Video[];
  nodes: StorageNode[];
  activeVideo: Video | null;
  loadingChunks: Set<string>;
  loadedChunks: Set<string>;
  onPlayVideo: (video: Video) => void;
  reassembleVideo: (video: Video) => string | null;
}

export function UserPlayback({
  videos,
  nodes,
  activeVideo,
  loadingChunks,
  loadedChunks,
  onPlayVideo,
  reassembleVideo,
}: UserPlaybackProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const videoContainerRef = useRef<HTMLDivElement>(null);

  const getProgress = () => {
    if (!activeVideo) return 0;
    return (loadedChunks.size / activeVideo.chunks.length) * 100;
  };

  const isChunkNodeOnline = (nodeId: string) => {
    const node = nodes.find(n => n.id === nodeId);
    return node?.status === 'online';
  };

  // Handle video reassembly when all chunks are loaded
  useEffect(() => {
    console.log('Effect triggered:', {
      activeVideo: !!activeVideo,
      loadedChunks: loadedChunks.size,
      totalChunks: activeVideo?.chunks.length
    });

    if (activeVideo && loadedChunks.size === activeVideo.chunks.length) {
      console.log('All chunks loaded, reassembling video');
      const url = reassembleVideo(activeVideo);
      if (url) {
        console.log('Video URL generated:', url);

        // Check for final video URL
        const checkFinalUrl = () => {
          const finalUrl = (window as any).finalVideoUrl;
          if (finalUrl) {
            console.log('Final video URL available:', finalUrl.substring(0, 50) + '...');
            setVideoUrl(finalUrl);
          } else {
            // Check again in 100ms
            setTimeout(checkFinalUrl, 100);
          }
        };

        if (url === '#') {
          checkFinalUrl();
        } else {
          setVideoUrl(url);
        }
      } else {
        console.log('Failed to generate video URL');
      }
    }
  }, [activeVideo, loadedChunks, reassembleVideo]);

  const handlePlayClick = () => {
    console.log('Play button clicked. Video URL:', !!videoUrl, 'Video Element:', !!videoElement);
    if (videoUrl && videoElement) {
      if (isPlaying) {
        console.log('Pausing video');
        videoElement.pause();
      } else {
        console.log('Playing video');
        videoElement.play().catch(err => console.error('Play error:', err));
      }
      setIsPlaying(!isPlaying);
    } else {
      console.log('Cannot play: missing videoUrl or videoElement');
    }
  };

  const handleSeek = (time: number) => {
    if (videoElement) {
      videoElement.currentTime = time;
      setCurrentTime(time);
    }
  };

  const handleSkip = (seconds: number) => {
    if (videoElement) {
      const newTime = Math.max(0, Math.min(duration, videoElement.currentTime + seconds));
      videoElement.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  const handleVolumeChange = (newVolume: number[]) => {
    const vol = newVolume[0];
    if (videoElement) {
      videoElement.volume = vol;
      setVolume(vol);
      setIsMuted(vol === 0);
    }
  };

  const toggleMute = () => {
    if (videoElement) {
      const newMuted = !isMuted;
      videoElement.muted = newMuted;
      setIsMuted(newMuted);
      if (!newMuted) {
        videoElement.volume = volume;
      }
    }
  };

  const toggleFullscreen = () => {
    if (videoContainerRef.current) {
      if (!isFullscreen) {
        videoContainerRef.current.requestFullscreen().catch(err => {
          console.error('Fullscreen error:', err);
        });
      } else {
        document.exitFullscreen().catch(err => {
          console.error('Exit fullscreen error:', err);
        });
      }
      setIsFullscreen(!isFullscreen);
    }
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleVideoEnd = () => {
    console.log('Video ended');
    setIsPlaying(false);
  };

  // Update time as video plays
  useEffect(() => {
    const updateTime = () => {
      if (videoElement) {
        setCurrentTime(videoElement.currentTime);
        setDuration(videoElement.duration || 0);
      }
    };

    if (videoElement) {
      videoElement.addEventListener('timeupdate', updateTime);
      videoElement.addEventListener('loadedmetadata', updateTime);
      return () => {
        videoElement.removeEventListener('timeupdate', updateTime);
        videoElement.removeEventListener('loadedmetadata', updateTime);
      };
    }
  }, [videoElement]);

  const handleVideoRef = (element: HTMLVideoElement) => {
    console.log('Video element ref set:', !!element);
    setVideoElement(element);
    if (element) {
      element.addEventListener('ended', handleVideoEnd);
      console.log('Video element event listener added');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Video Library</h2>
        <p className="text-muted-foreground">Browse and stream videos</p>
      </div>

      {/* Active Playback */}
      {activeVideo && (
        <Card className="border-primary/50 bg-gradient-to-br from-primary/5 to-transparent">
          <CardContent className="pt-6">
            <div className="space-y-4">
              {/* Video Player */}
              {videoUrl && (
                <div ref={videoContainerRef} className="relative bg-black rounded-lg overflow-hidden">
                  <video
                    ref={handleVideoRef}
                    src={videoUrl}
                    className="w-full aspect-video"
                    controls={false}
                    onEnded={handleVideoEnd}
                  />

                  {/* Custom Video Controls */}
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-4">
                    {/* Progress Bar */}
                    <div className="mb-3">
                      <Slider
                        value={[currentTime]}
                        max={duration || 100}
                        step={0.1}
                        onValueChange={([time]) => handleSeek(time)}
                        className="w-full"
                      />
                      <div className="flex justify-between text-xs text-white/80 mt-1 font-mono">
                        <span>{formatTime(currentTime)}</span>
                        <span>{formatTime(duration)}</span>
                      </div>
                    </div>

                    {/* Control Buttons */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {/* Play/Pause */}
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={handlePlayClick}
                          className="h-8 w-8 p-0"
                        >
                          {isPlaying ? (
                            <Pause className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </Button>

                        {/* Skip Backward */}
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleSkip(-10)}
                          className="h-8 w-8 p-0"
                        >
                          <SkipBack className="h-4 w-4" />
                        </Button>

                        {/* Skip Forward */}
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleSkip(10)}
                          className="h-8 w-8 p-0"
                        >
                          <SkipForward className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Volume Control */}
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={toggleMute}
                          className="h-8 w-8 p-0"
                        >
                          {isMuted ? (
                            <VolumeX className="h-4 w-4" />
                          ) : (
                            <Volume2 className="h-4 w-4" />
                          )}
                        </Button>

                        <div className="w-20">
                          <Slider
                            value={[isMuted ? 0 : volume]}
                            max={1}
                            step={0.01}
                            onValueChange={handleVolumeChange}
                            className="w-full"
                          />
                        </div>

                        {/* Fullscreen */}
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={toggleFullscreen}
                          className="h-8 w-8 p-0"
                        >
                          {isFullscreen ? (
                            <Minimize className="h-4 w-4" />
                          ) : (
                            <Maximize className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-lg bg-primary/20 flex items-center justify-center">
                  <Film className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold">{activeVideo.name}</h3>
                  <p className="text-sm text-muted-foreground font-mono">
                    {loadedChunks.size}/{activeVideo.chunks.length} chunks loaded
                  </p>
                </div>
                {loadingChunks.size > 0 && (
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                )}
              </div>

              {/* Progress Bar */}
              {!videoUrl && (
                <div className="space-y-2">
                  <Progress value={getProgress()} className="h-2" />
                  <div className="flex justify-between text-xs text-muted-foreground font-mono">
                    <span>Buffering from distributed nodes...</span>
                    <span>{Math.round(getProgress())}%</span>
                  </div>
                </div>
              )}

              {/* Video Info */}
              {videoUrl && (
                <div className="text-xs text-muted-foreground font-mono space-y-1">
                  <div>Playing: {activeVideo?.name}</div>
                  <div>Resolution: {videoElement?.videoWidth}×{videoElement?.videoHeight || 'Loading...'}</div>
                  <div>Playback Rate: {playbackRate}x</div>
                </div>
              )}

              {/* Chunk Distribution & Failover Detail */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-muted-foreground tracking-wide uppercase">
                    Chunk Routing Table
                  </p>
                  <span className="text-[10px] font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded">
                    video-id: {activeVideo.id.substring(0, 12)}...
                  </span>
                </div>

                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                  {activeVideo.chunks
                    .slice()
                    .sort((a, b) => a.index - b.index)
                    .map((chunk) => {
                      const primaryNode = nodes.find(n => n.id === chunk.nodeId);
                      const replicaNodeId = chunk.replicas?.[0] ?? null;
                      const replicaNode = nodes.find(n => n.id === replicaNodeId);

                      const primaryOnline = primaryNode?.status === 'online';
                      const replicaOnline = replicaNode?.status === 'online';

                      // Determine actual fetch source
                      const isFailover = !primaryOnline && replicaOnline;
                      const isBothOffline = !primaryOnline && !replicaOnline;

                      const isLoading = loadingChunks.has(chunk.id);
                      const isLoaded = loadedChunks.has(chunk.id);

                      const NODE_COLORS: Record<string, string> = {
                        'node-a': '#4ade80', 'node-b': '#60a5fa', 'node-c': '#c084fc',
                      };

                      return (
                        <div
                          key={chunk.id}
                          className={`rounded-lg border font-mono text-[11px] px-3 py-2.5 transition-all ${isBothOffline
                              ? 'border-red-500/40 bg-red-500/5'
                              : isFailover
                                ? 'border-orange-500/50 bg-orange-500/8'
                                : isLoaded
                                  ? 'border-green-500/30 bg-green-500/5'
                                  : isLoading
                                    ? 'border-primary/40 bg-primary/5'
                                    : 'border-border bg-muted/20'
                            }`}
                        >
                          {/* Top row: chunk header */}
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-2">
                              {/* Status indicator */}
                              {isLoaded && <span className="text-green-400">✓</span>}
                              {isLoading && <span className="text-primary animate-spin inline-block">◌</span>}
                              {isBothOffline && <span className="text-red-400">✗</span>}
                              {!isLoaded && !isLoading && !isBothOffline && <span className="text-muted-foreground">○</span>}

                              <span className="font-bold text-foreground">Chunk #{chunk.index + 1}</span>

                              {isFailover && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-400 font-bold animate-pulse">
                                  ⚡ FAILOVER
                                </span>
                              )}
                              {isBothOffline && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 font-bold">
                                  ✗ UNAVAILABLE
                                </span>
                              )}
                              {isLoaded && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-green-500/15 text-green-400">
                                  loaded
                                </span>
                              )}
                              {isLoading && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-primary/15 text-primary">
                                  fetching...
                                </span>
                              )}
                            </div>
                            <span className="text-[9px] text-muted-foreground/60">
                              {chunk.size ? `${(chunk.size / 1024).toFixed(0)} KB` : ''}
                            </span>
                          </div>

                          {/* Chunk ID */}
                          <div className="text-[9px] text-muted-foreground/50 mb-2 truncate">
                            ID: {chunk.id}
                          </div>

                          {/* Node routing */}
                          <div className="flex items-center gap-2 flex-wrap">
                            {/* Primary node */}
                            <div className={`flex items-center gap-1 px-2 py-1 rounded ${primaryOnline ? 'bg-muted/40' : 'bg-red-500/10'}`}>
                              <span className="text-yellow-400 text-[10px]">★</span>
                              <span
                                className="font-bold text-[10px]"
                                style={{ color: primaryOnline ? NODE_COLORS[chunk.nodeId] : '#f87171' }}
                              >
                                {chunk.nodeId}
                              </span>
                              <span className="text-[9px]">
                                {primaryOnline
                                  ? <span className="text-green-400">● online</span>
                                  : <span className="text-red-400">✗ offline</span>}
                              </span>
                              <span className="text-[9px] text-muted-foreground">(primary)</span>
                              {isLoaded && primaryOnline && !isFailover && (
                                <span className="text-[9px] text-green-400 font-bold">← fetched here</span>
                              )}
                            </div>

                            {/* Arrow */}
                            {replicaNodeId && (
                              <span className={`text-[10px] ${isFailover ? 'text-orange-400' : 'text-muted-foreground/40'}`}>
                                {isFailover ? '⇒' : '|'}
                              </span>
                            )}

                            {/* Replica node */}
                            {replicaNodeId && (
                              <div className={`flex items-center gap-1 px-2 py-1 rounded ${isFailover ? 'bg-orange-500/15 border border-orange-500/30' : 'bg-muted/20'
                                }`}>
                                <span className="text-muted-foreground text-[10px]">⬡</span>
                                <span
                                  className="font-bold text-[10px]"
                                  style={{ color: replicaOnline ? NODE_COLORS[replicaNodeId] : '#f87171' }}
                                >
                                  {replicaNodeId}
                                </span>
                                <span className="text-[9px]">
                                  {replicaOnline
                                    ? <span className="text-green-400">● online</span>
                                    : <span className="text-red-400">✗ offline</span>}
                                </span>
                                <span className="text-[9px] text-muted-foreground">(replica)</span>
                                {isFailover && isLoaded && (
                                  <span className="text-[9px] text-orange-400 font-bold">← failover here</span>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Failover explanation */}
                          {isFailover && (
                            <div className="mt-1.5 text-[9px] text-orange-400 bg-orange-500/10 rounded px-2 py-1">
                              Primary {chunk.nodeId} is OFFLINE → serving from replica {replicaNodeId}
                            </div>
                          )}
                          {isBothOffline && (
                            <div className="mt-1.5 text-[9px] text-red-400 bg-red-500/10 rounded px-2 py-1">
                              Both {chunk.nodeId} and {replicaNodeId} are OFFLINE — chunk cannot be loaded
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>

                {/* Summary line */}
                <div className="flex items-center justify-between text-[10px] font-mono pt-1 border-t border-border">
                  <span className="text-muted-foreground">
                    {loadedChunks.size}/{activeVideo.chunks.length} chunks loaded
                    {activeVideo.chunks.some(c => !nodes.find(n => n.id === c.nodeId) || nodes.find(n => n.id === c.nodeId)?.status === 'offline') && (
                      <span className="text-orange-400 ml-2">· failover active</span>
                    )}
                  </span>
                  <span className="text-muted-foreground">N=2 replication</span>
                </div>
              </div>

            </div>
          </CardContent>
        </Card>
      )}

      {/* Video Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {videos.map((video) => (
          <Card
            key={video.id}
            className="group hover:border-primary/50 transition-colors cursor-pointer"
            onClick={() => onPlayVideo(video)}
          >
            <CardContent className="pt-6">
              <div className="aspect-video bg-muted rounded-lg mb-4 flex items-center justify-center relative overflow-hidden">
                <div className="absolute inset-0 grid-pattern opacity-50" />
                <Film className="h-12 w-12 text-muted-foreground/50" />
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-background/80">
                  <Button size="sm" variant="default">
                    <Play className="h-4 w-4 mr-2" />
                    Play
                  </Button>
                </div>
              </div>
              <h4 className="font-semibold truncate">{video.name}</h4>
              <div className="flex items-center justify-between mt-1">
                <span className="text-xs text-muted-foreground font-mono">
                  {Math.floor(video.duration / 60)}:{(video.duration % 60).toString().padStart(2, '0')}
                </span>
                <span className="text-xs text-muted-foreground font-mono">
                  {video.chunks.length} chunks
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
