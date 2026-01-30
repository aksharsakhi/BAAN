import { cn } from '@/lib/utils';

interface NodeStatusBadgeProps {
  status: 'online' | 'offline';
  showLabel?: boolean;
  size?: 'sm' | 'md';
}

export function NodeStatusBadge({ status, showLabel = true, size = 'md' }: NodeStatusBadgeProps) {
  return (
    <div className="flex items-center gap-2">
      <div
        className={cn(
          'rounded-full',
          size === 'sm' ? 'h-2 w-2' : 'h-3 w-3',
          status === 'online' ? 'status-online' : 'status-offline'
        )}
      />
      {showLabel && (
        <span
          className={cn(
            'font-mono text-xs uppercase tracking-wider',
            status === 'online' ? 'text-success' : 'text-destructive'
          )}
        >
          {status}
        </span>
      )}
    </div>
  );
}
