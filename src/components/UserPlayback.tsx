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

              {/* Chunk Loading Status */}
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">Parallel chunk fetching:</p>
                <div className="flex flex-wrap gap-2">
                  {activeVideo.chunks.map((chunk) => {
                    const isOnline = isChunkNodeOnline(chunk.nodeId);
                    return (
                      <div key={chunk.id} className="relative">
                        <ChunkBadge
                          nodeId={chunk.nodeId}
                          index={chunk.index}
                          isLoading={loadingChunks.has(chunk.id) && isOnline}
                          isLoaded={loadedChunks.has(chunk.id)}
                        />
                        {!isOnline && (
                          <div className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-destructive" />
                        )}
                      </div>
                    );
                  })}
                </div>
                {activeVideo.chunks.some(c => !isChunkNodeOnline(c.nodeId)) && (
                  <p className="text-xs text-destructive font-mono">
                    ⚠ Some chunks unavailable (node offline)
                  </p>
                )}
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
