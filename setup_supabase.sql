-- BAAN Supabase Setup Script
-- Run this script in your Supabase SQL Editor to set up the storage_nodes table

-- Create the storage_nodes table
CREATE TABLE IF NOT EXISTS storage_nodes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  ip_address TEXT NOT NULL,
  port INTEGER NOT NULL,
  status TEXT CHECK (status IN ('online', 'offline')) DEFAULT 'offline',
  last_seen TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Enable Row Level Security
ALTER TABLE storage_nodes ENABLE ROW LEVEL SECURITY;

-- Create policies for storage_nodes table
CREATE POLICY "Allow insert for all authenticated users" ON storage_nodes
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow update for all authenticated users" ON storage_nodes
    FOR UPDATE USING (true);

CREATE POLICY "Allow select for all authenticated users" ON storage_nodes
    FOR SELECT USING (true);

CREATE POLICY "Allow delete for all authenticated users" ON storage_nodes
    FOR DELETE USING (true);

-- Insert sample nodes (optional - nodes will register themselves automatically)
INSERT INTO storage_nodes (id, name, ip_address, port, status) VALUES
  ('node-a', 'Storage Node A', 'localhost', 4001, 'offline'),
  ('node-b', 'Storage Node B', 'localhost', 4002, 'offline'),
  ('node-c', 'Storage Node C', 'localhost', 4003, 'offline')
ON CONFLICT (id) DO NOTHING;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_storage_nodes_status ON storage_nodes(status);
CREATE INDEX IF NOT EXISTS idx_storage_nodes_last_seen ON storage_nodes(last_seen);