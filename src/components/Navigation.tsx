import { Settings, Play, Server, Tv } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ViewMode } from '@/types/baan';
import { cn } from '@/lib/utils';

interface NavigationProps {
  activeView: ViewMode;
  onViewChange: (view: ViewMode) => void;
}

const views: { id: ViewMode; label: string; icon: typeof Settings }[] = [
  { id: 'browse', label: 'Browse', icon: Tv },
  { id: 'admin', label: 'Admin', icon: Settings },
  { id: 'user', label: 'Demo', icon: Play },
  { id: 'nodes', label: 'Nodes', icon: Server },
];

export function Navigation({ activeView, onViewChange }: NavigationProps) {
  return (
    <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">B</span>
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">BAAN</h1>
            <p className="text-[10px] text-muted-foreground font-mono -mt-0.5">
              Distributed Video Streaming
            </p>
          </div>
        </div>

        <nav className="flex items-center gap-1 bg-muted/50 rounded-lg p-1">
          {views.map(({ id, label, icon: Icon }) => (
            <Button
              key={id}
              variant={activeView === id ? 'default' : 'ghost'}
              size="sm"
              onClick={() => onViewChange(id)}
              className={cn(
                'gap-2',
                activeView === id && 'shadow-md'
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Button>
          ))}
        </nav>
      </div>
    </header>
  );
}
