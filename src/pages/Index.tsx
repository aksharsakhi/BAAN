import { useState } from 'react';
import { Navigation } from '@/components/Navigation';
import { AdminDashboard } from '@/components/AdminDashboard';
import { UserPlayback } from '@/components/UserPlayback';
import { StorageNodesView } from '@/components/StorageNodesView';
import { BrowseDashboard } from '@/components/BrowseDashboard';
import { useBaanStore } from '@/hooks/useBaanStore';
import { ViewMode } from '@/types/baan';
import { Film, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface IndexProps {
  initialView?: ViewMode;
}

const Index = ({ initialView = 'admin' }: IndexProps) => {
  const [activeView, setActiveView] = useState<ViewMode>(initialView);
  const {
    videos,
    nodes,
    activeVideo,
    loadingChunks,
    loadedChunks,
    toggleNodeStatus,
    uploadVideo,
    simulateChunkLoading,
    reassembleVideo,
    controlNode,
    refreshNodes,
    fetchVideos,
  } = useBaanStore();
  
  // Debug: Log videos array
  console.log('Videos array:', videos);
  console.log('Active view:', activeView);
  console.log('Videos length:', videos.length);

  return (
    <div className="min-h-screen bg-background">
      <div className="fixed inset-0 grid-pattern opacity-30 pointer-events-none" />

      <Navigation activeView={activeView} onViewChange={setActiveView} />

      <main className="container py-8 relative">
        {activeView === 'browse' && (
          videos.length > 0 ? (
            <BrowseDashboard
              videos={videos}
              nodes={nodes}
              activeVideo={activeVideo}
              loadingChunks={loadingChunks}
              loadedChunks={loadedChunks}
              onPlayVideo={simulateChunkLoading}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-96 space-y-4">
              <Film className="h-16 w-16 text-muted-foreground" />
              <div className="text-center">
                <h3 className="text-xl font-semibold mb-2">No Videos Available</h3>
                <p className="text-muted-foreground">Upload some videos to get started</p>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => setActiveView('admin')}>Go to Admin Panel</Button>
                <Button 
                  variant="outline" 
                  onClick={() => {
                    fetchVideos();
                    // Also refresh nodes to ensure we have current data
                    refreshNodes();
                  }}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh Videos
                </Button>
              </div>
            </div>
          )
        )}

        {activeView === 'admin' && (
          <AdminDashboard
            videos={videos}
            nodes={nodes}
            onUpload={uploadVideo}
            onToggleNode={toggleNodeStatus}
            onControlNode={controlNode}
            onRefreshNodes={refreshNodes}
          />
        )}

        {activeView === 'user' && (
          <UserPlayback
            videos={videos}
            nodes={nodes}
            activeVideo={activeVideo}
            loadingChunks={loadingChunks}
            loadedChunks={loadedChunks}
            onPlayVideo={simulateChunkLoading}
            reassembleVideo={reassembleVideo}
          />
        )}

        {activeView === 'nodes' && (
          <StorageNodesView nodes={nodes} videos={videos} />
        )}
      </main>
    </div>
  );
};

export default Index;