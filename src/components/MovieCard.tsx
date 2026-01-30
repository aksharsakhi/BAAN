import { Star } from 'lucide-react';
import { Video } from '@/types/baan';
import { cn } from '@/lib/utils';

interface MovieCardProps {
  video: Video;
  onPlay: (video: Video) => void;
  size?: 'sm' | 'md' | 'lg';
}

const gradients = [
  'from-rose-500/80 to-orange-500/80',
  'from-blue-500/80 to-cyan-500/80',
  'from-violet-500/80 to-purple-500/80',
  'from-emerald-500/80 to-teal-500/80',
  'from-amber-500/80 to-yellow-500/80',
  'from-pink-500/80 to-rose-500/80',
];

export function MovieCard({ video, onPlay, size = 'md' }: MovieCardProps) {
  const gradientIndex = video.id.charCodeAt(video.id.length - 1) % gradients.length;
  
  return (
    <div
      onClick={() => onPlay(video)}
      className={cn(
        'group relative rounded-lg overflow-hidden cursor-pointer transition-all duration-300',
        'hover:scale-105 hover:z-10 hover:shadow-2xl hover:shadow-primary/20',
        size === 'sm' && 'aspect-[2/3]',
        size === 'md' && 'aspect-[2/3]',
        size === 'lg' && 'aspect-video'
      )}
    >
      {/* Thumbnail Background */}
      <div className={cn(
        'absolute inset-0 bg-gradient-to-br',
        gradients[gradientIndex]
      )}>
        <div className="absolute inset-0 grid-pattern opacity-30" />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-4xl font-bold text-white/30">
            {video.name.charAt(0)}
          </span>
        </div>
      </div>

      {/* Hover Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

      {/* Content */}
      <div className="absolute inset-x-0 bottom-0 p-3 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
        <h3 className="font-semibold text-sm truncate">{video.name}</h3>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-xs text-muted-foreground">{video.year}</span>
          <span className="text-xs text-muted-foreground">•</span>
          <span className="text-xs text-muted-foreground">{video.genre}</span>
          <div className="flex items-center gap-0.5 ml-auto">
            <Star className="h-3 w-3 fill-warning text-warning" />
            <span className="text-xs text-warning font-medium">{video.rating?.toFixed(1)}</span>
          </div>
        </div>
      </div>

      {/* Genre Badge */}
      <div className="absolute top-2 left-2">
        <span className="text-[10px] font-medium bg-background/80 backdrop-blur-sm px-2 py-0.5 rounded-full">
          {video.genre}
        </span>
      </div>
    </div>
  );
}
