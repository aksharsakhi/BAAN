export interface VideoChunk {
  id: string;
  index: number;
  nodeId: string;
  replicas?: string[];
  size: number;
  loaded?: boolean;
}

export interface Video {
  id: string;
  name: string;
  duration: number;
  uploadedAt: Date;
  chunks: VideoChunk[];
  thumbnail?: string;
  genre?: string;
  year?: number;
  rating?: number;
  description?: string;
}

export interface StorageNode {
  id: string;
  name: string;
  status: 'online' | 'offline';
  chunks: string[];
  capacity: number;
  used: number;
  url?: string;
  ip?: string;
  port?: number;
}

export type ViewMode = 'admin' | 'user' | 'nodes' | 'browse';
