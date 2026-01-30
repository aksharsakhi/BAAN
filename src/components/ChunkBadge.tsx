import { cn } from '@/lib/utils';

interface ChunkBadgeProps {
  nodeId: string;
  index: number;
  isLoading?: boolean;
  isLoaded?: boolean;
  size?: 'sm' | 'md';
}

const nodeColors: Record<string, string> = {
  'node-a': 'chunk-badge-a',
  'node-b': 'chunk-badge-b',
  'node-c': 'chunk-badge-c',
};

export function ChunkBadge({ nodeId, index, isLoading, isLoaded, size = 'md' }: ChunkBadgeProps) {
  return (
    <div
      className={cn(
        'rounded font-mono font-medium text-white flex items-center justify-center transition-all',
        size === 'sm' ? 'h-6 w-6 text-[10px]' : 'h-8 w-8 text-xs',
        nodeColors[nodeId] || 'bg-muted',
        isLoading && 'animate-pulse opacity-60',
        isLoaded && 'ring-2 ring-success ring-offset-1 ring-offset-background',
        !isLoaded && !isLoading && 'opacity-40'
      )}
    >
      {index + 1}
    </div>
  );
}
