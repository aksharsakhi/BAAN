import { Play, Plus, Info, Star, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Video } from '@/types/baan';

interface HeroBannerProps {
  video: Video;
  onPlay: (video: Video) => void;
}

export function HeroBanner({ video, onPlay }: HeroBannerProps) {
  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  return (
    <div className="relative h-[500px] -mx-8 -mt-8 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/30 via-violet-600/20 to-background">
        <div className="absolute inset-0 grid-pattern opacity-20" />
      </div>

      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-r from-background via-transparent to-transparent" />

      {/* Content */}
      <div className="absolute inset-0 flex items-end">
        <div className="container pb-12 space-y-4">
          {/* Badge */}
          <div className="flex items-center gap-2">
            <span className="bg-primary px-2 py-0.5 rounded text-xs font-bold text-primary-foreground">
              FEATURED
            </span>
            <span className="text-sm text-muted-foreground">{video.genre}</span>
          </div>

          {/* Title */}
          <h1 className="text-5xl font-bold tracking-tight max-w-2xl">{video.name}</h1>

          {/* Meta */}
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1">
              <Star className="h-4 w-4 fill-warning text-warning" />
              <span className="font-medium">{video.rating?.toFixed(1)}</span>
            </div>
            <span className="text-muted-foreground">{video.year}</span>
            <div className="flex items-center gap-1 text-muted-foreground">
              <Clock className="h-4 w-4" />
              {formatDuration(video.duration)}
            </div>
            <span className="text-muted-foreground">{video.chunks.length} chunks</span>
          </div>

          {/* Description */}
          <p className="text-muted-foreground max-w-xl text-sm leading-relaxed">
            {video.description}
          </p>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2">
            <Button size="lg" onClick={() => onPlay(video)} className="gap-2">
              <Play className="h-5 w-5 fill-current" />
              Play Now
            </Button>
            <Button size="lg" variant="secondary" className="gap-2">
              <Plus className="h-5 w-5" />
              My List
            </Button>
            <Button size="icon" variant="outline" className="h-11 w-11 rounded-full">
              <Info className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
