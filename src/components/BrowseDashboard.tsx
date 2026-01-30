import { useState, useMemo } from 'react';
import { Search, Filter, X, Play, Pause, Film, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MovieCard } from './MovieCard';
import { HeroBanner } from './HeroBanner';
import { Progress } from '@/components/ui/progress';
import { Video, StorageNode } from '@/types/baan';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { ChunkBadge } from './ChunkBadge';

interface BrowseDashboardProps {
  videos: Video[];
  nodes: StorageNode[];
  activeVideo: Video | null;
  loadingChunks: Set<string>;
  loadedChunks: Set<string>;
  onPlayVideo: (video: Video) => void;
}

export function BrowseDashboard({
  videos,
  nodes,
  activeVideo,
  loadingChunks,
  loadedChunks,
  onPlayVideo,
}: BrowseDashboardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const [showPlayer, setShowPlayer] = useState(false);

  const genres = useMemo(() => {
    const genreSet = new Set(videos.map(v => v.genre).filter(Boolean));
    return Array.from(genreSet) as string[];
  }, [videos]);

  const filteredVideos = useMemo(() => {
    return videos.filter(video => {
      const matchesSearch = video.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        video.description?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesGenre = !selectedGenre || video.genre === selectedGenre;
      return matchesSearch && matchesGenre;
    });
  }, [videos, searchQuery, selectedGenre]);

  const featuredVideo = videos[1]; // Sintel as featured

  const videosByGenre = useMemo(() => {
    const grouped: Record<string, Video[]> = {};
    filteredVideos.forEach(video => {
      const genre = video.genre || 'Other';
      if (!grouped[genre]) grouped[genre] = [];
      grouped[genre].push(video);
    });
    return grouped;
  }, [filteredVideos]);

  const handlePlay = (video: Video) => {
    onPlayVideo(video);
    setShowPlayer(true);
  };

  const getProgress = () => {
    if (!activeVideo) return 0;
    return (loadedChunks.size / activeVideo.chunks.length) * 100;
  };

  const isChunkNodeOnline = (nodeId: string) => {
    const node = nodes.find(n => n.id === nodeId);
    return node?.status === 'online';
  };

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <HeroBanner video={featuredVideo} onPlay={handlePlay} />

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search movies..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-muted/50"
          />
          {searchQuery && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
              onClick={() => setSearchQuery('')}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Badge
            variant={selectedGenre === null ? 'default' : 'secondary'}
            className="cursor-pointer"
            onClick={() => setSelectedGenre(null)}
          >
            All
          </Badge>
          {genres.map(genre => (
            <Badge
              key={genre}
              variant={selectedGenre === genre ? 'default' : 'secondary'}
              className="cursor-pointer"
              onClick={() => setSelectedGenre(genre)}
            >
              {genre}
            </Badge>
          ))}
        </div>
      </div>

      {/* Search Results */}
      {searchQuery && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">
            Search Results <span className="text-muted-foreground font-normal">({filteredVideos.length})</span>
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {filteredVideos.map(video => (
              <MovieCard key={video.id} video={video} onPlay={handlePlay} />
            ))}
          </div>
        </div>
      )}

      {/* Browse by Genre */}
      {!searchQuery && Object.entries(videosByGenre).map(([genre, genreVideos]) => (
        <div key={genre} className="space-y-3">
          <h2 className="text-lg font-semibold">{genre}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {genreVideos.map(video => (
              <MovieCard key={video.id} video={video} onPlay={handlePlay} />
            ))}
          </div>
        </div>
      ))}

      {/* Continue Watching */}
      {!searchQuery && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Trending Now</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {videos.slice(0, 6).map(video => (
              <MovieCard key={video.id} video={video} onPlay={handlePlay} />
            ))}
          </div>
        </div>
      )}

      {/* Video Player Modal */}
      <Dialog open={showPlayer} onOpenChange={setShowPlayer}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden">
          {activeVideo && (
            <div className="space-y-0">
              {/* Video Player Area */}
              <div className="aspect-video bg-black relative flex items-center justify-center">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-violet-600/10" />
                <div className="absolute inset-0 grid-pattern opacity-10" />
                
                <div className="relative z-10 text-center space-y-4">
                  <Film className="h-16 w-16 mx-auto text-muted-foreground/50" />
                  <div>
                    <h3 className="text-xl font-semibold">{activeVideo.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      Streaming from distributed nodes...
                    </p>
                  </div>
                </div>

                {/* Play/Pause Button */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <Button
                    size="lg"
                    variant="secondary"
                    className="h-16 w-16 rounded-full opacity-80 hover:opacity-100"
                  >
                    {loadingChunks.size > 0 ? (
                      <Loader2 className="h-8 w-8 animate-spin" />
                    ) : (
                      <Play className="h-8 w-8 ml-1" />
                    )}
                  </Button>
                </div>
              </div>

              {/* Player Controls */}
              <div className="p-4 bg-card space-y-4">
                {/* Progress */}
                <div className="space-y-2">
                  <Progress value={getProgress()} className="h-1.5" />
                  <div className="flex justify-between text-xs text-muted-foreground font-mono">
                    <span>{loadedChunks.size}/{activeVideo.chunks.length} chunks loaded</span>
                    <span>{Math.round(getProgress())}% buffered</span>
                  </div>
                </div>

                {/* Chunk Status */}
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Parallel chunk fetching from nodes:</p>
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
                      ⚠ Some chunks unavailable (node offline) - demonstrating fault tolerance
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
